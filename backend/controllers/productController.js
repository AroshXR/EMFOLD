import { toObjectId } from "../db.js";
import {
  createProductRecord,
  deactivateProduct,
  findProductById,
  findProductByIdOrSlug,
  listActiveProducts,
  listProducts,
  mapProduct,
  updateProductRecord,
} from "../models/productModel.js";
import { removeLocalProductImage, saveProductImageDataUrl } from "../productImages.js";
import { requireFields, sendError, slugify, toPositiveInteger } from "../utils.js";

export async function getProducts(req, res) {
  const limit = Math.min(toPositiveInteger(req.query.limit, 20), 100);
  const offset = Math.max(Number.parseInt(req.query.offset ?? "0", 10) || 0, 0);
  const products = await listActiveProducts({ limit, offset });

  return res.json({ products: products.map(mapProduct) });
}

export async function getProduct(req, res) {
  const product = await findProductByIdOrSlug(String(req.params.idOrSlug));

  if (!product) {
    return sendError(res, 404, "Product not found.");
  }

  return res.json({ product: mapProduct(product) });
}

export async function getAdminProducts(req, res) {
  const includeInactive = req.query.includeInactive === "true";
  const products = await listProducts({ includeInactive });

  return res.json({ products: products.map(mapProduct) });
}

export async function createProduct(req, res) {
  const missing = requireFields(req.body, ["name", "priceCents"]);

  if (missing.length) {
    return sendError(res, 400, "Missing required fields.", missing);
  }

  const name = String(req.body.name).trim();
  const slug = req.body.slug ? slugify(req.body.slug) : slugify(name);
  const description = req.body.description ? String(req.body.description).trim() : null;
  const priceCents = Number.parseInt(req.body.priceCents, 10);
  const currency = req.body.currency ? String(req.body.currency).trim().toUpperCase() : "USD";
  const stockQuantity = Math.max(Number.parseInt(req.body.stockQuantity ?? "0", 10) || 0, 0);
  let uploadedImageUrl = null;
  const imageUrl = req.body.imageUrl ? String(req.body.imageUrl).trim() : null;

  if (!slug) {
    return sendError(res, 400, "Product slug could not be generated.");
  }

  if (!Number.isFinite(priceCents) || priceCents < 0) {
    return sendError(res, 400, "priceCents must be a positive integer or zero.");
  }

  try {
    uploadedImageUrl = await saveProductImageDataUrl(req.body.imageDataUrl);

    const product = await createProductRecord({
      name,
      slug,
      description,
      priceCents,
      currency,
      stockQuantity,
      imageUrl: uploadedImageUrl ?? imageUrl,
    });

    return res.status(201).json({ product: mapProduct(product) });
  } catch (error) {
    await removeLocalProductImage(uploadedImageUrl);

    if (error.code === 11000) {
      return sendError(res, 409, "A product with that slug already exists.");
    }

    throw error;
  }
}

export async function patchProduct(req, res) {
  const productId = toObjectId(req.params.id);

  if (!productId) {
    return sendError(res, 404, "Product not found.");
  }

  const current = await findProductById(productId);

  if (!current) {
    return sendError(res, 404, "Product not found.");
  }

  const name = req.body.name === undefined ? current.name : String(req.body.name).trim();
  const slug = req.body.slug === undefined ? current.slug : slugify(req.body.slug);
  const description = req.body.description === undefined ? current.description : String(req.body.description).trim();
  const currency = req.body.currency === undefined ? current.currency : String(req.body.currency).trim().toUpperCase();
  let imageUrl = req.body.imageUrl === undefined ? current.imageUrl : String(req.body.imageUrl).trim();
  const isActive = req.body.isActive === undefined ? current.isActive : Boolean(req.body.isActive);
  const priceCents = req.body.priceCents === undefined
    ? current.priceCents
    : Number.parseInt(req.body.priceCents, 10);
  const stockQuantity = req.body.stockQuantity === undefined
    ? current.stockQuantity
    : Number.parseInt(req.body.stockQuantity, 10);

  if (!slug) {
    return sendError(res, 400, "Product slug cannot be empty.");
  }

  if (!Number.isFinite(priceCents) || priceCents < 0) {
    return sendError(res, 400, "priceCents must be a positive integer or zero.");
  }

  if (!Number.isFinite(stockQuantity) || stockQuantity < 0) {
    return sendError(res, 400, "stockQuantity must be a positive integer or zero.");
  }

  let uploadedImageUrl = null;

  try {
    uploadedImageUrl = await saveProductImageDataUrl(req.body.imageDataUrl);
    imageUrl = uploadedImageUrl ?? imageUrl;
    const nextImageUrl = imageUrl || null;

    const product = await updateProductRecord(productId, {
      name,
      slug,
      description: description || null,
      priceCents,
      currency,
      stockQuantity,
      imageUrl: nextImageUrl,
      isActive,
    });

    if (current.imageUrl && current.imageUrl !== nextImageUrl) {
      await removeLocalProductImage(current.imageUrl);
    }

    return res.json({ product: mapProduct(product) });
  } catch (error) {
    await removeLocalProductImage(uploadedImageUrl);

    if (error.code === 11000) {
      return sendError(res, 409, "A product with that slug already exists.");
    }

    throw error;
  }
}

export async function deleteProduct(req, res) {
  const productId = toObjectId(req.params.id);

  if (!productId) {
    return sendError(res, 404, "Product not found.");
  }

  const product = await deactivateProduct(productId);

  if (!product) {
    return sendError(res, 404, "Product not found.");
  }

  return res.json({ product: mapProduct(product) });
}
