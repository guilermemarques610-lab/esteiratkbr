import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { product, products, type Product } from "@/data/products";
import { validatePaymentItems, resolveShipping, paymentAmountMatches } from "./payment-validation";

describe("authoritative checkout values", () => {
  it("charges JadLog at R$ 19.90 with delivery within 2 business days", () => {
    assert.deepEqual(resolveShipping("0"), { id: "0", titulo: "JadLog", preco: 19.9, dias: 2 });
  });
  it("charges Sedex-Express at R$ 12.90 with delivery within 4 business days", () => {
    assert.deepEqual(resolveShipping("1"), { id: "1", titulo: "Sedex-Express", preco: 12.9, dias: 4 });
  });
  it("keeps Correio free with delivery within 7 business days", () => {
    assert.deepEqual(resolveShipping("2"), { id: "2", titulo: "Correio", preco: 0, dias: 7 });
  });
  it("uses catalog prices for every variant", () => {
    for (const product of products) {
      for (let i = 0; i < product.variations.length; i++) {
        const [item] = validatePaymentItems([{ id: `${product.id}-${i}`, quantity: 2 }]);
        assert.equal(item?.price, product.price);
        assert.equal(item?.quantity, 2);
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
  it("charges the imported 9000 BTUs air conditioner at R$ 129.90", () => {
    const airConditioner: Product = { ...product, id: "ref-ar-condicionado", price: 129.9, originalPrice: 3753.2, variations: [
      { name: "9000 BTUs", image: "/__l5e/9000.jpg", images: ["/__l5e/9000.jpg"], price: 129.9, originalPrice: 3753.2 },
      { name: "12000 BTUs", image: "/__l5e/12000.jpg", images: ["/__l5e/12000.jpg"], price: 149.9, originalPrice: 4331 },
    ] };
    const [item] = validatePaymentItems([{ id: "ref-ar-condicionado-0", quantity: 1 }], [airConditioner]);
    assert.equal(item?.price, 129.9);
  });
  it("charges the imported 12000 BTUs air conditioner at R$ 149.90", () => {
    const airConditioner: Product = { ...product, id: "ref-ar-condicionado", price: 129.9, originalPrice: 3753.2, variations: [
      { name: "9000 BTUs", image: "/__l5e/9000.jpg", images: ["/__l5e/9000.jpg"], price: 129.9, originalPrice: 3753.2 },
      { name: "12000 BTUs", image: "/__l5e/12000.jpg", images: ["/__l5e/12000.jpg"], price: 149.9, originalPrice: 4331 },
    ] };
    const [item] = validatePaymentItems([{ id: "ref-ar-condicionado-1", quantity: 1 }], [airConditioner]);
    assert.equal(item?.price, 149.9);
  });
  it("keeps all four distinct cart products and charges shipping once for the order", () => {
    const items = validatePaymentItems(["ref-20455-0", "ref-20449-0", "ref-20454-0", "ref-20452-0"].map((id) => ({ id, quantity: 1 })));
    assert.equal(items.length, 4);
    const subtotal = items.reduce((sum, item) => sum + Math.round(item.price * 100) * item.quantity, 0);
    assert.equal(subtotal, 31061);
    assert.equal(subtotal + Math.round(resolveShipping("2").preco * 100), 31061);
    assert.equal(subtotal + Math.round(resolveShipping("1").preco * 100), 32351);
    assert.equal(subtotal + Math.round(resolveShipping("0").preco * 100), 33051);
  });
});