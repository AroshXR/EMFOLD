import { toObjectId } from "../db.js";
import {
  createInquiryRecord,
  listInquiryRecords,
  mapInquiry,
  markInquiryReplied,
} from "../models/inquiryModel.js";
import { sendError } from "../utils.js";

export async function createInquiry(req, res) {
  const name = String(req.body?.name || "").trim();
  const email = String(req.body?.email || "").trim().toLowerCase();
  const phone = String(req.body?.phone || "").trim();
  const topic = String(req.body?.topic || "Other").trim();
  const subject = String(req.body?.subject || "").trim();
  const message = String(req.body?.message || "").trim();

  if (name.length < 2 || name.length > 100) return sendError(res, 400, "Enter your name.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return sendError(res, 400, "Enter a valid email address.");
  if (subject.length < 2 || subject.length > 160) return sendError(res, 400, "Enter an enquiry subject.");
  if (message.length < 5 || message.length > 5000) return sendError(res, 400, "Enter an enquiry message.");

  const inquiry = await createInquiryRecord({
    name,
    email,
    phone: phone || null,
    topic: topic.slice(0, 80),
    subject,
    message,
  });
  return res.status(201).json({ inquiry: mapInquiry(inquiry) });
}

export async function getInquiries(_req, res) {
  const inquiries = await listInquiryRecords();
  return res.json({ inquiries: inquiries.map(mapInquiry) });
}

export async function replyToInquiry(req, res) {
  const inquiryId = toObjectId(req.params.id);
  if (!inquiryId) return sendError(res, 404, "Inquiry not found.");
  const inquiry = await markInquiryReplied(inquiryId);
  if (!inquiry) return sendError(res, 404, "Inquiry not found.");
  return res.json({ inquiry: mapInquiry(inquiry) });
}
