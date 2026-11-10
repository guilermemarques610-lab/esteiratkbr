import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { products } from "@/data/products";
import {
  createDefaultStoreContent,
  createDraftProduct,
  demoCartReducer,
  duplicateEditorProduct,
  getPublicationIssues,
  moveEditorProduct,
  normalizeStoreContent,
  updateEditorProduct,
} from "./store-editor-content";

describe("conteúdo do editor da loja", () => {
  it("inicia o rascunho vazio com os dados reais do catálogo e do patinete", () => {
    const content = normalizeStoreContent({ storeName: "Loja antiga", topNotice: "Aviso antigo" });
    const scooter = products.find((item) => item.shortName === "Patinete elétrico")!;
    const edited = content.products.find((item) => item.id === scooter.id)!;
    assert.equal(content.store.name, "Loja antiga");
    assert.equal(content.store.topNotice, "Aviso antigo");
    assert.equal(content.products.length, products.length);
    assert.equal(edited.title, scooter.title);
    assert.deepEqual(edited.images, scooter.images);
    assert.equal(edited.price, scooter.price);
  });

  it("atualiza título e foto sem mudar o identificador comercial", () => {
    const content = createDefaultStoreContent();
    const id = content.products[0]!.id;
    const changed = updateEditorProduct(content, id, { id: "id-proibido", title: "Patinete revisado", images: ["https://example.com/nova.webp"] });
    assert.equal(changed.products[0]!.id, id);
    assert.equal(changed.products[0]!.title, "Patinete revisado");
    assert.equal(changed.products[0]!.images[0], "https://example.com/nova.webp");
    assert.notEqual(content.products[0]!.title, "Patinete revisado");
  });

  it("mantém desconto e preço promocional sincronizados", () => {
    const content = createDefaultStoreContent();
    const id = content.products[0]!.id;
    const original = content.products[0]!.originalPrice;
    const discounted = updateEditorProduct(content, id, { discountPercent: 50 });
    assert.ok(Math.abs(discounted.products[0]!.price - original / 2) < 0.011);
    const priced = updateEditorProduct(discounted, id, { price: original / 4 });
    assert.equal(priced.products[0]!.discountPercent, 75);
  });

  it("duplica como rascunho invisível e reorganiza sem apagar o original", () => {
    const content = createDefaultStoreContent();
    const original = content.products[0]!;
    const copy = duplicateEditorProduct(original, 1);
    assert.match(copy.id, /^draft-copy-/);
    assert.equal(copy.visible, false);
    assert.equal(copy.purchaseReady, false);
    const withCopy = { ...content, products: [copy, ...content.products] };
    const moved = moveEditorProduct(withCopy, original.id, -1);
    assert.equal(moved.products[0]!.id, original.id);
    assert.equal(moved.products.some((item) => item.id === copy.id), true);
  });

  it("bloqueia publicação de rascunho visível sem compra e preço divergente do checkout", () => {
    const content = createDefaultStoreContent();
    const draft = { ...createDraftProduct(1), title: "Produto sem integração", visible: true };
    const changed = updateEditorProduct({ ...content, products: [...content.products, draft] }, content.products[0]!.id, { price: 0.01 });
    const issues = getPublicationIssues(changed);
    assert.equal(issues.some((issue) => issue.includes("Produto sem integração")), true);
    assert.equal(issues.some((issue) => issue.includes("preço exibido")), true);
    assert.deepEqual(getPublicationIssues(content), []);
  });

  it("mantém o carrinho de demonstração isolado e limita quantidades", () => {
    let cart = demoCartReducer([], { type: "add", productId: "ref-20449" });
    cart = demoCartReducer(cart, { type: "add", productId: "ref-20449" });
    assert.deepEqual(cart, [{ productId: "ref-20449", quantity: 2 }]);
    cart = demoCartReducer(cart, { type: "quantity", productId: "ref-20449", quantity: 1000 });
    assert.equal(cart[0]!.quantity, 99);
    cart = demoCartReducer(cart, { type: "remove", productId: "ref-20449" });
    assert.deepEqual(cart, []);
  });
});
