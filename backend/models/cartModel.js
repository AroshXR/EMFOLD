import { collections } from "../db.js";

function mapCartItem(item, product) {
  return {
    id: String(item._id),
    productId: String(product._id),
    name: product.name,
    slug: product.slug,
    priceCents: product.priceCents,
    currency: product.currency,
    imageUrl: product.imageUrl,
    stockQuantity: product.stockQuantity,
    quantity: item.quantity,
    lineTotalCents: product.priceCents * item.quantity,
  };
}

export async function getCart(userId) {
  const { cartItems, products } = await collections();
  const items = await cartItems.find({ userId }).sort({ createdAt: 1 }).toArray();
  const productIds = items.map((item) => item.productId);
  const productRows = productIds.length
    ? await products.find({ _id: { $in: productIds }, isActive: true }).toArray()
    : [];
  const productById = new Map(productRows.map((product) => [String(product._id), product]));
  const mappedItems = items
    .map((item) => {
      const product = productById.get(String(item.productId));
      return product ? mapCartItem(item, product) : null;
    })
    .filter(Boolean);
  const subtotalCents = mappedItems.reduce((sum, item) => sum + item.lineTotalCents, 0);

  return {
    items: mappedItems,
    subtotalCents,
    currency: mappedItems[0]?.currency ?? "USD",
  };
}

export async function upsertCartItem({ userId, productId, quantity, stockQuantity }) {
  const { cartItems } = await collections();
  const existing = await cartItems.findOne({ userId, productId });
  const nextQuantity = Math.min((existing?.quantity ?? 0) + quantity, stockQuantity);
  const now = new Date();

  return cartItems.updateOne(
    { userId, productId },
    {
      $set: {
        quantity: nextQuantity,
        updatedAt: now,
      },
      $setOnInsert: {
        userId,
        productId,
        createdAt: now,
      },
    },
    { upsert: true },
  );
}

export async function updateCartItemQuantity(userId, productId, quantity) {
  const { cartItems } = await collections();

  return cartItems.updateOne(
    { userId, productId },
    { $set: { quantity, updatedAt: new Date() } },
  );
}

export async function removeCartItem(userId, productId) {
  const { cartItems } = await collections();

  return cartItems.deleteOne({ userId, productId });
}

export async function clearCart(userId) {
  const { cartItems } = await collections();

  return cartItems.deleteMany({ userId });
}
