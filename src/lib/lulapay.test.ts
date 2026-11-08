import { it } from "node:test";
import assert from "node:assert/strict";
import { acknowledgeLulapayWebhook, createLulapayCharge, findLulapayCharge, lulapayPayload, verifyLulapaySignature } from "./lulapay.server";

const input = {
  amount: 97.4,
  shippingFee: 17.5,
  items: [{ id: "ref-20455", title: "Esteira", price: 79.9, quantity: 1 }],
  customer: {
    nome: "Ana Souza", email: "ana@example.com", documento: "529.982.247-25", telefone: "(11) 99999-8888",
    endereco: "Rua A", numero: "100", bairro: "Centro", cidade: "São Paulo", estado: "SP", cep: "01001-000",
  },
  externalRef: "7d8990b2-1298-4f11-bf47-de7ad5580cc9",
  postbackUrl: "https://loja.example/api/public/webhooks/lulapay",
};
const creds = { secretKey: "gwk_local_test", webhookUrl: null };

async function withFetch(fn: typeof fetch, run: () => Promise<void>) {
  const original = globalThis.fetch;
  globalThis.fetch = fn;
  try { await run(); } finally { globalThis.fetch = original; }
}

it("LulaPay sends reais, all mandatory payer fields and the exact canonical total", () => {
  const body = lulapayPayload(input);
  assert.equal(body.amount, 97.4);
  assert.equal(body.external_id, input.externalRef);
  assert.equal(body.customer_name, "Ana Souza");
  assert.equal(body.customer_email, "ana@example.com");
  assert.equal(body.customer_phone, "11999998888");
  assert.equal(body.customer_document, "52998224725");
  assert.equal(body.webhook_url, input.postbackUrl);
  assert.equal(body.payment_method, "pix");
  assert.match(body.customer_address ?? "", /Rua A, 100/);
  assert.throws(() => lulapayPayload({ ...input, shippingFee: 0 }), /Valor do pedido inválido/);
  assert.throws(() => lulapayPayload({ ...input, customer: { ...input.customer, nome: "" } }), /nome completo/);
  assert.throws(() => lulapayPayload({ ...input, customer: { ...input.customer, telefone: "" } }), /telefone com DDD/);
});

it("LulaPay creates a Pix with Bearer auth and never follows redirects", async () => {
  await withFetch(async (url, init) => {
    assert.equal(String(url), "https://lulapay.onrender.com/api/v1/cobranca.php");
    assert.equal(init?.method, "POST");
    assert.equal(init?.redirect, "manual");
    assert.equal(new Headers(init?.headers).get("Authorization"), "Bearer gwk_local_test");
    return Response.json({ id: "ord_local1", status: "pending", amount: 97.4, currency: "BRL", pix_code: "000201lula", expires_at: "2026-11-08T18:00:00Z" }, { status: 201 });
  }, async () => {
    const charge = await createLulapayCharge(creds, input);
    assert.deepEqual(charge, { chargeId: "ord_local1", qrcode: "000201lula", expiresAt: "2026-11-08T18:00:00Z", webhookToken: null });
  });
});

it("LulaPay lookup confirms only the documented paid status and BRL amount", async () => {
  await withFetch(async (url) => {
    assert.equal(String(url), "https://lulapay.onrender.com/api/v1/cobranca.php?id=ord_local1");
    return Response.json({ id: "ord_local1", status: "paid", currency: "BRL", amount: 97.4 });
  }, async () => {
    assert.deepEqual(await findLulapayCharge(creds, "ord_local1"), { status: "paid", paid: true, amount: 97.4 });
  });
  await withFetch(async () => Response.json({ id: "ord_local1", status: "pending", currency: "BRL", amount: 97.4 }), async () => {
    assert.equal((await findLulapayCharge(creds, "ord_local1")).paid, false);
  });
});

it("LulaPay acknowledges immediately with a request lifetime extension and otherwise awaits", async () => {
  let finish!: (response: Response) => void;
  const confirmation = new Promise<Response>(resolve => { finish = resolve; });
  const scheduled: Promise<unknown>[] = [];
  const request = { waitUntil: (task: Promise<unknown>) => { scheduled.push(task); } } as unknown as Request;
  const response = await acknowledgeLulapayWebhook(request, confirmation);
  assert.equal(response.status, 200);
  assert.equal(scheduled.length, 1);
  finish(new Response("confirmed", { status: 202 }));
  assert.equal(((await scheduled[0]) as Response).status, 202);
  const direct = await acknowledgeLulapayWebhook(new Request("https://loja.example"), Promise.resolve(new Response("done", { status: 202 })));
  assert.equal(direct.status, 202);
});

it("LulaPay signature accepts the exact raw body and rejects tampering", async () => {
  const raw = '{"event":"pix.paid","charge":{"id":"ord_local1","status":"paid"}}';
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(creds.secretKey), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const hex = Array.from(new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(raw))), n => n.toString(16).padStart(2, "0")).join("");
  assert.equal(await verifyLulapaySignature(creds.secretKey, `sha256=${hex}`, raw), true);
  assert.equal(await verifyLulapaySignature(creds.secretKey, `sha256=${hex}`, `${raw} `), false);
  assert.equal(await verifyLulapaySignature("gwk_other", `sha256=${hex}`, raw), false);
});
