import { describe, expect, it } from "vitest";
import { parseBrl, toProductRow } from "./clone-import";

const img = (n: number) => `https://p16-oec-sg.ibyteimg.com/x/${n}~tplv-resize-webp:800:800.webp`;

describe("clone import", () => {
  it("lê preço em reais com milhar e centavos", () => {
    expect(parseBrl("R$ 1.234,56")).toBe(1234.56);
    expect(parseBrl("R$44")).toBe(44);
  });

  it("extensão: menor preço vira preço, maior vira preço original", () => {
    const row = toProductRow({ title: "Boné Amiri", url: "https://www.tiktok.com/view/product/1729384756", prices: ["R$ 83,60", "R$ 44,00"], images: [img(1)] });
    expect(row.price).toBe(44);
    expect(row.original_price).toBe(83.6);
    expect(row.discount_percent).toBe(47);
    expect(row.id).toBe("ref-bone-amiri-4756");
  });

  it("remove avatares 100x100 e fotos repetidas", () => {
    const row = toProductRow({ title: "Teste", price: 10, images: ["https://p16-common-sign.tiktokcdn.com/tos-maliva-avt-0068/a~tplv-tiktokx-cropcenter:100:100.webp", img(1), `${img(1)}?x=2`, img(2)] });
    expect(row.images).toEqual([img(1), img(2)]);
  });

  it("recusa produto sem preço ou sem foto", () => {
    expect(() => toProductRow({ title: "Sem preço", images: [img(1)] })).toThrow();
    expect(() => toProductRow({ title: "Sem foto", price: 10, images: [] })).toThrow();
  });

  it("preserva autoria, nota, data e fotos das avaliações capturadas", () => {
    const row = toProductRow({ title: "Escova", price: 20.95, images: [img(1)], reviews: [{ name: "Ana", stars: 4, text: "Chegou bem embalada", date: "2026-11-10", photos: [img(2)] }] });
    expect(row.reviews).toEqual([{ name: "Ana", stars: 4, text: "Chegou bem embalada", date: "2026-11-10", photos: [img(2)] }]);
  });

  it("não transforma parágrafos genéricos ou avaliações sem nota em cinco estrelas", () => {
    const row = toProductRow({ title: "Escova", price: 20.95, images: [img(1)], reviews_preview: ["Descrição de um produto"], reviews: [{ text: "Sem nota" }, "Parágrafo da página"] });
    expect(row.reviews).toEqual([]);
  });

  it("preserva os preços exatos das variações de 9000 e 12000 BTUs", () => {
    const row = toProductRow({ title: "Ar Condicionado LG", price: 129.9, originalPrice: 3753.2, images: [img(1)], variations: [
      { name: "9000 BTUs", price: 129.9, originalPrice: 3753.2, image: img(1) },
      { name: "12000 BTUs", price: 149.9, originalPrice: 4331, image: img(2) },
    ] });
    expect(row.variations).toEqual([
      { name: "9000 BTUs", price: 129.9, original_price: 3753.2, image: img(1) },
      { name: "12000 BTUs", price: 149.9, original_price: 4331, image: img(2) },
    ]);
  });
});
