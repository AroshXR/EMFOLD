export const GUEST_CART_STORAGE_KEY = "emfold.guest-cart";
export const GUEST_CART_MERGE_STORAGE_KEY = "emfold.guest-cart-merge";

export function createEmptyCart() {
  return {
    items: [],
    subtotalCents: 0,
    currency: "USD",
    hasCurrencyConflict: false,
  };
}

function normalizeCartItem(item) {
  const productId = String(item?.productId || item?.id || "").trim();
  const stockQuantity = Math.max(Number.parseInt(item?.stockQuantity ?? "0", 10) || 0, 0);
  const requestedQuantity = Math.max(Number.parseInt(item?.quantity ?? "1", 10) || 1, 1);
  const quantity = stockQuantity > 0
    ? Math.min(requestedQuantity, stockQuantity)
    : requestedQuantity;
  const priceCents = Math.max(Number.parseInt(item?.priceCents ?? "0", 10) || 0, 0);

  if (!productId) {
    return null;
  }

  return {
    productId,
    name: String(item?.name || "Product"),
    slug: String(item?.slug || productId),
    priceCents,
    currency: String(item?.currency || "USD").toUpperCase(),
    imageUrl: String(item?.imageUrl || ""),
    stockQuantity,
    quantity,
    lineTotalCents: priceCents * quantity,
  };
}

export function createCart(items = []) {
  const itemsByProductId = new Map();

  for (const item of items.map(normalizeCartItem).filter(Boolean)) {
    const existing = itemsByProductId.get(item.productId);
    const mergedItem = existing
      ? normalizeCartItem({
          ...existing,
          ...item,
          quantity: Math.max(existing.quantity, item.quantity),
        })
      : item;
    itemsByProductId.set(item.productId, mergedItem);
  }

  const normalizedItems = [...itemsByProductId.values()];
  const subtotalCents = normalizedItems.reduce((sum, item) => sum + item.lineTotalCents, 0);
  const currencies = new Set(normalizedItems.map((item) => item.currency));

  return {
    items: normalizedItems,
    subtotalCents,
    currency: normalizedItems[0]?.currency || "USD",
    hasCurrencyConflict: currencies.size > 1,
  };
}

export function readGuestCart() {
  try {
    const stored = window.localStorage.getItem(GUEST_CART_STORAGE_KEY);
    const parsed = stored ? JSON.parse(stored) : null;
    return createCart(Array.isArray(parsed?.items) ? parsed.items : []);
  } catch {
    return createEmptyCart();
  }
}

export function persistGuestCart(cart) {
  const normalizedCart = createCart(cart?.items);

  try {
    window.localStorage.setItem(GUEST_CART_STORAGE_KEY, JSON.stringify(normalizedCart));
  } catch {
    // Keep the in-memory cart usable when storage is unavailable.
  }

  return normalizedCart;
}

export function clearGuestCart() {
  try {
    window.localStorage.removeItem(GUEST_CART_STORAGE_KEY);
  } catch {
    // Ignore storage failures; the signed-in cart remains authoritative.
  }
}

export function readGuestCartMergeClaim() {
  try {
    const stored = window.localStorage.getItem(GUEST_CART_MERGE_STORAGE_KEY);
    const parsed = stored ? JSON.parse(stored) : null;

    if (!parsed?.id || !parsed?.userId) {
      return null;
    }

    return {
      id: String(parsed.id),
      userId: String(parsed.userId),
      cart: createCart(parsed.cart?.items),
    };
  } catch {
    return null;
  }
}

export function persistGuestCartMergeClaim(claim) {
  const normalizedClaim = {
    id: String(claim.id),
    userId: String(claim.userId),
    cart: createCart(claim.cart?.items),
  };

  try {
    window.localStorage.setItem(
      GUEST_CART_MERGE_STORAGE_KEY,
      JSON.stringify(normalizedClaim),
    );
  } catch {
    return null;
  }

  return normalizedClaim;
}

export function clearGuestCartMergeClaim(claimId) {
  try {
    const currentClaim = readGuestCartMergeClaim();

    if (!claimId || currentClaim?.id === claimId) {
      window.localStorage.removeItem(GUEST_CART_MERGE_STORAGE_KEY);
    }
  } catch {
    // Keep the durable claim if storage cannot be updated safely.
  }
}

export function addGuestCartProduct(cart, product, quantity) {
  const productId = String(product.id);
  const currentItems = cart?.items || [];
  const existing = currentItems.find((item) => item.productId === productId);
  const stockQuantity = Math.max(Number(product.stockQuantity) || 0, 0);
  const productCurrency = String(product.currency || "USD").toUpperCase();
  const cartCurrency = currentItems[0]?.currency;

  if (cartCurrency && cartCurrency !== productCurrency) {
    throw new Error(`Your cart can only contain ${cartCurrency} products.`);
  }

  if (stockQuantity < 1) {
    return persistGuestCart(createCart(currentItems));
  }

  const nextQuantity = Math.min(
    (existing?.quantity || 0) + Math.max(Number(quantity) || 1, 1),
    stockQuantity,
  );
  const nextItem = {
    productId,
    name: product.name,
    slug: product.slug,
    priceCents: product.priceCents,
    currency: productCurrency,
    imageUrl: product.imageUrl,
    stockQuantity,
    quantity: nextQuantity,
  };
  const nextItems = existing
    ? currentItems.map((item) => item.productId === productId ? nextItem : item)
    : [...currentItems, nextItem];

  return persistGuestCart(createCart(nextItems));
}

export function updateGuestCartQuantity(cart, productId, quantity) {
  const nextItems = (cart?.items || []).map((item) => (
    item.productId === productId
      ? { ...item, quantity: Math.min(Math.max(Number(quantity) || 1, 1), item.stockQuantity) }
      : item
  ));

  return persistGuestCart(createCart(nextItems));
}

export function removeGuestCartProduct(cart, productId) {
  const nextItems = (cart?.items || []).filter((item) => item.productId !== productId);
  return persistGuestCart(createCart(nextItems));
}
