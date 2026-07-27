import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { motion } from "framer-motion";
import {
  isSupabaseStorageConfigured,
  uploadProductImage,
} from "./supabaseStorage.js";
import {
  addGuestCartProduct,
  clearGuestCart,
  clearGuestCartMergeClaim,
  createCart,
  createEmptyCart,
  GUEST_CART_STORAGE_KEY,
  persistGuestCart,
  persistGuestCartMergeClaim,
  readGuestCart,
  readGuestCartMergeClaim,
  removeGuestCartProduct,
  updateGuestCartQuantity,
} from "./cartStorage.js";
import "../styles.css";
import logoUrl from "../assets/emfold-logo-handwritten.png";
import walletHeroUrl from "../assets/emfold-wallet-hero-new.jpeg";
import walletSpotlightUrl from "../assets/emfold-wallet-spotlight.jpeg";
import walletCraftUrl from "../assets/emfold-wallet-craft.jpeg";
import walletSlimUrl from "../assets/emfold-wallet-slim.jpeg";
import walletCrocodileUrl from "../assets/emfold-wallet-crocodile.jpeg";

const fadeUp = {
  hidden: { opacity: 0, y: 28 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.75, ease: [0.22, 1, 0.36, 1] },
  },
};

const stagger = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.12,
    },
  },
};

const tickerItems = [
  "HANDCRAFTED IN SRI LANKA",
  "FULL-GRAIN COW LEATHER",
  "CROCODILE-EMBOSSED FINISH",
  "SLIM EVERYDAY CARRY",
  "CASH ON DELIVERY AVAILABLE",
];

const launchStats = [
  ["01", "Full-grain cow leather"],
  ["02", "Slim profile"],
  ["03", "Hand-stitched"],
  ["04", "Crocodile embossed"],
];

const spotlightTiles = [
  {
    tag: "ARTISAN",
    title: "Made by hand",
    body: "Each piece is individually cut, shaped, stitched, and edge-finished with close attention to the details that machines overlook.",
  },
  {
    tag: "FUNCTION",
    title: "Organized by habit",
    body: "The interior is arranged around the cards, notes, and essentials you reach for most, keeping daily use simple and natural.",
  },
  {
    tag: "CHARACTER",
    title: "Better with time",
    body: "Daily handling develops a personal patina, softening the surface and making every wallet increasingly individual.",
  },
  {
    tag: "LOCAL",
    title: "Ordered with confidence",
    body: "Choose your wallet online and pay in cash when it reaches your door through our Sri Lankan delivery service.",
  },
];

const craftFeatures = [
  ["01", "Full-grain cow leather", "Selected for tight grain, slow patina, and a firm fold that keeps a crisp silhouette."],
  ["02", "Slim", "A refined profile keeps cards and cash close without adding unnecessary bulk to your pocket."],
  ["03", "Crocodile embossed", "A richly pressed crocodile pattern gives the leather depth, distinction, and a tactile finish that grows more expressive with use."],
];

const productSwatches = ["obsidian", "nickel", "verdant"];

const footerColumns = [
  {
    title: "Emfold",
    links: [
      ["Genesis Fold", "#spotlight"],
      ["Craft", "#craft"],
      ["First collection", "#collection"],
    ],
  },
  {
    title: "Owner care",
    links: [
      ["Contact us", "#contact"],
      ["Material care", "#craft"],
      ["Edition updates", "#collection"],
    ],
  },
  {
    title: "Company",
    links: [
      ["Retail enquiries", "mailto:contact.emfold@gmail.com"],
      ["Press requests", "mailto:contact.emfold@gmail.com"],
      ["Partnerships", "mailto:contact.emfold@gmail.com"],
      ["Contact", "mailto:contact.emfold@gmail.com"],
    ],
  },
];

const API_BASE_URL = (import.meta.env.VITE_API_URL || "/api").replace(/\/$/, "");
const AUTH_STORAGE_KEY = "emfold.auth";
const CHECKOUT_STORAGE_KEY = "emfold.checkout-key";

function resolveProductImageUrl(imageUrl) {
  const normalizedImageUrl = String(imageUrl ?? "").trim();

  if (!normalizedImageUrl) {
    return "";
  }

  if (/^(?:https?:|data:|blob:)/i.test(normalizedImageUrl)) {
    return normalizedImageUrl;
  }

  if (normalizedImageUrl.startsWith("/uploads/")) {
    try {
      const apiUrl = new URL(API_BASE_URL, window.location.origin);
      return `${apiUrl.origin}${normalizedImageUrl}`;
    } catch {
      return normalizedImageUrl;
    }
  }

  return normalizedImageUrl;
}

function readProductKeyFromLocation() {
  return new URLSearchParams(window.location.search).get("product");
}

function readCartViewFromLocation() {
  return new URLSearchParams(window.location.search).get("view") === "cart";
}

function readOrdersViewFromLocation() {
  return new URLSearchParams(window.location.search).get("view") === "orders";
}

function buildProductHref(productKey) {
  const url = new URL(window.location.href);
  url.searchParams.delete("view");
  url.searchParams.set("product", productKey);
  url.hash = "";
  return `${url.pathname}${url.search}`;
}

function buildCartHref() {
  const url = new URL(window.location.href);
  url.searchParams.delete("product");
  url.searchParams.set("view", "cart");
  url.hash = "";
  return `${url.pathname}${url.search}`;
}

function buildOrdersHref() {
  const url = new URL(window.location.href);
  url.searchParams.delete("product");
  url.searchParams.set("view", "orders");
  url.hash = "";
  return `${url.pathname}${url.search}`;
}

function buildStorefrontHref(hash = "#top") {
  const url = new URL(window.location.href);
  url.searchParams.delete("product");
  url.searchParams.delete("view");
  url.hash = hash;
  return `${url.pathname}${url.search}${url.hash}`;
}

function readStoredSession() {
  try {
    const stored = window.localStorage.getItem(AUTH_STORAGE_KEY);
    const session = stored ? JSON.parse(stored) : null;

    if (!session?.token || !session?.user) {
      return null;
    }

    return session;
  } catch {
    return null;
  }
}

function persistSession(session) {
  try {
    window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session));
  } catch {
    // Storage can fail in restricted browser modes; auth still works for the current render.
  }
}

function clearStoredSession() {
  try {
    window.localStorage.removeItem(AUTH_STORAGE_KEY);
  } catch {
    // Ignore storage failures so sign-out can still clear React state.
  }
}

function readStoredCheckout(userId) {
  if (!userId) {
    return null;
  }

  try {
    const stored = window.sessionStorage.getItem(`${CHECKOUT_STORAGE_KEY}.${userId}`);
    const checkout = stored ? JSON.parse(stored) : null;

    if (
      checkout?.userId === userId
      && /^[A-Za-z0-9_-]{8,100}$/.test(checkout?.key || "")
      && /^[a-f0-9]{64}$/.test(checkout?.fingerprint || "")
    ) {
      return {
        key: checkout.key,
        fingerprint: checkout.fingerprint,
      };
    }
  } catch {
    // A fresh key will be created if session storage is unavailable.
  }

  return null;
}

function createCheckoutKey() {
  const uniquePart = window.crypto?.randomUUID?.()
    || `${Date.now().toString(36)}_${Math.random().toString(36).slice(2)}`;

  return `checkout_${uniquePart}`;
}

function persistCheckout(userId, checkout) {
  if (!userId) {
    return;
  }

  try {
    window.sessionStorage.setItem(
      `${CHECKOUT_STORAGE_KEY}.${userId}`,
      JSON.stringify({ userId, ...checkout }),
    );
  } catch {
    // The in-memory key still protects retries in the current render.
  }
}

function clearStoredCheckoutKey(userId) {
  if (!userId) {
    return;
  }

  try {
    window.sessionStorage.removeItem(`${CHECKOUT_STORAGE_KEY}.${userId}`);
  } catch {
    // Ignore storage failures after a completed or intentionally changed checkout.
  }
}

function withGuestCartMergeLock(operation) {
  if (window.navigator?.locks?.request) {
    return window.navigator.locks.request(GUEST_CART_STORAGE_KEY, operation);
  }

  return Promise.reject(new Error(
    "This browser cannot safely synchronize a guest cart between tabs.",
  ));
}

function acquireGuestCartMergeClaim(userId) {
  if (!window.navigator?.locks?.request) {
    const hasPendingClaim = Boolean(readGuestCartMergeClaim());
    const hasGuestItems = readGuestCart().items.length > 0;

    if (!hasPendingClaim && !hasGuestItems) {
      return Promise.resolve(null);
    }
  }

  return withGuestCartMergeLock(() => {
    const existingClaim = readGuestCartMergeClaim();

    if (existingClaim) {
      return existingClaim.userId === String(userId) ? existingClaim : null;
    }

    const guestCart = readGuestCart();

    if (!guestCart.items.length) {
      return null;
    }

    const claim = persistGuestCartMergeClaim({
      id: window.crypto?.randomUUID?.()
        || `claim_${Date.now().toString(36)}_${Math.random().toString(36).slice(2)}`,
      userId,
      cart: guestCart,
    });

    if (!claim) {
      throw new Error("Could not safely move the guest cart. Please try again.");
    }

    const claimedQuantities = new Map(
      claim.cart.items.map((item) => [item.productId, item.quantity]),
    );
    const unclaimedCart = createCart(readGuestCart().items.filter((item) => (
      claimedQuantities.get(item.productId) !== item.quantity
    )));

    if (unclaimedCart.items.length > 0) {
      persistGuestCart(unclaimedCart);
    } else {
      clearGuestCart();
    }

    return claim;
  });
}

async function apiRequest(path, { method = "GET", body, token } = {}) {
  const headers = {
    Accept: "application/json",
  };

  if (body) {
    headers["Content-Type"] = "application/json";
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response;

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error("Cannot reach the API server. Start it with npm run api:dev.");
  }

  const contentType = response.headers.get("content-type") || "";
  const payload = contentType.includes("application/json") ? await response.json() : null;

  if (!response.ok) {
    const fallback = response.status >= 500 && !payload
      ? "Cannot reach the API server. Start it with npm run api:dev."
      : "Request failed. Please try again.";
    const requestError = new Error(payload?.error?.message || fallback);
    requestError.status = response.status;
    throw requestError;
  }

  return payload;
}

function formatPrice(priceCents, currency = "USD") {
  try {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency,
    }).format((priceCents ?? 0) / 100);
  } catch {
    return `${currency} ${((priceCents ?? 0) / 100).toFixed(2)}`;
  }
}

function priceToCents(value) {
  const normalized = String(value).replace(/[$,\s]/g, "");
  const amount = Number.parseFloat(normalized);

  if (!Number.isFinite(amount) || amount < 0) {
    return null;
  }

  return Math.round(amount * 100);
}

function centsToInputValue(priceCents) {
  return ((priceCents ?? 0) / 100).toFixed(2);
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener("load", () => resolve(reader.result));
    reader.addEventListener("error", () => reject(new Error("Could not read the selected image.")));
    reader.readAsDataURL(file);
  });
}

async function getProductImagePayload(form) {
  const enteredImageUrl = form.imageUrl.trim() || undefined;
  const existingImageUrls = enteredImageUrl && enteredImageUrl !== form.imageUrls?.[0]
    ? [enteredImageUrl]
    : form.imageUrls?.length
      ? form.imageUrls
      : enteredImageUrl
        ? [enteredImageUrl]
        : [];

  if (!form.imageFiles.length) {
    return {
      imageUrl: existingImageUrls[0],
      imageUrls: existingImageUrls,
      imageDataUrls: undefined,
      usedLocalImageFallback: false,
    };
  }

  if (!isSupabaseStorageConfigured()) {
    return {
      imageUrl: existingImageUrls[0],
      imageUrls: existingImageUrls,
      imageDataUrls: form.imageDataUrls,
      usedLocalImageFallback: false,
    };
  }

  try {
    const uploadedImageUrls = await Promise.all(form.imageFiles.map(uploadProductImage));
    const imageUrls = [...existingImageUrls, ...uploadedImageUrls].slice(0, 6);
    return {
      imageUrl: imageUrls[0],
      imageUrls,
      imageDataUrls: undefined,
      usedLocalImageFallback: false,
    };
  } catch (storageError) {
    console.warn("Supabase image upload failed; using local backend storage.", storageError);

    if (!form.imageDataUrls.length) {
      throw storageError;
    }

    return {
      imageUrl: existingImageUrls[0],
      imageUrls: existingImageUrls,
      imageDataUrls: form.imageDataUrls,
      usedLocalImageFallback: true,
    };
  }
}

function formatDate(value) {
  if (!value) {
    return "Not recorded";
  }

  try {
    return new Intl.DateTimeFormat(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(value));
  } catch {
    return "Not recorded";
  }
}

function descriptionPlainText(description) {
  return String(description || "")
    .replace(/^#{1,3}\s+/gm, "")
    .replace(/^\s*(?:[-*]|\d+\.)\s+/gm, "")
    .replace(/\*\*(.*?)\*\*/g, "$1")
    .replace(/\*(.*?)\*/g, "$1")
    .replace(/\n+/g, " ")
    .trim();
}

function renderInlineDescription(text, keyPrefix) {
  const parts = String(text).split(/(\*\*.*?\*\*|\*.*?\*)/g).filter(Boolean);

  return parts.map((part, index) => {
    const key = `${keyPrefix}-${index}`;
    if (part.startsWith("**") && part.endsWith("**")) {
      return <strong key={key}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith("*") && part.endsWith("*")) {
      return <em key={key}>{part.slice(1, -1)}</em>;
    }
    return <React.Fragment key={key}>{part}</React.Fragment>;
  });
}

function FormattedDescription({ description }) {
  const lines = String(description || "").split(/\r?\n/);
  const blocks = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index].trim();
    if (!line) {
      index += 1;
      continue;
    }

    const heading = line.match(/^(#{1,3})\s+(.+)$/);
    if (heading) {
      const HeadingTag = `h${Math.min(heading[1].length + 2, 4)}`;
      blocks.push(
        <HeadingTag key={`heading-${index}`}>
          {renderInlineDescription(heading[2], `heading-${index}`)}
        </HeadingTag>,
      );
      index += 1;
      continue;
    }

    const isBullet = /^[-*]\s+/.test(line);
    const isNumbered = /^\d+\.\s+/.test(line);
    if (isBullet || isNumbered) {
      const items = [];
      while (index < lines.length) {
        const nextLine = lines[index].trim();
        const matcher = isBullet ? /^[-*]\s+(.+)$/ : /^\d+\.\s+(.+)$/;
        const item = nextLine.match(matcher);
        if (!item) break;
        items.push(
          <li key={`item-${index}`}>
            {renderInlineDescription(item[1], `item-${index}`)}
          </li>,
        );
        index += 1;
      }
      const ListTag = isBullet ? "ul" : "ol";
      blocks.push(<ListTag key={`list-${index}`}>{items}</ListTag>);
      continue;
    }

    blocks.push(
      <p key={`paragraph-${index}`}>
        {renderInlineDescription(line, `paragraph-${index}`)}
      </p>,
    );
    index += 1;
  }

  return blocks;
}

function productSwatchClass(product, index) {
  if (product.imageUrl || product.imageUrls?.length) {
    return "has-image";
  }

  const key = `${product.slug || product.name || ""}`.length + index;
  return productSwatches[key % productSwatches.length];
}

function Reveal({ children, className = "", ...props }) {
  return (
    <motion.div
      className={className}
      variants={fadeUp}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.22 }}
      {...props}
    >
      {children}
    </motion.div>
  );
}

