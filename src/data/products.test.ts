import { describe, it } from "node:test";
import { validatePaymentItems } from "@/lib/payment-validation";
import { UPSELL_OFFER_ID, UPSELL_BIKE_ID, DOWNSELL_JBL_ID, DOWNSELL_BIKE_ID, DOWNSELL_BOX_ID, DOWNSELL_JBL_FINAL_ID } from "./products";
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
it("bicicleta custa R$ 79,90 na oferta e R$ 59,90 no pop-up de recusa", () => {
  const items = validatePaymentItems([{ id: UPSELL_BIKE_ID, quantity: 1 }, { id: DOWNSELL_BIKE_ID, quantity: 1 }]);
  assert.equal(items[0]?.price, 79.9);
  assert.equal(items[1]?.price, 59.9);
  assert.equal(getCatalogItem("ref-20450-0")?.price, 99.9);
});

it("PartyBox custa R$ 69,90 na oferta e R$ 49,90 no pop-up de recusa", () => {
  const items = validatePaymentItems([{ id: UPSELL_OFFER_ID, quantity: 1 }, { id: DOWNSELL_BOX_ID, quantity: 1 }]);
  assert.equal(items[0]?.price, 69.9);
  assert.equal(items[1]?.price, 49.9);
  assert.equal(getCatalogItem("ref-20454-0")?.price, 76.2);
});

it("mini JBL sai pelo preço padrão da loja, R$ 47,20, e R$ 29,90 no pop-up de recusa", () => {
  const items = validatePaymentItems([{ id: DOWNSELL_JBL_ID, quantity: 1 }, { id: DOWNSELL_JBL_FINAL_ID, quantity: 1 }]);
  assert.equal(items[0]?.price, 47.2);
  assert.equal(items[1]?.price, 29.9);
  assert.equal(getCatalogItem("ref-20453-0")?.price, 47.2);
});
