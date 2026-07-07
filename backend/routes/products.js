import { Router } from "express";
import {
  createProduct,
  deleteProduct,
  getAdminProducts,
  getProduct,
  getProducts,
  patchProduct,
} from "../controllers/productController.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { asyncHandler } from "../utils.js";

export const productsRouter = Router();
export const adminProductsRouter = Router();

productsRouter.get("/", asyncHandler(getProducts));
productsRouter.get("/:idOrSlug", asyncHandler(getProduct));

adminProductsRouter.use(requireAuth, requireRole("admin"));

adminProductsRouter.get("/", asyncHandler(getAdminProducts));
adminProductsRouter.post("/", asyncHandler(createProduct));
adminProductsRouter.patch("/:id", asyncHandler(patchProduct));
adminProductsRouter.delete("/:id", asyncHandler(deleteProduct));