function Header({ user, onOpenAuth, onLogout, onOpenOrders, storefrontSubpageOpen = false }) {
  const storefrontHref = (hash) => storefrontSubpageOpen ? buildStorefrontHref(hash) : hash;

  return (
    <motion.header
      className="site-header"
      aria-label="Main navigation"
      initial={{ opacity: 0, y: -18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.7, ease: "easeOut" }}
    >
      <a className="brand" href={storefrontHref("#top")} aria-label="Emfold home">
        <img src={logoUrl} alt="Emfold" />
      </a>
      <nav className="nav-links" aria-label="Primary">
        <a href={storefrontHref("#spotlight")}>Spotlight</a>
        <a href={storefrontHref("#craft")}>Craft</a>
        <a href={storefrontHref("#collection")}>Collection</a>
        <a href={storefrontHref("#contact")}>Contact</a>
      </nav>
      <div className="header-actions">
        {user ? (
          <>
            {user.role === "admin" && (
              <a className="header-link-button" href="#admin-products">Admin</a>
            )}
            {user.role === "customer" && (
              <button className="header-link-button" type="button" onClick={onOpenOrders}>My orders</button>
            )}
            <span className="header-user" title={user.email}>{user.name || user.email}</span>
            <button id="account-action-button" className="header-cta header-button" type="button" onClick={onLogout}>Sign out</button>
          </>
        ) : (
          <>
            <button id="login-button" className="header-link-button" type="button" onClick={() => onOpenAuth("login")}>Login</button>
            <button className="header-cta header-button" type="button" onClick={() => onOpenAuth("register")}>Register</button>
          </>
        )}
      </div>
    </motion.header>
  );
}

function FloatingCartButton({ cart, onOpenCart }) {
  const itemCount = (cart?.items || []).reduce((sum, item) => sum + item.quantity, 0);

  function handleClick(event) {
    if (
      event.button !== 0
      || event.metaKey
      || event.ctrlKey
      || event.shiftKey
      || event.altKey
    ) {
      return;
    }

    event.preventDefault();
    onOpenCart();
  }

  return (
    <a
      className="cart-fab"
      id="floating-cart-button"
      href={buildCartHref()}
      aria-label={`View cart, ${itemCount} ${itemCount === 1 ? "item" : "items"}`}
      onClick={handleClick}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path d="M3 4h2l2.1 10.1a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.6L20 7H6" />
        <circle cx="10" cy="20" r="1" />
        <circle cx="17" cy="20" r="1" />
      </svg>
      <span>Cart</span>
      <strong>{itemCount}</strong>
    </a>
  );
}

function PasswordVisibilityIcon({ isVisible }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" focusable="false">
      <path d="M2.4 12s3.5-6 9.6-6 9.6 6 9.6 6-3.5 6-9.6 6-9.6-6-9.6-6Z" />
      <circle cx="12" cy="12" r="3" />
      {!isVisible && <path className="password-eye-slash" d="M4 4l16 16" />}
    </svg>
  );
}

function AuthDialog({ mode, onClose, onModeChange, onSuccess }) {
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const overlayRef = useRef(null);
  const dialogRef = useRef(null);
  const isRegister = mode === "register";
  const title = isRegister ? "Create your EMFOLD account." : "Login to EMFOLD.";

  useEffect(() => {
    setForm({ name: "", email: "", password: "" });
    setError("");
    setIsPasswordVisible(false);
  }, [mode]);

  useEffect(() => {
    const previouslyFocused = document.activeElement;
    const overlay = overlayRef.current;
    const backgroundElements = overlay?.parentElement
      ? [...overlay.parentElement.children].filter((element) => element !== overlay)
      : [];
    const backgroundState = backgroundElements.map((element) => ({
      element,
      inert: element.inert,
      ariaHidden: element.getAttribute("aria-hidden"),
    }));

    backgroundElements.forEach((element) => {
      element.inert = true;
      element.setAttribute("aria-hidden", "true");
    });

    window.requestAnimationFrame(() => {
      dialogRef.current?.querySelector('input[name="email"]')?.focus();
    });

    function handleDialogKeyDown(event) {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }

      if (event.key !== "Tab") {
        return;
      }

      const focusableElements = [...(dialogRef.current?.querySelectorAll(
        'button:not([disabled]), input:not([disabled]), [href], [tabindex]:not([tabindex="-1"])',
      ) || [])];

      if (!focusableElements.length) {
        event.preventDefault();
        return;
      }

      const firstElement = focusableElements[0];
      const lastElement = focusableElements[focusableElements.length - 1];

      if (event.shiftKey && document.activeElement === firstElement) {
        event.preventDefault();
        lastElement.focus();
      } else if (!event.shiftKey && document.activeElement === lastElement) {
        event.preventDefault();
        firstElement.focus();
      }
    }

    document.addEventListener("keydown", handleDialogKeyDown);

    return () => {
      document.removeEventListener("keydown", handleDialogKeyDown);
      backgroundState.forEach(({ element, inert, ariaHidden }) => {
        element.inert = inert;

        if (ariaHidden === null) {
          element.removeAttribute("aria-hidden");
        } else {
          element.setAttribute("aria-hidden", ariaHidden);
        }
      });
      const focusTarget = previouslyFocused?.isConnected
        ? previouslyFocused
        : document.getElementById("account-action-button")
          || document.getElementById("floating-cart-button")
          || document.querySelector(".site-header a, main h1, main h2");
      focusTarget?.focus?.({ preventScroll: true });
    };
  }, []);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    const payload = isRegister
      ? {
          name: form.name.trim() || undefined,
          email: form.email.trim(),
          password: form.password,
        }
      : {
          email: form.email.trim(),
          password: form.password,
        };

    try {
      const session = await apiRequest(`/auth/${isRegister ? "register" : "login"}`, {
        method: "POST",
        body: payload,
      });
      onSuccess(
        session,
        isRegister ? "Account created. You are signed in." : "Welcome back.",
      );
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div ref={overlayRef} className="auth-dialog-overlay" role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget) {
        onClose();
      }
    }}>
      <motion.section
        ref={dialogRef}
        className="auth-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-dialog-title"
        initial={{ opacity: 0, y: 18, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.22, ease: "easeOut" }}
      >
        <div className="auth-dialog-top">
          <div>
            <p className="eyebrow">Owner access</p>
            <h2 id="auth-dialog-title">{title}</h2>
          </div>
          <button className="auth-close" type="button" aria-label="Close auth dialog" onClick={onClose}>x</button>
        </div>

        <div className="auth-tabs" role="tablist" aria-label="Authentication mode">
          <button
            className={mode === "login" ? "is-active" : ""}
            type="button"
            role="tab"
            aria-selected={mode === "login"}
            onClick={() => onModeChange("login")}
          >
            Login
          </button>
          <button
            className={mode === "register" ? "is-active" : ""}
            type="button"
            role="tab"
            aria-selected={mode === "register"}
            onClick={() => onModeChange("register")}
          >
            Register
          </button>
        </div>

        <form className="auth-form" onSubmit={handleSubmit}>
          {isRegister && (
            <label className="auth-field">
              <span>Name</span>
              <input
                name="name"
                type="text"
                autoComplete="name"
                value={form.name}
                onChange={handleChange}
                placeholder="Your name"
              />
            </label>
          )}
          <label className="auth-field">
            <span>Email address</span>
            <input
              name="email"
              type="email"
              autoComplete="email"
              value={form.email}
              onChange={handleChange}
              placeholder="you@example.com"
              required
            />
          </label>
          <label className="auth-field">
            <span>Password</span>
            <div className="password-field-wrapper">
              <input
                name="password"
                type={isPasswordVisible ? "text" : "password"}
                autoComplete={isRegister ? "new-password" : "current-password"}
                value={form.password}
                onChange={handleChange}
                placeholder={isRegister ? "At least 8 characters" : "Your password"}
                minLength={isRegister ? 8 : undefined}
                required
              />
              <button
                className="password-toggle"
                type="button"
                aria-label={isPasswordVisible ? "Hide password" : "Show password"}
                aria-pressed={isPasswordVisible}
                onClick={() => setIsPasswordVisible((current) => !current)}
              >
                <PasswordVisibilityIcon isVisible={isPasswordVisible} />
              </button>
            </div>
          </label>
          {error && <p className="auth-error" role="alert">{error}</p>}
          <motion.button
            className="button button-primary auth-submit"
            type="submit"
            disabled={isSubmitting}
            whileHover={{ y: isSubmitting ? 0 : -2 }}
            whileTap={{ scale: isSubmitting ? 1 : 0.98 }}
          >
            {isSubmitting ? "Please wait..." : isRegister ? "Create account" : "Login"}
          </motion.button>
        </form>
      </motion.section>
    </div>
  );
}

function roundedWalletGeometry(THREE, width, height, radius, depth) {
  const x = -width / 2;
  const y = -height / 2;
  const shape = new THREE.Shape();

  shape.moveTo(x + radius, y);
  shape.lineTo(x + width - radius, y);
  shape.quadraticCurveTo(x + width, y, x + width, y + radius);
  shape.lineTo(x + width, y + height - radius);
  shape.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  shape.lineTo(x + radius, y + height);
  shape.quadraticCurveTo(x, y + height, x, y + height - radius);
  shape.lineTo(x, y + radius);
  shape.quadraticCurveTo(x, y, x + radius, y);

  return new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSegments: 8,
    bevelSize: 0.055,
    bevelThickness: 0.055,
    curveSegments: 18,
  });

  geometry.center();
  return geometry;
}

function createLeatherTexture(THREE, baseColor, grainColor) {
  const canvas = document.createElement("canvas");
  canvas.width = 192;
  canvas.height = 192;
  const context = canvas.getContext("2d");

  context.fillStyle = baseColor;
  context.fillRect(0, 0, canvas.width, canvas.height);

  for (let y = 0; y < canvas.height; y += 2) {
    const opacity = 0.025 + Math.random() * 0.055;
    context.strokeStyle = `rgba(${grainColor}, ${opacity})`;
    context.beginPath();
    context.moveTo(0, y + Math.sin(y * 0.08) * 2);
    context.bezierCurveTo(48, y - 5, 128, y + 6, canvas.width, y + Math.sin(y * 0.05) * 3);
    context.stroke();
  }

  for (let index = 0; index < 850; index += 1) {
    const alpha = 0.03 + Math.random() * 0.05;
    context.fillStyle = `rgba(${grainColor}, ${alpha})`;
    context.fillRect(Math.random() * canvas.width, Math.random() * canvas.height, 1, 1);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2.1, 1.4);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createLogoTexture(THREE) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 256;
  const context = canvas.getContext("2d");

  context.clearRect(0, 0, canvas.width, canvas.height);
  context.strokeStyle = "rgba(203, 145, 45, 0.95)";
  context.lineWidth = 14;
  context.lineCap = "round";
  context.beginPath();
  context.moveTo(252, 62);
  context.bezierCurveTo(202, 86, 286, 100, 230, 138);
  context.bezierCurveTo(276, 126, 300, 98, 262, 66);
  context.stroke();
  context.beginPath();
  context.moveTo(276, 98);
  context.bezierCurveTo(324, 126, 268, 150, 310, 174);
  context.stroke();

  context.fillStyle = "rgba(203, 145, 45, 0.98)";
  context.font = "700 62px Inter, Arial, sans-serif";
  context.textAlign = "center";
  context.fillText("Emfold", 256, 218);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function addStitchLine(THREE, group, material, start, end, count, z = 0.12) {
  const geometry = new THREE.BoxGeometry(0.055, 0.012, 0.014);
  const angle = Math.atan2(end.y - start.y, end.x - start.x);

  for (let index = 0; index < count; index += 1) {
    const t = count === 1 ? 0 : index / (count - 1);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(
      start.x + (end.x - start.x) * t,
      start.y + (end.y - start.y) * t,
      z,
    );
    mesh.rotation.z = angle;
    group.add(mesh);
  }
}

function addPanelStitching(THREE, group, material, xMin, xMax, yMin, yMax, z) {
  addStitchLine(THREE, group, material, { x: xMin, y: yMax }, { x: xMax, y: yMax }, 36, z);
  addStitchLine(THREE, group, material, { x: xMin, y: yMin }, { x: xMax, y: yMin }, 36, z);
  addStitchLine(THREE, group, material, { x: xMin, y: yMin }, { x: xMin, y: yMax }, 24, z);
  addStitchLine(THREE, group, material, { x: xMax, y: yMin }, { x: xMax, y: yMax }, 24, z);
}

function createWalletPanel(THREE, side, materials) {
  const direction = side === "left" ? -1 : 1;
  const group = new THREE.Group();
  const panelWidth = 2.24;
  const panelHeight = 2.55;
  const panelCenterX = direction * panelWidth * 0.5;

  const outerShell = new THREE.Mesh(
    roundedWalletGeometry(THREE, panelWidth, panelHeight, 0.22, 0.16),
    materials.blackLeather,
  );
  outerShell.position.set(panelCenterX, 0, -0.045);
  group.add(outerShell);

  const innerPanel = new THREE.Mesh(
    roundedWalletGeometry(THREE, panelWidth - 0.26, panelHeight - 0.26, 0.17, 0.06),
    materials.innerLeather,
  );
  innerPanel.position.set(panelCenterX, 0, 0.055);
  group.add(innerPanel);

  const pocketWidth = panelWidth - 0.58;
  const cardWidth = pocketWidth - 0.12;
  const cardX = panelCenterX;
  const upperCard = new THREE.Mesh(
    roundedWalletGeometry(THREE, cardWidth, 0.46, 0.13, 0.028),
    materials.cardLeather,
  );
  upperCard.position.set(cardX, 0.68, 0.12);
  group.add(upperCard);

  const middleCard = new THREE.Mesh(
    roundedWalletGeometry(THREE, cardWidth, 0.43, 0.12, 0.028),
    materials.cardLeather,
  );
  middleCard.position.set(cardX, 0.28, 0.14);
  group.add(middleCard);

  const upperLip = new THREE.Mesh(
    roundedWalletGeometry(THREE, pocketWidth, 0.24, 0.1, 0.045),
    materials.innerLeather,
  );
  upperLip.position.set(cardX, 0.42, 0.18);
  group.add(upperLip);

  const lowerPocket = new THREE.Mesh(
    roundedWalletGeometry(THREE, pocketWidth, 0.88, 0.14, 0.052),
    materials.innerLeather,
  );
  lowerPocket.position.set(cardX, -0.42, 0.2);
  group.add(lowerPocket);

  addPanelStitching(
    THREE,
    group,
    materials.stitch,
    direction < 0 ? -panelWidth + 0.2 : 0.2,
    direction < 0 ? -0.2 : panelWidth - 0.2,
    -panelHeight * 0.5 + 0.19,
    panelHeight * 0.5 - 0.19,
    0.165,
  );

  addStitchLine(
    THREE,
    group,
    materials.subtleStitch,
    { x: panelCenterX - direction * pocketWidth * 0.5, y: 0.52 },
    { x: panelCenterX + direction * pocketWidth * 0.5, y: 0.52 },
    28,
    0.23,
  );
  addStitchLine(
    THREE,
    group,
    materials.subtleStitch,
    { x: panelCenterX - direction * pocketWidth * 0.5, y: -0.02 },
    { x: panelCenterX + direction * pocketWidth * 0.5, y: -0.02 },
    28,
    0.24,
  );

  if (side === "right") {
    const logo = new THREE.Mesh(
      new THREE.PlaneGeometry(0.56, 0.28),
      materials.logo,
    );
    logo.position.set(panelCenterX + 0.52, -0.82, 0.245);
    logo.rotation.z = -0.02;
    group.add(logo);
  }

  return group;
}

function createEnhancedWallet(THREE) {
  const group = new THREE.Group();
  const blackTexture = createLeatherTexture(THREE, "#050505", "210, 178, 105");
  const innerTexture = createLeatherTexture(THREE, "#10100e", "176, 144, 76");
  const goldTexture = createLeatherTexture(THREE, "#8a6b32", "245, 207, 122");
  const logoTexture = createLogoTexture(THREE);

  const materials = {
    blackLeather: new THREE.MeshStandardMaterial({
      color: 0x050505,
      map: blackTexture,
      roughness: 0.76,
      metalness: 0.06,
      bumpMap: blackTexture,
      bumpScale: 0.01,
    }),
    innerLeather: new THREE.MeshStandardMaterial({
      color: 0x11100d,
      map: innerTexture,
      roughness: 0.72,
      metalness: 0.05,
      bumpMap: innerTexture,
      bumpScale: 0.009,
    }),
    goldLeather: new THREE.MeshStandardMaterial({
      color: 0x9f7d3b,
      map: goldTexture,
      roughness: 0.52,
      metalness: 0.36,
      bumpMap: goldTexture,
      bumpScale: 0.008,
    }),
    cardLeather: new THREE.MeshStandardMaterial({
      color: 0x080806,
      roughness: 0.68,
      metalness: 0.06,
    }),
    stitch: new THREE.MeshStandardMaterial({
      color: 0xb58c43,
      roughness: 0.58,
      metalness: 0.22,
    }),
    subtleStitch: new THREE.MeshStandardMaterial({
      color: 0x6f592a,
      roughness: 0.74,
      metalness: 0.08,
    }),
    logo: new THREE.MeshStandardMaterial({
      map: logoTexture,
      transparent: true,
      opacity: 0.55,
      roughness: 0.32,
      metalness: 0.78,
    }),
  };

  const spine = new THREE.Mesh(
    roundedWalletGeometry(THREE, 0.46, 2.64, 0.18, 0.18),
    materials.goldLeather,
  );
  spine.position.set(0, -0.01, 0.02);
  group.add(spine);

  const leftPivot = new THREE.Group();
  leftPivot.position.x = -0.22;
  leftPivot.rotation.y = 0.3;
  leftPivot.add(createWalletPanel(THREE, "left", materials));
  group.add(leftPivot);

  const rightPivot = new THREE.Group();
  rightPivot.position.x = 0.22;
  rightPivot.rotation.y = -0.3;
  rightPivot.add(createWalletPanel(THREE, "right", materials));
  group.add(rightPivot);

  const topOuterRoll = new THREE.Mesh(
    roundedWalletGeometry(THREE, 4.95, 0.16, 0.08, 0.16),
    materials.blackLeather,
  );
  topOuterRoll.position.set(0, 1.31, -0.18);
  topOuterRoll.rotation.x = 0.03;
  group.add(topOuterRoll);

  const lowerShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(4.6, 0.42),
    new THREE.MeshBasicMaterial({
      color: 0x000000,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
    }),
  );
  lowerShadow.position.set(0, -1.55, -0.28);
  group.add(lowerShadow);

  group.userData.disposeTextures = [blackTexture, innerTexture, goldTexture, logoTexture];

  return group;
}

