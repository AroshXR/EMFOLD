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

export async function listUserOrders(userId) {
  const { orders } = await collections();

  return orders.find({ userId }).sort({ createdAt: -1 }).toArray();
}

export async function findUserOrderById(orderId, userId) {
  const { orders } = await collections();

  return orders.findOne({ _id: orderId, userId });
}

export async function findOrderById(orderId) {
  const { orders } = await collections();

  return orders.findOne({ _id: orderId });
}

export async function decrementProductStock(items, updatedAt) {
  const { products } = await collections();

  for (const item of items) {
    const productId = toObjectId(item.productId);
    const result = await products.updateOne(
      { _id: productId, stockQuantity: { $gte: item.quantity } },
      { $inc: { stockQuantity: -item.quantity }, $set: { updatedAt } },
    );

    if (!result.matchedCount) {
      return item;
    }
  }

  return null;
}

export async function createOrder({ userId, cart, shippingAddress, createdAt }) {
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
    status: "paid",
    paymentStatus: "paid",
    subtotalCents: cart.subtotalCents,
    totalCents: cart.subtotalCents,
    currency: cart.currency,
    shippingAddress,
    items: orderItems,
    createdAt,
    updatedAt: createdAt,
  };
  const orderResult = await orders.insertOne(orderDocument);

  return orderResult.insertedId;
}

export async function createPayment({ orderId, userId, amountCents, createdAt }) {
  const { payments } = await collections();
  const transactionRef = `dummy_${Date.now()}_${randomUUID()}`;
  const paymentDocument = {
    orderId,
    userId,
    provider: "dummy",
    status: "paid",
    transactionRef,
    amountCents,
    createdAt,
  };

  await payments.insertOne(paymentDocument);

  return {
    provider: "dummy",
    status: "paid",
    transactionRef,
  };
}
