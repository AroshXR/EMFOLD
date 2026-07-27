import { pathToFileURL } from "node:url";
import { ensureConfiguredAdminInCollection } from "./adminAccount.js";
import { collections } from "./db.js";

export async function setupDatabase() {
  const { users, products, cartItems, orders, payments, inquiries } = await collections();

  await Promise.all([
    users.createIndex({ email: 1 }, { unique: true }),
    users.createIndex({ role: 1 }),
    products.createIndex({ slug: 1 }, { unique: true }),
    products.createIndex({ isActive: 1, createdAt: -1 }),
    cartItems.createIndex({ userId: 1, productId: 1 }, { unique: true }),
    cartItems.createIndex({ userId: 1, createdAt: 1 }),
    orders.createIndex({ userId: 1, createdAt: -1 }),
    orders.createIndex(
      { userId: 1, checkoutKey: 1 },
      {
        unique: true,
        partialFilterExpression: { checkoutKey: { $type: "string" } },
      },
    ),
    orders.createIndex({ createdAt: -1 }),
    payments.createIndex({ transactionRef: 1 }, { unique: true }),
    inquiries.createIndex({ status: 1, createdAt: -1 }),
  ]);

  await ensureConfiguredAdminInCollection(users);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  setupDatabase()
    .then(() => {
      console.log("MongoDB indexes are ready.");
      process.exit(0);
    })
    .catch((error) => {
      console.error("MongoDB setup failed:", error);
      process.exit(1);
    });
}
