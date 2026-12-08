import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { getCatalogItem, getProduct } from "./products";
import { validatePaymentItems } from "@/lib/payment-validation";

const id = "ref-grixay-cardio-beam";

describe("projetor Cardio Beam", () => {
  it("oferece as 19 combinações da página original: 3, 6 e 10 por kit", () => {
    const groups = getProduct(id)?.variations.map((item) => item.group) ?? [];
    assert.equal(groups.length, 19);
    assert.equal(groups.filter((group) => group === "1 projetor").length, 3);
    assert.equal(groups.filter((group) => group === "2 projetores").length, 6);
    assert.equal(groups.filter((group) => group === "3 projetores").length, 10);
  });

  it("cobra R$ 67,00, R$ 89,00 e R$ 115,00 conforme o kit escolhido", () => {
    const items = validatePaymentItems([
      { id: `${id}-0`, quantity: 1 },
      { id: `${id}-6`, quantity: 1 },
      { id: `${id}-15`, quantity: 1 },
    ]);
    assert.deepEqual(items.map((item) => item.price), [67, 89, 115]);
    assert.ok(items[1]?.title.includes("2 projetores: Preto e verde neon + Branco e azul-claro"));
    assert.equal(getCatalogItem(`${id}-19`), undefined);
  });

  it("mantém kit e cores inteiros no título cobrado de todas as combinações", () => {
    for (const [index, variation] of (getProduct(id)?.variations ?? []).entries()) {
      const [item] = validatePaymentItems([{ id: `${id}-${index}`, quantity: 1 }]);
      assert.ok(item?.title.endsWith(variation.name), variation.name);
    }
  });

  it("não exibe avaliações nem desconto que a página original não tem", () => {
    const product = getProduct(id);
    assert.equal(product?.reviews.length, 0);
    assert.equal(product?.ratingCount, 0);
    assert.equal(product?.discountPercent, 0);
  });
});
