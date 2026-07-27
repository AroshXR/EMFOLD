import { Router } from "express";
import {
  createInquiry,
  getInquiries,
  replyToInquiry,
} from "../controllers/inquiryController.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { asyncHandler } from "../utils.js";

export const inquiriesRouter = Router();
export const adminInquiriesRouter = Router();

inquiriesRouter.post("/", asyncHandler(createInquiry));
adminInquiriesRouter.use(requireAuth, requireRole("admin"));
adminInquiriesRouter.get("/", asyncHandler(getInquiries));
adminInquiriesRouter.patch("/:id/replied", asyncHandler(replyToInquiry));
