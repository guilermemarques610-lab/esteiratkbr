import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { orderBumps, orderBumpsForItems } from "@/data/products";
import { validatePaymentItems } from "./payment-validation";
import { product } from "@/data/products";

describe("order bumps do checkout", () => {
  it("oferece somente o kit de Natal para as três alturas da árvore", () => {
    for (const id of ["ref-20457", "ref-20457-0", "ref-20457-1", "ref-20457-2"]) {
      assert.deepEqual(orderBumpsForItems([{ id }]).map(item => item.id), ["order-bump-kit-140-enfeites-natal"]);
    }
    assert.equal(orderBumpsForItems([{ id: "ref-20457-0" }, { id: "order-bump-kit-140-enfeites-natal" }]).length, 1);
  });

  it("não oferece o kit em compras de outros produtos", () => {
    for (const id of ["ref-20455-0", "ref-20450-0", "ref-20456-1"]) {
      assert.equal(orderBumpsForItems([{ id }]).some(item => item.id === "order-bump-kit-140-enfeites-natal"), false);
    }
  });

  it("cobra R$ 29,90 pelo kit junto da árvore e não inventa preço riscado", () => {
    const tree = { ...product, id: "ref-20457", price: 79.9 };
    const validated = validatePaymentItems([{ id: tree.id, quantity: 1 }, { id: "order-bump-kit-140-enfeites-natal", quantity: 1 }], [tree]);
    assert.equal(validated[1]?.price, 29.9);
    assert.equal(validated.reduce((sum, item) => sum + Math.round(item.price * 100), 0), 10980);
    assert.equal(orderBumps.find(item => item.id === "order-bump-kit-140-enfeites-natal")?.originalPrice, 29.9);
  });

  it("recusa o kit sem a árvore no pagamento", () => {
    assert.throws(() => validatePaymentItems([{ id: "order-bump-kit-140-enfeites-natal", quantity: 1 }]));
    assert.throws(() => validatePaymentItems([{ id: "ref-20455-0", quantity: 1 }, { id: "order-bump-kit-140-enfeites-natal", quantity: 1 }]));
  });
  it("usa os três produtos mais vendidos, a garantia e o ar de 9000 BTUs com os preços oficiais", () => {
    const generalOffers = orderBumps.filter(item => !item.onlyForProductId);
    assert.deepEqual(generalOffers.map(({ productId, price }) => ({ productId, price })), [
      { productId: "garantia-estendida-12-meses", price: 12.9 },
      { productId: "ref-20450", price: 77.9 },
      { productId: "ref-20456", price: 129.9 },
      { productId: "ref-20452", price: 54.66 },
      { productId: "ref-20449", price: 77.9 },
    ]);
    assert.equal(orderBumps.some(item => item.productId === "ref-20451"), false);
    const items = validatePaymentItems(generalOffers.map(({ id }) => ({ id, quantity: 1 })));
    assert.equal(items.reduce((total, item) => total + Math.round(item.price * 100), 0), 35326);
  });

  it("oferece o ar de 9000 BTUs com o preço riscado de 1.590,00", () => {
    const ar = orderBumps.find(item => item.productId === "ref-20456");
    assert.equal(ar?.id, "order-bump-ref-20456");
    assert.equal(ar?.price, 129.9);
    assert.equal(ar?.originalPrice, 1590);
    assert.equal(validatePaymentItems([{ id: "order-bump-ref-20456", quantity: 1 }])[0]?.price, 129.9);
  });

  it("não oferece novamente o produto principal, mas mantém um bump adicionado visível", () => {
    assert.equal(orderBumpsForItems([{ id: "ref-20455-0" }]).length, 5);
    assert.deepEqual(orderBumpsForItems([{ id: "ref-20450-0" }]).map(item => item.productId), ["garantia-estendida-12-meses", "ref-20456", "ref-20452", "ref-20449"]);
    assert.equal(orderBumpsForItems([{ id: "ref-20455-0" }, { id: "order-bump-ref-20450" }]).length, 5);
  });

  it("não oferece o ar quando o ar já é o item principal, em qualquer modelo", () => {
    for (const main of ["ref-20456-0", "ref-20456-1"]) {
      const visible = orderBumpsForItems([{ id: main }]);
      assert.equal(visible.some(item => item.productId === "ref-20456"), false);
      assert.equal(visible.length, 4);
    }
  });

  it("abre a lista com a garantia e a arte enviada", () => {
    assert.equal(orderBumps[0]?.id, "order-bump-garantia-estendida-12-meses");
    assert.match(orderBumps[0]?.image ?? "", /^\/__l5e\/assets-v1\/[\w-]+\/garantia-estendida-12-meses-selo\.webp$/);
  });
});
