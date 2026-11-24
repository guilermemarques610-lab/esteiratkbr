import { describe, expect, it, beforeEach } from "vitest";
import { readFileSync } from "node:fs";

const extractor = new Function(`${readFileSync("extension/extract.js", "utf8")}; return clonadorExtract;`)() as () => { reviews: { name: string; stars: number; text: string; photos: string[]; date?: string }[]; reviewCapture: { warning: string | null } };

describe("TikTok review extraction", () => {
  beforeEach(() => {
    document.body.innerHTML = "<h1>Escova secadora</h1>";
    Object.defineProperty(document.body, "innerText", { configurable: true, value: "Escova secadora R$20,95" });
  });

  it("captures multiple nested review arrays and alternate TikTok field names", () => {
    const script = document.createElement("script");
    script.type = "application/json";
    script.textContent = JSON.stringify({ product_base: { title: "Escova secadora" }, review_list: [{ review_info: { comment: "Boa escova, chegou bem", review_rating: 4, review_images: [{ url_list: ["https://example.com/review.jpg"] }], created_at: "2026-11-10" }, user_info: { nickname: "Ana" } }], extra: { reviews: [{ text: "Gostei bastante", stars: 3, author: { display_name: "Bia" } }] } });
    document.body.appendChild(script);
    expect(extractor().reviews).toEqual([
      expect.objectContaining({ name: "Ana", stars: 4, text: "Boa escova, chegou bem", date: "2026-11-10", photos: ["https://example.com/review.jpg"] }),
      expect.objectContaining({ name: "Bia", stars: 3, text: "Gostei bastante" }),
    ]);
  });

  it("captures rendered review cards without needing embedded JSON", () => {
    document.body.insertAdjacentHTML("beforeend", '<div data-testid="review-item"><span class="user-name">Carla</span><span aria-label="4 estrelas"></span><p class="review-text">Ótima para secar o cabelo</p><time datetime="2026-11-11"></time><img src="https://example.com/hair.jpg"></div>');
    expect(extractor().reviews).toEqual([expect.objectContaining({ name: "Carla", stars: 4, text: "Ótima para secar o cabelo", date: "2026-11-11", photos: ["https://example.com/hair.jpg"] })]);
  });

  it("does not invent reviews from unrelated review-section paragraphs", () => {
    document.body.insertAdjacentHTML("beforeend", '<section class="reviews"><p>Veja todas as avaliações disponíveis para esse produto</p></section>');
    expect(extractor().reviews).toEqual([]);
    expect(extractor().reviewCapture.warning).toContain("Nenhuma avaliação");
  });
});