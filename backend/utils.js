export function sendError(res, status, message, details) {
  return res.status(status).json({
    error: {
      message,
      ...(details ? { details } : {}),
    },
  });
}

export function asyncHandler(handler) {
  return (req, res, next) => {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}

export function requireFields(body, fields) {
  const missing = fields.filter((field) => {
    const value = body[field];
    return value === undefined || value === null || value === "";
  });

  return missing;
}

export function slugify(value) {
  return String(value)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function toPositiveInteger(value, fallback = 1) {
  const parsed = Number.parseInt(value, 10);

  if (!Number.isFinite(parsed) || parsed < 1) {
    return fallback;
  }

  return parsed;
}

const supportedCurrencies = (() => {
  try {
    return typeof Intl.supportedValuesOf === "function"
      ? new Set(Intl.supportedValuesOf("currency"))
      : null;
  } catch {
    return null;
  }
})();

export function normalizeCurrency(value) {
  const currency = String(value || "").trim().toUpperCase();

  if (!/^[A-Z]{3}$/.test(currency)) {
    return null;
  }

  if (supportedCurrencies && !supportedCurrencies.has(currency)) {
    return null;
  }

  return currency;
}

export function publicUser(user) {
  return {
    id: user.id ?? String(user._id),
    email: user.email,
    name: user.name,
    role: user.role,
    createdAt: user.createdAt,
  };
}