function OpeningThreeScene() {
  const mountRef = useRef(null);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) {
      return undefined;
    }

    let cleanupScene = () => {};
    let cancelled = false;

    import("three").then((THREE) => {
      if (cancelled || !mount.isConnected) {
        return;
      }

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
      camera.position.set(0, 0.12, 8.8);

      const renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: "high-performance",
      });
      renderer.setClearColor(0x000000, 0);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.8));
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 0.82;
      mount.appendChild(renderer.domElement);

      const walletGroup = createEnhancedWallet(THREE);

      walletGroup.rotation.set(-0.34, 0.02, -0.01);
      walletGroup.position.set(0, 0, 0);
      scene.add(walletGroup);

      scene.add(new THREE.HemisphereLight(0xffe2a8, 0x050505, 0.72));
      scene.add(new THREE.AmbientLight(0xc7a35c, 0.16));

      const keyLight = new THREE.DirectionalLight(0xffd78a, 1.45);
      keyLight.position.set(2.8, 2.5, 4.8);
      scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight(0xc7a35c, 0.72);
      rimLight.position.set(-4, 1.2, 3.5);
      scene.add(rimLight);

      const fillLight = new THREE.DirectionalLight(0xfff0d0, 0.36);
      fillLight.position.set(-2.2, -0.8, 3.2);
      scene.add(fillLight);

      const glow = new THREE.PointLight(0xc7a35c, 1.4, 6);
      glow.position.set(0.2, -0.7, 2.1);
      scene.add(glow);

      let animationId = 0;

      const resize = () => {
        const bounds = mount.getBoundingClientRect();
        const width = Math.max(1, bounds.width);
        const height = Math.max(1, bounds.height);
        renderer.setSize(width, height, false);
        camera.aspect = width / height;
        camera.position.z = width < 640 ? 15 : 10.9;
        walletGroup.scale.setScalar(width < 640 ? 0.44 : 0.82);
        walletGroup.userData.baseY = 0;
        camera.updateProjectionMatrix();
      };

      const animate = (time) => {
        const seconds = time * 0.001;
        walletGroup.rotation.y = 0.02 + Math.sin(seconds * 0.42) * 0.08;
        walletGroup.rotation.x = -0.34 + Math.sin(seconds * 0.32) * 0.035;
        walletGroup.position.y = (walletGroup.userData.baseY ?? 0.1) + Math.sin(seconds * 0.52) * 0.05;
        renderer.render(scene, camera);
        animationId = window.requestAnimationFrame(animate);
      };

      resize();
      animationId = window.requestAnimationFrame(animate);
      window.addEventListener("resize", resize);

      cleanupScene = () => {
        window.removeEventListener("resize", resize);
        window.cancelAnimationFrame(animationId);
        if (renderer.domElement.parentNode === mount) {
          mount.removeChild(renderer.domElement);
        }
        scene.traverse((object) => {
          if (object.isMesh) {
            object.geometry.dispose();
            if (Array.isArray(object.material)) {
              object.material.forEach((material) => {
                if (material.map) {
                  material.map.dispose();
                }
                if (material.bumpMap) {
                  material.bumpMap.dispose();
                }
                material.dispose();
              });
            } else {
              if (object.material.map) {
                object.material.map.dispose();
              }
              if (object.material.bumpMap) {
                object.material.bumpMap.dispose();
              }
              object.material.dispose();
            }
          }
        });
        walletGroup.userData.disposeTextures?.forEach((texture) => texture.dispose());
        renderer.dispose();
      };
    });

    return () => {
      cancelled = true;
      cleanupScene();
    };
  }, []);

  return (
    <div className="opening-three" ref={mountRef} aria-hidden="true" />
  );
}

function Opening() {
  return (
    <section className="opening section-snap" aria-labelledby="opening-title">
      <OpeningThreeScene />

      <motion.div
        className="opening-core"
        initial="hidden"
        animate="visible"
        variants={{
          hidden: {},
          visible: { transition: { staggerChildren: 0.16, delayChildren: 0.2 } },
        }}
      >
        <motion.div
          className="opening-logo-wrap"
          initial={{ opacity: 1, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1.05, ease: [0.22, 1, 0.36, 1] }}
        >
          <img src={logoUrl} alt="emfold." />
        </motion.div>
        <motion.p
          id="opening-title"
          className="opening-copy"
          tabIndex="-1"
          initial={{ opacity: 0.78, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.75, delay: 0.22, ease: [0.22, 1, 0.36, 1] }}
        >
          Where thoughtful craft meets everyday carry. Full-grain cow leather,
          crocodile-embossed character, and a slim profile handmade in Sri Lanka.
        </motion.p>
      </motion.div>

      <div className="opening-ticker" aria-hidden="true">
        <motion.div
          className="opening-ticker-track"
          animate={{ x: ["0%", "-50%"] }}
          transition={{ duration: 24, ease: "linear", repeat: Infinity }}
        >
          {[...tickerItems, ...tickerItems, ...tickerItems].map((item, index) => (
            <span key={`${item}-${index}`}>{item}</span>
          ))}
        </motion.div>
      </div>

    </section>
  );
}

function Hero() {
  return (
    <section className="hero section-snap" id="hero" aria-labelledby="hero-title">
      <Reveal className="hero-copy">
        <p className="eyebrow">Introducing / Genesis Fold</p>
        <motion.h1
          id="hero-title"
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.9, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
        >
          <img src={logoUrl} alt="emfold." />
        </motion.h1>
        <p className="hero-lede">
          A handcrafted leather wallet shaped for everyday carry: full-grain
          cowhide, crocodile-embossed texture, a slim profile, and careful hand
          stitching.
        </p>
        <div className="hero-actions">
          <motion.a className="button button-primary" href="#collection" whileHover={{ y: -2 }} whileTap={{ scale: 0.98 }}>
            Shop the collection
          </motion.a>
          <motion.a className="button button-ghost" href="#craft" whileHover={{ y: -2 }} whileTap={{ scale: 0.98 }}>
            View craftsmanship
          </motion.a>
        </div>
        <motion.div className="hero-metrics" variants={stagger} initial="hidden" animate="visible">
          {launchStats.map(([number, label]) => (
            <motion.span key={label} variants={fadeUp}>
              <strong>{number}</strong>
              {label}
            </motion.span>
          ))}
        </motion.div>
      </Reveal>

      <Reveal className="hero-visual" aria-label="Emfold smart wallet product image">
        <motion.img
          src={walletHeroUrl}
          alt="An open embossed brown leather Emfold wallet photographed among green leaves"
          initial={{ scale: 1.08 }}
          animate={{ scale: 1 }}
          transition={{ duration: 1.4, ease: [0.22, 1, 0.36, 1] }}
        />
      </Reveal>
    </section>
  );
}

function Spotlight() {
  return (
    <section className="spotlight section-snap" id="spotlight" aria-labelledby="spotlight-title">
      <div className="section-index">01</div>
      <Reveal className="spotlight-copy">
        <p className="eyebrow">From the workbench</p>
        <h2 id="spotlight-title">Made slowly. Carried daily.</h2>
        <p>
          Every EMFOLD wallet begins with careful hands and a clear purpose:
          create a dependable companion that feels considered from the first
          touch and becomes more personal with every journey.
        </p>
        <div className="spotlight-actions">
          <motion.a className="button button-primary" href="#collection" whileHover={{ y: -2 }} whileTap={{ scale: 0.98 }}>
            Shop wallets
          </motion.a>
          <motion.a className="button button-ghost" href="#craft" whileHover={{ y: -2 }} whileTap={{ scale: 0.98 }}>
            Discover the details
          </motion.a>
        </div>
      </Reveal>
      <motion.div
        className="spotlight-board"
        variants={stagger}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.18 }}
      >
        <motion.article className="spotlight-card spotlight-card-featured" variants={fadeUp}>
          <img
            className="spotlight-featured-image"
            src={walletSpotlightUrl}
            alt="Emfold leather wallet resting among green foliage"
          />
          <span className="spotlight-tag">SIGNATURE</span>
          <h3>The Everyday Fold</h3>
          <p>
            A compact companion made for the rhythm of daily life, with a
            secure snap closure and a place for the essentials that matter.
          </p>
          <a href="#collection">View the collection</a>
        </motion.article>
        {spotlightTiles.map(({ tag, title, body }) => (
          <motion.article className="spotlight-card" variants={fadeUp} key={title}>
            <span className="spotlight-tag">{tag}</span>
            <h3>{title}</h3>
            <p>{body}</p>
          </motion.article>
        ))}
      </motion.div>
    </section>
  );
}

function Craft() {
  return (
    <section className="craft section-snap" id="craft" aria-labelledby="craft-title">
      <div className="section-index">02</div>
      <Reveal className="section-heading">
        <p className="eyebrow">Craft language</p>
        <h2 id="craft-title">Built for the pocket, tuned like a daily interface.</h2>
      </Reveal>
      <motion.div className="craft-grid" variants={stagger} initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.2 }}>
        {craftFeatures.map(([number, title, body], index) => {
          const featureImage = index === 0
            ? walletCraftUrl
            : index === 1
              ? walletSlimUrl
              : walletCrocodileUrl;
          return (
          <motion.article className={`feature-card ${featureImage ? "feature-card-image" : ""}`} variants={fadeUp} key={title}>
            {featureImage && (
              <img
                className="feature-card-photo"
                src={featureImage}
                alt={index === 0
                  ? "Close-up of the embossed leather and hand stitching inside an Emfold wallet"
                  : index === 1
                    ? "Side profile showing the slim form of an Emfold leather wallet"
                    : "Crocodile-embossed brown Emfold wallet photographed among green leaves"}
              />
            )}
            <span className="card-number">{number}</span>
            <h3>{title}</h3>
            <p>{body}</p>
          </motion.article>
          );
        })}
      </motion.div>
    </section>
  );
}

function ProductCard({ product, index, onViewProduct, adminView = false }) {
  const swatchClass = productSwatchClass(product, index);
  const imageUrl = resolveProductImageUrl(product.imageUrls?.[0] || product.imageUrl);
  const imageStyle = imageUrl
    ? { backgroundImage: `url("${imageUrl}")` }
    : undefined;
  const productKey = product.slug || product.id;

  function handleProductClick(event) {
    if (
      event.button !== 0
      || event.metaKey
      || event.ctrlKey
      || event.shiftKey
      || event.altKey
    ) {
      return;
    }

    event.preventDefault();
    onViewProduct(product);
  }

  return (
    <motion.article className="product-card" variants={fadeUp}>
      <a
        className="product-card-link"
        href={buildProductHref(productKey)}
        data-product-key={productKey}
        onClick={handleProductClick}
      >
        <div className="product-card-media">
          <div
            className={`product-swatch ${swatchClass}`}
            style={imageStyle}
            aria-hidden="true"
          />
          <span className={`product-card-badge ${product.stockQuantity > 0 ? "" : "is-out"}`}>
            {product.stockQuantity > 0 ? "Available" : "Sold out"}
          </span>
        </div>
        <div className="product-card-copy">
          <p className="product-card-kicker">Emfold collection</p>
          <h3>{product.name}</h3>
          {product.description && <p className="product-description">{descriptionPlainText(product.description)}</p>}
          <div className="product-card-meta">
            <span className="product-card-price">
              {formatPrice(product.priceCents, product.currency)}
              {adminView && !product.isActive ? " / Hidden" : ""}
            </span>
            <span className="product-card-stock">
              {product.stockQuantity > 0 ? `${product.stockQuantity} in stock` : "Unavailable"}
            </span>
          </div>
          <span className="product-card-cta" aria-hidden="true">Explore product <span>↗</span></span>
        </div>
      </a>
    </motion.article>
  );
}

function Collection({ products: catalogProducts, status, error, onRetry, onViewProduct }) {
  const [availability, setAvailability] = useState("all");
  const [sortOrder, setSortOrder] = useState("featured");
  const visibleProducts = [...catalogProducts]
    .filter((product) => availability === "all" || product.stockQuantity > 0)
    .sort((first, second) => {
      if (sortOrder === "price-low") return first.priceCents - second.priceCents;
      if (sortOrder === "price-high") return second.priceCents - first.priceCents;
      if (sortOrder === "name") return first.name.localeCompare(second.name);
      return 0;
    });
  const hasProducts = catalogProducts.length > 0;

  return (
    <section className="collection section-snap" id="collection" aria-labelledby="collection-title">
      <div className="section-index">04</div>
      <div className="collection-intro">
        <Reveal className="section-heading">
          <p className="eyebrow">The Emfold shop</p>
          <h2 id="collection-title" tabIndex="-1">Carry less. Choose well.</h2>
          <p className="collection-description">
            Purpose-built wallets and everyday carry pieces, made in considered
            materials and released in focused editions.
          </p>
        </Reveal>
        {hasProducts && (
          <div className="collection-count" aria-live="polite">
            <strong>{visibleProducts.length}</strong>
            <span>{visibleProducts.length === 1 ? "product" : "products"}</span>
          </div>
        )}
      </div>
      {hasProducts && (
        <div className="collection-toolbar" aria-label="Product filters">
          <div className="collection-filters">
            <span>Filter</span>
            <button className={availability === "all" ? "is-active" : ""} type="button" onClick={() => setAvailability("all")}>All</button>
            <button className={availability === "available" ? "is-active" : ""} type="button" onClick={() => setAvailability("available")}>In stock</button>
          </div>
          <label className="collection-sort">
            <span>Sort by</span>
            <select value={sortOrder} onChange={(event) => setSortOrder(event.target.value)}>
              <option value="featured">Featured</option>
              <option value="name">Name</option>
              <option value="price-low">Price: low to high</option>
              <option value="price-high">Price: high to low</option>
            </select>
          </label>
        </div>
      )}
      {status === "loading" && (
        <div className="catalog-state" role="status">Loading customer catalog...</div>
      )}
      {status === "error" && (
        <div className="catalog-state catalog-state-error" role="alert">
          <p>{error}</p>
          <button className="button button-ghost" type="button" onClick={onRetry}>Retry</button>
        </div>
      )}
      {status === "ready" && !hasProducts && (
        <div className="catalog-state">No active products yet.</div>
      )}
      {hasProducts && visibleProducts.length === 0 && (
        <div className="catalog-state">No in-stock products right now.</div>
      )}
      {visibleProducts.length > 0 && (
        <motion.div className="collection-grid" variants={stagger} initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.2 }}>
          {visibleProducts.map((product, index) => (
            <ProductCard
              product={product}
              index={index}
              key={product.id}
              onViewProduct={onViewProduct}
            />
          ))}
        </motion.div>
      )}
    </section>
  );
}

