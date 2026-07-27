import { createHash } from "node:crypto";
import { collections } from "../db.js";

function mapCartItem(item, product) {
  return {
    id: String(item._id),
    productId: String(product._id),
    name: product.name,
    slug: product.slug,
    priceCents: product.priceCents,
    currency: String(product.currency || "USD").trim().toUpperCase(),
    imageUrl: product.imageUrl,
    imageUrls: Array.isArray(product.imageUrls) ? product.imageUrls : product.imageUrl ? [product.imageUrl] : [],
    stockQuantity: product.stockQuantity,
    quantity: item.quantity,
    lineTotalCents: product.priceCents * item.quantity,
  };
}

export async function getCart(userId, { session } = {}) {
  const { cartItems, products } = await collections();
  const items = await cartItems.find({ userId }, { session }).sort({ createdAt: 1 }).toArray();
  const productIds = items.map((item) => item.productId);
  const productRows = productIds.length
    ? await products.find(
        { _id: { $in: productIds }, isActive: true },
        { session },
      ).toArray()
    : [];
  const productById = new Map(productRows.map((product) => [String(product._id), product]));
  const mappedItems = items
    .map((item) => {
      const product = productById.get(String(item.productId));
      return product ? mapCartItem(item, product) : null;
    })
    .filter(Boolean);
  const subtotalCents = mappedItems.reduce((sum, item) => sum + item.lineTotalCents, 0);
  const currencies = new Set(mappedItems.map((item) => item.currency));
  const fingerprint = createHash("sha256")
    .update(JSON.stringify(
      [...mappedItems]
        .sort((left, right) => left.productId.localeCompare(right.productId))
        .map((item) => ({
          productId: item.productId,
          name: item.name,
          priceCents: item.priceCents,
          currency: item.currency,
          quantity: item.quantity,
        })),
    ))
    .digest("hex");

  return {
    items: mappedItems,
    subtotalCents,
    currency: mappedItems[0]?.currency ?? "USD",
    hasCurrencyConflict: currencies.size > 1,
    fingerprint,
  };
}

export async function lockCartForMutation(userId, { session } = {}) {
  const { users } = await collections();

  return users.updateOne(
    { _id: userId },
    { $inc: { cartVersion: 1 }, $set: { cartUpdatedAt: new Date() } },
    { session },
  );
}

export async function upsertCartItem({
  userId,
  productId,
  quantity,
  stockQuantity,
  session,
}) {
  const { cartItems } = await collections();
  const now = new Date();

  return cartItems.updateOne(
    { userId, productId },
    [
      {
        $set: {
          userId: { $ifNull: ["$userId", userId] },
          productId: { $ifNull: ["$productId", productId] },
          quantity: {
            $min: [
              { $add: [{ $ifNull: ["$quantity", 0] }, quantity] },
              stockQuantity,
            ],
          },
          createdAt: { $ifNull: ["$createdAt", now] },
          updatedAt: now,
        },
      },
    ],
    { upsert: true, session },
  );
}

export async function mergeCartItemQuantity({
  userId,
  productId,
  quantity,
  stockQuantity,
  session,
}) {
  const { cartItems } = await collections();
  const now = new Date();
  const update = {
    $max: {
      quantity: Math.min(quantity, stockQuantity),
    },
    $set: {
      updatedAt: now,
    },
    $setOnInsert: {
      userId,
      productId,
      createdAt: now,
    },
  };

  try {
    return await cartItems.updateOne(
      { userId, productId },
      update,
      { upsert: true, session },
    );
  } catch (error) {
    if (error.code !== 11000) {
      throw error;
    }

    return cartItems.updateOne(
      { userId, productId },
      update,
      { session },
    );
  }
}

export async function updateCartItemQuantity(userId, productId, quantity, { session } = {}) {
  const { cartItems } = await collections();

  return cartItems.updateOne(
    { userId, productId },
    { $set: { quantity, updatedAt: new Date() } },
    { session },
  );
}

export async function removeCartItem(userId, productId, { session } = {}) {
  const { cartItems } = await collections();

  return cartItems.deleteOne({ userId, productId }, { session });
}

export async function clearCart(userId, { session } = {}) {
  const { cartItems } = await collections();

  return cartItems.deleteMany({ userId }, { session });
}
