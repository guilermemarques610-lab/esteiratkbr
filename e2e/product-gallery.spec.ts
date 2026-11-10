import { test, expect } from "@playwright/test";

/**
 * A galeria do produto só abre a foto em tela cheia em um toque limpo.
 * Arrastar para trocar de foto — inclusive puxar além da última — nunca abre.
 */
test.describe("galeria do produto", () => {
  test.beforeEach(async ({ page }) => {
    await page.route("**/_serverFn/*", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ result: { ok: true }, context: {} }),
      }),
    );
    await page.route(/^https:\/\//, (route) => route.abort());
    await page.goto("/produto");
    await page.waitForSelector('[aria-label^="Ampliar imagem"]');
    // A página só reage a toques depois de hidratar; sem esperar, o clique se perde.
    await expect
      .poll(
        () =>
          page.evaluate(() =>
            [document.documentElement, document.body, ...document.body.children].some((el) =>
              Object.keys(el).some((k) => k.startsWith("__react")),
            ),
          ),
        { timeout: 15_000 },
      )
      .toBe(true);
  });

  const gallery = (page: import("@playwright/test").Page) =>
    page.locator('div[class*="snap-mandatory"]').first();

  async function dragAcross(page: import("@playwright/test").Page, dx: number) {
    const box = await gallery(page).boundingBox();
    if (!box) throw new Error("galeria não encontrada");
    const cy = box.y + box.height / 2;
    await page.mouse.move(box.x + box.width * 0.85, cy);
    await page.mouse.down();
    for (let step = 1; step <= 12; step += 1) {
      await page.mouse.move(box.x + box.width * 0.85 + (dx * step) / 12, cy);
      await page.waitForTimeout(16);
    }
    await page.mouse.up();
    await page.waitForTimeout(400);
  }

  async function goToLastPhoto(page: import("@playwright/test").Page) {
    await page.evaluate(() => {
      const el = document.querySelector('div[class*="snap-mandatory"]');
      if (el) el.scrollLeft = el.scrollWidth;
    });
    await page.waitForTimeout(600);
  }

  test("arrastar a galeria não abre a foto em tela cheia", async ({ page }) => {
    await dragAcross(page, -320);
    await expect(page.getByRole("dialog", { name: "Imagem ampliada" })).toHaveCount(0);
    await dragAcross(page, 320);
    await expect(page.getByRole("dialog", { name: "Imagem ampliada" })).toHaveCount(0);
  });

  test("puxar depois da última foto não abre a foto em tela cheia", async ({ page }) => {
    await goToLastPhoto(page);
    await dragAcross(page, -320);
    await expect(page.getByRole("dialog", { name: "Imagem ampliada" })).toHaveCount(0);
    await dragAcross(page, -320);
    await expect(page.getByRole("dialog", { name: "Imagem ampliada" })).toHaveCount(0);
  });

  test("arrastar com o dedo depois da última foto não abre a foto em tela cheia", async ({ page, context }) => {
    const client = await context.newCDPSession(page);
    await goToLastPhoto(page);
    const box = await gallery(page).boundingBox();
    if (!box) throw new Error("galeria não encontrada");
    const cx = box.x + box.width / 2;
    const cy = box.y + box.height / 2;
    await client.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x: cx, y: cy, id: 1 }],
    });
    for (let step = 1; step <= 12; step += 1) {
      await client.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [{ x: cx - (320 * step) / 12, y: cy, id: 1 }],
      });
      await page.waitForTimeout(16);
    }
    await client.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await page.waitForTimeout(500);
    await expect(page.getByRole("dialog", { name: "Imagem ampliada" })).toHaveCount(0);
  });

  test("tocar numa foto continua abrindo a visualização ampliada", async ({ page }) => {
    await page.locator('[aria-label^="Ampliar imagem"]').first().click();
    await expect(page.getByRole("dialog", { name: "Imagem ampliada" })).toHaveCount(1);
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog", { name: "Imagem ampliada" })).toHaveCount(0);
  });
});
