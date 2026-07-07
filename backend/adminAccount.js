import bcrypt from "bcryptjs";
import { collections } from "./db.js";

function hasPlaceholderValue(value) {
  return !value || String(value).includes("replace-with");
}

export function getConfiguredAdminLogin({ warn = false } = {}) {
  const {
    ADMIN_EMAIL,
    ADMIN_PASSWORD,
    ADMIN_NAME = "EMFOLD Admin",
  } = process.env;

  if (!ADMIN_EMAIL && !ADMIN_PASSWORD) {
    return null;
  }

  if (hasPlaceholderValue(ADMIN_EMAIL) || hasPlaceholderValue(ADMIN_PASSWORD)) {
    if (warn) {
      console.warn("ADMIN_EMAIL and ADMIN_PASSWORD must be set before the admin login can be created.");
    }

    return null;
  }

  if (ADMIN_PASSWORD.length < 10) {
    throw new Error("ADMIN_PASSWORD must be at least 10 characters.");
  }

  return {
    email: String(ADMIN_EMAIL).trim().toLowerCase(),
    password: ADMIN_PASSWORD,
    name: String(ADMIN_NAME).trim() || "EMFOLD Admin",
  };
}

export function matchesConfiguredAdminCredentials(email, password) {
  const adminLogin = getConfiguredAdminLogin();

  return Boolean(
    adminLogin
      && String(email).trim().toLowerCase() === adminLogin.email
      && String(password) === adminLogin.password,
  );
}

export async function ensureConfiguredAdminInCollection(users) {
  const adminLogin = getConfiguredAdminLogin({ warn: true });

  if (!adminLogin) {
    return null;
  }

  const now = new Date();
  const passwordHash = await bcrypt.hash(adminLogin.password, 12);
  const configuredUser = await users.findOne({ email: adminLogin.email });
  const existingAdmin = await users.findOne({ role: "admin" });
  const adminId = configuredUser?._id ?? existingAdmin?._id;

  if (adminId) {
    await users.updateOne(
      { _id: adminId },
      {
        $set: {
          email: adminLogin.email,
          passwordHash,
          name: adminLogin.name,
          role: "admin",
          updatedAt: now,
        },
      },
    );
  } else {
    await users.insertOne({
      email: adminLogin.email,
      passwordHash,
      name: adminLogin.name,
      role: "admin",
      createdAt: now,
      updatedAt: now,
    });
  }

  await users.updateMany(
    { role: "admin", email: { $ne: adminLogin.email } },
    { $set: { role: "customer", updatedAt: now } },
  );

  console.log(`Admin login is ready for ${adminLogin.email}.`);

  return users.findOne({ email: adminLogin.email });
}

export async function ensureConfiguredAdminUser() {
  const { users } = await collections();

  return ensureConfiguredAdminInCollection(users);
}
