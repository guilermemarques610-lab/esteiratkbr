import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { products, getProduct, getCatalogItem } from "./products";
import { referenceProducts } from "./reference-products";

describe("catálogo completo da referência", () => {
  const prices = [["ref-20449", 77.9], ["ref-20450", 77.9], ["ref-20451", 44.57], ["ref-20452", 54.66], ["ref-20453", 47.2], ["ref-20454", 77.9], ["ref-20455", 83.9]] as const;
  it("inclui os sete produtos originais o frigobar e o projetor sem duplicar", () => {
    assert.equal(products.length, 9);
    assert.equal(new Set(products.map((item) => item.id)).size, 9);
    assert.equal(products.reduce((total, item) => total + item.reviews.length, 0), 49);
  });
  for (const [id, price] of prices) {
    it(`mantém o preço da referência para ${id}`, () => {
      assert.equal(getProduct(id)?.price, price);
      assert.equal(getCatalogItem(`${id}-0`)?.price, price);
    });
  }
  it("mantém o preço original e o desconto da esteira", () => {
    assert.equal(getProduct("ref-20455")?.originalPrice, 625);
    assert.equal(getProduct("ref-20455")?.discountPercent, 86);
  });
  const metrics = [["ref-20449", 456, 2], ["ref-20450", 3790, 7], ["ref-20451", 28, 5], ["ref-20452", 37, 5], ["ref-20453", 327, 5], ["ref-20454", 68, 5], ["ref-20455", 4123, 5]] as const;
  for (const [id, sold, reviews] of metrics) {
    it(`mantém vendidos e avaliações da referência para ${id}`, () => {
      assert.equal(getProduct(id)?.soldCount, sold);
      assert.equal(getProduct(id)?.ratingCount, reviews);
      assert.equal(getProduct(id)?.reviews.length, reviews);
      assert.equal(getProduct(id)?.reviewsWithMedia, String(reviews));
    });
  }
  it("separa os totais variados de avaliações da amostra importada com fotos", () => {
    const totals = [["ref-20449", 214], ["ref-20450", 189], ["ref-20451", 222], ["ref-20452", 207], ["ref-20453", 198], ["ref-20454", 243], ["ref-20455", 231]] as const;
    for (const [id, total] of totals) {
      assert.equal(getProduct(id)?.reviewsTotal, total);
      assert.ok(total > (getProduct(id)?.reviews.length ?? 0));
    }
  });
  it("mantém a nota geral 4.7 exibida na seção de avaliações da referência", () => {
    for (const product of referenceProducts) assert.equal(product.reviewsAverage, 4.7);
  });
  it("resolve todas as opções com foto, título e preço oficiais", () => {
    for (const product of products) {
      for (const [index, variation] of product.variations.entries()) {
        const optionFactor = product.optionGroups?.length ? 100 ** product.optionGroups.length : 1;
        const item = getCatalogItem(`${product.id}-${index * optionFactor}`);
        assert.equal(item?.price, variation.price ?? product.price);
        assert.equal(item?.image, variation.image);
        assert.ok(item?.title.includes(variation.name));
      }
    }
  });
  it("mantém 8829 vendidos na loja de referência, separados das vendas por produto", () => {
    for (const product of referenceProducts) assert.equal(product.store.soldCount, "8829");
  });
  it("mantém 94% de respostas da loja de referência", () => {
    for (const product of referenceProducts) assert.equal(product.store.responseRate, "94%");
  });
  it("mantém 95% de envios pontuais da loja de referência", () => {
    for (const product of referenceProducts) assert.equal(product.store.onTimeRate, "95%");
  });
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