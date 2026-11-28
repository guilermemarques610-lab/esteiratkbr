import assert from "node:assert/strict";
import { describe, it } from "node:test";
import draft from "@/data/christmas-tree-draft.json";
import { product as baseProduct } from "@/data/products";
import { toImportedProduct, type ImportedProductRow } from "./imported-catalog";
import { validatePaymentItems } from "./payment-validation";

/**
 * Espelha a linha do catálogo da loja: uma única árvore com três alturas,
 * cada uma com preço de venda e referência próprios.
 */
const row = {
  id: "ref-20457",
  title: "Árvore de Natal Pinheiro Verde — 1,80 m, 2,10 m ou 2,40 m",
  short_name: "Árvore de Natal",
  images: ["/__l5e/assets-v1/teste/arvore-180.webp"],
  price: 79.9,
  original_price: 379.99,
  discount_percent: 79,
  rating: 5,
  rating_count: 0,
  sold_count: 0,
  delivery_date: "em até 7 dias úteis",
  shipping_fee: 0,
  free_shipping: true,
  variations: draft.editorProduct.variations.map((variation) => ({
    name: `Altura: ${variation.name}`,
    image: variation.image,
    price: variation.price,
    original_price: variation.originalPrice,
  })),
  offers: [],
  reviews: [],
  source_url: null,
  category: "Casa e decoração",
  description: "Árvore de Natal artificial.",
  specs: [],
  store_name: "Lar Achadinhos",
  differentials: [],
  warranty: [],
  created_at: "2026-11-27T00:00:00Z",
} as unknown as ImportedProductRow;

describe("preços da árvore de Natal", () => {
  it("usa R$ 79,90 na de 1,80 m, R$ 89,90 na de 2,10 m e R$ 99,90 na de 2,40 m", () => {
    assert.deepEqual(draft.editorProduct.variations.map((variation) => variation.price), [79.9, 89.9, 99.9]);
    assert.deepEqual(draft.variants.map((variant) => variant.price), [79.9, 89.9, 99.9]);
  });

  it("a cobrança usa o preço da altura escolhida", () => {
    const product = toImportedProduct(row, baseProduct);
    assert.deepEqual(product.variations.map((variation) => variation.name), ["1,80 m", "2,10 m", "2,40 m"]);
    const items = validatePaymentItems(
      [
        { id: "ref-20457-0", quantity: 1 },
        { id: "ref-20457-1", quantity: 1 },
        { id: "ref-20457-2", quantity: 1 },
      ],
      [product],
    );
    assert.deepEqual(items.map((item) => item.price), [79.9, 89.9, 99.9]);
    assert.deepEqual(items.map((item) => item.title), [
      "Árvore de Natal Pinheiro Verde — 1,80 m, 2,10 m ou 2,40 m — 1,80 m",
      "Árvore de Natal Pinheiro Verde — 1,80 m, 2,10 m ou 2,40 m — 2,10 m",
      "Árvore de Natal Pinheiro Verde — 1,80 m, 2,10 m ou 2,40 m — 2,40 m",
    ]);
  });

  it("preserva os preços de referência definidos para cada altura", () => {
    const product = toImportedProduct(row, baseProduct);
    assert.equal(product.originalPrice, 379.99);
    assert.deepEqual(product.variations.map((variation) => variation.originalPrice), [379.99, 419.9, 449.9]);
    assert.deepEqual(draft.variants.map((variant) => variant.originalPrice), [379.99, 419.9, 449.9]);
  });
});
