import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { motion } from "framer-motion";
import {
  isSupabaseStorageConfigured,
  uploadProductImage,
} from "./supabaseStorage.js";
import "../styles.css";
import logoUrl from "../assets/emfold-logo-handwritten.png";
import walletHeroUrl from "../assets/emfold-wallet-hero.png";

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

const openingTracks = [
  "01.INTELLIGENT CARRY",
  "02.LEATHER CORE",
  "03.PRIVATE SIGNAL",
  "04.EDITION ACCESS",
  "05.SECURE FOLD",
  "06.EMFOLD OS",
];

const romanTracks = [
  "I.LAUNCH",
  "II.CRAFT",
  "III.SECURITY",
  "IV.EDITION",
  "V.ACCESS",
  "VI.RESERVE",
];

const tickerItems = [
  "HOT DROP: GENESIS FOLD",
  "LUXURY SMART WALLETS",
  "PRIVATE BY DESIGN",
  "BUILT FOR EVERYDAY ACCESS",
  "FIRST EDITION RESERVE",
];

const launchStats = [
  ["01", "RFID shielded"],
  ["02", "Titanium spine"],
  ["03", "Owner signal"],
  ["04", "Private release"],
];

const spotlightTiles = [
  {
    tag: "HOT",
    title: "Founder Edition",
    body: "A matte black smart wallet with a metal spine, fast card access, and a private first-drop list.",
  },
  {
    tag: "SECURITY",
    title: "Owner Signal",
    body: "Discreet proximity awareness and recovery cues designed to feel like confidence, not equipment.",
  },
  {
    tag: "MATERIAL",
    title: "Full-Grain Shell",
    body: "Structured leather, clean edges, and a tactile fold tuned for jacket or trouser carry.",
  },
  {
    tag: "ACCESS",
    title: "Drop Pass",
    body: "Early members get prototype notes, edition previews, and priority release windows.",
  },
];

const craftFeatures = [
  ["01", "Full-grain leather", "Selected for tight grain, slow patina, and a firm fold that keeps a crisp silhouette."],
  ["02", "Metal spine", "A brushed titanium rail gives the wallet structure without turning it into hardware."],
  ["03", "Quick access bay", "Cards, cash, and private modules sit in a compact layout made for repeated daily use."],
];

const techRows = [
  ["RFID shield layer", "Always on"],
  ["Proximity alert", "Optional"],
  ["Encrypted owner tag", "Private"],
  ["Magnetic quick access", "Precise"],
  ["Drop member pass", "Reserved"],
];

const productSwatches = ["obsidian", "nickel", "verdant"];

const accessLinks = [
  ["Prototype notes", "Material tests, mechanism updates, and behind-the-scenes release progress."],
  ["Edition windows", "Private timing for the Genesis Fold, colorways, and small production batches."],
  ["Owner services", "Setup guidance, care workflows, and priority support for first-drop members."],
];

const footerColumns = [
  {
    title: "Emfold",
    links: [
      ["Genesis Fold", "#spotlight"],
      ["Craft", "#craft"],
      ["Technology", "#technology"],
      ["First collection", "#collection"],
    ],
  },
  {
    title: "Owner care",
    links: [
      ["Reserve access", "#reserve"],
      ["Material care", "#craft"],
      ["Security stack", "#technology"],
      ["Edition updates", "#collection"],
    ],
  },
  {
    title: "Company",
    links: [
      ["Retail enquiries", "mailto:hello@emfold.com"],
      ["Press requests", "mailto:hello@emfold.com"],
      ["Partnerships", "mailto:hello@emfold.com"],
      ["Contact", "mailto:hello@emfold.com"],
    ],
  },
];

