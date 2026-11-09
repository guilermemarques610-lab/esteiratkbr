import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { kirvusPayload, createKirvusCharge, findKirvusCharge, kirvusCredentialsFromRow, sameToken, kirvusRejection, KirvusResponseError, KirvusRequestError } from "./kirvus.server";
import { kirvusMayCheck } from "./payment-providers";

const creds = { publicKey: "local-pub", secretKey: "local-secret", webhookUrl: null };
const customer = { nome: "Cliente Teste", email: "cliente@example.com", telefone: "(11) 98888-7777", documento: "529.982.247-25" };
const input = {
  amount: 109.7, shippingFee: 0, externalRef: "order-1", postbackUrl: "https://loja.example/api/public/webhooks/kirvus", customer,
  items: [{ id: "ref-20455", title: "Esteira", price: 39.9, quantity: 2 }, { id: "ref-20449", title: "Extra", price: 29.9, quantity: 1 }],
};

describe("Kirvus Pay", () => {
  it("classifies document rejection without retaining the echoed buyer data or repeating POST", async () => {
    const original = globalThis.fetch;
    let calls = 0;
    globalThis.fetch = async () => {
      calls++;
      return Response.json({ errors: { "client.document": ["private-echo-value"] } }, { status: 400 });
    };
    try {
      await assert.rejects(createKirvusCharge(creds, input), (error: unknown) => {
        assert.ok(error instanceof KirvusRequestError);
        assert.equal(error.status, 400);
        assert.equal(error.category, "invalid_document");
        assert.equal(JSON.stringify(error).includes("private-echo-value"), false);
        return true;
      });
      assert.equal(calls, 1);
    } finally { globalThis.fetch = original; }
  });
  it("does not infer a document rejection from an unrelated private value", () => {
    assert.equal(kirvusRejection({ customer: { document: "invalid" }, message: "Falha na adquirente" }), "provider_failure");
    assert.equal(kirvusRejection({ errors: { callbackUrl: ["invalid"] } }), "invalid_callback");
  });
  it("sends amount equal to products plus shipping, in reais", () => {
    const body = kirvusPayload({ ...input, amount: 127.2, shippingFee: 17.5 });
    assert.equal(body.amount, 127.2);
    assert.equal(body.shippingFee, 17.5);
    assert.equal(body.identifier, "order-1");
    assert.equal(body.metadata.provider, "STEPUP");
    assert.equal(body.client.document, "52998224725");
    assert.equal(body.client.phone, "11988887777");
  });
  it("refuses an amount that does not match the items", () => {
    assert.throws(() => kirvusPayload({ ...input, amount: 100 }));
  });
  it("requires CPF/CNPJ before charging", () => {
    assert.throws(() => kirvusPayload({ ...input, customer: { ...customer, documento: "" } }));
  });
  it("uses only Kirvus rows with both keys", () => {
    const saved = [process.env['KIRVUS_PUBLIC_KEY'], process.env['KIRVUS_SECRET_KEY']];
    delete process.env['KIRVUS_PUBLIC_KEY']; delete process.env['KIRVUS_SECRET_KEY'];
    try {
      assert.equal(kirvusCredentialsFromRow({ provider: "speedpag", public_key: "a", secret_key: "b", webhook_url: null }), null);
      assert.equal(kirvusCredentialsFromRow({ provider: "kirvus", public_key: "", secret_key: "b", webhook_url: null }), null);
      assert.ok(kirvusCredentialsFromRow({ provider: "kirvus", public_key: "a", secret_key: "b", webhook_url: null }));
    } finally {
      if (saved[0] !== undefined) process.env['KIRVUS_PUBLIC_KEY'] = saved[0];
      if (saved[1] !== undefined) process.env['KIRVUS_SECRET_KEY'] = saved[1];
    }
  });
  it("authenticates with key headers, posts once without following redirects and returns the Pix code", async () => {
    const original = globalThis.fetch; let calls = 0;
    globalThis.fetch = (async (url: string, init: RequestInit) => {
      calls++;
      assert.equal(url, "https://app.kirvuspay.com.br/api/v1/gateway/pix/receive");
      assert.equal(init.method, "POST"); assert.equal(init.redirect, "manual");
      const h = init.headers as Record<string, string>;
      assert.equal(h["x-public-key"], "local-pub"); assert.equal(h["x-secret-key"], "local-secret");
      return new Response(JSON.stringify({ transactionId: "tx1", status: "OK", webhookToken: "tok", pix: { code: "000201pix", expiresAt: "2026-10-29T00:00:00.000Z" } }));
    }) as typeof fetch;
    try {
      const charge = await createKirvusCharge(creds, input);
      assert.deepEqual(charge, { chargeId: "tx1", qrcode: "000201pix", expiresAt: "2026-10-29T00:00:00.000Z", webhookToken: "tok" });
      assert.equal(calls, 1);
    } finally { globalThis.fetch = original; }
  });
  it("treats failed status, missing code and HTTP errors as no Pix", async () => {
    const original = globalThis.fetch;
    try {
      globalThis.fetch = (async () => new Response(JSON.stringify({ transactionId: "tx1", status: "FAILED", pix: { code: "x" } }))) as typeof fetch;
      await assert.rejects(createKirvusCharge(creds, input), KirvusResponseError);
      globalThis.fetch = (async () => new Response(JSON.stringify({ transactionId: "tx1", status: "OK", pix: { code: "" } }))) as typeof fetch;
      await assert.rejects(createKirvusCharge(creds, input), KirvusResponseError);
      globalThis.fetch = (async () => new Response("<html>403</html>", { status: 403 })) as typeof fetch;
      await assert.rejects(createKirvusCharge(creds, input), KirvusRequestError);
    } finally { globalThis.fetch = original; }
  });
  it("counts only COMPLETED BRL transactions as paid", async () => {
    const original = globalThis.fetch;
    try {
      globalThis.fetch = (async () => new Response(JSON.stringify({ id: "tx1", status: "COMPLETED", currency: "BRL", amount: 109.7, chargeAmount: 109.7 }))) as typeof fetch;
      assert.deepEqual(await findKirvusCharge(creds, "tx1"), { status: "COMPLETED", paid: true, amount: 109.7 });
      globalThis.fetch = (async () => new Response(JSON.stringify({ id: "tx1", status: "PENDING", currency: "BRL", amount: 109.7 }))) as typeof fetch;
      assert.equal((await findKirvusCharge(creds, "tx1")).paid, false);
    } finally { globalThis.fetch = original; }
  });
  it("checks the provider only after 5 minutes and at most every 2 minutes", () => {
    const now = Date.parse("2026-10-28T12:00:00Z");
    assert.equal(kirvusMayCheck("2026-10-28T11:56:00Z", null, now), false);
    assert.equal(kirvusMayCheck("2026-10-28T11:54:00Z", null, now), true);
    assert.equal(kirvusMayCheck("2026-10-28T11:50:00Z", "2026-10-28T11:59:00Z", now), false);
    assert.equal(kirvusMayCheck("2026-10-28T11:50:00Z", "2026-10-28T11:57:00Z", now), true);
  });
  it("accepts only the exact notification token", () => {
    assert.equal(sameToken("abc123", "abc123"), true);
    assert.equal(sameToken("abc123", "abc124"), false);
    assert.equal(sameToken("abc123", undefined), false);
  });
});

describe("kirvus webhook limit", () => {
  it("classifies the account webhook-limit rejection", () => {
    assert.equal(kirvusRejection({ statusCode: 400, errorCode: "X", message: "Você pode criar no máximo 10 webhooks." }), "webhook_limit");
  });
});
