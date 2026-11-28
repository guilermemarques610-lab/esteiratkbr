import assert from "node:assert/strict";
import { it } from "node:test";
import reviews from "@/data/christmas-tree-reviews.json";
import { toImportedProduct, type ImportedProductRow } from "./imported-catalog";
import { product as base } from "@/data/products";

it("preserva os cinco depoimentos de cinco estrelas e suas mídias", () => {
  assert.equal(reviews.length, 5);
  assert.deepEqual(reviews.map((review) => review.stars), [5, 5, 5, 5, 5]);
  assert.deepEqual(reviews.map((review) => review.photos.length), [2, 2, 1, 2, 2]);
  assert.deepEqual(reviews.map((review) => review.name), [
    "Guilherme Bueno",
    "Julia Santos",
    "Laís Vitória",
    "Helena Silva",
    "Claudia Paixão",
  ]);
  assert.deepEqual(
    reviews.map((review) => review.avatar.startsWith("/__l5e/assets-v1/")),
    [true, true, true, true, true],
  );
  const product = toImportedProduct({ id: "ref-20457", title: "Árvore de Natal", reviews, rating: 5, rating_count: 5 } as unknown as ImportedProductRow, base);
  assert.equal(product.reviews.length, 5);
  assert.equal(product.reviews[0]?.video, reviews[0]?.video);
  assert.equal(product.reviews[0]?.videoPoster, reviews[0]?.videoPoster);
  assert.equal(product.reviewsAverage, 5);
  assert.equal(product.reviewsTotal, 5);
});