const API_BASE_URL = (import.meta.env.VITE_API_URL || "/api").replace(/\/$/, "");
const AUTH_STORAGE_KEY = "emfold.auth";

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
    throw new Error(payload?.error?.message || fallback);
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

  if (!form.imageFile) {
    return {
      imageUrl: enteredImageUrl,
      imageDataUrl: undefined,
      usedLocalImageFallback: false,
    };
  }

  if (!isSupabaseStorageConfigured()) {
    return {
      imageUrl: enteredImageUrl,
      imageDataUrl: form.imageDataUrl || undefined,
      usedLocalImageFallback: false,
    };
  }

  try {
    return {
      imageUrl: await uploadProductImage(form.imageFile),
      imageDataUrl: undefined,
      usedLocalImageFallback: false,
    };
  } catch (storageError) {
    console.warn("Supabase image upload failed; using local backend storage.", storageError);

    if (!form.imageDataUrl) {
      throw storageError;
    }

    return {
      imageUrl: enteredImageUrl,
      imageDataUrl: form.imageDataUrl,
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

function productSwatchClass(product, index) {
  if (product.imageUrl) {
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

function Header({ user, onOpenAuth, onLogout }) {
  return (
    <motion.header
      className="site-header"
      aria-label="Main navigation"
      initial={{ opacity: 0, y: -18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.7, ease: "easeOut" }}
    >
      <a className="brand" href="#top" aria-label="Emfold home">
        <img src={logoUrl} alt="Emfold" />
      </a>
      <nav className="nav-links" aria-label="Primary">
        <a href="#spotlight">Spotlight</a>
        <a href="#craft">Craft</a>
        <a href="#technology">Technology</a>
        <a href="#collection">Collection</a>
        <a href="#reserve">Reserve</a>
      </nav>
      <div className="header-actions">
        {user ? (
          <>
            {user.role === "admin" && (
              <a className="header-link-button" href="#admin-products">Admin</a>
            )}
            <span className="header-user" title={user.email}>{user.name || user.email}</span>
            <button className="header-cta header-button" type="button" onClick={onLogout}>Sign out</button>
          </>
        ) : (
          <>
            <button className="header-link-button" type="button" onClick={() => onOpenAuth("login")}>Login</button>
            <button className="header-cta header-button" type="button" onClick={() => onOpenAuth("register")}>Register</button>
          </>
        )}
      </div>
    </motion.header>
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
  const isRegister = mode === "register";
  const title = isRegister ? "Create your EMFOLD account." : "Login to EMFOLD.";

  useEffect(() => {
    setForm({ name: "", email: "", password: "" });
    setError("");
    setIsPasswordVisible(false);
  }, [mode]);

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
    <div className="auth-dialog-overlay" role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget) {
        onClose();
      }
    }}>
      <motion.section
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
        className="opening-rail opening-rail-top"
        variants={stagger}
        initial="hidden"
        animate="visible"
      >
        {openingTracks.map((item) => (
          <motion.span key={item} variants={fadeUp}>{item}</motion.span>
        ))}
      </motion.div>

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
          initial={{ opacity: 0.78, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.75, delay: 0.22, ease: [0.22, 1, 0.36, 1] }}
        >
          The place where luxury carry meets private access. Fine leather,
          secure signals, and a first drop built for what comes next.
        </motion.p>
      </motion.div>

      <motion.div
        className="opening-roman"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.55, duration: 0.7 }}
      >
        {romanTracks.map((item) => (
          <span key={item}>{item}</span>
        ))}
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

      <motion.a
        className="opening-scroll"
        href="#hero"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.1, duration: 0.7 }}
      >
        Enter the drop
      </motion.a>
    </section>
  );
}

function Hero() {
  return (
    <section className="hero section-snap" id="hero" aria-labelledby="hero-title">
      <Reveal className="hero-copy">
        <p className="eyebrow">Hot drop / Genesis Fold</p>
        <motion.h1
          id="hero-title"
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.9, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
        >
          <img src={logoUrl} alt="emfold." />
        </motion.h1>
        <p className="hero-lede">
          A luxury smart wallet launch built like a product universe: polished
          materials, discreet security, fast access, and a private member path
          around the first release.
        </p>
        <div className="hero-actions">
          <motion.a className="button button-primary" href="#reserve" whileHover={{ y: -2 }} whileTap={{ scale: 0.98 }}>
            Reserve first drop
          </motion.a>
          <motion.a className="button button-ghost" href="#spotlight" whileHover={{ y: -2 }} whileTap={{ scale: 0.98 }}>
            Explore system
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
          alt="A matte black luxury smart wallet with a metallic hinge on a dark studio surface"
          initial={{ scale: 1.08 }}
          animate={{ scale: 1 }}
          transition={{ duration: 1.4, ease: [0.22, 1, 0.36, 1] }}
        />
        <div className="hero-visual-panel hero-visual-panel-left">
          <span>Signal</span>
          <strong>Private owner mode</strong>
        </div>
        <div className="hero-visual-panel hero-visual-panel-right">
          <span>Edition</span>
          <strong>Genesis access</strong>
        </div>
      </Reveal>

      <motion.div
        className="launch-strip"
        aria-label="Brand highlights"
        variants={stagger}
        initial="hidden"
        animate="visible"
      >
        {["01 / Smart access", "02 / Fine leather", "03 / Secure signal", "04 / Limited first drop"].map((item) => (
          <motion.span key={item} variants={fadeUp}>{item}</motion.span>
        ))}
      </motion.div>
    </section>
  );
}

