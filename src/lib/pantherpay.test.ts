import { it } from "node:test";
import assert from "node:assert/strict";
import { createPantherpayCharge, findPantherpayCharge, getPantherpayCredentials, pantherpayCredentialsFromRow, pantherpayPayload, testPantherpayConnection } from "./pantherpay.server";
import { getPaymentGateway, paymentFailureCategory, paymentFailureStatus } from "./payment-gateway.server";
import { protectedConfig } from "./protected-payment-config.server";
import { existingPixResult } from "./payment-providers";
import { nextRotationGateway, shouldRotatePixProvider } from "./pix-rotation";

const creds = { publicKey: "fixture-public", secretKey: "fixture-secret", webhookUrl: null };
const input = { amount: 77.9, shippingFee: 0, items: [{ id: "ref-20450", title: "Bicicleta", price: 77.9, quantity: 1 }],
  customer: { nome: "Teste Local", email: "fixture@example.com", cpf: "52998224725", telefone: "11999998888", cep: "01001000", endereco: "Praça da Sé", numero: "1", complemento: "", bairro: "Sé", cidade: "São Paulo", estado: "SP" },
  externalRef: "fixture-order", postbackUrl: "https://store.example/api/public/webhooks/pantherpay" };
const tx = { id: 123456, amount: 7790, currency: "BRL", paymentMethod: "pix", status: "waiting_payment", paidAmount: 0, paidAt: null, pix: { qrcode: "000201fixture", expirationDate: "2026-12-01" } };
async function withFetch(fn: typeof fetch, run: () => Promise<void>) {
  const original = globalThis.fetch; globalThis.fetch = fn;
  try { await run(); } finally { globalThis.fetch = original; }
}
it("PantherPay creates one Pix with Basic auth, cents, WALKON and tokenized callback", async () => {
  let calls = 0;
  await withFetch(async (url, init) => {
    calls++;
    assert.equal(String(url), "https://api.pantherpay.sbs/v1/transactions");
    assert.equal(new Headers(init?.headers).get("Authorization"), `Basic ${btoa("fixture-public:fixture-secret")}`);
    assert.equal(init?.method, "POST"); assert.equal(init?.redirect, "manual");
    const payload = JSON.parse(String(init?.body));
    assert.equal(payload.amount, 7790); assert.equal(payload.items[0].unitPrice, 7790);
    assert.equal(payload.items[0].title, "WALKON"); assert.equal(JSON.parse(payload.metadata).provider_name, "WALKON");
    assert.equal(payload.shipping.fee, 0); assert.equal(payload.shipping.address.streetNumber, "1");
    assert.deepEqual(payload.customer.document, { number: "52998224725", type: "cpf" });
    assert.match(payload.postbackUrl, /\?t=[a-f0-9]{48}$/);
    return Response.json(tx);
  }, async () => {
    const charge = await createPantherpayCharge(creds, input);
    assert.equal(charge.chargeId, "123456"); assert.equal(charge.qrcode, "000201fixture");
    assert.match(charge.webhookToken, /^[a-f0-9]{48}$/); assert.equal(calls, 1);
  });
});
it("PantherPay charges canonical shipping once and rejects divergent totals", () => {
  for (const shippingFee of [0, 9.57, 16.92]) {
    const payload = pantherpayPayload({ ...input, shippingFee, amount: 77.9 + shippingFee });
    assert.equal(payload.amount, 7790 + Math.round(shippingFee * 100));
    assert.equal(payload.shipping.fee, Math.round(shippingFee * 100));
    assert.equal(payload.items.length, 1);
  }
  assert.throws(() => pantherpayPayload({ ...input, amount: 78 }), /Valor/);
});
it("PantherPay never fabricates missing identity or address", () => {
  assert.throws(() => pantherpayPayload({ ...input, customer: { ...input.customer, cpf: "" } }), /CPF/);
  assert.throws(() => pantherpayPayload({ ...input, customer: { ...input.customer, numero: "" } }), /endereço/);
  assert.throws(() => pantherpayPayload({ ...input, customer: { ...input.customer, nome: "" } }), /nome/);
});
it("PantherPay paid verification requires full paidAmount, timestamp, BRL and matching ID", async () => {
  for (const status of ["paid", "approved"]) {
    await withFetch(async () => Response.json({ ...tx, status, paidAmount: 7790, paidAt: "2026-11-30T23:00:00Z" }), async () => {
      assert.deepEqual(await findPantherpayCharge(creds, "123456"), { status, paid: true, amount: 77.9 });
    });
  }
  for (const patch of [{ status: "waiting_payment" }, { status: "paid", paidAmount: 7789 }, { status: "paid", paidAt: null }]) {
    await withFetch(async () => Response.json({ ...tx, paidAmount: 7790, paidAt: "2026-11-30T23:00:00Z", ...patch }), async () => {
      assert.equal((await findPantherpayCharge(creds, "123456")).paid, false);
    });
  }
  for (const patch of [{ id: 999 }, { currency: "USD" }, { paymentMethod: "credit_card" }]) {
    await withFetch(async () => Response.json({ ...tx, ...patch }), async () => { await assert.rejects(findPantherpayCharge(creds, "123456")); });
  }
});
it("PantherPay maps completed chargeback but never MED in analysis to a refund", async () => {
  for (const [status, expected] of [["chargeback", "charged_back"], ["pre_chargeback", "pre_chargeback"], ["in_protest", "in_protest"]]) {
    await withFetch(async () => Response.json({ ...tx, status }), async () => {
      const charge = await findPantherpayCharge(creds, "123456"); assert.equal(charge.status, expected); assert.equal(charge.paid, false);
    });
  }
});
it("PantherPay never retries ambiguous POST failures or follows redirects", async () => {
  for (const status of [302, 408, 500, 502, 503]) {
    let calls = 0;
    await withFetch(async () => { calls++; return new Response("unavailable", { status }); }, async () => {
      try { await createPantherpayCharge(creds, input); assert.fail("must reject"); }
      catch (error) { assert.equal(shouldRotatePixProvider(paymentFailureStatus(error), paymentFailureCategory(error)), false); }
      assert.equal(calls, 1);
    });
  }
});
it("PantherPay refuses missing Pix or mismatched creation response without rotating", async () => {
  for (const patch of [{ pix: null }, { amount: 7800 }, { externalRef: "other-order" }]) {
    await withFetch(async () => Response.json({ ...tx, ...patch }), async () => {
      await assert.rejects(createPantherpayCharge(creds, input));
    });
  }
});
it("PantherPay connection test is read-only and checks actual Pix permission", async () => {
  await withFetch(async (url, init) => {
    assert.equal(String(url), "https://api.pantherpay.sbs/v1/company"); assert.equal(init?.method, "GET");
    return Response.json({ blocked: false, apiBlocked: false, permissions: { isPixAvailable: true } });
  }, async () => { assert.equal((await testPantherpayConnection(creds)).ok, true); });
  await withFetch(async () => Response.json({ blocked: true, apiBlocked: false, permissions: { isPixAvailable: true } }), async () => { assert.equal((await testPantherpayConnection(creds)).ok, false); });
});
it("PantherPay uses only its own credentials and preserves historical provider selection", async () => {
  assert.equal(pantherpayCredentialsFromRow({ provider: "korvex", public_key: "x", secret_key: "x", webhook_url: null }), null);
  assert.equal(protectedConfig("pantherpay", { secretKey: "fixture" }), null);
  assert.equal(protectedConfig("pantherpay", { publicKey: "fixture", secretKey: "fixture" })?.webhook_url, "https://esteiratkbr.lovable.app/api/public/webhooks/pantherpay");
  assert.equal(existingPixResult({ id: "x", provider: "korvex", pix_qrcode: "old", pix_expires_at: null }, "pantherpay").real, false);
  let reads = 0;
  const row = { provider: "pantherpay", public_key: "pk", secret_key: "sk", webhook_url: null };
  const chain = { select: () => chain, eq: () => chain, order: () => chain, limit: () => chain, maybeSingle: async () => ({ data: row, error: null }) };
  const client = { from: () => { reads++; return chain; } } as unknown as Parameters<typeof getPaymentGateway>[0];
  const gateway = await getPaymentGateway(client); assert.equal(gateway?.provider, "pantherpay"); assert.equal(reads, 1);
  gateway?.validate(input);
  const brokenChain = { select: () => brokenChain, eq: () => brokenChain, order: () => brokenChain, limit: () => brokenChain, maybeSingle: async () => ({ data: null, error: "unavailable" }) };
  const broken = { from: () => brokenChain } as unknown as Parameters<typeof getPaymentGateway>[0];
  await assert.rejects(getPantherpayCredentials(broken));
});
it("PantherPay accepts the actual approved company response without claiming Pix permission", async () => {
  await withFetch(async () => Response.json({ blocked: false, status: "APPROVED" }), async () => {
    const result = await testPantherpayConnection(creds);
    assert.equal(result.ok, true);
  });
  for (const company of [{ blocked: false, status: "PENDING" }, { blocked: false }, { blocked: false, status: "APPROVED", permissions: { isPixAvailable: false } }]) {
    await withFetch(async () => Response.json(company), async () => { assert.equal((await testPantherpayConnection(creds)).ok, false); });
  }
});
it("PantherPay is last in configured fallback rotation", async () => {
  const next = await nextRotationGateway(new Set(["kirvus", "hidefy", "paradise", "lulapay", "freepay", "korvex"]), async provider => ({ provider, validate: () => {} }), input);
  assert.equal(next?.provider, "pantherpay");
});