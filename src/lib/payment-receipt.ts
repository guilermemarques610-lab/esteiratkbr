import { z } from "zod";

export const RECEIPT_MAX_BYTES = 30 * 1024 * 1024;
export const receiptSchema = z.object({
  orderId: z.string().uuid(),
  token: z.string().regex(/^[a-f0-9]{64}$/),
  mime: z.enum(["image/jpeg", "image/png", "image/webp", "application/pdf"]),
  size: z.number().int().positive().max(RECEIPT_MAX_BYTES),
});
export const receiptAccessSchema = receiptSchema.pick({ orderId: true, token: true });
export function receiptSignatureMatches(bytes: Uint8Array, mime: string) {
  if (mime === "image/jpeg") return bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
  if (mime === "image/png") return [137,80,78,71,13,10,26,10].every((n, i) => bytes[i] === n);
  const text = new TextDecoder().decode(bytes.slice(0, 12));
  if (mime === "image/webp") return text.startsWith("RIFF") && text.slice(8,12) === "WEBP";
  return mime === "application/pdf" && text.startsWith("%PDF-");
}