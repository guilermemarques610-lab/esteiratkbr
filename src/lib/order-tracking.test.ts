import { describe, expect, it } from "vitest";
import { hasVerifiedPayment, safeTrackingUrl, trackingAccessMatches, trackingTokenHash } from "./order-tracking";
describe("real payment and private tracking", () => {
  it("does not confirm pending payments", () => expect(hasVerifiedPayment({ status: "gerado", payment_verified_at: null })).toBe(false));
  it("does not confirm rejected payments", () => expect(hasVerifiedPayment({ status: "recusado", payment_verified_at: "2026-11-06T00:00:00Z" })).toBe(false));
  it("does not treat manual paid marking as provider confirmation", () => expect(hasVerifiedPayment({ status: "pago", payment_verified_at: null })).toBe(false));
  it("confirms provider verified paid orders", () => expect(hasVerifiedPayment({ status: "pago", payment_verified_at: "2026-11-06T00:00:00Z" })).toBe(true));
  it("rejects another order's capability", async () => expect(await trackingAccessMatches("b".repeat(64), await trackingTokenHash("a".repeat(64)))).toBe(false));
  it("accepts the matching capability", async () => expect(await trackingAccessMatches("a".repeat(64), await trackingTokenHash("a".repeat(64)))).toBe(true));
  it("rejects revoked access", async () => expect(await trackingAccessMatches("a".repeat(64), null)).toBe(false));
  it("rejects unsafe carrier links", () => expect(() => safeTrackingUrl("javascript:alert(1)")).toThrow());
});