function Spotlight() {
  return (
    <section className="spotlight section-snap" id="spotlight" aria-labelledby="spotlight-title">
      <div className="section-index">01</div>
      <Reveal className="spotlight-copy">
        <p className="eyebrow">Where carry gets smarter</p>
        <h2 id="spotlight-title">Not a wallet with gadgets. A launch surface for private everyday access.</h2>
        <p>
          Emfold is designed around restraint: clean lines, tactile surfaces,
          fast access, and invisible protection. The technology serves the
          object, then fades back into the fold.
        </p>
        <div className="spotlight-actions">
          <motion.a className="button button-primary" href="#reserve" whileHover={{ y: -2 }} whileTap={{ scale: 0.98 }}>
            Get started
          </motion.a>
          <motion.a className="button button-ghost" href="#collection" whileHover={{ y: -2 }} whileTap={{ scale: 0.98 }}>
            View editions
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
          <span className="spotlight-tag">HOT</span>
          <h3>Genesis Fold</h3>
          <p>
            The first EMFOLD release pairs heritage-grade materials with a
            discreet security layer and a member-only access path.
          </p>
          <a href="#reserve">Reserve access</a>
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
        {craftFeatures.map(([number, title, body]) => (
          <motion.article className="feature-card" variants={fadeUp} key={title}>
            <span className="card-number">{number}</span>
            <h3>{title}</h3>
            <p>{body}</p>
          </motion.article>
        ))}
      </motion.div>
    </section>
  );
}

function Technology() {
  return (
    <section className="technology section-snap" id="technology" aria-labelledby="technology-title">
      <div className="section-index">03</div>
      <Reveal className="tech-left">
        <p className="eyebrow">Embedded stack</p>
        <h2 id="technology-title">Security that stays out of sight, status that stays in reach.</h2>
        <p>
          The first Emfold concept pairs premium materials with discreet digital
          safeguards for modern ownership: card shielding, proximity awareness,
          private recovery workflows, and a cleaner member access layer.
        </p>
      </Reveal>
      <motion.div className="tech-stack" variants={stagger} initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.25 }}>
        {techRows.map(([label, value]) => (
          <motion.div className="tech-row" variants={fadeUp} key={label}>
            <span>{label}</span>
            <strong>{value}</strong>
          </motion.div>
        ))}
      </motion.div>
    </section>
  );
}

function ProductCard({ product, index, adminView = false }) {
  const swatchClass = productSwatchClass(product, index);
  const imageStyle = product.imageUrl
    ? { backgroundImage: `url("${product.imageUrl}")` }
    : undefined;

  return (
    <motion.article className="product-card" variants={fadeUp}>
      <div className={`product-swatch ${swatchClass}`} style={imageStyle}></div>
      <p>{product.stockQuantity > 0 ? `${product.stockQuantity} available` : "Out of stock"}</p>
      <h3>{product.name}</h3>
      {product.description && <p className="product-description">{product.description}</p>}
      <span>
        {formatPrice(product.priceCents, product.currency)}
        {adminView && !product.isActive ? " / Hidden" : ""}
      </span>
    </motion.article>
  );
}

function Collection({ products: catalogProducts, status, error, onRetry }) {
  const hasProducts = catalogProducts.length > 0;

  return (
    <section className="collection section-snap" id="collection" aria-labelledby="collection-title">
      <div className="section-index">04</div>
      <Reveal className="section-heading">
        <p className="eyebrow">Customer catalog</p>
        <h2 id="collection-title">Live products, exactly as customers see them.</h2>
      </Reveal>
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
      {hasProducts && (
        <motion.div className="collection-grid" variants={stagger} initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.2 }}>
          {catalogProducts.map((product, index) => (
            <ProductCard product={product} index={index} key={product.id} />
          ))}
        </motion.div>
      )}
    </section>
  );
}

const emptyProductForm = {
  name: "",
  description: "",
  price: "",
  currency: "USD",
  stockQuantity: "1",
  imageUrl: "",
  imageDataUrl: "",
  imageFile: null,
  imageFileName: "",
};

