import cors from "cors";
import express from "express";
import { adminRouter } from "./routes/admin.js";
import { authRouter } from "./routes/auth.js";
import { cartRouter } from "./routes/cart.js";
import { healthRouter } from "./routes/health.js";
import { checkoutRouter, ordersRouter } from "./routes/orders.js";
import { adminProductsRouter, productsRouter } from "./routes/products.js";
import { uploadsRoot } from "./productImages.js";
import { adminInquiriesRouter, inquiriesRouter } from "./routes/inquiries.js";
import { sendError } from "./utils.js";

function isMongoConnectionError(error) {
  return ["MongoNetworkError", "MongoServerSelectionError"].includes(error.name);
}

export function createApp() {
  const app = express();
  const corsOrigin = process.env.CORS_ORIGIN ?? "http://127.0.0.1:5173";

  app.use(cors({ origin: corsOrigin, credentials: true }));
  app.use(express.json({ limit: "36mb" }));
  app.use("/uploads", express.static(uploadsRoot));

  app.use("/api/health", healthRouter);
  app.use("/api/auth", authRouter);
  app.use("/api/products", productsRouter);
  app.use("/api/inquiries", inquiriesRouter);
  app.use("/api/cart", cartRouter);
  app.use("/api/orders", ordersRouter);
  app.use("/api/checkout", checkoutRouter);
  app.use("/api/admin/products", adminProductsRouter);
  app.use("/api/admin/inquiries", adminInquiriesRouter);
  app.use("/api/admin", adminRouter);

  app.use((_req, res) => {
    sendError(res, 404, "Route not found.");
  });

  app.use((error, _req, res, _next) => {
    const statusCode = error.statusCode ?? error.status;

    if (statusCode) {
      console.warn(error.message);
      return sendError(res, statusCode, error.message);
    }

    if (isMongoConnectionError(error)) {
      console.warn(`MongoDB connection failed: ${error.cause?.code ?? error.message}`);
      return sendError(
        res,
        503,
        "Database connection failed. Check MongoDB Atlas Network Access, database user credentials, and cluster status.",
      );
    }

    console.error(error);
    return sendError(res, 500, "Unexpected server error.");
  });

  return app;
}
