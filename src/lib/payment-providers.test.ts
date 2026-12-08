import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { parseProvider, providerForOrder, ironpayProductHash } from "./payment-providers";
import { ironpayPayload, ironpayStatus } from "./ironpay-payload";
import { products, shippingOptions } from "@/data/products";
import { validatePaymentItems } from "./payment-validation";
describe("payment provider switching", () => {
  it("keeps all nine products in one IronPay charge with each shipping fee once", () => {
    const items = validatePaymentItems(products.map(p => ({ id: `${p.id}-0`, quantity: 1 })));
    const mappings = { offers: Object.fromEntries(products.map(p => [p.id, `local-offer-${p.id}`])), products: Object.fromEntries(products.map(p => [p.id, `local-product-${p.id}`])) };
    const subtotal = items.reduce((sum, item) => sum + Math.round(item.price * 100), 0);
    for (const shipping of shippingOptions) {
      const body = ironpayPayload({ amount: (subtotal + Math.round(shipping.preco * 100)) / 100, items, customer: { nome: "Local", email: "local@example.com", cpf: "52998224725" } }, mappings);
      assert.equal(body.cart.length, 9);
      assert.equal(body.cart.reduce((sum, item) => sum + item.price * item.quantity, 0), subtotal);
      assert.equal(body.amount - subtotal, Math.round(shipping.preco * 100));
      assert.deepEqual(body.cart.map(item => item.product_hash), products.map(p => `local-product-${p.id}`));
    }
  });
  it("accepts every configured provider and rejects unknown names", () => {
    assert.equal(parseProvider("speedpag"), "speedpag"); assert.equal(parseProvider("ironpay"), "ironpay");
    assert.equal(parseProvider("lulapay"), "lulapay");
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
      customer: { nome: "Teste", email: "teste@example.com", documento: "52998224725", telefone: "11987654321" } },
      { offers: { "ref-20449": "offer-one" }, products: { "ref-20449": "product-one" } });
    assert.equal(body.amount, 10730); assert.equal(body.cart[0]?.price, 8980); assert.equal(body.cart[0]?.tangible, true);
    assert.equal(body.offer_hash, "offer-one"); assert.equal(body.installments, 1);
  });
  it("never fabricates mandatory customer details", () => {
    assert.throws(() => ironpayPayload({ amount: 89.8, items: [{ id: "ref-20449", title: "Produto", price: 89.8, quantity: 1 }], customer: {} }, { offers: {}, products: {} }));
  });
  it("preserves all nine product tickets, thirty-two variants, quantities and three shipping totals in IronPay", () => {
    assert.equal(products.length, 9);
    assert.equal(products.reduce((n, p) => n + p.variations.length, 0), 32);
    for (const p of products) for (let variant = 0; variant < p.variations.length; variant++) {
      for (const quantity of Array.from({ length: 99 }, (_, i) => i + 1)) for (const shipping of shippingOptions) {
        const items = validatePaymentItems([{ id: `${p.id}-${variant}`, quantity }]);
        const amount = (p.variations[variant]?.price ?? p.price) * quantity + shipping.preco;
        const body = ironpayPayload({ amount, items, customer: { nome: "Teste local", email: "local@example.com", cpf: "52998224725", telefone: "11987654321" } },
          { products: { [p.id]: "local-product" }, offers: { [p.id]: "local-offer" } });
        assert.equal(body.amount, Math.round(amount * 100));
        assert.equal(body.cart[0]?.price, Math.round((p.variations[variant]?.price ?? p.price) * 100));
        assert.equal(body.cart[0]?.quantity, quantity);
      }
    }
  });
  it("only confirms the documented paid status and total amount", () => {
    assert.deepEqual(ironpayStatus({ data: { status: "paid", amount_total: 8980 } }), { status: "paid", paid: true, amount: 89.8 });
    assert.equal(ironpayStatus({ payment_status: "pending", amount: 8980 }).paid, false);
    assert.equal(ironpayStatus({ status: "approved", amount: 8980 }).paid, false);
  });
  it("keeps four mapped cart items and charges each shipping option only once", () => {
    const ids = ["ref-20455", "ref-20449", "ref-20454", "ref-20452"];
    const items = validatePaymentItems(ids.map(id => ({ id: `${id}-0`, quantity: 1 })));
    const mappings = { offers: Object.fromEntries(ids.map(id => [id, `offer-${id}`])), products: Object.fromEntries(ids.map(id => [id, `product-${id}`])) };
    for (const shipping of shippingOptions) {
      const body = ironpayPayload({ amount: 294.36 + shipping.preco, items, customer: { nome: "Teste local", email: "local@example.com", cpf: "52998224725", telefone: "11987654321" } }, mappings);
      assert.equal(body.cart.length, 4);
      assert.equal(body.offer_hash, "offer-ref-20455");
      assert.equal(body.cart.reduce((total, item) => total + item.price * item.quantity, 0), 29436);
      assert.equal(body.amount, 29436 + Math.round(shipping.preco * 100));
      assert.deepEqual(body.cart.map(item => item.product_hash), ids.map(id => `product-${id}`));
    }
  });
});