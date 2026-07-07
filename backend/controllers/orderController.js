import {
  createOrder,
  createPayment,
  decrementProductStock,
  findOrderById,
  findUserOrderById,
  listUserOrders,
  mapOrder,
} from "../models/orderModel.js";
import { clearCart, getCart } from "../models/cartModel.js";
import { toObjectId } from "../db.js";
import { sendError } from "../utils.js";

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

export async function dummyPayment(req, res) {
  const cart = await getCart(req.user._id);

  if (!cart.items.length) {
    return sendError(res, 400, "Cart is empty.");
  }

  const outOfStock = cart.items.find((item) => item.quantity > item.stockQuantity);

  if (outOfStock) {
    return sendError(res, 400, `${outOfStock.name} does not have enough stock.`);
  }

  const now = new Date();
  const stockError = await decrementProductStock(cart.items, now);

  if (stockError) {
    return sendError(res, 400, `${stockError.name} does not have enough stock.`);
  }

  const orderId = await createOrder({
    userId: req.user._id,
    cart,
    shippingAddress: req.body.shippingAddress ?? null,
    createdAt: now,
  });
  const payment = await createPayment({
    orderId,
    userId: req.user._id,
    amountCents: cart.subtotalCents,
    createdAt: now,
  });

  await clearCart(req.user._id);

  const order = await findOrderById(orderId);

  return res.status(201).json({
    message: "Dummy payment approved.",
    payment,
    order: mapOrder(order),
  });
}
