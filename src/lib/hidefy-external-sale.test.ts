import { test } from "node:test";
import assert from "node:assert/strict";
import { hidefyExternalSalePayload, notifyHidefyExternalSale } from "./hidefy-external-sale.server";

const order = {
  provider: "hidefy",
  charge_id: "charge-hidefy-123",
  email: "cliente@example.com",
  customer: { name: "Cliente da Silva" },
};

test("Pix HideFy confirmado envia POST ao endereço pedido com somente os três campos", async () => {
  const original = globalThis.fetch;
  let url: unknown;
  let init: RequestInit | undefined;
  try {
    globalThis.fetch = async (input, options) => {
      url = input;
      init = options;
      return new Response(null, { status: 200 });
    };
    assert.equal(await notifyHidefyExternalSale(true, order), true);
    assert.equal(url, "https://stepup1.lovable.app/api/public/external-sale");
    assert.equal(init?.method, "POST");
    assert.equal(init?.redirect, "manual");
    assert.deepEqual(init?.headers, { "Content-Type": "application/json" });
    assert.deepEqual(JSON.parse(String(init?.body)), {
      charge_id: "charge-hidefy-123",
      email: "cliente@example.com",
      name: "Cliente da Silva",
    });
  } finally {
    globalThis.fetch = original;
  }
});

test("confirmação repetida ou de outra gateway não reenvia a venda", async () => {
  const original = globalThis.fetch;
  let calls = 0;
  try {
    globalThis.fetch = async () => { calls += 1; return new Response(null, { status: 200 }); };
    assert.equal(await notifyHidefyExternalSale(false, order), false);
    assert.equal(await notifyHidefyExternalSale(true, { ...order, provider: "kirvus" }), false);
    assert.equal(calls, 0);
  } finally {
    globalThis.fetch = original;
  }
});

test("usa os dados do cliente como alternativa e não envia sem ID, e-mail ou nome", () => {
  assert.deepEqual(hidefyExternalSalePayload({
    ...order,
    email: null,
    customer: { nome: "Nome Alternativo", email: "alternativo@example.com" },
  }), {
    charge_id: "charge-hidefy-123",
    email: "alternativo@example.com",
    name: "Nome Alternativo",
  });
  assert.equal(hidefyExternalSalePayload({ ...order, charge_id: null }), null);
  assert.equal(hidefyExternalSalePayload({ ...order, email: null, customer: { name: "Sem email" } }), null);
  assert.equal(hidefyExternalSalePayload({ ...order, customer: { email: "sem-nome@example.com" } }), null);
});
