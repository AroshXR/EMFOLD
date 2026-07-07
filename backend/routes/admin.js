import { Router } from "express";
import {
  getCustomers,
  getDashboard,
  getOrder,
  getOrders,
  patchOrderStatus,
} from "../controllers/adminController.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { asyncHandler } from "../utils.js";

export const adminRouter = Router();

adminRouter.use(requireAuth, requireRole("admin"));

adminRouter.get("/dashboard", asyncHandler(getDashboard));
adminRouter.get("/customers", asyncHandler(getCustomers));
adminRouter.get("/orders", asyncHandler(getOrders));
adminRouter.get("/orders/:id", asyncHandler(getOrder));
adminRouter.patch("/orders/:id/status", asyncHandler(patchOrderStatus));
