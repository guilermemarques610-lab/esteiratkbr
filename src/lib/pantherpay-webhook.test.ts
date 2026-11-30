import { it } from "node:test";
import assert from "node:assert/strict";
import { handlePantherpayWebhook } from "./pantherpay-webhook.server";

const token = "a".repeat(48);
function request(t = token, status = "paid") { return new Request(`https://store.example/api/public/webhooks/pantherpay?t=${t}`, { method: "POST", body: JSON.stringify({ type: "transaction", objectId: "123456", data: { status, amount: 7790 } }) }); }
function fixture(amount = 77.9) {
  const observations: string[] = []; const confirmations: string[] = []; let lookups = 0;
  const chain = { select: () => chain, eq: (key: string, value: string) => {
    if (key === "provider") assert.equal(value, "pantherpay");
    if (key === "charge_id") assert.equal(value, "123456");
    return chain;
  }, maybeSingle: async () => ({ data: { id: "fixture-order", amount, provider_webhook_token: token }, error: null }) };
  const client = { from: () => chain } as unknown as Parameters<typeof handlePantherpayWebhook>[1];
  const effects = {
    lookup: async (id: string) => { assert.equal(id, "123456"); lookups++; return { paid: true, status: "paid", amount: 77.9 }; },
    observe: async (_id: string, outcome: string) => { observations.push(outcome); },
    confirm: async (id: string) => { confirmations.push(id); },
  };
  return { client, effects, observations, confirmations, lookups: () => lookups };
}
it("PantherPay paid postback calls authenticated lookup and shared confirmation, not callback status", async () => {
  const f = fixture();
  const result = await handlePantherpayWebhook(request(token, "waiting_payment"), f.client, f.effects);
  assert.equal(result.status, 200); assert.deepEqual(f.confirmations, ["fixture-order"]); assert.deepEqual(f.observations, ["paid_lookup"]); assert.equal(f.lookups(), 1);
});
it("PantherPay rejects missing or mismatched per-order tokens without lookup or confirmation", async () => {
  for (const t of ["", "b".repeat(48)]) {
    const f = fixture(); assert.equal((await handlePantherpayWebhook(request(t), f.client, f.effects)).status, 401);
    assert.equal(f.lookups(), 0); assert.deepEqual(f.confirmations, []);
  }
});
it("PantherPay cannot approve a spoofed paid body when provider is pending", async () => {
  const f = fixture(); f.effects.lookup = async () => ({ paid: false, status: "waiting_payment", amount: 77.9 });
  assert.equal((await handlePantherpayWebhook(request(), f.client, f.effects)).status, 200);
  assert.deepEqual(f.confirmations, []); assert.deepEqual(f.observations, ["waiting_payment"]);
});
it("PantherPay checks order amount before paid confirmation and completed reversals", async () => {
  for (const status of ["paid", "refunded", "charged_back"]) {
    const f = fixture(78); f.effects.lookup = async () => ({ paid: status === "paid", status, amount: 77.9 });
    assert.equal((await handlePantherpayWebhook(request(), f.client, f.effects)).status, 409);
    assert.deepEqual(f.confirmations, []); assert.deepEqual(f.observations, ["amount_mismatch"]);
  }
});
it("PantherPay observes refunds and MED on existing orders without reapproving", async () => {
  for (const status of ["refunded", "charged_back", "in_protest", "pre_chargeback"]) {
    const f = fixture(); f.effects.lookup = async () => ({ paid: false, status, amount: 77.9 });
    assert.equal((await handlePantherpayWebhook(request(), f.client, f.effects)).status, 200);
    assert.deepEqual(f.confirmations, []); assert.deepEqual(f.observations, [status]);
  }
});
it("PantherPay lookup failure never approves a payment", async () => {
  const f = fixture(); f.effects.lookup = async () => { throw new Error("unavailable"); };
  assert.equal((await handlePantherpayWebhook(request(), f.client, f.effects)).status, 502);
  assert.deepEqual(f.confirmations, []); assert.deepEqual(f.observations, []);
});