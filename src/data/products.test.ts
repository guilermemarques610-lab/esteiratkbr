import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { product, products, orderBumps, getStoreSuggestions, getCatalogItem } from "./products";

describe("Cooktop da referência", () => {
  it("separa as 23 mil avaliações da loja de origem das avaliações do produto", () => {
    assert.equal(product.reviewsSourceStoreTotal, 23000);
    assert.equal(product.reviewsTotal, 8);
    assert.equal(product.ratingCount, product.reviews.length);
  });
  it("aparece como Lar Achadinhos", () => {
    assert.equal(product.store.name, "Lar Achadinhos");
    assert.equal(product.store.name.includes("Enxoval"), false);
  });

  it("tem cinco bocas", () => {
    assert.equal(product.specs.find((s) => s.label === "Bocas")?.value, "5");
  });
  it("tem acendimento bivolt 127V/220V", () => {
    assert.equal(product.specs.find((s) => s.label === "Alimentação do acendimento")?.value, "Bivolt · 127V/220V");
  });
  it("não vende extras da oferta anterior", () => {
    assert.equal(orderBumps.some((item) => item.id.startsWith("kit-extra-")), false);
    assert.equal(product.id, "cooktop-itatiaia-essencial-5-bocas-preto-bivolt");
  });
});

describe("sugestões do catálogo da loja", () => {
  it("mostra os sete produtos em recomendações de cada página e os outros seis em Mais desta loja", () => {
    for (const current of products) {
      const suggestions = getStoreSuggestions(current.id);
      assert.equal(suggestions.recommendations.length, 7);
      assert.equal(suggestions.moreFromStore.length, 6);
      assert.equal(suggestions.moreFromStore.some((item) => item.id === current.id), false);
      assert.deepEqual(suggestions.recommendations.map((item) => item.id), products.map((item) => item.id));
      for (const item of suggestions.recommendations) {
        assert.equal(getCatalogItem(`${item.id}-0`)?.price, item.price);
      }
    }
  });
});