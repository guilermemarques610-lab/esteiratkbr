import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { receiptSchema, receiptSignatureMatches } from "./payment-receipt";
const valid = { orderId: "11111111-1111-4111-8111-111111111111", token: "a".repeat(64), mime: "image/png", size: 100 };
describe("payment receipts", () => {
  it("limits each receipt to 30 MB", () => { assert.equal(receiptSchema.safeParse({ ...valid, size: 31457280 }).success, true); assert.equal(receiptSchema.safeParse({ ...valid, size: 31457281 }).success, false); });
  it("accepts only JPG PNG WEBP PDF", () => { for (const mime of ["image/jpeg", "image/png", "image/webp", "application/pdf"]) assert.equal(receiptSchema.safeParse({ ...valid, mime }).success, true); assert.equal(receiptSchema.safeParse({ ...valid, mime: "text/html" }).success, false); });
  it("requires an order capability", () => { assert.equal(receiptSchema.safeParse({ ...valid, token: "" }).success, false); });
  it("rejects disguised HTML", () => { assert.equal(receiptSignatureMatches(new TextEncoder().encode("<html>bad"), "image/png"), false); assert.equal(receiptSignatureMatches(new Uint8Array([137,80,78,71,13,10,26,10]), "image/png"), true); });
});