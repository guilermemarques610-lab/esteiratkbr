import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { createKirvusCharge } from "./kirvus.server";

// Simulated peak traffic: no request leaves the machine and no real charge is created.
const creds = { publicKey: "local-pub", secretKey: "local-secret", webhookUrl: null };
const customer = { nome: "Cliente Teste", email: "cliente@example.com", telefone: "(11) 98888-7777", documento: "529.982.247-25" };
const order = (n: number) => ({
  amount: 79.9, shippingFee: 0, externalRef: `load-${n}`, postbackUrl: "https://loja.example/api/public/webhooks/kirvus", customer,
  items: [{ id: "ref-20455", title: "Esteira", price: 79.9, quantity: 1 }],
});

describe("Kirvus Pix under peak traffic (simulated)", () => {
  it("issues one Pix per checkout for 500 simultaneous buyers, even when the webhook limit is hit", async () => {
    const original = globalThis.fetch;
    const posts = new Map<string, number>();
    globalThis.fetch = async (_url, init) => {
      const body = JSON.parse(String(init?.body));
      const id = body.identifier as string;
      posts.set(id, (posts.get(id) ?? 0) + 1);
      await new Promise(r => setTimeout(r, 20 + Math.random() * 400));
      // Every third buyer first meets the account webhook limit.
      if (body.callbackUrl && Number(id.split("-")[1]) % 3 === 0) {
        return Response.json({ message: "Você pode criar no máximo 10 webhooks" }, { status: 400 });
      }
      return Response.json({ transactionId: `tx-${id}`, status: "PENDING", pix: { code: `pix-${id}` } });
    };
    try {
      const results = await Promise.all(Array.from({ length: 500 }, (_, n) => createKirvusCharge(creds, order(n))));
      assert.equal(results.length, 500);
      assert.equal(new Set(results.map(r => r.qrcode)).size, 500);
      results.forEach((r, n) => assert.equal(r.qrcode, `pix-load-${n}`));
      assert.ok([...posts.values()].every(count => count <= 2));
      assert.equal([...posts.values()].filter(count => count === 2).length, 167);
    } finally { globalThis.fetch = original; }
  });

  it("never resends a charge when the provider fails for another reason", async () => {
    const original = globalThis.fetch;
    let calls = 0;
    globalThis.fetch = async () => { calls++; return Response.json({ message: "Erro interno" }, { status: 500 }); };
    try {
      const outcomes = await Promise.allSettled(Array.from({ length: 50 }, (_, n) => createKirvusCharge(creds, order(n))));
      assert.equal(outcomes.filter(o => o.status === "rejected").length, 50);
      assert.equal(calls, 50);
    } finally { globalThis.fetch = original; }
  });
});
