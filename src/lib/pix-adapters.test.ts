import { it } from "node:test";
import assert from "node:assert/strict";
import { createPixCharge, SpeedpagRequestError, SpeedpagResponseError } from "./speedpag.server";
import { createIronpayCharge, IronpayRequestError } from "./ironpay.server";

const speed = { id: "local", name: "local", baseUrl: "https://local.invalid", publicKey: "local", secretKey: "local", environment: "test", webhookUrl: null };
const input = { amount: 97.4, shippingFee: 17.5, items: [{ id: "ref-20455", title: "Local", price: 79.9, quantity: 1 }], customer: { email: "local@example.com", documento: "52998224725" } };
const iron = { token: "local", webhookUrl: null, mappings: { offers: { "ref-20455": "local" }, products: { "ref-20455": "local" } } };

it("Speed Pag accepts an optional document, all shipping cents and wrapped response dates", async () => {
  const original = globalThis.fetch;
  globalThis.fetch = async (_url, init) => {
    const body = JSON.parse(String(init?.body));
    assert.equal(body.amount, 9740);
    assert.equal(body.shipping.fee, 1750);
    assert.equal(body.items[0].unitPrice, 7990);
    assert.equal("document" in body.customer, false);
    return Response.json({ data: { id: 123, status: "waiting_payment", pix: { qrcode: "local-pix", expirationDate: "2026-10-27T00:00:00Z" } } });
  };
  try {
    const charge = await createPixCharge(speed, input);
    assert.equal(charge.chargeId, "123");
    assert.equal(charge.expiresAt, "2026-10-27T00:00:00Z");
    assert.equal(charge.qrcode, "local-pix");
  } finally { globalThis.fetch = original; }
});

it("Speed Pag retains HTTP 424 even when the failure body is unreadable", async () => {
  const original = globalThis.fetch;
  globalThis.fetch = async () => new Response(null, { status: 424 });
  try { await assert.rejects(createPixCharge(speed, input), (error: unknown) => error instanceof SpeedpagRequestError && error.status === 424); }
  finally { globalThis.fetch = original; }
});

it("Speed Pag does not accept a blank Pix or a malformed response", async () => {
  const original = globalThis.fetch;
  try {
    globalThis.fetch = async () => Response.json({ id: 123, pix: { qrcode: " " } });
    await assert.rejects(createPixCharge(speed, input), (e: unknown) => e instanceof SpeedpagResponseError && e.category === "missing_pix");
    globalThis.fetch = async () => new Response("not-json");
    await assert.rejects(createPixCharge(speed, input), (e: unknown) => e instanceof SpeedpagResponseError && e.category === "invalid_response");
  } finally { globalThis.fetch = original; }
});

it("IronPay exposes a redirect status without following it or repeating the charge", async () => {
  const original = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = async (_url, init) => {
    calls += 1;
    assert.equal(init?.redirect, "manual");
    return new Response(null, { status: 302, headers: { Location: "https://other.invalid" } });
  };
  try {
    await assert.rejects(createIronpayCharge(iron, input), (error: unknown) => error instanceof IronpayRequestError && error.status === 302);
    assert.equal(calls, 1);
  } finally { globalThis.fetch = original; }
});

it("IronPay returns its own Pix without changing the provided optional document", async () => {
  const original = globalThis.fetch;
  globalThis.fetch = async (_url, init) => {
    const body = JSON.parse(String(init?.body));
    assert.equal(body.customer.document, "");
    assert.equal(body.offer_hash, "local");
    assert.equal(body.amount, 9740);
    return Response.json({ data: { hash: "local-charge", pix: { pix_qr_code: "local-iron-pix" } } });
  };
  try { assert.equal((await createIronpayCharge(iron, input)).qrcode, "local-iron-pix"); }
  finally { globalThis.fetch = original; }
});