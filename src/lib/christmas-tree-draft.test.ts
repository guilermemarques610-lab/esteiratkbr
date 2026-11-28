import { describe, it } from "node:test";
import assert from "node:assert/strict";
import draft from "@/data/christmas-tree-draft.json";
import { normalizeStoreContent } from "./store-editor-content";

describe("Christmas tree preparation", () => {
  it("uses 1.80, 2.10 and the confirmed 2.40 metre sizes", () => {
    assert.deepEqual(draft.variants.map((variant) => variant.heightMeters), [1.8, 2.1, 2.4]);
    assert.deepEqual(draft.variants.map((variant) => variant.branches), [800, 1100, 1500]);
  });

  it("prices each height at the agreed amount", () => {
    assert.deepEqual(draft.variants.map((variant) => variant.price), [79.9, 89.9, 99.9]);
    assert.deepEqual(draft.editorProduct.variations.map((variation) => variation.price), [79.9, 89.9, 99.9]);
    assert.deepEqual(draft.editorProduct.variations.map((variation) => variation.originalPrice), [379.99, 419.9, 449.9]);
  });

  it("keeps the editor stub outside purchases", () => {
    const content = normalizeStoreContent({ products: [draft.editorProduct] });
    const product = content.products.find((item) => item.id === "draft-ref-20457");
    assert.ok(product);
    assert.equal(product.visible, false);
    assert.equal(product.purchaseReady, false);
    assert.equal(product.isDraft, true);
    assert.deepEqual(product.variations.map((variation) => variation.price), [79.9, 89.9, 99.9]);
  });
});
