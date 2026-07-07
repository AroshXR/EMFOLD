import { toObjectId } from "../db.js";
import {
  clearCart as clearUserCart,
  getCart,
  removeCartItem,
  updateCartItemQuantity,
  upsertCartItem,
} from "../models/cartModel.js";
import { findProductById } from "../models/productModel.js";
import { sendError, toPositiveInteger } from "../utils.js";

export async function getUserCart(req, res) {
  return res.json({ cart: await getCart(req.user._id) });
}

export async function addCartItem(req, res) {
  const productId = toObjectId(req.body.productId);

  if (!productId) {
    return sendError(res, 400, "productId is required.");
  }

  const quantity = toPositiveInteger(req.body.quantity, 1);
  const product = await findProductById(productId, { activeOnly: true });

  if (!product) {
    return sendError(res, 404, "Product not found.");
  }

  if (quantity > product.stockQuantity) {
    return sendError(res, 400, "Requested quantity is above available stock.");
  }

  await upsertCartItem({
    userId: req.user._id,
    productId,
    quantity,
    stockQuantity: product.stockQuantity,
  });

  return res.status(201).json({ cart: await getCart(req.user._id) });
}

export async function patchCartItem(req, res) {
  const quantity = toPositiveInteger(req.body.quantity, 1);
  const productId = toObjectId(req.params.productId);

  if (!productId) {
    return sendError(res, 404, "Product not found.");
  }

  const product = await findProductById(productId, { activeOnly: true });

  if (!product) {
    return sendError(res, 404, "Product not found.");
  }

  if (quantity > product.stockQuantity) {
    return sendError(res, 400, "Requested quantity is above available stock.");
  }

  const result = await updateCartItemQuantity(req.user._id, productId, quantity);

  if (!result.matchedCount) {
    return sendError(res, 404, "Cart item not found.");
  }

  return res.json({ cart: await getCart(req.user._id) });
}

export async function deleteCartItem(req, res) {
  const productId = toObjectId(req.params.productId);

  if (productId) {
    await removeCartItem(req.user._id, productId);
  }

  return res.json({ cart: await getCart(req.user._id) });
}

export async function clearCart(req, res) {
  await clearUserCart(req.user._id);

  return res.json({ cart: await getCart(req.user._id) });
}
