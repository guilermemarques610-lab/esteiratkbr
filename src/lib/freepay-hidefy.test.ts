import { it } from "node:test";
import assert from "node:assert/strict";
import { createFreepayCharge, findFreepayCharge, createHidefyCharge, findHidefyCharge, verifyHidefySignature } from "./freepay-hidefy.server";

const input = { amount: 97.4, shippingFee: 17.5, items: [{ id: "ref-20455", title: "Esteira", price: 79.9, quantity: 1 }], customer: { nome: "Ana", email: "a@example.com", documento: "529.982.247-25", telefone: "(11) 99999-8888" }, externalRef: "order-1", postbackUrl: "https://loja.example/api/public/webhooks/freepay" };

async function withFetch(fn: typeof fetch, run: () => Promise<void>) { const o = globalThis.fetch; globalThis.fetch = fn; try { await run(); } finally { globalThis.fetch = o; } }

it("FreePay sends cents with shipping as an item, Basic auth and a per-order postback token", async () => {
  await withFetch(async (url, init) => {
    assert.equal(String(url), "https://api.freepaybrasil.com/v1/payment-transaction/create");
    assert.equal((init?.headers as any).authorization, "Basic " + btoa("pk:sk"));
    const b = JSON.parse(String(init?.body));
    assert.equal(b.amount, 9740);
    assert.equal(b.metadata.provider_name, "STEPUP");
    assert.equal(b.items.reduce((a: number, i: any) => a + i.unit_price * i.quantity, 0), 9740);
    assert.deepEqual(b.customer.document, { type: "cpf", number: "52998224725" });
    assert.match(b.postback_url, /\?t=[a-f0-9]{48}$/);
    return Response.json({ data: { id: "tx1", status: "PENDING", pix: { qr_code: "000201pix" } } });
  }, async () => {
    const c = await createFreepayCharge({ publicKey: "pk", secretKey: "sk", webhookUrl: null }, input);
    assert.equal(c.chargeId, "tx1"); assert.equal(c.qrcode, "000201pix"); assert.match(c.webhookToken!, /^[a-f0-9]{48}$/);
  });
});

it("FreePay lookup reports PAID amount in reais", async () => {
  await withFetch(async () => Response.json({ id: "tx1", status: "PAID", amount: 97.4 }), async () => {
    assert.deepEqual(await findFreepayCharge({ publicKey: "pk", secretKey: "sk", webhookUrl: null }, "tx1"), { status: "PAID", paid: true, amount: 97.4 });
  });
});

it("HideFy derives total from items, sends idempotency key and reads pix.code", async () => {
  await withFetch(async (url, init) => {
    assert.equal(String(url), "https://app.hidefypagamentos.com/api/v1/charges");
    const h = init?.headers as any;
    assert.equal(h.Authorization, "Bearer sk_live_x");
    assert.equal(h["Idempotency-Key"], "live-pedido-order-1-9740");
    const b = JSON.parse(String(init?.body));
    assert.equal(b.amount_cents, undefined);
    assert.equal(b.items[0].unit_price_cents, 7990); assert.equal(b.shipping_fee_cents, 1750);
    assert.equal(b.external_id, "order-1");
    return Response.json({ id: "c1", status: "pending", amount_cents: 9740, pix: { code: "000201hf" }, expires_at: "2026-01-01T00:00:00Z" }, { status: 201 });
  }, async () => {
    const c = await createHidefyCharge({ secretKey: "sk_live_x", webhookSecret: "w", webhookUrl: null }, input);
    assert.equal(c.chargeId, "c1"); assert.equal(c.qrcode, "000201hf");
  });
});

it("HideFy lookup only marks paid on status paid", async () => {
  await withFetch(async () => Response.json({ id: "c1", status: "expired", amount_cents: 9740 }), async () => {
    assert.equal((await findHidefyCharge({ secretKey: "sk", webhookSecret: "w", webhookUrl: null }, "c1")).paid, false);
  });
});

it("HideFy signature accepts the raw body and rejects tampering or old timestamps", async () => {
  const raw = '{"id":"e1","type":"charge.paid","data":{"id":"c1"}}';
  const t = 1787059451;
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode("whsec_t"), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const v1 = Array.from(new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${t}.${raw}`))), n => n.toString(16).padStart(2, "0")).join("");
  assert.equal(await verifyHidefySignature("whsec_t", `t=${t},v1=${v1}`, raw, t + 10), true);
  assert.equal(await verifyHidefySignature("whsec_t", `t=${t},v1=${v1}`, raw + " ", t + 10), false);
  assert.equal(await verifyHidefySignature("whsec_t", `t=${t},v1=${v1}`, raw, t + 301), false);
});
