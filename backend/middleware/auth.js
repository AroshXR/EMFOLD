import jwt from "jsonwebtoken";
import { findUserById } from "../models/userModel.js";
import { asyncHandler, sendError } from "../utils.js";

const configuredJwtSecret = process.env.JWT_SECRET;
const usesPlaceholderJwtSecret = configuredJwtSecret === "replace-with-a-long-random-secret";
const JWT_SECRET = configuredJwtSecret && !usesPlaceholderJwtSecret
  ? configuredJwtSecret
  : "emfold-development-secret-change-me";

if (!configuredJwtSecret || usesPlaceholderJwtSecret) {
  console.warn("JWT_SECRET is not configured. Using a development-only fallback secret.");
}

export function signToken(user) {
  return jwt.sign(
    {
      sub: user.id ?? String(user._id),
      role: user.role,
      email: user.email,
    },
    JWT_SECRET,
    { expiresIn: "7d" },
  );
}

export const requireAuth = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization ?? "";
  const [scheme, token] = header.split(" ");

  if (scheme !== "Bearer" || !token) {
    return sendError(res, 401, "Authentication token is required.");
  }

  let payload;

  try {
    payload = jwt.verify(token, JWT_SECRET);
  } catch {
    return sendError(res, 401, "Authentication token is invalid or expired.");
  }

  const user = await findUserById(payload.sub);

  if (!user) {
    return sendError(res, 401, "User account no longer exists.");
  }

  req.user = user;
  return next();
});

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return sendError(res, 403, "You do not have permission to access this resource.");
    }

    return next();
  };
}
