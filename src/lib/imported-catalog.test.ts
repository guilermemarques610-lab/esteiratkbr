import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { product as baseProduct } from "@/data/products";
import { toImportedProduct, type ImportedProductRow } from "./imported-catalog";

const row = {
  id: "ref-ar-condicionado-split-lg-ai-smar-7413",
  title: "Ar Condicionado LG",
  short_name: "Ar LG",
  images: ["/__l5e/assets-v1/teste/ar-9000.jpg"],
  price: 129.9,
  original_price: 3753.2,
  discount_percent: 97,
  rating: 4.3,
  rating_count: 122,
  sold_count: 0,
  delivery_date: "7 dias úteis",
  shipping_fee: 0,
  free_shipping: true,
  variations: [],
  offers: [],
  reviews: [],
  source_url: "https://www.amazon.com.br/dp/B0FY47ZRZF",
  category: "Climatização",
  description: "Ar condicionado LG Inverter.",
  specs: [],
  store_name: null,
  differentials: [],
  warranty: [],
  created_at: "2026-11-24T00:00:00Z",
} as unknown as ImportedProductRow;

describe("catálogo importado", () => {
  it("não herda promoções, avaliações ou vídeos do produto usado como base visual", () => {
    const imported = toImportedProduct(row, baseProduct);
    assert.deepEqual(imported.offers, []);
    assert.deepEqual(imported.reviews, []);
    assert.deepEqual(imported.creatorVideos, []);
    assert.deepEqual(imported.specs, []);
    assert.equal(imported.bonusText, "");
  });
});
