import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { hasVerifiedPayment, safeTrackingUrl, trackingAccessHashForOrder, trackingAccessMatches, trackingTokenHash } from "./order-tracking";
describe("real payment and private tracking", () => {
  it("does not confirm pending payments", () => assert.equal(hasVerifiedPayment({ status: "gerado", payment_verified_at: null }), false));
  it("does not confirm rejected payments", () => assert.equal(hasVerifiedPayment({ status: "recusado", payment_verified_at: "2026-11-06T00:00:00Z" }), false));
  it("does not treat manual paid marking as provider confirmation", () => assert.equal(hasVerifiedPayment({ status: "pago", payment_verified_at: null }), false));
  it("confirms provider verified paid orders", () => assert.equal(hasVerifiedPayment({ status: "pago", payment_verified_at: "2026-11-06T00:00:00Z" }), true));
  it("rejects another order's capability", async () => assert.equal(await trackingAccessMatches("b".repeat(64), await trackingTokenHash("a".repeat(64))), false));
  it("accepts the matching capability", async () => assert.equal(await trackingAccessMatches("a".repeat(64), await trackingTokenHash("a".repeat(64))), true));
  it("rejects revoked access", async () => assert.equal(await trackingAccessMatches("a".repeat(64), null), false));
  it("preserves the checkout capability when one was supplied", async () => assert.equal(await trackingAccessHashForOrder("a".repeat(64)), await trackingTokenHash("a".repeat(64))));
  it("creates revocable server access when the browser supplied no token", async () => {
    const first = await trackingAccessHashForOrder(null);
    const second = await trackingAccessHashForOrder(undefined);
    assert.match(first, /^[a-f0-9]{64}$/);
    assert.match(second, /^[a-f0-9]{64}$/);
    assert.notEqual(first, second);
  });
  it("rejects unsafe carrier links", () => assert.throws(() => safeTrackingUrl("javascript:alert(1)")));
});