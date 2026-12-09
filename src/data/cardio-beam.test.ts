import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { getCatalogItem, getProduct } from "./products";
import { validatePaymentItems } from "@/lib/payment-validation";
import { emptyUnitPicks, resolveUnitVariation, unitChoices } from "@/lib/unit-selection";

const id = "ref-grixay-cardio-beam";

describe("projetor Cardio Beam", () => {
  it("oferece as 19 combinações da página original: 3, 6 e 10 por kit", () => {
    const groups = getProduct(id)?.variations.map((item) => item.group) ?? [];
    assert.equal(groups.length, 19);
    assert.equal(groups.filter((group) => group === "1 projetor").length, 3);
    assert.equal(groups.filter((group) => group === "2 projetores").length, 6);
    assert.equal(groups.filter((group) => group === "3 projetores").length, 10);
  });

  it("cobra R$ 78,90, R$ 89,00 e R$ 115,00 conforme o kit escolhido", () => {
    const items = validatePaymentItems([
      { id: `${id}-0`, quantity: 1 },
      { id: `${id}-6`, quantity: 1 },
      { id: `${id}-15`, quantity: 1 },
    ]);
    assert.deepEqual(items.map((item) => item.price), [78.9, 89, 115]);
    assert.ok(items[1]?.title.includes("2 projetores: Preto e verde neon + Branco e azul-claro"));
    assert.equal(getCatalogItem(`${id}-19`), undefined);
  });

  it("mantém kit e cores inteiros no título cobrado de todas as combinações", () => {
    for (const [index, variation] of (getProduct(id)?.variations ?? []).entries()) {
      const [item] = validatePaymentItems([{ id: `${id}-${index}`, quantity: 1 }]);
      assert.ok(item?.title.endsWith(variation.name), variation.name);
    }
  });

  it("mostra 1 projetor de R$ 263,00 por R$ 78,90, com 70% de desconto", () => {
    const product = getProduct(id);
    assert.equal(product?.price, 78.9);
    assert.equal(product?.originalPrice, 263);
    assert.equal(product?.discountPercent, 70);
    assert.equal(product?.variations[0]?.originalPrice, 263);
    // Riscados dos kits definidos pelo lojista: R$ 526,00 e R$ 789,00.
    assert.equal(product?.variations.find((v) => v.group === "2 projetores")?.originalPrice, 526);
    assert.equal(product?.variations.find((v) => v.group === "3 projetores")?.originalPrice, 789);
  });

  it("não exibe avaliações que a página original não tem", () => {
    const product = getProduct(id);
    assert.equal(product?.reviews.length, 0);
    assert.equal(product?.ratingCount, 0);
  });
  it("resolve a cor de cada projetor para o kit e o preço certos, em qualquer ordem", () => {
    const variations = getProduct(id)?.variations ?? [];
    const colors = unitChoices(variations).map((choice) => choice.name);
    assert.deepEqual(colors, ["Preto e verde neon", "Branco e azul-claro", "Branco e laranja"]);
    const prices: Record<number, number> = { 1: 78.9, 2: 89, 3: 115 };
    const groups: Record<number, string> = { 1: "1 projetor", 2: "2 projetores", 3: "3 projetores" };
    const all = (size: number): string[][] => (size === 0 ? [[]] : all(size - 1).flatMap((rest) => colors.map((color) => [...rest, color])));
    for (const size of [1, 2, 3]) {
      for (const picks of all(size)) {
        const index = resolveUnitVariation(variations, groups[size], picks);
        assert.ok(index >= 0, picks.join(" / "));
        assert.deepEqual([...(variations[index]?.units ?? [])].sort(), [...picks].sort());
        const [item] = validatePaymentItems([{ id: `${id}-${index}`, quantity: 1 }]);
        assert.equal(item?.price, prices[size]);
      }
    }
  });

  it("não libera a compra com cor faltando nem reaproveita cores de outro kit", () => {
    const variations = getProduct(id)?.variations ?? [];
    assert.deepEqual(emptyUnitPicks(variations.find((v) => v.group === "3 projetores")), [null, null, null]);
    assert.deepEqual(emptyUnitPicks(variations.find((v) => v.group === "1 projetor")), [null]);
    assert.equal(resolveUnitVariation(variations, "2 projetores", ["Preto e verde neon", null]), -1);
    assert.equal(resolveUnitVariation(variations, "1 projetor", ["Preto e verde neon", "Branco e laranja"]), -1);
    assert.equal(resolveUnitVariation(variations, "2 projetores", []), -1);
  });
});
