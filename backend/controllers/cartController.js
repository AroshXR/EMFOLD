import { toObjectId, withDatabaseTransaction } from "../db.js";
import {
  clearCart as clearUserCart,
  getCart,
  lockCartForMutation,
  mergeCartItemQuantity,
  removeCartItem,
  updateCartItemQuantity,
  upsertCartItem,
} from "../models/cartModel.js";
import { findProductById } from "../models/productModel.js";
import { normalizeCurrency, sendError, toPositiveInteger } from "../utils.js";

function cartError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function withCartMutation(userId, operation) {
  return withDatabaseTransaction(async (session) => {
    const lock = await lockCartForMutation(userId, { session });

    if (!lock.matchedCount) {
      throw cartError(401, "User account no longer exists.");
    }

    return operation(session);
  });
}

export async function getUserCart(req, res) {
  return res.json({ cart: await getCart(req.user._id) });
}

export async function addCartItem(req, res) {
  const productId = toObjectId(req.body?.productId);

  if (!productId) {
    return sendError(res, 400, "productId is required.");
  }

  const quantity = toPositiveInteger(req.body?.quantity, 1);
  const cart = await withCartMutation(req.user._id, async (session) => {
    const product = await findProductById(productId, { activeOnly: true, session });

    if (!product) {
      throw cartError(404, "Product not found.");
    }

    if (quantity > product.stockQuantity) {
      throw cartError(400, "Requested quantity is above available stock.");
    }

    const currentCart = await getCart(req.user._id, { session });
    const productCurrency = normalizeCurrency(product.currency);

    if (!productCurrency) {
      throw cartError(400, "This product does not have a valid currency.");
    }

    if (currentCart.hasCurrencyConflict || (
      currentCart.items.length > 0 && currentCart.currency !== productCurrency
    )) {
      throw cartError(400, `Your cart can only contain ${currentCart.currency} products.`);
    }

    await upsertCartItem({
      userId: req.user._id,
      productId,
      quantity,
      stockQuantity: product.stockQuantity,
      session,
    });

    return getCart(req.user._id, { session });
  });

  return res.status(201).json({ cart });
}

export async function mergeCartItems(req, res) {
  const requestedItems = Array.isArray(req.body?.items) ? req.body.items : [];
  const items = requestedItems.slice(0, 100);
  const overflowProductIds = requestedItems
    .slice(100)
    .map((item) => String(item?.productId || ""));
  const result = await withCartMutation(req.user._id, async (session) => {
    const rejectedProductIds = [...overflowProductIds];
    const mergedProductIds = new Set();
    const currentCart = await getCart(req.user._id, { session });
    let cartCurrency = currentCart.hasCurrencyConflict
      ? null
      : currentCart.items[0]?.currency || null;

    for (const item of items) {
      const rawProductId = String(item?.productId || "");
      const productId = toObjectId(rawProductId);
      const quantity = Number(item?.quantity);

      if (!productId || !Number.isInteger(quantity) || quantity < 1) {
        rejectedProductIds.push(rawProductId);
        continue;
      }

      if (mergedProductIds.has(rawProductId)) {
        continue;
      }

      const product = await findProductById(productId, { activeOnly: true, session });
      const productCurrency = normalizeCurrency(product?.currency);

      if (
        !product
        || !productCurrency
        || product.stockQuantity < 1
        || currentCart.hasCurrencyConflict
        || (cartCurrency && productCurrency !== cartCurrency)
      ) {
        rejectedProductIds.push(rawProductId);
        continue;
      }

      await mergeCartItemQuantity({
        userId: req.user._id,
        productId,
        quantity,
        stockQuantity: product.stockQuantity,
        session,
      });
      cartCurrency = productCurrency;
      mergedProductIds.add(rawProductId);
    }

    return {
      cart: await getCart(req.user._id, { session }),
      rejectedProductIds,
    };
  });

  return res.json({
    cart: result.cart,
    rejectedProductIds: result.rejectedProductIds,
  });
}

export async function patchCartItem(req, res) {
  const quantity = toPositiveInteger(req.body?.quantity, 1);
  const productId = toObjectId(req.params.productId);

  if (!productId) {
    return sendError(res, 404, "Product not found.");
  }

  const cart = await withCartMutation(req.user._id, async (session) => {
    const product = await findProductById(productId, { activeOnly: true, session });

    if (!product) {
      throw cartError(404, "Product not found.");
    }

    if (quantity > product.stockQuantity) {
      throw cartError(400, "Requested quantity is above available stock.");
    }

    const result = await updateCartItemQuantity(
      req.user._id,
      productId,
      quantity,
      { session },
    );

    if (!result.matchedCount) {
      throw cartError(404, "Cart item not found.");
    }

    return getCart(req.user._id, { session });
  });

  return res.json({ cart });
}

export async function deleteCartItem(req, res) {
  const productId = toObjectId(req.params.productId);

  if (!productId) {
    return res.json({ cart: await getCart(req.user._id) });
  }

  const cart = await withCartMutation(req.user._id, async (session) => {
    await removeCartItem(req.user._id, productId, { session });
    return getCart(req.user._id, { session });
  });

  return res.json({ cart });
}

export async function clearCart(req, res) {
  const cart = await withCartMutation(req.user._id, async (session) => {
    await clearUserCart(req.user._id, { session });
    return getCart(req.user._id, { session });
  });

  return res.json({ cart });
}
