import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { orderBumps, orderBumpsForItems } from "@/data/products";
import { validatePaymentItems } from "./payment-validation";

describe("order bumps do checkout", () => {
  it("usa os três produtos mais vendidos e a garantia com os preços oficiais", () => {
    assert.deepEqual(orderBumps.map(({ productId, price }) => ({ productId, price })), [
      { productId: "ref-20450", price: 77.9 },
      { productId: "ref-20452", price: 54.66 },
      { productId: "ref-20449", price: 89.8 },
      { productId: "garantia-estendida-12-meses", price: 19.9 },
    ]);
    assert.equal(orderBumps.some(item => item.productId === "ref-20451"), false);
    const items = validatePaymentItems(orderBumps.map(({ id }) => ({ id, quantity: 1 })));
    assert.equal(items.reduce((total, item) => total + Math.round(item.price * 100), 0), 24226);
  });

  it("não oferece novamente o produto principal, mas mantém um bump adicionado visível", () => {
    assert.equal(orderBumpsForItems([{ id: "ref-20455-0" }]).length, 4);
    assert.deepEqual(orderBumpsForItems([{ id: "ref-20450-0" }]).map(item => item.productId), ["ref-20452", "ref-20449", "garantia-estendida-12-meses"]);
    assert.equal(orderBumpsForItems([{ id: "ref-20455-0" }, { id: "order-bump-ref-20450" }]).length, 4);
  });
});
