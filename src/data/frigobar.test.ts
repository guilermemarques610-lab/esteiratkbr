import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { getCatalogItem, getProduct } from "./products";
import { validatePaymentItems } from "@/lib/payment-validation";

const id = "ref-frigobar-mondial-73l";

describe("frigobar Mondial 73L", () => {
  it("mantém o preço de R$ 99,90, o riscado de R$ 1.399,00 e o desconto de 93%", () => {
    const product = getProduct(id);
    assert.equal(product?.price, 99.9);
    assert.equal(product?.originalPrice, 1399);
    assert.equal(product?.discountPercent, 93);
  });

  it("cobra R$ 99,90 nas combinações de preto/branco e 110V/220V", () => {
    const items = validatePaymentItems([
      { id: `${id}-0`, quantity: 1 },
      { id: `${id}-1`, quantity: 1 },
      { id: `${id}-100`, quantity: 1 },
      { id: `${id}-101`, quantity: 1 },
    ]);
    assert.deepEqual(items.map((item) => item.price), [99.9, 99.9, 99.9, 99.9]);
    assert.ok(items[0]?.title.includes("Preto") && items[0].title.includes("110V"));
    assert.ok(items[1]?.title.includes("Preto") && items[1].title.includes("220V"));
    assert.ok(items[2]?.title.includes("Branco") && items[2].title.includes("110V"));
    assert.ok(items[3]?.title.includes("Branco") && items[3].title.includes("220V"));
    assert.equal(getCatalogItem(`${id}-2`), undefined);
  });

  it("mantém os 15 comentários cinco estrelas e suas 16 fotos originais", () => {
    const product = getProduct(id);
    const reviews = product?.reviews ?? [];
    assert.equal(reviews.length, 15);
    assert.equal(product?.ratingCount, 15);
    assert.equal(product?.reviewsTotal, 14900);
    assert.equal(product?.reviewsWithMedia, "15");
    assert.ok(reviews.every((review) => review.stars === 5 && review.avatar));
    assert.equal(reviews.reduce((total, review) => total + review.photos.length, 0), 16);
  });

  it("mantém as sete fotos principais e os três banners da descrição", () => {
    const product = getProduct(id);
    assert.equal(product?.images.length, 7);
    assert.equal(product?.descriptionImages?.length, 3);
    assert.equal(product?.variations[0]?.images.length, 7);
    assert.equal(product?.variations[1]?.image.includes("cor-branco.webp"), true);
  });
});
