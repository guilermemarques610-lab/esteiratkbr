import { it } from "node:test";
import assert from "node:assert/strict";
import { recoveryEmailSchema, recoveryOrderAllowed } from "./tracking-recovery";
import { sendTrackingRecovery } from "./tracking-recovery.server";

const order = { id: "22222222-2222-4222-8222-222222222222", email: "buyer@example.invalid", customer: {}, status: "pago", payment_verified_at: "2026-11-10T12:00:00Z", tracking_access_hash: "a".repeat(64) };
it("normalizes the email without allowing invalid input", () => {
  assert.equal(recoveryEmailSchema.parse({ email: " Buyer@Example.invalid " }).email, "buyer@example.invalid");
  assert.throws(() => recoveryEmailSchema.parse({ email: "not-an-email" }));
});
it("does not recover pending purchases", () => {
  assert.equal(recoveryOrderAllowed({ ...order, status: "gerado" }, order.email), false);
});
it("requires independent payment verification", () => {
  assert.equal(recoveryOrderAllowed({ ...order, payment_verified_at: null }, order.email), false);
});
it("does not restore revoked access", () => {
  assert.equal(recoveryOrderAllowed({ ...order, tracking_access_hash: null }, order.email), false);
});
it("restricts recovery to the exact buyer email", () => {
  assert.equal(recoveryOrderAllowed(order, "other@example.invalid"), false);
  assert.equal(recoveryOrderAllowed(order, order.email), true);
  assert.equal(recoveryOrderAllowed({ ...order, email: null, customer: { email: order.email } }, order.email), true);
});
function mockAdmin(rows: typeof order[]) {
  const query: any = { select: () => query, eq: () => query, not: () => query, ilike: () => query, order: () => query, range: async () => ({ data: rows, error: null }) };
  return { from: () => query } as unknown as Parameters<typeof sendTrackingRecovery>[0];
}
it("sends one fixed recovery email and deduplicates orders found in both email fields", async () => {
  const calls: any[] = [];
  const result = await sendTrackingRecovery(mockAdmin([order]), order.email, "synthetic-secret", async (...args) => { calls.push(args); return { sent: true }; });
  assert.equal(result, undefined); // Caller never receives the private capabilities.
  assert.equal(calls.length, 1);
  assert.equal(calls[0][0], "tracking-recovery");
  assert.equal(calls[0][1], "buyer@example.invalid");
  assert.equal(calls[0][2].templateData.orders.length, 1);
  const url = new URL(calls[0][2].templateData.orders[0].url);
  assert.equal(url.pathname, "/rastreio");
  assert.equal(new URLSearchParams(url.hash.slice(1)).get("pedido"), order.id);
  assert.match(new URLSearchParams(url.hash.slice(1)).get("acesso") ?? "", /^[a-f0-9]{64}$/);
});
it("does not send email to an address without a matching verified order", async () => {
  let sends = 0;
  await sendTrackingRecovery(mockAdmin([order]), "stranger@example.invalid", "synthetic-secret", async () => { sends++; return { sent: true }; });
  assert.equal(sends, 0);
});