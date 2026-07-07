import bcrypt from "bcryptjs";
import {
  ensureConfiguredAdminUser,
  getConfiguredAdminLogin,
  matchesConfiguredAdminCredentials,
} from "../adminAccount.js";
import { signToken } from "../middleware/auth.js";
import { createUser, findUserByEmail } from "../models/userModel.js";
import { publicUser, requireFields, sendError } from "../utils.js";

async function createAccount(req, res, { role, defaultName, minPasswordLength, passwordMessage }) {
  const missing = requireFields(req.body, ["email", "password"]);

  if (missing.length) {
    return sendError(res, 400, "Missing required fields.", missing);
  }

  const email = String(req.body.email).trim().toLowerCase();
  const password = String(req.body.password);
  const name = req.body.name ? String(req.body.name).trim() : defaultName;
  const configuredAdmin = getConfiguredAdminLogin();

  if (role !== "admin" && configuredAdmin?.email === email) {
    return sendError(res, 403, "This email address is reserved for the admin account.");
  }

  if (password.length < minPasswordLength) {
    return sendError(res, 400, passwordMessage);
  }

  const passwordHash = await bcrypt.hash(password, 12);

  try {
    const user = await createUser({
      email,
      passwordHash,
      name,
      role,
    });

    return res.status(201).json({
      user: publicUser(user),
      token: signToken(user),
    });
  } catch (error) {
    if (error.code === 11000) {
      return sendError(res, 409, "An account with that email already exists.");
    }

    throw error;
  }
}

export async function register(req, res) {
  return createAccount(req, res, {
    role: "customer",
    defaultName: null,
    minPasswordLength: 8,
    passwordMessage: "Password must be at least 8 characters.",
  });
}

export async function login(req, res) {
  const missing = requireFields(req.body, ["email", "password"]);

  if (missing.length) {
    return sendError(res, 400, "Missing required fields.", missing);
  }

  const email = String(req.body.email).trim().toLowerCase();
  const password = String(req.body.password);

  if (matchesConfiguredAdminCredentials(email, password)) {
    const admin = await ensureConfiguredAdminUser();

    if (admin) {
      return res.json({
        user: publicUser(admin),
        token: signToken(admin),
      });
    }
  }

  const user = await findUserByEmail(email);

  if (!user) {
    return sendError(res, 401, "Invalid email or password.");
  }

  const passwordMatches = await bcrypt.compare(password, user.passwordHash);

  if (!passwordMatches) {
    return sendError(res, 401, "Invalid email or password.");
  }

  return res.json({
    user: publicUser(user),
    token: signToken(user),
  });
}

export function getMe(req, res) {
  return res.json({ user: publicUser(req.user) });
}