function AdminDashboard({ session, onLogout, onNotice }) {
  const [dashboard, setDashboard] = useState(null);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [status, setStatus] = useState("idle");
  const [error, setError] = useState("");
  const [form, setForm] = useState(emptyProductForm);
  const [editingProduct, setEditingProduct] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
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
    ])
      .then(([dashboardPayload, productsPayload, ordersPayload, customersPayload]) => {
        if (!isActive) {
          return;
        }

        setDashboard(dashboardPayload);
        setProducts(productsPayload.products ?? []);
        setOrders(ordersPayload.orders ?? []);
        setCustomers(customersPayload.customers ?? []);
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

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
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
      imageDataUrl: "",
      imageFile: null,
      imageFileName: "",
    });
    setError("");
  }

  function resetProductForm() {
    setEditingProduct(null);
    setForm(emptyProductForm);
    setError("");
  }

  async function handleImageChange(event) {
    const [file] = event.target.files ?? [];

    if (!file) {
      setForm((current) => ({
        ...current,
        imageDataUrl: "",
        imageFile: null,
        imageFileName: "",
      }));
      return;
    }

    if (!["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type)) {
      setError("Product image must be a JPEG, PNG, WebP, or GIF file.");
      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Product image must be 5MB or smaller.");
      event.target.value = "";
      return;
    }

    try {
      const imageDataUrl = await readFileAsDataUrl(file);
      setError("");
      setForm((current) => ({
        ...current,
        imageDataUrl,
        imageFile: file,
        imageFileName: file.name,
      }));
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
      const { imageUrl, imageDataUrl, usedLocalImageFallback } = await getProductImagePayload(form);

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
          imageDataUrl,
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
    setError("");

    try {
      await apiRequest(`/admin/products/${product.id}`, {
        method: "DELETE",
        token: session.token,
      });
      refreshAdminData();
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

  const summary = dashboard?.summary ?? {};
  const paidOrders = orders.filter((order) => order.paymentStatus === "paid" || order.status === "paid");
  const pendingPayments = orders.filter((order) => order.paymentStatus !== "paid" && order.status !== "paid");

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
              ["Revenue", formatPrice(summary.revenueCents, "USD")],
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

            <div className="admin-products-layout">
              <form className="admin-product-form" onSubmit={handleSubmit}>
                <label className="auth-field">
                  <span>Name</span>
                  <input name="name" type="text" value={form.name} onChange={handleChange} placeholder="Genesis Fold" required />
                </label>
                <label className="auth-field">
                  <span>Description</span>
                  <textarea name="description" value={form.description} onChange={handleChange} placeholder="Material, edition, and finish details" rows="4" />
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
                  <span>Upload image</span>
                  <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={handleImageChange} />
                  {(form.imageDataUrl || form.imageUrl) && (
                    <div
                      className="admin-image-preview"
                      style={{ backgroundImage: `url("${form.imageDataUrl || form.imageUrl}")` }}
                      aria-label="Selected product image preview"
                    />
                  )}
                  <small>
                    {form.imageFileName
                      ? `${form.imageFileName} will upload to ${isSupabaseStorageConfigured() ? "Supabase Storage" : "local backend storage"}.`
                      : "JPEG, PNG, WebP, or GIF. Max 5MB."}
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
                {products.length === 0 ? (
                  <div className="catalog-state">No products have been added yet.</div>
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
                      {products.map((product) => (
                        <tr key={product.id}>
                          <td>
                            <strong>{product.name}</strong>
                            <span>{product.slug}</span>
                          </td>
                          <td>{formatPrice(product.priceCents, product.currency)}</td>
                          <td>{product.stockQuantity}</td>
                          <td><span className={`admin-status ${product.isActive ? "is-paid" : "is-muted"}`}>{product.isActive ? "Active" : "Hidden"}</span></td>
                          <td>
                            <div className="admin-row-actions">
                              <button type="button" onClick={() => startEditProduct(product)}>Edit</button>
                              <button type="button" onClick={() => toggleProduct(product)}>{product.isActive ? "Hide" : "Publish"}</button>
                              <button type="button" onClick={() => deleteProduct(product)}>Delete</button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          </section>

          <section className="admin-section" id="admin-payments" aria-labelledby="admin-payments-title">
            <div className="admin-section-heading">
              <div>
                <p className="eyebrow">Revenue</p>
                <h2 id="admin-payments-title">Payments and order flow</h2>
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
                      <th>Payment</th>
                      <th>Status</th>
                      <th>Created</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map((order) => (
                      <tr key={order.id}>
                        <td><strong>{order.id.slice(-8).toUpperCase()}</strong></td>
                        <td>{order.customer?.email || "Unknown customer"}</td>
                        <td>{formatPrice(order.totalCents, order.currency)}</td>
                        <td><span className={`admin-status ${order.paymentStatus === "paid" ? "is-paid" : "is-pending"}`}>{order.paymentStatus}</span></td>
                        <td>
                          <select value={order.status} onChange={(event) => updateOrderStatus(order, event.target.value)}>
                            {["pending", "paid", "failed", "cancelled", "fulfilled"].map((statusOption) => (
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
        </>
      )}
    </main>
  );
}

function Reserve() {
  const [note, setNote] = useState("");

  function handleSubmit(event) {
    event.preventDefault();
    setNote("You are on the Emfold first drop list.");
    event.currentTarget.reset();
  }

  return (
    <section className="reserve section-snap" id="reserve" aria-labelledby="reserve-title">
      <div className="reserve-shell">
        <Reveal className="reserve-panel">
          <p className="eyebrow">First drop access</p>
          <h2 id="reserve-title">Enter the EMFOLD list.</h2>
          <p>
            Reserve your place for product updates, prototype previews, and the
            first limited production release.
          </p>
          <form className="waitlist-form" onSubmit={handleSubmit}>
            <label className="sr-only" htmlFor="email">Email address</label>
            <input id="email" name="email" type="email" placeholder="Email address" required />
            <motion.button className="button button-primary" type="submit" whileHover={{ y: -2 }} whileTap={{ scale: 0.98 }}>
              Request access
            </motion.button>
          </form>
          <p className="form-note" role="status" aria-live="polite">{note}</p>
        </Reveal>
        <motion.div
          className="access-grid"
          variants={stagger}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.2 }}
        >
          {accessLinks.map(([title, body]) => (
            <motion.article className="access-card" variants={fadeUp} key={title}>
              <h3>{title}</h3>
              <p>{body}</p>
            </motion.article>
          ))}
        </motion.div>
      </div>
    </section>
  );
}

function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="site-footer" id="business" aria-labelledby="footer-title">
      <div className="footer-main">
        <h2 id="footer-title" className="sr-only">EMFOLD business footer</h2>
        <Reveal className="footer-brand-panel">
          <a className="footer-brand-mark" href="#top" aria-label="Back to EMFOLD home">
            <img src={logoUrl} alt="Emfold" />
          </a>
          <p className="footer-kicker">Luxury smart wallets</p>
          <p>
            Premium carry, discreet security, and first-drop access for owners,
            partners, and early supporters.
          </p>
          <a className="footer-primary-link" href="#reserve">Join the first drop</a>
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
                <a href={href} key={label}>{label}</a>
              ))}
            </motion.nav>
          ))}
        </motion.div>
      </div>

      <div className="footer-bottom">
        <p>Copyright {year} EMFOLD. First drop in development.</p>
        <div className="footer-legal">
          <a href="#reserve">Terms</a>
          <a href="#reserve">Privacy</a>
          <a href="#reserve">Contact</a>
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
      .catch(() => {
        if (!isActive) {
          return;
        }

        clearStoredSession();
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

  function handleAuthSuccess(nextSession, message) {
    setSession(nextSession);
    persistSession(nextSession);
    setAuthMode(null);
    setAuthNotice(message);
  }

  function handleLogout() {
    clearStoredSession();
    setSession(null);
    setAuthNotice("You are signed out.");
  }

  function refreshCatalog() {
    setCatalogRefresh((current) => current + 1);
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

  return (
    <div className="page-shell">
      <Header user={session?.user} onOpenAuth={setAuthMode} onLogout={handleLogout} />
      {authNotice && <div className="auth-toast" role="status" aria-live="polite">{authNotice}</div>}
      {authMode && (
        <AuthDialog
          mode={authMode}
          onClose={() => setAuthMode(null)}
          onModeChange={setAuthMode}
          onSuccess={handleAuthSuccess}
        />
      )}
      <main id="top">
        <Opening />
        <Hero />
        <Spotlight />
        <Craft />
        <Technology />
        <Collection
          products={catalog.products}
          status={catalog.status}
          error={catalog.error}
          onRetry={refreshCatalog}
        />
        <Reserve />
      </main>
      <Footer />
    </div>
  );
}

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
