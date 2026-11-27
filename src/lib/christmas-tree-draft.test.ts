import { describe, it } from "node:test";
import assert from "node:assert/strict";
import draft from "@/data/christmas-tree-draft.json";
import { normalizeStoreContent } from "./store-editor-content";

describe("Christmas tree preparation", () => {
  it("uses 1.80, 2.10 and the confirmed 2.40 metre sizes", () => {
    assert.deepEqual(draft.variants.map((variant) => variant.heightMeters), [1.8, 2.1, 2.4]);
    assert.deepEqual(draft.variants.map((variant) => variant.branches), [800, 1100, 1500]);
  });

  it("keeps pricing undecided and the product outside purchases", () => {
    assert.deepEqual(draft.variants.map((variant) => variant.price), [null, null, null]);
    const content = normalizeStoreContent({ products: [draft.editorProduct] });
    const product = content.products.find((item) => item.id === "draft-ref-20457");
    assert.ok(product);
    assert.equal(product.price, 0);
    assert.equal(product.visible, false);
    assert.equal(product.purchaseReady, false);
    assert.equal(product.isDraft, true);
  });
});