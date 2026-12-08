import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { product, products, type Product } from "@/data/products";
import { validatePaymentItems, resolveShipping, paymentAmountMatches } from "./payment-validation";

describe("authoritative checkout values", () => {
  it("charges both treadmill voltages at R$ 83.90", () => {
    for (const id of ["ref-20455-0", "ref-20455-1"]) {
      const [item] = validatePaymentItems([{ id, quantity: 1 }]);
      assert.equal(item?.price, 83.9);
    }
  });
  it("charges JadLog at R$ 16.92 with delivery within 2 business days", () => {
    assert.deepEqual(resolveShipping("0"), { id: "0", titulo: "JadLog", preco: 16.92, dias: 2 });
  });
  it("charges Sedex-Express at R$ 9.57 with delivery within 4 business days", () => {
    assert.deepEqual(resolveShipping("1"), { id: "1", titulo: "Sedex-Express", preco: 9.57, dias: 4 });
  });
  it("keeps Correio free with delivery within 7 business days", () => {
    assert.deepEqual(resolveShipping("2"), { id: "2", titulo: "Correio", preco: 0, dias: 7 });
  });
  it("uses catalog prices for every variant", () => {
    for (const product of products) {
      for (let i = 0; i < product.variations.length; i++) {
        const [item] = validatePaymentItems([{ id: `${product.id}-${i}`, quantity: 2 }]);
        assert.equal(item?.price, product.variations[i]?.price ?? product.price);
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
  it("charges the imported 9000 BTUs air conditioner at R$ 97.90", () => {
    const airConditioner: Product = { ...product, id: "ref-20456", price: 97.9, originalPrice: 1590, variations: [
      { name: "9000 BTUs", image: "/__l5e/9000.jpg", images: ["/__l5e/9000.jpg"], price: 97.9, originalPrice: 1590 },
      { name: "12000 BTUs", image: "/__l5e/12000.jpg", images: ["/__l5e/12000.jpg"], price: 109.9, originalPrice: 1690 },
    ] };
    const [item] = validatePaymentItems([{ id: "ref-20456-0", quantity: 1 }], [airConditioner]);
    assert.equal(item?.price, 97.9);
  });
  it("charges the imported 12000 BTUs air conditioner at R$ 109.90", () => {
    const airConditioner: Product = { ...product, id: "ref-20456", price: 97.9, originalPrice: 1590, variations: [
      { name: "9000 BTUs", image: "/__l5e/9000.jpg", images: ["/__l5e/9000.jpg"], price: 97.9, originalPrice: 1590 },
      { name: "12000 BTUs", image: "/__l5e/12000.jpg", images: ["/__l5e/12000.jpg"], price: 109.9, originalPrice: 1690 },
    ] };
    const [item] = validatePaymentItems([{ id: "ref-20456-1", quantity: 1 }], [airConditioner]);
    assert.equal(item?.price, 109.9);
  });
  it("keeps all four distinct cart products and charges shipping once for the order", () => {
    const items = validatePaymentItems(["ref-20455-0", "ref-20449-0", "ref-20454-0", "ref-20452-0"].map((id) => ({ id, quantity: 1 })));
    assert.equal(items.length, 4);
    const subtotal = items.reduce((sum, item) => sum + Math.round(item.price * 100) * item.quantity, 0);
    assert.equal(subtotal, 29436);
    assert.equal(subtotal + Math.round(resolveShipping("2").preco * 100), 29436);
    assert.equal(subtotal + Math.round(resolveShipping("1").preco * 100), 30393);
    assert.equal(subtotal + Math.round(resolveShipping("0").preco * 100), 31128);
  });
});