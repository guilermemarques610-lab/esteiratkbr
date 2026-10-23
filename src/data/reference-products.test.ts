import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { products, getProduct, getCatalogItem } from "./products";

describe("catálogo completo da referência", () => {
  const prices = [["ref-20449", 89.8], ["ref-20450", 77.9], ["ref-20451", 44.57], ["ref-20452", 54.66], ["ref-20453", 47.2], ["ref-20454", 76.2], ["ref-20455", 79.9]] as const;
  it("inclui todos os sete produtos sem duplicar", () => {
    assert.equal(products.length, 7);
    assert.equal(new Set(products.map((item) => item.id)).size, 7);
    assert.equal(products.reduce((total, item) => total + item.reviews.length, 0), 34);
  });
  for (const [id, price] of prices) {
    it(`mantém o preço da referência para ${id}`, () => {
      assert.equal(getProduct(id)?.price, price);
      assert.equal(getCatalogItem(`${id}-0`)?.price, price);
    });
  }
  it("mantém quatro cores da bicicleta e duas voltagens da esteira", () => {
    assert.deepEqual(getProduct("ref-20449")?.variations.map((v) => v.name), ["preta", "Rosa", "azul", "Branca"]);
    assert.deepEqual(getProduct("ref-20455")?.variations.map((v) => v.name), ["120V", "220V"]);
  });
  it("não permite preços de produtos ou opções inexistentes", () => {
    assert.equal(getCatalogItem("ref-20449-falso"), undefined);
    assert.equal(getCatalogItem("ref-20449-4"), undefined);
    assert.equal(getCatalogItem("produto-inexistente"), undefined);
  });
});