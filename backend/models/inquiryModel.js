import { collections } from "../db.js";

export function mapInquiry(inquiry) {
  return {
    id: String(inquiry._id),
    name: inquiry.name,
    email: inquiry.email,
    phone: inquiry.phone,
    topic: inquiry.topic,
    subject: inquiry.subject,
    message: inquiry.message,
    status: inquiry.status,
    createdAt: inquiry.createdAt,
    repliedAt: inquiry.repliedAt,
  };
}

export async function createInquiryRecord(inquiry) {
  const { inquiries } = await collections();
  const now = new Date();
  const result = await inquiries.insertOne({
    ...inquiry,
    status: "new",
    createdAt: now,
    updatedAt: now,
    repliedAt: null,
  });
  return inquiries.findOne({ _id: result.insertedId });
}

export async function listInquiryRecords() {
  const { inquiries } = await collections();
  return inquiries.find({}).sort({ createdAt: -1 }).toArray();
}

export async function markInquiryReplied(inquiryId) {
  const { inquiries } = await collections();
  const now = new Date();
  return inquiries.findOneAndUpdate(
    { _id: inquiryId },
    { $set: { status: "replied", repliedAt: now, updatedAt: now } },
    { returnDocument: "after" },
  );
}
