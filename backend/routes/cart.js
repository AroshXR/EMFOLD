import { Router } from "express";
import {
  addCartItem,
  clearCart,
  deleteCartItem,
  getUserCart,
  mergeCartItems,
  patchCartItem,
} from "../controllers/cartController.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { asyncHandler } from "../utils.js";

export const cartRouter = Router();

cartRouter.use(requireAuth, requireRole("customer"));

cartRouter.get("/", asyncHandler(getUserCart));
cartRouter.post("/merge", asyncHandler(mergeCartItems));
cartRouter.post("/items", asyncHandler(addCartItem));
cartRouter.patch("/items/:productId", asyncHandler(patchCartItem));
cartRouter.delete("/items/:productId", asyncHandler(deleteCartItem));
cartRouter.delete("/", asyncHandler(clearCart));
