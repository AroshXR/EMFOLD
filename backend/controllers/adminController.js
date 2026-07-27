import {
  findAdminOrderById,
  getDashboardSummary,
  getRevenueReport,
  listAdminOrders,
  listCustomers,
  mapAdminOrder,
  resetRevenueCycle,
  updateOrderStatus,
} from "../models/adminModel.js";
import { publicUser, sendError } from "../utils.js";
import { toObjectId } from "../db.js";

const allowedStatuses = new Set([
  "pending",
  "confirmed",
  "dispatched",
  "delivered",
  "cancelled",
  "paid",
  "fulfilled",
]);

export async function getDashboard(_req, res) {
  return res.json(await getDashboardSummary());
}

export async function resetRevenue(_req, res) {
  const resetAt = await resetRevenueCycle();
  return res.json({ resetAt });
}

export async function getRevenue(_req, res) {
  return res.json(await getRevenueReport());
}

export async function getCustomers(_req, res) {
  const customers = await listCustomers();

  return res.json({ customers: customers.map(publicUser) });
}

export async function getOrders(_req, res) {
  const orders = await listAdminOrders();

  return res.json({
    orders: orders.map((order) => mapAdminOrder(order, order.customer)),
  });
}

export async function getOrder(req, res) {
  const orderId = toObjectId(req.params.id);

  if (!orderId) {
    return sendError(res, 404, "Order not found.");
  }

  const order = await findAdminOrderById(orderId);

  if (!order) {
    return sendError(res, 404, "Order not found.");
  }

  return res.json({
    order: {
      ...mapAdminOrder(order, order.customer),
      shippingAddress: order.shippingAddress,
      items: (order.items ?? []).map((item) => ({
        id: String(item._id),
        productId: String(item.productId),
        productName: item.productName,
        unitPriceCents: item.unitPriceCents,
        quantity: item.quantity,
      })),
    },
  });
}

export async function patchOrderStatus(req, res) {
  const status = String(req.body.status ?? "");
  const orderId = toObjectId(req.params.id);

  if (!allowedStatuses.has(status)) {
    return sendError(res, 400, "Invalid order status.");
  }

  if (!orderId) {
    return sendError(res, 404, "Order not found.");
  }

  const order = await updateOrderStatus(orderId, status);

  if (!order) {
    return sendError(res, 404, "Order not found.");
  }

  return res.json({
    order: {
      id: String(order._id),
      status: order.status,
      paymentStatus: order.paymentStatus,
      totalCents: order.totalCents,
      currency: order.currency,
      updatedAt: order.updatedAt,
    },
  });
}
