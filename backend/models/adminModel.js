import { collections } from "../db.js";

export function mapAdminOrder(order, customer) {
  return {
    id: String(order._id),
    status: order.status,
    paymentStatus: order.paymentStatus,
    subtotalCents: order.subtotalCents,
    totalCents: order.totalCents,
    currency: order.currency,
    paymentMethod: order.paymentMethod || "cash_on_delivery",
    shippingAddress: order.shippingAddress,
    customer: {
      email: customer?.email,
      name: customer?.name,
    },
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
  };
}

export async function getDashboardSummary() {
  const { orders, users, products, settings } = await collections();
  const revenueCycle = await settings.findOne({ _id: "revenue-cycle" });
  const revenueResetAt = revenueCycle?.resetAt ?? null;
  const orderSummaries = await orders.aggregate([
    {
      $group: {
        _id: { $ifNull: ["$currency", "USD"] },
        totalOrders: { $sum: 1 },
        revenueCents: { $sum: "$totalCents" },
        pendingOrders: { $sum: { $cond: [{ $eq: ["$status", "pending"] }, 1, 0] } },
        paidOrders: { $sum: { $cond: [{ $eq: ["$status", "paid"] }, 1, 0] } },
      },
    },
    { $sort: { _id: 1 } },
  ]).toArray();
  const orderSummary = orderSummaries.reduce((summary, currencySummary) => ({
    totalOrders: summary.totalOrders + currencySummary.totalOrders,
    paidOrders: summary.paidOrders + currencySummary.paidOrders,
    pendingOrders: summary.pendingOrders + currencySummary.pendingOrders,
  }), { totalOrders: 0, paidOrders: 0, pendingOrders: 0 });
  const revenueMatch = {
    $or: [{ paymentStatus: "paid" }, { status: "paid" }],
    ...(revenueResetAt ? { createdAt: { $gte: revenueResetAt } } : {}),
  };
  const revenueSummaries = await orders.aggregate([
    { $match: revenueMatch },
    {
      $group: {
        _id: { $ifNull: ["$currency", "USD"] },
        revenueCents: { $sum: "$totalCents" },
      },
    },
    { $sort: { _id: 1 } },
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
      revenueCents: revenueSummaries.find((item) => item._id === "USD")?.revenueCents ?? 0,
      revenueByCurrency: revenueSummaries.map((item) => ({
        currency: item._id,
        amountCents: item.revenueCents,
      })),
      revenueResetAt,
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

export async function resetRevenueCycle() {
  const { settings } = await collections();
  const resetAt = new Date();

  await settings.updateOne(
    { _id: "revenue-cycle" },
    { $set: { resetAt, updatedAt: resetAt } },
    { upsert: true },
  );

  return resetAt;
}

export async function getRevenueReport() {
  const { orders, settings } = await collections();
  const revenueCycle = await settings.findOne({ _id: "revenue-cycle" });
  const periodStart = revenueCycle?.resetAt ?? null;
  const match = {
    $or: [{ paymentStatus: "paid" }, { status: "paid" }],
    ...(periodStart ? { createdAt: { $gte: periodStart } } : {}),
  };
  const reportOrders = await orders.aggregate([
    { $match: match },
    { $sort: { createdAt: 1 } },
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
  const totalsByCurrency = [...reportOrders.reduce((totals, order) => {
    const currency = order.currency || "USD";
    totals.set(currency, (totals.get(currency) || 0) + (order.totalCents || 0));
    return totals;
  }, new Map())].map(([currency, amountCents]) => ({ currency, amountCents }));

  return {
    generatedAt: new Date(),
    periodStart,
    totalsByCurrency,
    orders: reportOrders.map((order) => ({
      id: String(order._id),
      createdAt: order.createdAt,
      customerName: order.customer?.name ?? "",
      customerEmail: order.customer?.email ?? "",
      currency: order.currency || "USD",
      totalCents: order.totalCents || 0,
      paymentStatus: order.paymentStatus,
      status: order.status,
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
    {
      $set: {
        status,
        ...(["paid", "delivered"].includes(status) ? { paymentStatus: "paid" } : {}),
        updatedAt: new Date(),
      },
    },
    { returnDocument: "after" },
  );
}
