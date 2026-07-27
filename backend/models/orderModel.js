import { randomUUID } from "node:crypto";
import { collections, toObjectId } from "../db.js";

export function mapOrder(order) {
  return {
    id: String(order._id),
    status: order.status,
    paymentStatus: order.paymentStatus,
    subtotalCents: order.subtotalCents,
    totalCents: order.totalCents,
    currency: order.currency,
    paymentMethod: order.paymentMethod || "cash_on_delivery",
    shippingAddress: order.shippingAddress,
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
    items: (order.items ?? []).map((item) => ({
      id: String(item._id),
      productId: String(item.productId),
      productName: item.productName,
      unitPriceCents: item.unitPriceCents,
      quantity: item.quantity,
      lineTotalCents: item.unitPriceCents * item.quantity,
    })),
  };
}

export function mapPayment(payment) {
  if (!payment) {
    return null;
  }

  return {
    provider: payment.provider,
    status: payment.status,
    transactionRef: payment.transactionRef,
  };
}

export async function listUserOrders(userId) {
  const { orders } = await collections();

  return orders.find({ userId }).sort({ createdAt: -1 }).toArray();
}

export async function findUserOrderById(orderId, userId) {
  const { orders } = await collections();

  return orders.findOne({ _id: orderId, userId });
}

export async function findOrderById(orderId, { session } = {}) {
  const { orders } = await collections();

  return orders.findOne({ _id: orderId }, { session });
}

export async function findOrderByCheckoutKey(userId, checkoutKey, { session } = {}) {
  const { orders } = await collections();

  return orders.findOne({ userId, checkoutKey }, { session });
}

export async function findPaymentByOrderId(orderId, { session } = {}) {
  const { payments } = await collections();

  return payments.findOne({ orderId }, { session });
}

export async function decrementProductStock(items, updatedAt, { session } = {}) {
  const { products } = await collections();

  for (const item of items) {
    const productId = toObjectId(item.productId);
    const result = await products.updateOne(
      { _id: productId, stockQuantity: { $gte: item.quantity } },
      { $inc: { stockQuantity: -item.quantity }, $set: { updatedAt } },
      { session },
    );

    if (!result.matchedCount) {
      return item;
    }
  }

  return null;
}

export async function createOrder({
  userId,
  cart,
  checkoutKey,
  shippingAddress,
  createdAt,
  session,
}) {
  const { orders } = await collections();
  const orderItems = cart.items.map((item) => ({
    _id: randomUUID(),
    productId: toObjectId(item.productId),
    productName: item.name,
    unitPriceCents: item.priceCents,
    quantity: item.quantity,
    createdAt,
  }));
  const orderDocument = {
    userId,
    checkoutKey,
    cartFingerprint: cart.fingerprint,
    status: "pending",
    paymentStatus: "cod_pending",
    paymentMethod: "cash_on_delivery",
    subtotalCents: cart.subtotalCents,
    totalCents: cart.subtotalCents,
    currency: cart.currency,
    shippingAddress,
    items: orderItems,
    createdAt,
    updatedAt: createdAt,
  };
  const orderResult = await orders.insertOne(orderDocument, { session });

  return orderResult.insertedId;
}

export async function createPayment({
  orderId,
  userId,
  amountCents,
  currency,
  createdAt,
  session,
  provider = "cash_on_delivery",
  status = "pending",
}) {
  const { payments } = await collections();
  const transactionRef = `cod_${Date.now()}_${randomUUID()}`;
  const paymentDocument = {
    orderId,
    userId,
    provider,
    status,
    transactionRef,
    amountCents,
    currency,
    createdAt,
  };

  await payments.insertOne(paymentDocument, { session });

  return mapPayment(paymentDocument);
}
