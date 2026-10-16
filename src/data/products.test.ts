import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { product, orderBumps } from "./products";

describe("Cooktop da referência", () => {
  it("separa as 23 mil avaliações da loja de origem das avaliações do produto", () => {
    assert.equal(product.reviewsSourceStoreTotal, 23000);
    assert.equal(product.reviewsTotal, 8);
    assert.equal(product.ratingCount, product.reviews.length);
  });
  it("aparece como Achadinhos para o Celular", () => {
    assert.equal(product.store.name, "Achadinhos para o Celular");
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