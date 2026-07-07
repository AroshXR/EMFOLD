import { collections } from "../db.js";

export function mapAdminOrder(order, customer) {
  return {
    id: String(order._id),
    status: order.status,
    paymentStatus: order.paymentStatus,
    subtotalCents: order.subtotalCents,
    totalCents: order.totalCents,
    currency: order.currency,
    customer: {
      email: customer?.email,
      name: customer?.name,
    },
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
  };
}

export async function getDashboardSummary() {
  const { orders, users, products } = await collections();
  const [orderSummary = {}] = await orders.aggregate([
    {
      $group: {
        _id: null,
        totalOrders: { $sum: 1 },
        revenueCents: { $sum: "$totalCents" },
        pendingOrders: { $sum: { $cond: [{ $eq: ["$status", "pending"] }, 1, 0] } },
        paidOrders: { $sum: { $cond: [{ $eq: ["$status", "paid"] }, 1, 0] } },
      },
    },
  ]).toArray();
  const [productSummary = {}] = await products.aggregate([
    {
      $group: {
        _id: null,
        activeProducts: { $sum: { $cond: ["$isActive", 1, 0] } },
        inactiveProducts: { $sum: { $cond: ["$isActive", 0, 1] } },
      },
    },
  ]).toArray();
  const [totalCustomers, lowStockProducts, recentOrders] = await Promise.all([
    users.countDocuments({ role: "customer" }),
    products.find({ isActive: true, stockQuantity: { $lte: 5 } })
      .sort({ stockQuantity: 1, name: 1 })
      .limit(10)
      .toArray(),
    orders.aggregate([
      { $sort: { createdAt: -1 } },
      { $limit: 10 },
      {
        $lookup: {
          from: "users",
          localField: "userId",
          foreignField: "_id",
          as: "customer",
        },
      },
      { $unwind: { path: "$customer", preserveNullAndEmptyArrays: true } },
    ]).toArray(),
  ]);

  return {
    summary: {
      totalOrders: orderSummary.totalOrders ?? 0,
      paidOrders: orderSummary.paidOrders ?? 0,
      pendingOrders: orderSummary.pendingOrders ?? 0,
      revenueCents: orderSummary.revenueCents ?? 0,
      totalCustomers,
      activeProducts: productSummary.activeProducts ?? 0,
      inactiveProducts: productSummary.inactiveProducts ?? 0,
    },
    lowStockProducts: lowStockProducts.map((product) => ({
      id: String(product._id),
      name: product.name,
      stockQuantity: product.stockQuantity,
      isActive: product.isActive,
    })),
    recentOrders: recentOrders.map((order) => ({
      id: String(order._id),
      status: order.status,
      paymentStatus: order.paymentStatus,
      totalCents: order.totalCents,
      currency: order.currency,
      customerEmail: order.customer?.email,
      createdAt: order.createdAt,
    })),
  };
}

export async function listCustomers() {
  const { users } = await collections();

  return users.find({ role: "customer" }).sort({ createdAt: -1 }).toArray();
}

export async function listAdminOrders() {
  const { orders } = await collections();

  return orders.aggregate([
    { $sort: { createdAt: -1 } },
    {
      $lookup: {
        from: "users",
        localField: "userId",
        foreignField: "_id",
        as: "customer",
      },
    },
    { $unwind: { path: "$customer", preserveNullAndEmptyArrays: true } },
  ]).toArray();
}

export async function findAdminOrderById(orderId) {
  const { orders } = await collections();
  const [order] = await orders.aggregate([
    { $match: { _id: orderId } },
    {
      $lookup: {
        from: "users",
        localField: "userId",
        foreignField: "_id",
        as: "customer",
      },
    },
    { $unwind: { path: "$customer", preserveNullAndEmptyArrays: true } },
  ]).toArray();

  return order;
}

export async function updateOrderStatus(orderId, status) {
  const { orders } = await collections();

  return orders.findOneAndUpdate(
    { _id: orderId },
    { $set: { status, updatedAt: new Date() } },
    { returnDocument: "after" },
  );
}
