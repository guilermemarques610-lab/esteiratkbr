import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { products } from "@/data/products";
import { validatePaymentItems, resolveShipping, paymentAmountMatches } from "./payment-validation";

describe("authoritative checkout values", () => {
  it("uses catalog prices for every variant and all three shipping options", () => {
    for (const product of products) {
      for (let i = 0; i < product.variations.length; i++) {
        const [item] = validatePaymentItems([{ id: `${product.id}-${i}`, quantity: 2 }]);
        assert.equal(item?.price, product.price);
        assert.equal(item?.quantity, 2);
        assert.equal(resolveShipping("2").preco, 0);
        assert.equal(resolveShipping("1").preco, 17.5);
        assert.equal(resolveShipping("0").preco, 25.5);
      }
    }
  });
  it("rejects excessive, fractional and duplicate quantities instead of changing the charge", () => {
    const id = products[0]?.id ?? "";
    for (const quantity of [0, 100, 1.5, Infinity]) assert.throws(() => validatePaymentItems([{ id, quantity }]));
    assert.throws(() => validatePaymentItems([{ id, quantity: 1 }, { id, quantity: 1 }]));
    assert.throws(() => resolveShipping("unknown"));
  });
  it("never confirms a payment for a different amount", () => {
    assert.equal(paymentAmountMatches(84.9, 84.9), true);
    assert.equal(paymentAmountMatches(84.9, 84.89), false);
    assert.equal(paymentAmountMatches(84.9, 0), false);
  });
  it("keeps all four distinct cart products and charges shipping once for the order", () => {
    const items = validatePaymentItems(["ref-20455-0", "ref-20449-0", "ref-20454-0", "ref-20452-0"].map((id) => ({ id, quantity: 1 })));
    assert.equal(items.length, 4);
    const subtotal = items.reduce((sum, item) => sum + Math.round(item.price * 100) * item.quantity, 0);
    assert.equal(subtotal, 31061);
    assert.equal(subtotal + Math.round(resolveShipping("2").preco * 100), 31061);
    assert.equal(subtotal + Math.round(resolveShipping("1").preco * 100), 32811);
    assert.equal(subtotal + Math.round(resolveShipping("0").preco * 100), 33611);
  });
});