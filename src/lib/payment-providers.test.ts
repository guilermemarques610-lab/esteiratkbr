import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { parseProvider, providerForOrder, ironpayProductHash } from "./payment-providers";
import { ironpayPayload, ironpayStatus } from "./ironpay-payload";
describe("payment provider switching", () => {
  it("accepts Speed Pag and IronPay only", () => {
    assert.equal(parseProvider("speedpag"), "speedpag"); assert.equal(parseProvider("ironpay"), "ironpay");
    assert.throws(() => parseProvider("other"));
  });
  it("keeps old orders on their original provider", () => {
    assert.equal(providerForOrder(null), "speedpag"); assert.equal(providerForOrder("ironpay"), "ironpay");
  });
  it("resolves variant mappings without inventing product hashes", () => {
    assert.equal(ironpayProductHash("ref-20449-2", { "ref-20449": "product-one" }), "product-one");
    assert.throws(() => ironpayProductHash("ref-20455", {}));
  });
  it("sends authoritative cent values and physical items", () => {
    const body = ironpayPayload({ amount: 107.3, items: [{ id: "ref-20449-0", title: "Produto", price: 89.8, quantity: 1 }],
      customer: { nome: "Teste", email: "teste@example.com", documento: "12345678901", telefone: "11987654321" } },
      { offers: { "ref-20449": "offer-one" }, products: { "ref-20449": "product-one" } });
    assert.equal(body.amount, 10730); assert.equal(body.cart[0]?.price, 8980); assert.equal(body.cart[0]?.tangible, true);
    assert.equal(body.offer_hash, "offer-one"); assert.equal(body.installments, 1);
  });
  it("never fabricates mandatory customer details", () => {
    assert.throws(() => ironpayPayload({ amount: 89.8, items: [{ id: "ref-20449", title: "Produto", price: 89.8, quantity: 1 }], customer: {} }, { offers: {}, products: {} }));
  });
  it("only confirms the documented paid status and total amount", () => {
    assert.deepEqual(ironpayStatus({ data: { status: "paid", amount_total: 8980 } }), { status: "paid", paid: true, amount: 89.8 });
    assert.equal(ironpayStatus({ payment_status: "pending", amount: 8980 }).paid, false);
    assert.equal(ironpayStatus({ status: "approved", amount: 8980 }).paid, false);
  });
});