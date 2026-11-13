import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { orderBumps, orderBumpsForItems } from "@/data/products";
import { validatePaymentItems } from "./payment-validation";

describe("order bumps do checkout", () => {
  it("usa os quatro produtos mais vendidos depois da esteira com os preços oficiais", () => {
    assert.deepEqual(orderBumps.map(({ productId, price }) => ({ productId, price })), [
      { productId: "ref-20450", price: 77.9 },
      { productId: "ref-20452", price: 54.66 },
      { productId: "ref-20449", price: 89.8 },
      { productId: "ref-20451", price: 44.57 },
    ]);
    const items = validatePaymentItems(orderBumps.map(({ id }) => ({ id, quantity: 1 })));
    assert.equal(items.reduce((total, item) => total + Math.round(item.price * 100), 0), 26693);
  });

  it("não oferece novamente o produto principal, mas mantém um bump adicionado visível", () => {
    assert.equal(orderBumpsForItems([{ id: "ref-20455-0" }]).length, 4);
    assert.deepEqual(orderBumpsForItems([{ id: "ref-20450-0" }]).map(item => item.productId), ["ref-20452", "ref-20449", "ref-20451"]);
    assert.equal(orderBumpsForItems([{ id: "ref-20455-0" }, { id: "order-bump-ref-20450" }]).length, 4);
  });
});
