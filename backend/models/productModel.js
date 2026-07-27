import { collections, toObjectId } from "../db.js";

export function mapProduct(product) {
  return {
    id: String(product._id),
    name: product.name,
    slug: product.slug,
    description: product.description,
    priceCents: product.priceCents,
    currency: product.currency,
    stockQuantity: product.stockQuantity,
    imageUrl: product.imageUrl,
    imageUrls: Array.isArray(product.imageUrls)
      ? product.imageUrls
      : product.imageUrl
        ? [product.imageUrl]
        : [],
    isActive: product.isActive,
    isDeleted: Boolean(product.isDeleted),
    createdAt: product.createdAt,
    updatedAt: product.updatedAt,
  };
}

export async function listActiveProducts({ limit, offset }) {
  const { products } = await collections();

  return products
    .find({ isActive: true })
    .sort({ createdAt: -1 })
    .skip(offset)
    .limit(limit)
    .toArray();
}

export async function findProductByIdOrSlug(idOrSlug, { activeOnly = true } = {}) {
  const { products } = await collections();
  const objectId = toObjectId(idOrSlug);
  const query = objectId
    ? { $or: [{ _id: objectId }, { slug: idOrSlug }] }
    : { slug: idOrSlug };

  if (activeOnly) {
    query.isActive = true;
  }

  return products.findOne(query);
}

export async function findProductById(productId, { activeOnly = false, session } = {}) {
  const { products } = await collections();
  const query = { _id: productId };

  if (activeOnly) {
    query.isActive = true;
  }

  return products.findOne(query, { session });
}

export async function listProducts({ includeInactive = false } = {}) {
  const { products } = await collections();
  const query = includeInactive ? {} : { isActive: true };

  return products.find(query).sort({ createdAt: -1 }).toArray();
}

export async function createProductRecord(product) {
  const { products } = await collections();
  const now = new Date();
  const result = await products.insertOne({
    ...product,
    isActive: true,
    isDeleted: false,
    createdAt: now,
    updatedAt: now,
  });

  return products.findOne({ _id: result.insertedId });
}

export async function updateProductRecord(productId, product) {
  const { products } = await collections();

  return products.findOneAndUpdate(
    { _id: productId },
    {
      $set: {
        ...product,
        updatedAt: new Date(),
      },
    },
    { returnDocument: "after" },
  );
}

export async function deactivateProduct(productId) {
  const { products } = await collections();

  return products.findOneAndUpdate(
    { _id: productId },
    { $set: { isActive: false, isDeleted: true, deletedAt: new Date(), updatedAt: new Date() } },
    { returnDocument: "after" },
  );
}
