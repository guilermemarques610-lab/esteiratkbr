import { test } from "node:test";
import assert from "node:assert/strict";
import {
  externalSalePayload,
  notifyExternalSale,
  sendExternalSale,
  sendExternalSalesBackfill,
} from "./external-sales.server";

const order = {
  charge_id: "charge-123",
  email: "cliente@example.com",
  customer: { name: "Cliente da Silva" },
};

test("toda gateway confirmada envia POST autenticado com somente os três campos", async () => {
  const original = globalThis.fetch;
  let url: unknown;
  let init: RequestInit | undefined;
  try {
    globalThis.fetch = async (input, options) => {
      url = input;
      init = options;
      return new Response(null, { status: 200 });
    };
    assert.equal(await notifyExternalSale(true, { ...order, provider: "paradise" } as typeof order, "test-token"), true);
    assert.equal(url, "https://walkon1.lovable.app/api/public/external-sale");
    assert.equal(init?.method, "POST");
    assert.equal(init?.redirect, "manual");
    assert.deepEqual(init?.headers, { "Content-Type": "application/json", "x-sales-token": "test-token" });
    assert.deepEqual(JSON.parse(String(init?.body)), {
      charge_id: "charge-123",
      email: "cliente@example.com",
      name: "Cliente da Silva",
    });
  } finally {
    globalThis.fetch = original;
  }
});

test("confirmação repetida não reenvia a venda", async () => {
  const original = globalThis.fetch;
  let calls = 0;
  try {
    globalThis.fetch = async () => { calls += 1; return new Response(null, { status: 200 }); };
    assert.equal(await notifyExternalSale(false, order, "test-token"), false);
    assert.equal(calls, 0);
  } finally {
    globalThis.fetch = original;
  }
});

test("usa os dados do cliente como alternativa e não envia sem ID, e-mail ou nome", () => {
  assert.deepEqual(externalSalePayload({
    ...order,
    email: null,
    customer: { nome: "Nome Alternativo", email: "alternativo@example.com" },
  }), {
    charge_id: "charge-123",
    email: "alternativo@example.com",
    name: "Nome Alternativo",
  });
  assert.equal(externalSalePayload({ ...order, charge_id: null }), null);
  assert.equal(externalSalePayload({ ...order, email: null, customer: { name: "Sem email" } }), null);
  assert.equal(externalSalePayload({ ...order, customer: { email: "sem-nome@example.com" } }), null);
});

test("o token nunca é omitido e uma resposta recusada conta como falha", async () => {
  await assert.rejects(() => sendExternalSale(externalSalePayload(order)!, ""), /EXTERNAL_SALES_TOKEN/);
  const original = globalThis.fetch;
  try {
    globalThis.fetch = async () => new Response(null, { status: 401 });
    await assert.rejects(() => sendExternalSale(externalSalePayload(order)!, "test-token"), /401/);
  } finally {
    globalThis.fetch = original;
  }
});

test("o histórico é enviado um por um, com pausa, e falhas não interrompem o restante", async () => {
  const original = globalThis.fetch;
  const active = { current: 0, maximum: 0 };
  const delivered: string[] = [];
  let pauses = 0;
  try {
    globalThis.fetch = async (_input, options) => {
      active.current += 1;
      active.maximum = Math.max(active.maximum, active.current);
      const payload = JSON.parse(String(options?.body)) as { charge_id: string };
      delivered.push(payload.charge_id);
      await Promise.resolve();
      active.current -= 1;
      return new Response(null, { status: payload.charge_id === "charge-2" ? 500 : 200 });
    };
    const orders = [1, 2, 3].map(index => ({ ...order, charge_id: `charge-${index}` }));
    assert.deepEqual(await sendExternalSalesBackfill(orders, "test-token", async () => { pauses += 1; }), { sent: 2, failed: 1, failureStatuses: { http_500: 1 } });
    assert.deepEqual(delivered, ["charge-1", "charge-2", "charge-3"]);
    assert.equal(active.maximum, 1);
    assert.equal(pauses, 2);
  } finally {
    globalThis.fetch = original;
  }
});
