import { randomUUID } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const backendRoot = dirname(fileURLToPath(import.meta.url));
export const uploadsRoot = join(backendRoot, "uploads");

const productUploadsRoot = join(uploadsRoot, "products");
const maxImageBytes = 5 * 1024 * 1024;
const allowedImageTypes = new Map([
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
  ["image/gif", "gif"],
]);

function imageUploadError(message) {
  const error = new Error(message);
  error.statusCode = 400;
  return error;
}

export async function saveProductImageDataUrl(dataUrl) {
  if (!dataUrl) {
    return null;
  }

  const match = String(dataUrl).match(/^data:(image\/(?:jpeg|png|webp|gif));base64,([A-Za-z0-9+/=\s]+)$/);

  if (!match) {
    throw imageUploadError("Product image must be a JPEG, PNG, WebP, or GIF file.");
  }

  const [, mediaType, base64] = match;
  const extension = allowedImageTypes.get(mediaType);
  const imageBuffer = Buffer.from(base64.replace(/\s/g, ""), "base64");

  if (!imageBuffer.length) {
    throw imageUploadError("Product image is empty.");
  }

  if (imageBuffer.length > maxImageBytes) {
    throw imageUploadError("Product image must be 5MB or smaller.");
  }

  await mkdir(productUploadsRoot, { recursive: true });

  const filename = `${randomUUID()}.${extension}`;
  await writeFile(join(productUploadsRoot, filename), imageBuffer);

  return `/uploads/products/${filename}`;
}

export async function removeLocalProductImage(imageUrl) {
  if (!String(imageUrl ?? "").startsWith("/uploads/products/")) {
    return;
  }

  const filename = String(imageUrl).split("/").pop();

  if (!filename || filename.includes("..") || filename.includes("\\") || filename.includes("/")) {
    return;
  }

  await unlink(join(productUploadsRoot, filename)).catch(() => {});
}
