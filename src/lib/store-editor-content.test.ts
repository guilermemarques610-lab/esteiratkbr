import { describe, expect, it } from "vitest";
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
    expect(content.store.name).toBe("Loja antiga");
    expect(content.store.topNotice).toBe("Aviso antigo");
    expect(content.products).toHaveLength(products.length);
    expect(edited.title).toBe(scooter.title);
    expect(edited.images).toEqual(scooter.images);
    expect(edited.price).toBe(scooter.price);
  });

  it("atualiza título e foto sem mudar o identificador comercial", () => {
    const content = createDefaultStoreContent();
    const id = content.products[0].id;
    const changed = updateEditorProduct(content, id, { id: "id-proibido", title: "Patinete revisado", images: ["https://example.com/nova.webp"] });
    expect(changed.products[0].id).toBe(id);
    expect(changed.products[0].title).toBe("Patinete revisado");
    expect(changed.products[0].images[0]).toBe("https://example.com/nova.webp");
    expect(content.products[0].title).not.toBe("Patinete revisado");
  });

  it("mantém desconto e preço promocional sincronizados", () => {
    const content = createDefaultStoreContent();
    const id = content.products[0].id;
    const original = content.products[0].originalPrice;
    const discounted = updateEditorProduct(content, id, { discountPercent: 50 });
    expect(discounted.products[0].price).toBeCloseTo(original / 2, 2);
    const priced = updateEditorProduct(discounted, id, { price: original / 4 });
    expect(priced.products[0].discountPercent).toBe(75);
  });

  it("duplica como rascunho invisível e reorganiza sem apagar o original", () => {
    const content = createDefaultStoreContent();
    const original = content.products[0];
    const copy = duplicateEditorProduct(original, 1);
    expect(copy.id).toMatch(/^draft-copy-/);
    expect(copy.visible).toBe(false);
    expect(copy.purchaseReady).toBe(false);
    const withCopy = { ...content, products: [copy, ...content.products] };
    const moved = moveEditorProduct(withCopy, original.id, -1);
    expect(moved.products[0].id).toBe(original.id);
    expect(moved.products.some((item) => item.id === copy.id)).toBe(true);
  });

  it("bloqueia publicação de rascunho visível sem compra e preço divergente do checkout", () => {
    const content = createDefaultStoreContent();
    const draft = { ...createDraftProduct(1), title: "Produto sem integração", visible: true };
    const changed = updateEditorProduct({ ...content, products: [...content.products, draft] }, content.products[0].id, { price: 0.01 });
    const issues = getPublicationIssues(changed);
    expect(issues.some((issue) => issue.includes("Produto sem integração"))).toBe(true);
    expect(issues.some((issue) => issue.includes("preço exibido"))).toBe(true);
    expect(getPublicationIssues(content)).toEqual([]);
  });

  it("mantém o carrinho de demonstração isolado e limita quantidades", () => {
    let cart = demoCartReducer([], { type: "add", productId: "ref-20449" });
    cart = demoCartReducer(cart, { type: "add", productId: "ref-20449" });
    expect(cart).toEqual([{ productId: "ref-20449", quantity: 2 }]);
    cart = demoCartReducer(cart, { type: "quantity", productId: "ref-20449", quantity: 1000 });
    expect(cart[0].quantity).toBe(99);
    cart = demoCartReducer(cart, { type: "remove", productId: "ref-20449" });
    expect(cart).toEqual([]);
  });
});