function ProductDetail({
  product,
  status,
  error,
  onRetry,
  onBack,
  onAddToCart,
}) {
  const [quantity, setQuantity] = useState(1);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [cartState, setCartState] = useState({ status: "idle", error: "" });
  const titleRef = useRef(null);

  useEffect(() => {
    setQuantity(1);
    setSelectedImageIndex(0);
    setCartState({ status: "idle", error: "" });
  }, [product?.id]);

  useEffect(() => {
    const stockQuantity = Math.max(Number(product?.stockQuantity) || 0, 0);
    setQuantity((current) => Math.min(Math.max(current, 1), Math.max(stockQuantity, 1)));
  }, [product?.stockQuantity]);

  useEffect(() => {
    if (status === "ready" && product) {
      titleRef.current?.focus({ preventScroll: true });
    }
  }, [product?.id, status]);

  useEffect(() => {
    if (cartState.status !== "success") {
      return undefined;
    }

    const timeout = window.setTimeout(() => {
      setCartState({ status: "idle", error: "" });
    }, 2200);

    return () => window.clearTimeout(timeout);
  }, [cartState.status]);

  if (status === "loading") {
    return (
      <main className="product-page" id="top">
        <div className="product-page-inner">
          <button className="product-back" type="button" onClick={onBack}>Back to products</button>
          <div className="product-page-state" role="status">Loading product...</div>
        </div>
      </main>
    );
  }

  if (status === "error" || !product) {
    return (
      <main className="product-page" id="top">
        <div className="product-page-inner">
          <button className="product-back" type="button" onClick={onBack}>Back to products</button>
          <div className="product-page-state product-page-state-error" role="alert">
            <h1>Product unavailable</h1>
            <p>{error || "This product could not be found."}</p>
            <button className="button button-ghost" type="button" onClick={onRetry}>Try again</button>
          </div>
        </div>
      </main>
    );
  }

  const imageUrls = (product.imageUrls?.length ? product.imageUrls : product.imageUrl ? [product.imageUrl] : [])
    .map(resolveProductImageUrl)
    .filter(Boolean);
  const imageUrl = imageUrls[selectedImageIndex] || imageUrls[0];
  const swatchClass = productSwatchClass(product, 0);
  const stockQuantity = Math.max(Number(product.stockQuantity) || 0, 0);
  const isOutOfStock = stockQuantity === 0;
  const stockLabel = isOutOfStock
    ? "Out of stock"
    : stockQuantity <= 5
      ? `Only ${stockQuantity} left`
      : "In stock";

  function handleQuantityChange(event) {
    const nextQuantity = Number.parseInt(event.target.value, 10);
    setQuantity(Math.min(Math.max(nextQuantity || 1, 1), Math.max(stockQuantity, 1)));
    setCartState({ status: "idle", error: "" });
  }

  async function handleAddToCart(event) {
    event.preventDefault();
    setCartState({ status: "loading", error: "" });

    try {
      await onAddToCart(product, quantity);
      setCartState({ status: "success", error: "" });
    } catch (requestError) {
      setCartState({ status: "error", error: requestError.message });
    }
  }

  return (
    <main className="product-page" id="top">
      <div className="product-page-inner">
        <button className="product-back" type="button" onClick={onBack}>Back to products</button>

        <motion.section
          className="product-detail"
          aria-labelledby="product-detail-title"
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: "easeOut" }}
        >
          <div className="product-detail-gallery">
            <div className={`product-detail-media ${swatchClass}`}>
              {imageUrl ? (
                <img src={imageUrl} alt={`${product.name} view ${selectedImageIndex + 1}`} />
              ) : (
                <span aria-hidden="true">EMFOLD</span>
              )}
            </div>
            {imageUrls.length > 1 && (
              <div className="product-gallery-thumbnails" aria-label="Product images">
                {imageUrls.map((galleryImageUrl, index) => (
                  <button
                    className={selectedImageIndex === index ? "is-active" : ""}
                    type="button"
                    onClick={() => setSelectedImageIndex(index)}
                    aria-label={`View product image ${index + 1}`}
                    aria-pressed={selectedImageIndex === index}
                    key={`${galleryImageUrl}-${index}`}
                  >
                    <img src={galleryImageUrl} alt="" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="product-detail-copy">
            <p className={`product-stock ${isOutOfStock ? "is-out" : ""}`}>{stockLabel}</p>
            <h1 id="product-detail-title" ref={titleRef} tabIndex="-1">{product.name}</h1>
            <p className="product-detail-price">{formatPrice(product.priceCents, product.currency)}</p>

            <div className="product-description-full">
              <h2>Product details</h2>
              {product.description
                ? <FormattedDescription description={product.description} />
                : <p>No description has been added for this product yet.</p>}
            </div>

            <form className="product-purchase" onSubmit={handleAddToCart}>
              <label className="product-quantity">
                <span>Quantity</span>
                <input
                  type="number"
                  min="1"
                  max={Math.max(stockQuantity, 1)}
                  value={quantity}
                  disabled={isOutOfStock || cartState.status === "loading"}
                  onChange={handleQuantityChange}
                />
              </label>
              <button
                className="button button-primary product-add-button"
                type="submit"
                disabled={isOutOfStock || cartState.status === "loading"}
              >
                {cartState.status === "loading"
                  ? "Adding..."
                  : cartState.status === "success"
                    ? "In your cart"
                    : isOutOfStock
                      ? "Out of stock"
                      : "Add to cart"}
              </button>
            </form>

            <p
              className={`product-cart-note ${cartState.status === "error" ? "is-error" : ""}`}
              role={cartState.status === "error" ? "alert" : "status"}
              aria-live="polite"
            >
              {cartState.status === "success" ? "Cart saved." : cartState.error}
            </p>
          </div>
        </motion.section>
      </div>
    </main>
  );
}

function OrdersPage({ token, onBack }) {
  const [ordersState, setOrdersState] = useState({ status: "loading", orders: [], error: "" });
  const titleRef = useRef(null);

  function loadOrders() {
    setOrdersState((current) => ({ ...current, status: "loading", error: "" }));
    apiRequest("/orders", { token })
      .then(({ orders }) => {
        setOrdersState({ status: "ready", orders: orders || [], error: "" });
      })
      .catch((requestError) => {
        setOrdersState({ status: "error", orders: [], error: requestError.message });
      });
  }

  useEffect(() => {
    loadOrders();
  }, [token]);

  useEffect(() => {
    titleRef.current?.focus({ preventScroll: true });
  }, []);

  return (
    <main className="orders-page" id="top">
      <div className="orders-page-inner">
        <button className="product-back" type="button" onClick={onBack}>Back to store</button>
        <header className="orders-heading">
          <div>
            <p className="eyebrow">Customer account</p>
            <h1 ref={titleRef} tabIndex="-1">My orders</h1>
          </div>
          {ordersState.status === "ready" && <span>{ordersState.orders.length} orders</span>}
        </header>

        {ordersState.status === "loading" && <div className="orders-state" role="status">Loading your orders...</div>}
        {ordersState.status === "error" && (
          <div className="orders-state orders-state-error" role="alert">
            <p>{ordersState.error}</p>
            <button className="button button-ghost" type="button" onClick={loadOrders}>Try again</button>
          </div>
        )}
        {ordersState.status === "ready" && ordersState.orders.length === 0 && (
          <div className="orders-state">
            <h2>No orders yet.</h2>
            <p>Your cash on delivery orders will appear here after checkout.</p>
            <button className="button button-primary" type="button" onClick={onBack}>Explore products</button>
          </div>
        )}
        {ordersState.status === "ready" && ordersState.orders.length > 0 && (
          <div className="customer-orders-list">
            {ordersState.orders.map((order) => (
              <article className="customer-order-card" key={order.id}>
                <div className="customer-order-header">
                  <div>
                    <span>Order</span>
                    <strong>#{order.id.slice(-8).toUpperCase()}</strong>
                  </div>
                  <div>
                    <span>Placed</span>
                    <strong>{formatDate(order.createdAt)}</strong>
                  </div>
                  <div>
                    <span>Status</span>
                    <strong className={`customer-order-status is-${order.status}`}>{order.status}</strong>
                  </div>
                  <div>
                    <span>Cash on delivery</span>
                    <strong>{order.paymentStatus === "paid" ? "Paid" : "Due"}</strong>
                  </div>
                </div>
                <div className="customer-order-body">
                  <div className="customer-order-items">
                    {(order.items || []).map((item) => (
                      <div className="customer-order-item" key={item.id}>
                        <span>{item.quantity} × {item.productName}</span>
                        <strong>{formatPrice(item.lineTotalCents, order.currency)}</strong>
                      </div>
                    ))}
                  </div>
                  <div className="customer-order-delivery">
                    <h2>Delivery</h2>
                    <p>{order.shippingAddress?.fullName}</p>
                    <p>{order.shippingAddress?.phone}</p>
                    <p>
                      {[
                        order.shippingAddress?.addressLine1,
                        order.shippingAddress?.addressLine2,
                        order.shippingAddress?.city,
                        order.shippingAddress?.district,
                        order.shippingAddress?.postalCode,
                      ].filter(Boolean).join(", ")}
                    </p>
                  </div>
                </div>
                <div className="customer-order-total">
                  <span>Total</span>
                  <strong>{formatPrice(order.totalCents, order.currency)}</strong>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}

function CartPage({
  cart,
  status,
  error,
  isAuthenticated,
  customer,
  hasPendingCheckout,
  checkoutState,
  onBack,
  onRetry,
  onUpdateQuantity,
  onRemove,
  onRequireLogin,
  onCheckout,
  onDiscardPendingCheckout,
}) {
  const [itemAction, setItemAction] = useState({ productId: null, error: "" });
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [deliveryDetails, setDeliveryDetails] = useState({
    fullName: customer?.name || "",
    phone: "",
    addressLine1: "",
    addressLine2: "",
    city: "",
    district: "",
    postalCode: "",
    instructions: "",
  });
  const titleRef = useRef(null);
  const paymentTitleRef = useRef(null);
  const proceedButtonRef = useRef(null);
  const items = cart?.items || [];
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const cartBusy = ["loading", "updating"].includes(status) || checkoutState.status === "loading";
  const hasCurrencyConflict = Boolean(cart?.hasCurrencyConflict);
  const hasUnavailableItems = items.some((item) => (
    item.stockQuantity < 1 || item.quantity > item.stockQuantity
  ));
  const hasBlockingCartIssue = hasUnavailableItems || hasCurrencyConflict;
  const cartTotal = hasCurrencyConflict
    ? "Multiple currencies"
    : formatPrice(cart?.subtotalCents, cart?.currency);

  useEffect(() => {
    titleRef.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    if (checkoutState.status === "success") {
      titleRef.current?.focus({ preventScroll: true });
    }
  }, [checkoutState.status]);

  useEffect(() => {
    if (!isAuthenticated || items.length === 0) {
      setPaymentOpen(false);
    }
  }, [isAuthenticated, items.length]);

  useEffect(() => {
    if (paymentOpen) {
      paymentTitleRef.current?.focus({ preventScroll: true });
    }
  }, [paymentOpen]);

  async function updateQuantity(item, quantity) {
    setItemAction({ productId: item.productId, error: "" });

    try {
      await onUpdateQuantity(item.productId, quantity);
      setItemAction({ productId: null, error: "" });
    } catch (requestError) {
      setItemAction({ productId: null, error: requestError.message });
    }
  }

  async function removeItem(item) {
    setItemAction({ productId: item.productId, error: "" });

    try {
      await onRemove(item.productId);
      setItemAction({ productId: null, error: "" });
    } catch (requestError) {
      setItemAction({ productId: null, error: requestError.message });
    }
  }

  function handleProceedToPayment() {
    if (hasCurrencyConflict) {
      setItemAction({ productId: null, error: "Keep products in one currency before continuing to payment." });
      return;
    }

    if (hasUnavailableItems) {
      setItemAction({ productId: null, error: "Remove unavailable items before continuing to payment." });
      return;
    }

    if (!isAuthenticated) {
      onRequireLogin();
      return;
    }

    setPaymentOpen(true);
  }

  function handleDeliveryChange(event) {
    const { name, value } = event.target;
    setDeliveryDetails((current) => ({ ...current, [name]: value }));
  }

  function handleCodSubmit(event) {
    event.preventDefault();
    onCheckout(deliveryDetails);
  }

  function handleBackToCart() {
    setPaymentOpen(false);
    window.requestAnimationFrame(() => {
      proceedButtonRef.current?.focus({ preventScroll: true });
    });
  }

  function handleDiscardPendingCheckout() {
    setPaymentOpen(false);
    onDiscardPendingCheckout();
    window.requestAnimationFrame(() => {
      (proceedButtonRef.current || titleRef.current)?.focus({ preventScroll: true });
    });
  }

  if (checkoutState.status === "success") {
    const order = checkoutState.order;

    return (
      <main className="cart-page" id="top">
        <div className="cart-page-inner">
          <section className="cart-confirmation" role="status" aria-labelledby="cart-confirmation-title">
            <p className="eyebrow">Cash on delivery</p>
            <h1 id="cart-confirmation-title" ref={titleRef} tabIndex="-1">Order confirmed.</h1>
            <p>Your order is ready for processing. Pay the courier when your order is delivered.</p>
            <div className="cart-confirmation-meta">
              <span>Order</span>
              <strong>#{order?.id?.slice(-8) || "Confirmed"}</strong>
              <span>Total</span>
              <strong>{formatPrice(order?.totalCents, order?.currency)}</strong>
            </div>
            <button className="button button-primary" type="button" onClick={onBack}>Continue shopping</button>
          </section>
        </div>
      </main>
    );
  }

  return (
    <main className="cart-page" id="top">
      <div className="cart-page-inner">
        <button className="product-back" type="button" onClick={onBack}>Continue shopping</button>

        <header className="cart-heading">
          <div>
            <p className="eyebrow">Your selection</p>
            <h1 ref={titleRef} tabIndex="-1">Your cart</h1>
          </div>
          <p>{itemCount} {itemCount === 1 ? "item" : "items"}</p>
        </header>

        {status === "loading" && items.length === 0 && (
          <div className="cart-page-state" role="status">Loading your cart...</div>
        )}

        {status === "error" && items.length === 0 && (
          <div className="cart-page-state cart-page-state-error" role="alert">
            <p>{error}</p>
            <button className="button button-ghost" type="button" onClick={onRetry}>Try again</button>
          </div>
        )}

        {status !== "loading" && items.length === 0 && status !== "error" && (
          <div className="cart-page-state">
            {isAuthenticated && hasPendingCheckout ? (
              <>
                <h2>Order confirmation pending.</h2>
                <p>Check the order once more to recover its confirmation.</p>
                <button
                  className="button button-primary"
                  type="button"
                  disabled={checkoutState.status === "loading"}
                  onClick={onCheckout}
                >
                  {checkoutState.status === "loading" ? "Checking..." : "Check order status"}
                </button>
                <button
                  className="button button-ghost"
                  type="button"
                  disabled={checkoutState.status === "loading"}
                  onClick={handleDiscardPendingCheckout}
                >
                  Dismiss payment check
                </button>
                {checkoutState.error && <p className="cart-inline-error" role="alert">{checkoutState.error}</p>}
              </>
            ) : (
              <>
                <h2>Your cart is empty.</h2>
                <p>Explore the collection and add a product when you are ready.</p>
                <button className="button button-primary" type="button" onClick={onBack}>View products</button>
              </>
            )}
          </div>
        )}

        {items.length > 0 && (
          <div className="cart-layout">
            <section className="cart-items" aria-label="Cart items">
              {["loading", "updating"].includes(status) && (
                <p className="cart-sync-note" role="status">
                  {status === "loading" ? "Syncing your cart..." : "Updating your cart..."}
                </p>
              )}
              {(error || itemAction.error) && (
                <div className="cart-inline-error" role="alert">
                  <p>{itemAction.error || error}</p>
                  {status === "error" && (
                    <button className="button button-ghost" type="button" onClick={onRetry}>
                      Retry cart sync
                    </button>
                  )}
                </div>
              )}

              {items.map((item) => {
                const imageUrl = resolveProductImageUrl(item.imageUrl);
                const itemIsUpdating = cartBusy || itemAction.productId === item.productId;
                const isOutOfStock = item.stockQuantity <= 0;

                return (
                  <article className="cart-item" key={item.productId}>
                    <a
                      className="cart-item-media"
                      href={buildProductHref(item.slug || item.productId)}
                      aria-label={`View ${item.name}`}
                    >
                      {imageUrl ? (
                        <img src={imageUrl} alt="" />
                      ) : (
                        <span aria-hidden="true">EMFOLD</span>
                      )}
                    </a>

                    <div className="cart-item-copy">
                      <a className="cart-item-name" href={buildProductHref(item.slug || item.productId)}>{item.name}</a>
                      <p>{formatPrice(item.priceCents, item.currency)} each</p>
                      {isOutOfStock ? (
                        <span className="cart-stock is-out">Out of stock</span>
                      ) : item.stockQuantity <= 5 ? (
                        <span className="cart-stock">Only {item.stockQuantity} left</span>
                      ) : null}

                      <div className="cart-item-actions">
                        <div className="cart-quantity" role="group" aria-label={`Quantity for ${item.name}`}>
                          <button
                            type="button"
                            aria-label={`Decrease ${item.name} quantity`}
                            disabled={itemIsUpdating || isOutOfStock || item.quantity <= 1}
                            onClick={() => updateQuantity(
                              item,
                              Math.max(1, Math.min(item.quantity - 1, item.stockQuantity)),
                            )}
                          >
                            -
                          </button>
                          <output aria-live="polite">{item.quantity}</output>
                          <button
                            type="button"
                            aria-label={`Increase ${item.name} quantity`}
                            disabled={itemIsUpdating || isOutOfStock || item.quantity >= item.stockQuantity}
                            onClick={() => updateQuantity(item, item.quantity + 1)}
                          >
                            +
                          </button>
                        </div>
                        <button
                          className="cart-remove"
                          type="button"
                          disabled={itemIsUpdating}
                          onClick={() => removeItem(item)}
                        >
                          Remove
                          <span className="sr-only"> {item.name}</span>
                        </button>
                      </div>
                    </div>

                    <strong className="cart-line-total">
                      {formatPrice(item.lineTotalCents, item.currency)}
                    </strong>
                  </article>
                );
              })}
            </section>

            <aside className="cart-summary" aria-labelledby="cart-summary-title">
              {hasPendingCheckout && isAuthenticated ? (
                <>
                  <p className="eyebrow">Previous order</p>
                  <h2 id="cart-summary-title">Confirm its status</h2>
                  <p className="cart-summary-note">
                    Check the previous order before starting a new checkout for the items shown here.
                  </p>
                  <button
                    className="button button-primary cart-checkout-button"
                    type="button"
                    disabled={cartBusy}
                    onClick={onCheckout}
                  >
                    {checkoutState.status === "loading" ? "Checking..." : "Check order status"}
                  </button>
                  <button
                    className="cart-payment-back"
                    type="button"
                    disabled={checkoutState.status === "loading"}
                    onClick={handleDiscardPendingCheckout}
                  >
                    Dismiss payment check
                  </button>
                  {checkoutState.error && <p className="cart-inline-error" role="alert">{checkoutState.error}</p>}
                </>
              ) : paymentOpen && isAuthenticated ? (
                <form className="cod-checkout-form" onSubmit={handleCodSubmit}>
                  <p className="eyebrow">Cash on delivery</p>
                  <h2 id="cart-summary-title" ref={paymentTitleRef} tabIndex="-1">Delivery details</h2>
                  <p className="cart-summary-note">Enter the recipient and delivery information. Payment is collected by the courier.</p>
                  <label className="cod-field">
                    <span>Full name</span>
                    <input name="fullName" value={deliveryDetails.fullName} onChange={handleDeliveryChange} autoComplete="name" required />
                  </label>
                  <label className="cod-field">
                    <span>Phone number</span>
                    <input name="phone" type="tel" value={deliveryDetails.phone} onChange={handleDeliveryChange} autoComplete="tel" placeholder="+94 77 123 4567" required />
                  </label>
                  <label className="cod-field">
                    <span>Address</span>
                    <input name="addressLine1" value={deliveryDetails.addressLine1} onChange={handleDeliveryChange} autoComplete="address-line1" placeholder="House number and street" required />
                  </label>
                  <label className="cod-field">
                    <span>Apartment, unit, or landmark</span>
                    <input name="addressLine2" value={deliveryDetails.addressLine2} onChange={handleDeliveryChange} autoComplete="address-line2" />
                  </label>
                  <div className="cod-field-pair">
                    <label className="cod-field">
                      <span>City</span>
                      <input name="city" value={deliveryDetails.city} onChange={handleDeliveryChange} autoComplete="address-level2" required />
                    </label>
                    <label className="cod-field">
                      <span>District</span>
                      <input name="district" value={deliveryDetails.district} onChange={handleDeliveryChange} autoComplete="address-level1" required />
                    </label>
                  </div>
                  <label className="cod-field">
                    <span>Postal code</span>
                    <input name="postalCode" value={deliveryDetails.postalCode} onChange={handleDeliveryChange} autoComplete="postal-code" inputMode="numeric" />
                  </label>
                  <label className="cod-field">
                    <span>Delivery instructions</span>
                    <textarea name="instructions" value={deliveryDetails.instructions} onChange={handleDeliveryChange} rows="3" placeholder="Optional directions or preferred delivery notes" />
                  </label>
                  <div className="cart-summary-row cart-summary-total">
                    <span>Cash due on delivery</span>
                    <strong>{cartTotal}</strong>
                  </div>
                  <button
                    className="button button-primary cart-checkout-button"
                    type="submit"
                    disabled={cartBusy}
                  >
                    {checkoutState.status === "loading"
                      ? "Placing order..."
                      : status === "updating"
                        ? "Updating cart..."
                        : "Place cash on delivery order"}
                  </button>
                  <button
                    className="cart-payment-back"
                    type="button"
                    disabled={checkoutState.status === "loading"}
                    onClick={handleBackToCart}
                  >
                    Back to cart
                  </button>
                  {checkoutState.error && <p className="cart-inline-error" role="alert">{checkoutState.error}</p>}
                </form>
              ) : (
                <>
                  <h2 id="cart-summary-title">Order summary</h2>
                  <div className="cart-summary-row">
                    <span>Subtotal</span>
                    <strong>{cartTotal}</strong>
                  </div>
                  <div className="cart-summary-row cart-summary-total">
                    <span>Total</span>
                    <strong>{cartTotal}</strong>
                  </div>
                  <button
                    ref={proceedButtonRef}
                    className="button button-primary cart-checkout-button"
                    type="button"
                    disabled={hasBlockingCartIssue || cartBusy}
                    onClick={handleProceedToPayment}
                  >
                    {cartBusy
                      ? "Updating cart..."
                      : hasBlockingCartIssue
                      ? "Update cart to continue"
                      : isAuthenticated
                        ? "Continue to delivery"
                        : "Log in to order"}
                  </button>
                  <p className="cart-summary-note">
                    {hasCurrencyConflict
                      ? "Keep products in one currency before continuing."
                      : hasUnavailableItems
                      ? "Remove out-of-stock items before continuing."
                      : isAuthenticated
                      ? "You will enter delivery details before placing the cash on delivery order."
                      : "You can manage this cart as a guest. Log in when you are ready to order."}
                  </p>
                </>
              )}
            </aside>
          </div>
        )}
      </div>
    </main>
  );
}

const emptyProductForm = {
  name: "",
  description: "",
  price: "",
  currency: "USD",
  stockQuantity: "1",
  imageUrl: "",
  imageUrls: [],
  imageDataUrls: [],
  imageFiles: [],
  imageFileNames: [],
};

function AdminDashboard({ session, onLogout, onNotice }) {
  const descriptionRef = useRef(null);
  const [dashboard, setDashboard] = useState(null);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [inquiries, setInquiries] = useState([]);
  const [inquiryReplies, setInquiryReplies] = useState({});
  const [status, setStatus] = useState("idle");
  const [error, setError] = useState("");
  const [form, setForm] = useState(emptyProductForm);
  const [editingProduct, setEditingProduct] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [inventoryFilter, setInventoryFilter] = useState("active");
  const [revenueAction, setRevenueAction] = useState("idle");
  const [refreshVersion, setRefreshVersion] = useState(0);

  useEffect(() => {
    if (!session?.token) {
      return undefined;
    }

    let isActive = true;
    setStatus("loading");
    setError("");

    Promise.all([
      apiRequest("/admin/dashboard", { token: session.token }),
      apiRequest("/admin/products?includeInactive=true", { token: session.token }),
      apiRequest("/admin/orders", { token: session.token }),
      apiRequest("/admin/customers", { token: session.token }),
      apiRequest("/admin/inquiries", { token: session.token }),
    ])
      .then(([dashboardPayload, productsPayload, ordersPayload, customersPayload, inquiriesPayload]) => {
        if (!isActive) {
          return;
        }

        setDashboard(dashboardPayload);
        setProducts(productsPayload.products ?? []);
        setOrders(ordersPayload.orders ?? []);
        setCustomers(customersPayload.customers ?? []);
        setInquiries(inquiriesPayload.inquiries ?? []);
        setStatus("ready");
      })
      .catch((requestError) => {
        if (!isActive) {
          return;
        }

        setError(requestError.message);
        setStatus("error");
      });

    return () => {
      isActive = false;
    };
  }, [session?.token, refreshVersion]);

  function refreshAdminData() {
    setRefreshVersion((current) => current + 1);
  }

  async function resetRevenue() {
    const confirmed = window.confirm(
      "Reset the displayed revenue to zero? All orders and payment records will be kept. Only the revenue reporting period will restart.",
    );

    if (!confirmed) {
      return;
    }

    setRevenueAction("resetting");
    setError("");

    try {
      await apiRequest("/admin/revenue/reset", {
        method: "POST",
        token: session.token,
      });
      refreshAdminData();
      onNotice("Revenue cycle reset. Order and payment records were preserved.");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setRevenueAction("idle");
    }
  }

  async function generateRevenueReport() {
    setRevenueAction("reporting");
    setError("");

    try {
      const report = await apiRequest("/admin/revenue/report", { token: session.token });
      const csvCell = (value) => `"${String(value ?? "").replace(/"/g, '""')}"`;
      const rows = [
        ["Revenue report"],
        ["Generated at", report.generatedAt],
        ["Period start", report.periodStart || "All time"],
        [],
        ["Currency totals"],
        ["Currency", "Amount"],
        ...(report.totalsByCurrency || []).map((item) => [
          item.currency,
          (item.amountCents / 100).toFixed(2),
        ]),
        [],
        ["Order ID", "Date", "Customer", "Email", "Currency", "Amount", "Payment status", "Order status"],
        ...(report.orders || []).map((order) => [
          order.id,
          order.createdAt,
          order.customerName,
          order.customerEmail,
          order.currency,
          (order.totalCents / 100).toFixed(2),
          order.paymentStatus,
          order.status,
        ]),
      ];
      const csv = rows.map((row) => row.map(csvCell).join(",")).join("\r\n");
      const reportBlob = new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8" });
      const reportUrl = URL.createObjectURL(reportBlob);
      const downloadLink = document.createElement("a");
      const reportDate = new Date().toISOString().slice(0, 10);
      downloadLink.href = reportUrl;
      downloadLink.download = `emfold-revenue-${reportDate}.csv`;
      document.body.append(downloadLink);
      downloadLink.click();
      downloadLink.remove();
      URL.revokeObjectURL(reportUrl);
      onNotice("Revenue report downloaded.");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setRevenueAction("idle");
    }
  }

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  function formatDescription(prefix, suffix = prefix, linePrefix = false) {
    const field = descriptionRef.current;
    if (!field) return;

    const start = field.selectionStart;
    const end = field.selectionEnd;
    const selectedText = form.description.slice(start, end);
    let replacement;
    let selectionStart;
    let selectionEnd;

    if (linePrefix) {
      const blockStart = form.description.lastIndexOf("\n", Math.max(start - 1, 0)) + 1;
      const nextBreak = form.description.indexOf("\n", end);
      const blockEnd = nextBreak === -1 ? form.description.length : nextBreak;
      const block = form.description.slice(blockStart, blockEnd);
      replacement = block
        .split("\n")
        .map((line, index) => `${prefix === "1. " ? `${index + 1}. ` : prefix}${line}`)
        .join("\n");
      setForm((current) => ({
        ...current,
        description: `${current.description.slice(0, blockStart)}${replacement}${current.description.slice(blockEnd)}`,
      }));
      selectionStart = blockStart;
      selectionEnd = blockStart + replacement.length;
    } else {
      const content = selectedText || "formatted text";
      replacement = `${prefix}${content}${suffix}`;
      setForm((current) => ({
        ...current,
        description: `${current.description.slice(0, start)}${replacement}${current.description.slice(end)}`,
      }));
      selectionStart = start + prefix.length;
      selectionEnd = selectionStart + content.length;
    }

    window.requestAnimationFrame(() => {
      field.focus();
      field.setSelectionRange(selectionStart, selectionEnd);
    });
  }

  function startEditProduct(product) {
    setEditingProduct(product);
    setForm({
      name: product.name ?? "",
      description: product.description ?? "",
      price: centsToInputValue(product.priceCents),
      currency: product.currency ?? "USD",
      stockQuantity: String(product.stockQuantity ?? 0),
      imageUrl: product.imageUrl ?? "",
      imageUrls: product.imageUrls?.length ? product.imageUrls : product.imageUrl ? [product.imageUrl] : [],
      imageDataUrls: [],
      imageFiles: [],
      imageFileNames: [],
    });
    setError("");
  }

  function resetProductForm() {
    setEditingProduct(null);
    setForm(emptyProductForm);
    setError("");
  }

  async function handleImageChange(event) {
    const selectedFiles = [...(event.target.files ?? [])];

    if (!selectedFiles.length) {
      return;
    }

    const files = [...form.imageFiles, ...selectedFiles].filter((file, index, allFiles) => (
      allFiles.findIndex((candidate) => (
        candidate.name === file.name
        && candidate.size === file.size
        && candidate.lastModified === file.lastModified
      )) === index
    ));

    if (form.imageUrls.length + files.length > 6) {
      setError(`You can upload up to 6 images. ${form.imageUrls.length + form.imageFiles.length} already selected.`);
      event.target.value = "";
      return;
    }

    if (files.some((file) => !["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type))) {
      setError("Every product image must be a JPEG, PNG, WebP, or GIF file.");
      event.target.value = "";
      return;
    }

    if (files.some((file) => file.size > 5 * 1024 * 1024)) {
      setError("Each product image must be 5MB or smaller.");
      event.target.value = "";
      return;
    }

    try {
      const imageDataUrls = await Promise.all(files.map(readFileAsDataUrl));
      setError("");
      setForm((current) => ({
        ...current,
        imageDataUrls,
        imageFiles: files,
        imageFileNames: files.map((file) => file.name),
      }));
      event.target.value = "";
    } catch (readError) {
      setError(readError.message);
      event.target.value = "";
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    const priceCents = priceToCents(form.price);
    const stockQuantity = Number.parseInt(form.stockQuantity, 10);

    if (priceCents === null) {
      setError("Enter a valid product price.");
      return;
    }

    if (!Number.isFinite(stockQuantity) || stockQuantity < 0) {
      setError("Enter a valid stock quantity.");
      return;
    }

    setIsSubmitting(true);

    try {
      const {
        imageUrl,
        imageUrls,
        imageDataUrls,
        usedLocalImageFallback,
      } = await getProductImagePayload(form);

      await apiRequest(editingProduct ? `/admin/products/${editingProduct.id}` : "/admin/products", {
        method: editingProduct ? "PATCH" : "POST",
        token: session.token,
        body: {
          name: form.name.trim(),
          description: form.description.trim() || undefined,
          priceCents,
          currency: form.currency.trim().toUpperCase() || "USD",
          stockQuantity,
          imageUrl,
          imageUrls,
          imageDataUrls,
        },
      });
      resetProductForm();
      refreshAdminData();
      const savedMessage = editingProduct ? "Product updated." : "Product added.";
      onNotice(usedLocalImageFallback ? `${savedMessage} Image stored locally.` : savedMessage);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setIsSubmitting(false);
    }
  }

  async function toggleProduct(product) {
    setError("");

    try {
      await apiRequest(`/admin/products/${product.id}`, {
        method: "PATCH",
        token: session.token,
        body: { isActive: !product.isActive },
      });
      refreshAdminData();
      onNotice(product.isActive ? "Product hidden from customers." : "Product published for customers.");
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function deleteProduct(product) {
    const confirmed = window.confirm(
      `Delete "${product.name}"? It will be removed from the customer catalog and kept in Deleted products.`,
    );

    if (!confirmed) {
      return;
    }

    setError("");

    try {
      const payload = await apiRequest(`/admin/products/${product.id}`, {
        method: "DELETE",
        token: session.token,
      });
      setProducts((current) => current.map((item) => (
        item.id === product.id ? payload.product : item
      )));
      if (editingProduct?.id === product.id) {
        resetProductForm();
      }
      onNotice("Product deleted from the customer catalog.");
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function updateOrderStatus(order, nextStatus) {
    setError("");

    try {
      await apiRequest(`/admin/orders/${order.id}/status`, {
        method: "PATCH",
        token: session.token,
        body: { status: nextStatus },
      });
      refreshAdminData();
      onNotice("Order status updated.");
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function replyToInquiry(inquiry) {
    const replyBody = String(inquiryReplies[inquiry.id] || "").trim();
    if (!replyBody) {
      setError("Write a reply before opening the email.");
      return;
    }

    const subject = encodeURIComponent(`Re: ${inquiry.subject}`);
    const body = encodeURIComponent(`Hi ${inquiry.name},\n\n${replyBody}\n\nRegards,\nEMFOLD`);
    window.location.href = `mailto:${inquiry.email}?subject=${subject}&body=${body}`;

    try {
      const payload = await apiRequest(`/admin/inquiries/${inquiry.id}/replied`, {
        method: "PATCH",
        token: session.token,
      });
      setInquiries((current) => current.map((item) => (
        item.id === inquiry.id ? payload.inquiry : item
      )));
      setInquiryReplies((current) => ({ ...current, [inquiry.id]: "" }));
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  const summary = dashboard?.summary ?? {};
  const paidOrders = orders.filter((order) => order.paymentStatus === "paid" || order.status === "paid");
  const pendingPayments = orders.filter((order) => order.paymentStatus !== "paid" && order.status !== "paid");
  const revenueLabel = summary.revenueByCurrency?.length
    ? summary.revenueByCurrency
        .map((item) => formatPrice(item.amountCents, item.currency))
        .join(" · ")
    : formatPrice(summary.revenueCents, "USD");
  const productPreviewUrls = [
    ...form.imageUrls.map(resolveProductImageUrl).filter(Boolean),
    ...form.imageDataUrls,
  ].slice(0, 6);
  const filteredProducts = products.filter((product) => {
    if (inventoryFilter === "active") return product.isActive && !product.isDeleted;
    if (inventoryFilter === "deleted") return product.isDeleted;
    return true;
  });

  return (
    <main className="admin-dashboard" id="top">
      <header className="admin-topbar">
        <a className="brand" href="#top" aria-label="Emfold admin home">
          <img src={logoUrl} alt="Emfold" />
        </a>
        <nav className="admin-nav" aria-label="Admin navigation">
          <a href="#admin-summary">Dashboard</a>
          <a href="#admin-products">Products</a>
          <a href="#admin-payments">Payments</a>
          <a href="#admin-customers">Customers</a>
          <a href="#admin-inquiries">Inquiries</a>
        </nav>
        <div className="header-actions">
          <span className="header-user" title={session.user.email}>{session.user.name || session.user.email}</span>
          <button className="header-cta header-button" type="button" onClick={onLogout}>Sign out</button>
        </div>
      </header>

      <section className="admin-hero" id="admin-summary" aria-labelledby="admin-dashboard-title">
        <div>
          <p className="eyebrow">Operations console</p>
          <h1 id="admin-dashboard-title">Store command center</h1>
          <p>Track catalog performance, orders, payments, and customer activity from one place.</p>
        </div>
        <button className="button button-ghost admin-refresh" type="button" onClick={refreshAdminData}>Refresh data</button>
      </section>

      {status === "loading" && <div className="admin-state" role="status">Loading admin workspace...</div>}
      {status === "error" && (
        <div className="admin-state admin-state-error" role="alert">
          <p>{error}</p>
          <button className="button button-ghost" type="button" onClick={refreshAdminData}>Retry</button>
        </div>
      )}

      {status === "ready" && (
        <>
          <section className="admin-metrics" aria-label="Sales dashboard">
            {[
              ["Revenue", revenueLabel],
              ["Total orders", summary.totalOrders ?? 0],
              ["Paid orders", summary.paidOrders ?? paidOrders.length],
              ["Pending orders", summary.pendingOrders ?? pendingPayments.length],
              ["Customers", summary.totalCustomers ?? customers.length],
              ["Active products", summary.activeProducts ?? products.filter((product) => product.isActive).length],
            ].map(([label, value]) => (
              <article className="admin-metric" key={label}>
                <span>{label}</span>
                <strong>{value}</strong>
              </article>
            ))}
          </section>

          <section className="admin-revenue-tools" aria-labelledby="admin-revenue-tools-title">
            <div>
              <p className="eyebrow">Revenue cycle</p>
              <h2 id="admin-revenue-tools-title">Revenue controls</h2>
              <p>
                Current period: {summary.revenueResetAt
                  ? `since ${formatDate(summary.revenueResetAt)}`
                  : "all recorded time"}.
                Resetting starts a new reporting period without deleting any order or payment records.
              </p>
            </div>
            <div className="admin-revenue-actions">
              <button
                className="button button-ghost"
                type="button"
                disabled={revenueAction !== "idle"}
                onClick={generateRevenueReport}
              >
                {revenueAction === "reporting" ? "Generating..." : "Download revenue report"}
              </button>
              <button
                className="button admin-reset-revenue"
                type="button"
                disabled={revenueAction !== "idle"}
                onClick={resetRevenue}
              >
                {revenueAction === "resetting" ? "Resetting..." : "Reset revenue"}
              </button>
            </div>
          </section>

          <section className="admin-section" id="admin-products" aria-labelledby="admin-products-title">
            <div className="admin-section-heading">
              <div>
                <p className="eyebrow">Catalog</p>
                <h2 id="admin-products-title">Product inventory</h2>
              </div>
              {editingProduct && (
                <button className="button button-ghost" type="button" onClick={resetProductForm}>Cancel edit</button>
              )}
            </div>

            <div className="admin-inventory-filters" aria-label="Filter product inventory">
              {[
                ["active", "Active"],
                ["deleted", "Deleted"],
                ["all", "All"],
              ].map(([value, label]) => (
                <button
                  className={inventoryFilter === value ? "is-active" : ""}
                  type="button"
                  onClick={() => setInventoryFilter(value)}
                  key={value}
                >
                  {label}
                  <span>
                    {value === "active"
                      ? products.filter((product) => product.isActive && !product.isDeleted).length
                      : value === "deleted"
                        ? products.filter((product) => product.isDeleted).length
                        : products.length}
                  </span>
                </button>
              ))}
            </div>

            <div className="admin-products-layout">
              <form className="admin-product-form" onSubmit={handleSubmit}>
                <label className="auth-field">
                  <span>Name</span>
                  <input name="name" type="text" value={form.name} onChange={handleChange} placeholder="Genesis Fold" required />
                </label>
                <label className="auth-field">
                  <span>Description</span>
                  <div className="description-format-toolbar" aria-label="Description formatting">
                    <button type="button" onClick={() => formatDescription("**")}>Bold</button>
                    <button type="button" onClick={() => formatDescription("*")}>Italic</button>
                    <button type="button" onClick={() => formatDescription("### ", "", true)}>Heading</button>
                    <button type="button" onClick={() => formatDescription("- ", "", true)}>Bullets</button>
                    <button type="button" onClick={() => formatDescription("1. ", "", true)}>Numbered</button>
                  </div>
                  <textarea
                    ref={descriptionRef}
                    name="description"
                    value={form.description}
                    onChange={handleChange}
                    placeholder="Material, edition, and finish details"
                    rows="8"
                  />
                  <small>Select text, then choose a formatting option. Formatting is previewed on the customer product page.</small>
                </label>
                <div className="admin-form-pair">
                  <label className="auth-field">
                    <span>Price</span>
                    <input name="price" type="text" inputMode="decimal" value={form.price} onChange={handleChange} placeholder="249.00" required />
                  </label>
                  <label className="auth-field">
                    <span>Currency</span>
                    <input name="currency" type="text" value={form.currency} onChange={handleChange} maxLength="3" required />
                  </label>
                </div>
                <div className="admin-form-pair">
                  <label className="auth-field">
                    <span>Stock</span>
                    <input name="stockQuantity" type="number" min="0" value={form.stockQuantity} onChange={handleChange} required />
                  </label>
                  <label className="auth-field">
                    <span>Image URL</span>
                    <input name="imageUrl" type="url" value={form.imageUrl} onChange={handleChange} placeholder="https://..." />
                  </label>
                </div>
                <label className="auth-field admin-image-upload">
                  <span>Upload images (up to 6)</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    multiple
                    onChange={handleImageChange}
                  />
                  {productPreviewUrls.length > 0 && (
                    <div className="admin-image-preview-grid" aria-label="Selected product image previews">
                      {productPreviewUrls.map((previewUrl, index) => (
                        <div
                          className="admin-image-preview"
                          style={{ backgroundImage: `url("${previewUrl}")` }}
                          aria-label={`Product image ${index + 1} preview`}
                          key={`${previewUrl}-${index}`}
                        >
                          <span>{index + 1}</span>
                        </div>
                      ))}
                    </div>
                  )}
                  <small>
                    {form.imageFileNames.length
                      ? `${form.imageFileNames.length} image${form.imageFileNames.length === 1 ? "" : "s"} selected for ${isSupabaseStorageConfigured() ? "Supabase Storage" : "local backend storage"}.`
                      : "Add images one at a time or select several together, up to 6. Max 5MB each. The first image is the cover."}
                  </small>
                </label>
                {error && <p className="auth-error" role="alert">{error}</p>}
                <motion.button
                  className="button button-primary auth-submit"
                  type="submit"
                  disabled={isSubmitting}
                  whileHover={{ y: isSubmitting ? 0 : -2 }}
                  whileTap={{ scale: isSubmitting ? 1 : 0.98 }}
                >
                  {isSubmitting ? "Saving..." : editingProduct ? "Save product" : "Add product"}
                </motion.button>
              </form>

              <div className="admin-table-wrap">
                {filteredProducts.length === 0 ? (
                  <div className="catalog-state">
                    {products.length === 0
                      ? "No products have been added yet."
                      : `No ${inventoryFilter} products.`}
                  </div>
                ) : (
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Product</th>
                        <th>Price</th>
                        <th>Stock</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredProducts.map((product) => {
                        const inventoryImageUrl = resolveProductImageUrl(product.imageUrl);

                        return (
                          <tr className={product.isDeleted ? "is-deleted" : ""} key={product.id}>
                            <td>
                              <div className="admin-product-cell">
                                {inventoryImageUrl ? (
                                  <img
                                    className="admin-product-thumb"
                                    src={inventoryImageUrl}
                                    alt={`${product.name} preview`}
                                    loading="lazy"
                                  />
                                ) : (
                                  <div className="admin-product-thumb admin-product-thumb-empty" aria-label="No product image">
                                    No image
                                  </div>
                                )}
                                <div>
                                  <strong>{product.name}</strong>
                                  <span>{product.slug}</span>
                                </div>
                              </div>
                            </td>
                            <td>{formatPrice(product.priceCents, product.currency)}</td>
                            <td>{product.stockQuantity}</td>
                            <td>
                              <span className={`admin-status ${product.isDeleted ? "is-deleted" : product.isActive ? "is-paid" : "is-muted"}`}>
                                {product.isDeleted ? "Deleted" : product.isActive ? "Active" : "Hidden"}
                              </span>
                            </td>
                            <td>
                              <div className="admin-row-actions">
                                {product.isDeleted ? (
                                  <span className="admin-deleted-note">Archived</span>
                                ) : (
                                  <>
                                    <button type="button" onClick={() => startEditProduct(product)}>Edit</button>
                                    <button type="button" onClick={() => toggleProduct(product)}>{product.isActive ? "Hide" : "Publish"}</button>
                                    <button className="is-danger" type="button" onClick={() => deleteProduct(product)}>Delete</button>
                                  </>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          </section>

          <section className="admin-section" id="admin-payments" aria-labelledby="admin-payments-title">
            <div className="admin-section-heading">
              <div>
                <p className="eyebrow">Cash on delivery</p>
                <h2 id="admin-payments-title">Delivery and collection flow</h2>
              </div>
            </div>
            <div className="admin-table-wrap">
              {orders.length === 0 ? (
                <div className="catalog-state">No orders have been placed yet.</div>
              ) : (
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Order</th>
                      <th>Customer</th>
                      <th>Total</th>
                      <th>Delivery details</th>
                      <th>Collection</th>
                      <th>Status</th>
                      <th>Created</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map((order) => (
                      <tr key={order.id}>
                        <td><strong>{order.id.slice(-8).toUpperCase()}</strong></td>
                        <td>{order.shippingAddress?.fullName || order.customer?.email || "Unknown customer"}</td>
                        <td>{formatPrice(order.totalCents, order.currency)}</td>
                        <td>
                          <div className="admin-delivery-details">
                            <strong>{order.shippingAddress?.phone || "No phone"}</strong>
                            <span>
                              {[
                                order.shippingAddress?.addressLine1,
                                order.shippingAddress?.addressLine2,
                                order.shippingAddress?.city,
                                order.shippingAddress?.district,
                                order.shippingAddress?.postalCode,
                              ].filter(Boolean).join(", ") || "No delivery address"}
                            </span>
                            {order.shippingAddress?.instructions && <small>{order.shippingAddress.instructions}</small>}
                          </div>
                        </td>
                        <td>
                          <span className={`admin-status ${order.paymentStatus === "paid" ? "is-paid" : "is-pending"}`}>
                            {order.paymentStatus === "paid" ? "Collected" : "Due on delivery"}
                          </span>
                        </td>
                        <td>
                          <select value={order.status} onChange={(event) => updateOrderStatus(order, event.target.value)}>
                            {["pending", "confirmed", "dispatched", "delivered", "cancelled", "paid", "fulfilled"].map((statusOption) => (
                              <option value={statusOption} key={statusOption}>{statusOption}</option>
                            ))}
                          </select>
                        </td>
                        <td>{formatDate(order.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </section>

          <section className="admin-section" id="admin-customers" aria-labelledby="admin-customers-title">
            <div className="admin-section-heading">
              <div>
                <p className="eyebrow">Customers</p>
                <h2 id="admin-customers-title">Customer directory</h2>
              </div>
              <span className="admin-summary-pill">{customers.length} customers</span>
            </div>
            <div className="admin-table-wrap">
              {customers.length === 0 ? (
                <div className="catalog-state">No customer accounts yet.</div>
              ) : (
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Role</th>
                      <th>Created</th>
                    </tr>
                  </thead>
                  <tbody>
                    {customers.map((customer) => (
                      <tr key={customer.id}>
                        <td><strong>{customer.name || "Customer"}</strong></td>
                        <td>{customer.email}</td>
                        <td>{customer.role}</td>
                        <td>{formatDate(customer.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </section>

          <section className="admin-section" id="admin-inquiries" aria-labelledby="admin-inquiries-title">
            <div className="admin-section-heading">
              <div>
                <p className="eyebrow">Customer care</p>
                <h2 id="admin-inquiries-title">Customer inquiries</h2>
              </div>
              <span className="admin-summary-pill">
                {inquiries.filter((inquiry) => inquiry.status === "new").length} new
              </span>
            </div>
            {inquiries.length === 0 ? (
              <div className="catalog-state">No customer inquiries yet.</div>
            ) : (
              <div className="admin-inquiries-list">
                {inquiries.map((inquiry) => (
                  <article className={`admin-inquiry-card ${inquiry.status === "replied" ? "is-replied" : ""}`} key={inquiry.id}>
                    <div className="admin-inquiry-heading">
                      <div>
                        <span>{inquiry.topic}</span>
                        <h3>{inquiry.subject}</h3>
                      </div>
                      <span className={`admin-status ${inquiry.status === "replied" ? "is-paid" : "is-pending"}`}>
                        {inquiry.status}
                      </span>
                    </div>
                    <p className="admin-inquiry-message">{inquiry.message}</p>
                    <label className="admin-inquiry-reply">
                      <span>Reply body</span>
                      <textarea
                        value={inquiryReplies[inquiry.id] || ""}
                        onChange={(event) => setInquiryReplies((current) => ({
                          ...current,
                          [inquiry.id]: event.target.value,
                        }))}
                        rows="5"
                        placeholder={`Write your reply to ${inquiry.name}...`}
                      />
                    </label>
                    <div className="admin-inquiry-footer">
                      <div>
                        <strong>{inquiry.name}</strong>
                        <a href={`mailto:${inquiry.email}`}>{inquiry.email}</a>
                        {inquiry.phone && <a href={`tel:${inquiry.phone}`}>{inquiry.phone}</a>}
                        <span>{formatDate(inquiry.createdAt)}</span>
                      </div>
                      <button
                        className="button button-primary"
                        type="button"
                        disabled={!String(inquiryReplies[inquiry.id] || "").trim()}
                        onClick={() => replyToInquiry(inquiry)}
                      >
                        {inquiry.status === "replied" ? "Reply again" : "Reply by email"}
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </main>
  );
}

function Contact() {
  const [note, setNote] = useState("");
  const [isSending, setIsSending] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const formData = new FormData(formElement);
    setIsSending(true);
    setNote("");

    try {
      await apiRequest("/inquiries", {
        method: "POST",
        body: {
          name: formData.get("name"),
          email: formData.get("email"),
          phone: formData.get("phone"),
          topic: formData.get("topic"),
          subject: formData.get("subject"),
          message: formData.get("message"),
        },
      });
      setNote("Thank you. Your enquiry has been sent to EMFOLD.");
      formElement.reset();
    } catch (requestError) {
      setNote(requestError.message);
    } finally {
      setIsSending(false);
    }
  }

  return (
    <section className="reserve contact section-snap" id="contact" aria-labelledby="contact-title">
      <div className="reserve-shell contact-shell">
        <Reveal className="reserve-panel contact-panel">
          <p className="eyebrow">Contact us</p>
          <h2 id="contact-title">How can we help?</h2>
          <p>
            Ask about a product, an existing order, custom requirements, or a
            potential retail partnership. We will direct your enquiry to the
            right person.
          </p>
          <a className="contact-email-link" href="mailto:contact.emfold@gmail.com">contact.emfold@gmail.com</a>
          <p className="contact-response-note">We usually respond within one business day.</p>
        </Reveal>
        <Reveal className="contact-form-panel">
          <form className="contact-form" onSubmit={handleSubmit}>
            <div className="contact-form-pair">
              <label>
                <span>Name</span>
                <input name="name" type="text" autoComplete="name" required />
              </label>
              <label>
                <span>Email</span>
                <input name="email" type="email" autoComplete="email" required />
              </label>
            </div>
            <div className="contact-form-pair">
              <label>
                <span>Phone</span>
                <input name="phone" type="tel" autoComplete="tel" />
              </label>
              <label>
                <span>Enquiry type</span>
                <select name="topic" defaultValue="Product enquiry">
                  <option>Product enquiry</option>
                  <option>Order support</option>
                  <option>Custom request</option>
                  <option>Retail partnership</option>
                  <option>Other</option>
                </select>
              </label>
            </div>
            <label>
              <span>Subject</span>
              <input name="subject" type="text" required />
            </label>
            <label>
              <span>Message</span>
              <textarea name="message" rows="6" required />
            </label>
            <motion.button className="button button-primary" type="submit" disabled={isSending} whileHover={{ y: isSending ? 0 : -2 }} whileTap={{ scale: isSending ? 1 : 0.98 }}>
              {isSending ? "Sending..." : "Send enquiry"}
            </motion.button>
            <p className="form-note" role="status" aria-live="polite">{note}</p>
          </form>
        </Reveal>
      </div>
    </section>
  );
}

function Footer({ storefrontSubpageOpen = false }) {
  const year = new Date().getFullYear();
  const storefrontHref = (href) => (
    storefrontSubpageOpen && href.startsWith("#") ? buildStorefrontHref(href) : href
  );

  return (
    <footer className="site-footer" id="business" aria-labelledby="footer-title">
      <div className="footer-main">
        <h2 id="footer-title" className="sr-only">EMFOLD business footer</h2>
        <Reveal className="footer-brand-panel">
          <a className="footer-brand-mark" href={storefrontHref("#top")} aria-label="Back to EMFOLD home">
            <img src={logoUrl} alt="Emfold" />
          </a>
          <p className="footer-kicker">Luxury smart wallets</p>
          <p>
            Premium carry, discreet security, and priority access for owners,
            partners, and early supporters.
          </p>
          <a className="footer-primary-link" href={storefrontHref("#contact")}>Contact EMFOLD</a>
        </Reveal>

        <motion.div
          className="footer-link-grid"
          variants={stagger}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.18 }}
        >
          {footerColumns.map(({ title, links }) => (
            <motion.nav className="footer-link-column" variants={fadeUp} aria-label={title} key={title}>
              <h3>{title}</h3>
              {links.map(([label, href]) => (
                <a href={storefrontHref(href)} key={label}>{label}</a>
              ))}
            </motion.nav>
          ))}
        </motion.div>
      </div>

      <div className="footer-bottom">
        <p>Copyright {year} EMFOLD. Genesis collection in development.</p>
        <div className="footer-legal">
          <a href={storefrontHref("#contact")}>Terms</a>
          <a href={storefrontHref("#contact")}>Privacy</a>
          <a href={storefrontHref("#contact")}>Contact</a>
        </div>
      </div>
    </footer>
  );
}

function App() {
  const [session, setSession] = useState(() => readStoredSession());
  const [authMode, setAuthMode] = useState(null);
  const [authNotice, setAuthNotice] = useState("");
  const [catalog, setCatalog] = useState({ products: [], status: "idle", error: "" });
  const [catalogRefresh, setCatalogRefresh] = useState(0);
  const [selectedProductKey, setSelectedProductKey] = useState(() => readProductKeyFromLocation());
  const [cartViewOpen, setCartViewOpen] = useState(() => readCartViewFromLocation());
  const [ordersViewOpen, setOrdersViewOpen] = useState(() => readOrdersViewFromLocation());
  const [productView, setProductView] = useState({
    product: null,
    status: selectedProductKey ? "loading" : "idle",
    error: "",
  });
  const [productRefresh, setProductRefresh] = useState(0);
  const [cartState, setCartState] = useState(() => ({
    cart: readGuestCart(),
    status: "ready",
    error: "",
  }));
  const [cartRefresh, setCartRefresh] = useState(0);
  const [checkoutState, setCheckoutState] = useState({ status: "idle", error: "", order: null });
  const returnFocusProductKey = useRef(selectedProductKey);
  const returnFocusView = useRef(cartViewOpen ? "cart" : selectedProductKey ? "product" : null);
  const cartSync = useRef({ token: null, promise: null });
  const activeSessionToken = useRef(session?.token || null);
  const accountCartQueue = useRef(Promise.resolve());
  const checkoutLock = useRef(false);
  const [pendingCheckout, setPendingCheckout] = useState(() => (
    readStoredCheckout(session?.user?.id)
  ));

  function resetCheckoutKey() {
    setPendingCheckout(null);
    clearStoredCheckoutKey(session?.user?.id);
  }

  function restoreCollectionFocus() {
    window.requestAnimationFrame(() => {
      document.getElementById("collection")?.scrollIntoView();
      const productLink = [...document.querySelectorAll(".product-card-link")]
        .find((link) => link.dataset.productKey === returnFocusProductKey.current);
      (productLink || document.getElementById("collection-title"))?.focus({ preventScroll: true });
    });
  }

  function restoreCartButtonFocus() {
    window.requestAnimationFrame(() => {
      document.getElementById("floating-cart-button")?.focus({ preventScroll: true });
    });
  }

  function cacheAccountCart(token, cart) {
    cartSync.current = {
      token,
      promise: Promise.resolve({ cart, failedCount: 0 }),
    };
  }

  function loadAccountCart(token, userId) {
    if (cartSync.current.token === token && cartSync.current.promise) {
      return cartSync.current.promise;
    }

    const promise = (async () => {
      const mergeClaim = await acquireGuestCartMergeClaim(userId);
      const guestCart = mergeClaim?.cart || createEmptyCart();
      let latestCart;
      let failedCount = 0;

      if (mergeClaim) {
        const payload = await apiRequest("/cart/merge", {
          method: "POST",
          token,
          body: {
            items: guestCart.items.map((item) => ({
              productId: item.productId,
              quantity: item.quantity,
            })),
          },
        });
        latestCart = payload.cart;
        const rejectedIds = new Set(payload.rejectedProductIds || []);
        const rejectedItems = guestCart.items.filter((item) => (
          rejectedIds.has(item.productId)
        ));
        const remainingGuestCart = await withGuestCartMergeLock(() => {
          const currentClaim = readGuestCartMergeClaim();

          if (currentClaim?.id !== mergeClaim.id) {
            return readGuestCart();
          }

          const cart = createCart([
            ...readGuestCart().items,
            ...rejectedItems,
          ]);

          if (cart.items.length > 0) {
            persistGuestCart(cart);
          } else {
            clearGuestCart();
          }

          clearGuestCartMergeClaim(mergeClaim.id);
          return cart;
        });

        failedCount = remainingGuestCart.items.length;

        if (!activeSessionToken.current) {
          setCartState({ cart: remainingGuestCart, status: "ready", error: "" });
        }
      } else {
        const payload = await apiRequest("/cart", { token });
        latestCart = payload.cart;
      }

      return { cart: latestCart, failedCount };
    })();

    cartSync.current = { token, promise };
    return promise;
  }

  function queueAccountCartMutation(token, operation) {
    if (checkoutLock.current) {
      return Promise.reject(new Error("Payment is already processing."));
    }

    const task = accountCartQueue.current
      .catch(() => undefined)
      .then(async () => {
        if (activeSessionToken.current !== token) {
          throw new Error("Your session changed. Please try again.");
        }

        try {
          await loadAccountCart(token, session?.user?.id);
        } catch (requestError) {
          if (activeSessionToken.current === token) {
            cartSync.current = { token: null, promise: null };
          }

          requestError.cartSyncFailed = true;
          throw requestError;
        }
        const result = await operation();

        if (activeSessionToken.current !== token) {
          throw new Error("Your session changed. Please try again.");
        }

        return result;
      });

    accountCartQueue.current = task;
    return task;
  }

  useEffect(() => {
    activeSessionToken.current = session?.token || null;

    if (!session?.token) {
      checkoutLock.current = false;
    }
  }, [session?.token]);

  useEffect(() => {
    function handleGuestCartStorage(event) {
      if (event.key === GUEST_CART_STORAGE_KEY && !activeSessionToken.current) {
        setCartState({ cart: readGuestCart(), status: "ready", error: "" });
      }
    }

    window.addEventListener("storage", handleGuestCartStorage);
    return () => window.removeEventListener("storage", handleGuestCartStorage);
  }, []);

  useEffect(() => {
    if (!session?.token) {
      return undefined;
    }

    let isActive = true;

    apiRequest("/auth/me", { token: session.token })
      .then(({ user }) => {
        if (!isActive) {
          return;
        }

        const freshSession = { ...session, user };
        setSession(freshSession);
        persistSession(freshSession);
      })
      .catch((requestError) => {
        if (!isActive) {
          return;
        }

        if (requestError.status !== 401) {
          setAuthNotice("We could not refresh your account. Your session is still available.");
          return;
        }

        clearStoredSession();
        activeSessionToken.current = null;
        accountCartQueue.current = Promise.resolve();
        checkoutLock.current = false;
        setPendingCheckout(null);
        setSession(null);
      });

    return () => {
      isActive = false;
    };
  }, [session?.token]);

  useEffect(() => {
    if (!authNotice) {
      return undefined;
    }

    const timeout = window.setTimeout(() => setAuthNotice(""), 4200);
    return () => window.clearTimeout(timeout);
  }, [authNotice]);

  useEffect(() => {
    function handlePopState() {
      const nextProductKey = readProductKeyFromLocation();
      const nextCartViewOpen = readCartViewFromLocation();
      const nextOrdersViewOpen = readOrdersViewFromLocation();
      setSelectedProductKey(nextProductKey);
      setCartViewOpen(nextCartViewOpen);
      setOrdersViewOpen(nextOrdersViewOpen);
      setProductView({
        product: null,
        status: nextProductKey ? "loading" : "idle",
        error: "",
      });

      if (nextOrdersViewOpen) {
        returnFocusView.current = "orders";
      } else if (nextCartViewOpen) {
        returnFocusView.current = "cart";
      } else if (nextProductKey) {
        returnFocusView.current = "product";
      }

      if (!nextProductKey && !nextCartViewOpen && !nextOrdersViewOpen) {
        if (returnFocusView.current === "cart") {
          restoreCartButtonFocus();
        } else {
          restoreCollectionFocus();
        }
      }
    }

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  useEffect(() => {
    if (!selectedProductKey || cartViewOpen || session?.user?.role === "admin") {
      return undefined;
    }

    const currentProductKey = productView.product?.slug || productView.product?.id;

    if (productView.status === "ready" && currentProductKey === selectedProductKey) {
      return undefined;
    }

    let isActive = true;
    setProductView({ product: null, status: "loading", error: "" });

    apiRequest(`/products/${encodeURIComponent(selectedProductKey)}`)
      .then(({ product }) => {
        if (isActive) {
          setProductView({ product, status: "ready", error: "" });
        }
      })
      .catch((requestError) => {
        if (isActive) {
          setProductView({ product: null, status: "error", error: requestError.message });
        }
      });

    return () => {
      isActive = false;
    };
  }, [cartViewOpen, productRefresh, selectedProductKey, session?.user?.role]);

  useEffect(() => {
    if (session?.user?.role === "admin") {
      return undefined;
    }

    let isActive = true;
    setCatalog((current) => ({ ...current, status: "loading", error: "" }));

    apiRequest("/products")
      .then(({ products: liveProducts }) => {
        if (!isActive) {
          return;
        }

        setCatalog({ products: liveProducts, status: "ready", error: "" });
      })
      .catch((requestError) => {
        if (!isActive) {
          return;
        }

        setCatalog({ products: [], status: "error", error: requestError.message });
      });

    return () => {
      isActive = false;
    };
  }, [catalogRefresh, session?.user?.role]);

  useEffect(() => {
    if (session?.token || catalog.status !== "ready") {
      return undefined;
    }

    let isActive = true;
    const guestCart = readGuestCart();
    const productsById = new Map(catalog.products.map((product) => [product.id, product]));
    Promise.all(guestCart.items.map(async (item) => {
      let product = productsById.get(item.productId);

      if (!product) {
        try {
          const payload = await apiRequest(`/products/${encodeURIComponent(item.productId)}`);
          product = payload.product;
        } catch {
          return { ...item, stockQuantity: 0 };
        }
      }

      return {
        ...item,
        name: product.name,
        slug: product.slug,
        priceCents: product.priceCents,
        currency: product.currency,
        imageUrl: product.imageUrl,
        stockQuantity: product.stockQuantity,
      };
    })).then((refreshedItems) => {
      if (!isActive) {
        return;
      }

      const refreshedItemsById = new Map(
        refreshedItems.map((item) => [item.productId, item]),
      );
      const latestGuestCart = readGuestCart();
      const cart = createCart(latestGuestCart.items.map((item) => {
        const refreshedItem = refreshedItemsById.get(item.productId);

        if (!refreshedItem) {
          return item;
        }

        return {
          ...item,
          name: refreshedItem.name,
          slug: refreshedItem.slug,
          priceCents: refreshedItem.priceCents,
          currency: refreshedItem.currency,
          imageUrl: refreshedItem.imageUrl,
          stockQuantity: refreshedItem.stockQuantity,
        };
      }));
      setCartState({ cart, status: "ready", error: "" });
    });

    return () => {
      isActive = false;
    };
  }, [catalog.products, catalog.status, session?.token]);

  useEffect(() => {
    if (session?.user?.role === "admin") {
      return undefined;
    }

    if (!session?.token) {
      cartSync.current = { token: null, promise: null };
      setCartState({ cart: readGuestCart(), status: "ready", error: "" });
      setCheckoutState({ status: "idle", error: "", order: null });
      return undefined;
    }

    let isActive = true;
    setCartState((current) => ({ ...current, status: "loading", error: "" }));

    loadAccountCart(session.token, session.user.id)
      .then(({ cart, failedCount }) => {
        if (!isActive) {
          return;
        }

        setCartState({ cart, status: "ready", error: "" });

        if (failedCount > 0) {
          setAuthNotice(`${failedCount} guest cart ${failedCount === 1 ? "item could" : "items could"} not be moved to your account.`);
        }
      })
      .catch((requestError) => {
        if (isActive) {
          cartSync.current = { token: null, promise: null };
          setCartState((current) => ({ ...current, status: "error", error: requestError.message }));
        }
      });

    return () => {
      isActive = false;
    };
  }, [cartRefresh, session?.token, session?.user?.role]);

  function handleAuthSuccess(nextSession, message) {
    activeSessionToken.current = nextSession.token;
    accountCartQueue.current = Promise.resolve();
    checkoutLock.current = false;
    setPendingCheckout(readStoredCheckout(nextSession.user.id));
    setSession(nextSession);
    persistSession(nextSession);
    setAuthMode(null);
    setAuthNotice(message);
  }

  function handleLogout() {
    clearStoredSession();
    activeSessionToken.current = null;
    accountCartQueue.current = Promise.resolve();
    checkoutLock.current = false;
    setPendingCheckout(null);
    setSession(null);
    setSelectedProductKey(null);
    setCartViewOpen(false);
    setOrdersViewOpen(false);
    setAuthNotice("You are signed out.");
    window.history.replaceState({}, "", buildStorefrontHref("#opening-title"));
    window.requestAnimationFrame(() => {
      const openingTitle = document.getElementById("opening-title");
      openingTitle?.scrollIntoView();
      openingTitle?.focus({ preventScroll: true });
    });
  }

  function refreshCatalog() {
    setCatalogRefresh((current) => current + 1);
  }

  function openProduct(product) {
    const productKey = product.slug || product.id;
    const storefrontUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    window.history.pushState(
      { product: productKey, storefrontUrl },
      "",
      buildProductHref(productKey),
    );
    returnFocusProductKey.current = productKey;
    returnFocusView.current = "product";
    setCartViewOpen(false);
    setProductView({ product, status: "ready", error: "" });
    setSelectedProductKey(productKey);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function closeProduct() {
    if (window.history.state?.storefrontUrl) {
      window.history.back();
      return;
    }

    window.history.replaceState({}, "", buildStorefrontHref("#collection"));
    setSelectedProductKey(null);
    setProductView({ product: null, status: "idle", error: "" });
    restoreCollectionFocus();
  }

  function retryProduct() {
    setProductView((current) => ({ ...current, status: "loading", error: "" }));
    setProductRefresh((current) => current + 1);
  }

  function openCart() {
    const returnUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    window.history.pushState({ cartReturnUrl: returnUrl }, "", buildCartHref());
    returnFocusView.current = "cart";
    setSelectedProductKey(null);
    setOrdersViewOpen(false);
    setProductView({ product: null, status: "idle", error: "" });
    setCartViewOpen(true);
    setCheckoutState({ status: "idle", error: "", order: null });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function openOrders() {
    const returnUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    window.history.pushState({ ordersReturnUrl: returnUrl }, "", buildOrdersHref());
    returnFocusView.current = "orders";
    setSelectedProductKey(null);
    setProductView({ product: null, status: "idle", error: "" });
    setCartViewOpen(false);
    setOrdersViewOpen(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function closeOrders() {
    if (window.history.state?.ordersReturnUrl) {
      window.history.back();
      return;
    }

    window.history.replaceState({}, "", buildStorefrontHref("#collection"));
    setOrdersViewOpen(false);
    window.requestAnimationFrame(() => {
      document.getElementById("collection")?.scrollIntoView();
    });
  }

  function closeCart() {
    if (window.history.state?.cartReturnUrl) {
      window.history.back();
      return;
    }

    window.history.replaceState({}, "", buildStorefrontHref("#collection"));
    setCartViewOpen(false);
    setCheckoutState({ status: "idle", error: "", order: null });
    window.requestAnimationFrame(() => {
      document.getElementById("collection")?.scrollIntoView();
      document.getElementById("floating-cart-button")?.focus({ preventScroll: true });
    });
  }

  function retryCart() {
    if (!session?.token) {
      setCartState({ cart: readGuestCart(), status: "ready", error: "" });
      return;
    }

    cartSync.current = { token: null, promise: null };
    setCartState((current) => ({ ...current, status: "loading", error: "" }));
    setCartRefresh((current) => current + 1);
  }

  async function addToCart(product, quantity) {
    setCheckoutState({ status: "idle", error: "", order: null });

    if (!session?.token) {
      const cart = addGuestCartProduct(cartState.cart, product, quantity);
      resetCheckoutKey();
      setCartState({ cart, status: "ready", error: "" });
      setAuthNotice(`${product.name} is in your cart.`);
      return cart;
    }

    const token = session.token;
    setCartState((current) => ({ ...current, status: "updating", error: "" }));

    try {
      const payload = await queueAccountCartMutation(token, () => apiRequest("/cart/items", {
        method: "POST",
        token,
        body: { productId: product.id, quantity },
      }));
      resetCheckoutKey();
      cacheAccountCart(token, payload.cart);
      setCartState({ cart: payload.cart, status: "ready", error: "" });
      setAuthNotice(`${product.name} is in your cart.`);
      return payload.cart;
    } catch (requestError) {
      if (activeSessionToken.current === token) {
        setCartState((current) => ({
          ...current,
          status: requestError.cartSyncFailed ? "error" : "ready",
          error: requestError.cartSyncFailed ? requestError.message : "",
        }));
      }
      throw requestError;
    }
  }

  async function updateCartQuantity(productId, quantity) {
    setCheckoutState({ status: "idle", error: "", order: null });

    if (!session?.token) {
      const cart = updateGuestCartQuantity(cartState.cart, productId, quantity);
      resetCheckoutKey();
      setCartState({ cart, status: "ready", error: "" });
      return cart;
    }

    const token = session.token;
    setCartState((current) => ({ ...current, status: "updating", error: "" }));

    try {
      const payload = await queueAccountCartMutation(token, () => apiRequest(
        `/cart/items/${encodeURIComponent(productId)}`,
        {
          method: "PATCH",
          token,
          body: { quantity },
        },
      ));
      resetCheckoutKey();
      cacheAccountCart(token, payload.cart);
      setCartState({ cart: payload.cart, status: "ready", error: "" });
      return payload.cart;
    } catch (requestError) {
      if (activeSessionToken.current === token) {
        setCartState((current) => ({
          ...current,
          status: requestError.cartSyncFailed ? "error" : "ready",
          error: requestError.cartSyncFailed ? requestError.message : "",
        }));
      }
      throw requestError;
    }
  }

  async function removeCartItem(productId) {
    setCheckoutState({ status: "idle", error: "", order: null });

    if (!session?.token) {
      const cart = removeGuestCartProduct(cartState.cart, productId);
      resetCheckoutKey();
      setCartState({ cart, status: "ready", error: "" });
      return cart;
    }

    const token = session.token;
    setCartState((current) => ({ ...current, status: "updating", error: "" }));

    try {
      const payload = await queueAccountCartMutation(token, () => apiRequest(
        `/cart/items/${encodeURIComponent(productId)}`,
        {
          method: "DELETE",
          token,
        },
      ));
      resetCheckoutKey();
      cacheAccountCart(token, payload.cart);
      setCartState({ cart: payload.cart, status: "ready", error: "" });
      return payload.cart;
    } catch (requestError) {
      if (activeSessionToken.current === token) {
        setCartState((current) => ({
          ...current,
          status: requestError.cartSyncFailed ? "error" : "ready",
          error: requestError.cartSyncFailed ? requestError.message : "",
        }));
      }
      throw requestError;
    }
  }

  function requireLoginForPayment() {
    setAuthNotice("Log in or register to place a cash on delivery order.");
    setAuthMode("login");
  }

  function discardPendingCheckout() {
    resetCheckoutKey();
    setCheckoutState({ status: "idle", error: "", order: null });
  }

  async function checkout(shippingAddress) {
    if (!session?.token) {
      requireLoginForPayment();
      return;
    }

    if (checkoutLock.current) {
      return;
    }

    const token = session.token;
    const expectedCartFingerprint = pendingCheckout?.fingerprint
      || cartState.cart?.fingerprint;

    if (!/^[a-f0-9]{64}$/.test(expectedCartFingerprint || "")) {
      setCheckoutState({
        status: "error",
        error: "Refresh your cart before placing the order.",
        order: null,
      });
      return;
    }

    const checkoutAttempt = pendingCheckout || {
      key: createCheckoutKey(),
      fingerprint: expectedCartFingerprint,
    };
    const currentCheckoutKey = checkoutAttempt.key;
    setPendingCheckout(checkoutAttempt);
    persistCheckout(session.user.id, checkoutAttempt);
    checkoutLock.current = true;
    setCheckoutState({ status: "loading", error: "", order: null });

    try {
      await accountCartQueue.current.catch(() => undefined);

      if (activeSessionToken.current !== token) {
        throw new Error("Your session changed. Please try again.");
      }

      const payload = await apiRequest("/checkout/cash-on-delivery", {
        method: "POST",
        token,
        body: {
          checkoutKey: currentCheckoutKey,
          expectedCartFingerprint,
          shippingAddress,
        },
      });

      if (activeSessionToken.current !== token) {
        return;
      }

      let currentCart = payload.replayed ? cartState.cart : createEmptyCart();

      try {
        const cartPayload = await apiRequest("/cart", { token });
        currentCart = cartPayload.cart;
      } catch {
        // Preserve visible newer items if an order replay succeeds while cart refresh is unavailable.
      }

      if (activeSessionToken.current !== token) {
        return;
      }

      cacheAccountCart(token, currentCart);
      setCartState({ cart: currentCart, status: "ready", error: "" });
      setCheckoutState({ status: "success", error: "", order: payload.order });
      setAuthNotice("Cash on delivery order confirmed.");
      setCatalogRefresh((current) => current + 1);
      resetCheckoutKey();
    } catch (requestError) {
      if (activeSessionToken.current === token) {
        let refreshedCart = null;

        try {
          const payload = await apiRequest("/cart", { token });
          refreshedCart = payload.cart;

          if (activeSessionToken.current === token) {
            cacheAccountCart(token, payload.cart);
            setCartState({ cart: payload.cart, status: "ready", error: "" });
          }
        } catch {
          // Keep the last visible cart if the API is temporarily unavailable.
        }

        if (
          requestError.status === 409
          || (requestError.status === 400 && refreshedCart?.items?.length === 0)
        ) {
          resetCheckoutKey();
        }

        setCheckoutState({ status: "error", error: requestError.message, order: null });
      }
    } finally {
      checkoutLock.current = false;
    }
  }

  if (session?.user?.role === "admin") {
    return (
      <div className="page-shell">
        {authNotice && <div className="auth-toast" role="status" aria-live="polite">{authNotice}</div>}
        <AdminDashboard
          session={session}
          onLogout={handleLogout}
          onNotice={setAuthNotice}
        />
      </div>
    );
  }

  const productViewOpen = Boolean(selectedProductKey) && !cartViewOpen && !ordersViewOpen;
  const storefrontSubpageOpen = productViewOpen || cartViewOpen || ordersViewOpen;

  return (
    <div className="page-shell">
      <Header
        user={session?.user}
        onOpenAuth={setAuthMode}
        onLogout={handleLogout}
        onOpenOrders={openOrders}
        storefrontSubpageOpen={storefrontSubpageOpen}
      />
      {authNotice && <div className="auth-toast" role="status" aria-live="polite">{authNotice}</div>}
      {authMode && (
        <AuthDialog
          mode={authMode}
          onClose={() => setAuthMode(null)}
          onModeChange={setAuthMode}
          onSuccess={handleAuthSuccess}
        />
      )}
      {ordersViewOpen ? (
        <OrdersPage token={session?.token} onBack={closeOrders} />
      ) : cartViewOpen ? (
        <CartPage
          cart={cartState.cart}
          status={cartState.status}
          error={cartState.error}
          isAuthenticated={Boolean(session?.token && session?.user?.role === "customer")}
          customer={session?.user}
          hasPendingCheckout={Boolean(pendingCheckout)}
          checkoutState={checkoutState}
          onBack={closeCart}
          onRetry={retryCart}
          onUpdateQuantity={updateCartQuantity}
          onRemove={removeCartItem}
          onRequireLogin={requireLoginForPayment}
          onCheckout={checkout}
          onDiscardPendingCheckout={discardPendingCheckout}
        />
      ) : productViewOpen ? (
        <ProductDetail
          product={productView.product}
          status={productView.status}
          error={productView.error}
          onRetry={retryProduct}
          onBack={closeProduct}
          onAddToCart={addToCart}
        />
      ) : (
        <main id="top">
          <Opening />
          <Hero />
          <Spotlight />
          <Craft />
          <Collection
            products={catalog.products}
            status={catalog.status}
            error={catalog.error}
            onRetry={refreshCatalog}
            onViewProduct={openProduct}
          />
          <Contact />
        </main>
      )}
      {!cartViewOpen && !ordersViewOpen && <FloatingCartButton cart={cartState.cart} onOpenCart={openCart} />}
      <Footer storefrontSubpageOpen={storefrontSubpageOpen} />
    </div>
  );
}

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
