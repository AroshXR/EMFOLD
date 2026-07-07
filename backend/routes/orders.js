import { Router } from "express";
import {
  dummyPayment,
  getUserOrder,
  getUserOrders,
} from "../controllers/orderController.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { asyncHandler } from "../utils.js";

export const ordersRouter = Router();
export const checkoutRouter = Router();

ordersRouter.use(requireAuth, requireRole("customer"));
checkoutRouter.use(requireAuth, requireRole("customer"));

ordersRouter.get("/", asyncHandler(getUserOrders));
ordersRouter.get("/:id", asyncHandler(getUserOrder));

checkoutRouter.post("/dummy-payment", asyncHandler(dummyPayment));
