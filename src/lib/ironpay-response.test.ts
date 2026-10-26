import { it } from "node:test";
import assert from "node:assert/strict";
import { createIronpayCharge, IronpayResponseError } from "./ironpay.server";

it("does not treat an IronPay response without a Pix as a usable charge", async () => {
  const original = globalThis.fetch;
  globalThis.fetch = async () => new Response(JSON.stringify({ data: { hash: "local-only" } }), { status: 200 });
  try {
    await assert.rejects(createIronpayCharge({ token: "local-only", webhookUrl: null, mappings: { products: { "ref-20455": "local" }, offers: { "ref-20455": "local" } } }, { amount: 79.9, items: [{ id: "ref-20455-0", title: "Local", price: 79.9, quantity: 1 }], customer: { email: "local@example.com", cpf: "52998224725" } }), (error: unknown) => error instanceof IronpayResponseError && error.category === "missing_pix");
  } finally { globalThis.fetch = original; }
});