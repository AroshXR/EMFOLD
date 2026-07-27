import {
  createOrder,
  createPayment,
  decrementProductStock,
  findOrderByCheckoutKey,
  findOrderById,
  findPaymentByOrderId,
  findUserOrderById,
  listUserOrders,
  mapOrder,
  mapPayment,
} from "../models/orderModel.js";
import { clearCart, getCart, lockCartForMutation } from "../models/cartModel.js";
import { toObjectId, withDatabaseTransaction } from "../db.js";
import { normalizeCurrency, sendError } from "../utils.js";

export async function getUserOrders(req, res) {
  const orders = await listUserOrders(req.user._id);

  return res.json({
    orders: orders.map(mapOrder),
  });
}

export async function getUserOrder(req, res) {
  const orderId = toObjectId(req.params.id);

  if (!orderId) {
    return sendError(res, 404, "Order not found.");
  }

  const order = await findUserOrderById(orderId, req.user._id);

  if (!order) {
    return sendError(res, 404, "Order not found.");
  }

  return res.json({ order: mapOrder(order) });
}

export async function cashOnDelivery(req, res) {
  const checkoutKey = String(req.body?.checkoutKey || "").trim();
  const expectedCartFingerprint = String(req.body?.expectedCartFingerprint || "").trim();

  if (!/^[A-Za-z0-9_-]{8,100}$/.test(checkoutKey)) {
    return sendError(res, 400, "A valid checkout key is required.");
  }

  if (!/^[a-f0-9]{64}$/.test(expectedCartFingerprint)) {
    return sendError(res, 400, "A valid cart confirmation is required.");
  }

  function checkoutError(message, statusCode = 400) {
    const error = new Error(message);
    error.statusCode = statusCode;
    return error;
  }

  async function completeCheckout(session) {
    const existingOrder = await findOrderByCheckoutKey(
      req.user._id,
      checkoutKey,
      { session },
    );

    if (existingOrder) {
      if (existingOrder.cartFingerprint !== expectedCartFingerprint) {
        throw checkoutError("This checkout key belongs to a different cart.", 409);
      }

      const existingPayment = await findPaymentByOrderId(existingOrder._id, { session });

      return {
        order: existingOrder,
        payment: mapPayment(existingPayment),
        replayed: true,
      };
    }

    const cartLock = await lockCartForMutation(req.user._id, { session });

    if (!cartLock.matchedCount) {
      throw checkoutError("User account no longer exists.", 401);
    }

    const cart = await getCart(req.user._id, { session });

    if (!cart.items.length) {
      throw checkoutError("Cart is empty.");
    }

    if (cart.fingerprint !== expectedCartFingerprint) {
      throw checkoutError("Your cart changed. Review the updated cart before placing the order.", 409);
    }

    if (
      cart.hasCurrencyConflict
      || cart.items.some((item) => !normalizeCurrency(item.currency))
    ) {
      throw checkoutError("Cart items must use the same currency.");
    }

    const outOfStock = cart.items.find((item) => item.quantity > item.stockQuantity);

    if (outOfStock) {
      throw checkoutError(`${outOfStock.name} does not have enough stock.`);
    }

    const now = new Date();
    const stockError = await decrementProductStock(cart.items, now, { session });

    if (stockError) {
      throw checkoutError(`${stockError.name} does not have enough stock.`);
    }

    const delivery = req.body?.shippingAddress ?? {};
    const fullName = String(delivery.fullName || "").trim();
    const phone = String(delivery.phone || "").trim();
    const addressLine1 = String(delivery.addressLine1 || "").trim();
    const addressLine2 = String(delivery.addressLine2 || "").trim();
    const city = String(delivery.city || "").trim();
    const district = String(delivery.district || "").trim();
    const postalCode = String(delivery.postalCode || "").trim();
    const instructions = String(delivery.instructions || "").trim();

    if (fullName.length < 2 || fullName.length > 100) {
      throw checkoutError("Enter the recipient's full name.");
    }
    if (!/^[+0-9][0-9\s()-]{7,19}$/.test(phone)) {
      throw checkoutError("Enter a valid delivery phone number.");
    }
    if (addressLine1.length < 5 || addressLine1.length > 160) {
      throw checkoutError("Enter a valid delivery address.");
    }
    if (city.length < 2 || city.length > 80 || district.length < 2 || district.length > 80) {
      throw checkoutError("Enter the delivery city and district.");
    }

    const orderId = await createOrder({
      userId: req.user._id,
      cart,
      checkoutKey,
      shippingAddress: {
        fullName,
        phone,
        addressLine1,
        addressLine2: addressLine2 || null,
        city,
        district,
        postalCode: postalCode || null,
        instructions: instructions || null,
      },
      createdAt: now,
      session,
      provider: "cash_on_delivery",
      status: "pending",
    });
    const payment = await createPayment({
      orderId,
      userId: req.user._id,
      amountCents: cart.subtotalCents,
      currency: cart.currency,
      createdAt: now,
      session,
    });

    await clearCart(req.user._id, { session });

    return {
      order: await findOrderById(orderId, { session }),
      payment,
      replayed: false,
    };
  }

  let result;

  try {
    result = await withDatabaseTransaction(completeCheckout);
  } catch (error) {
    if (error.code !== 11000) {
      throw error;
    }

    const existingOrder = await findOrderByCheckoutKey(req.user._id, checkoutKey);

    if (!existingOrder) {
      throw error;
    }

    if (existingOrder.cartFingerprint !== expectedCartFingerprint) {
      throw checkoutError("This checkout key belongs to a different cart.", 409);
    }

    result = {
      order: existingOrder,
      payment: mapPayment(await findPaymentByOrderId(existingOrder._id)),
      replayed: true,
    };
  }

  return res.status(result.replayed ? 200 : 201).json({
    message: "Cash on delivery order confirmed.",
    payment: result.payment,
    order: mapOrder(result.order),
    replayed: result.replayed,
  });
}
