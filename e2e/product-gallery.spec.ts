import { test, expect, type Page } from "@playwright/test";

/**
 * A galeria do produto não abre a foto em tela cheia por toque na foto:
 * arrastar, puxar depois da última foto ou segurar o dedo nunca ampliam.
 * Quem quer ampliar usa o botão "Ampliar foto".
 */
test.describe("galeria do produto", () => {
  const gallery = (page: Page) => page.locator('div[class*="snap-mandatory"]').first();

  async function openProduct(page: Page) {
    await page.route("**/_serverFn/*", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ result: { ok: true }, context: {} }),
      }),
    );
    await page.route(/^https:\/\//, (route) => route.abort());
    await page.goto("/produto");
    await gallery(page).waitFor();
    // A página só reage a gestos depois de hidratar; sem esperar, o teste mede nada.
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
  }

  async function goToLastPhoto(page: Page) {
    await page.evaluate(() => {
      const el = document.querySelector('div[class*="snap-mandatory"]');
      if (el) el.scrollLeft = el.scrollWidth;
    });
    await page.waitForTimeout(600);
  }

  async function dragAcross(page: Page, dx: number) {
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

  async function touchGesture(
    page: Page,
    act: (send: (params: Record<string, unknown>) => Promise<void>, cx: number, cy: number) => Promise<void>,
  ) {
    const client = await page.context().newCDPSession(page);
    const box = await gallery(page).boundingBox();
    if (!box) throw new Error("galeria não encontrada");
    const cx = box.x + box.width / 2;
    const cy = box.y + box.height / 2;
    const send = (params: Record<string, unknown>) => client.send("Input.dispatchTouchEvent", params as never);
    await act(send, cx, cy);
    await page.waitForTimeout(600);
    await client.detach();
  }

  const swipeLeft = async (
    send: (params: Record<string, unknown>) => Promise<void>,
    cx: number,
    cy: number,
  ) => {
    await send({ type: "touchStart", touchPoints: [{ x: cx, y: cy, id: 1 }] });
    for (let step = 1; step <= 12; step += 1) {
      await send({ type: "touchMove", touchPoints: [{ x: cx - (320 * step) / 12, y: cy, id: 1 }] });
      await new Promise((r) => setTimeout(r, 16));
    }
    await send({ type: "touchEnd", touchPoints: [] });
  };

  const pressAndHold = async (
    send: (params: Record<string, unknown>) => Promise<void>,
    cx: number,
    cy: number,
  ) => {
    await send({ type: "touchStart", touchPoints: [{ x: cx, y: cy, id: 1 }] });
    await new Promise((r) => setTimeout(r, 700));
    await send({ type: "touchEnd", touchPoints: [] });
  };

  test.beforeEach(async ({ page }) => {
    await openProduct(page);
  });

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

  test("arrastar com o dedo depois da última foto não abre a foto em tela cheia", async ({ page }) => {
    await goToLastPhoto(page);
    await touchGesture(page, swipeLeft);
    await expect(page.getByRole("dialog", { name: "Imagem ampliada" })).toHaveCount(0);
  });

  test("segurar o dedo na última foto não abre a foto em tela cheia", async ({ page }) => {
    await goToLastPhoto(page);
    await touchGesture(page, pressAndHold);
    await expect(page.getByRole("dialog", { name: "Imagem ampliada" })).toHaveCount(0);
  });

  test("tocar na foto não amplia", async ({ page }) => {
    const box = await gallery(page).boundingBox();
    if (!box) throw new Error("galeria não encontrada");
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await expect(page.getByRole("dialog", { name: "Imagem ampliada" })).toHaveCount(0);
  });

  test("o botão Ampliar foto abre e o Esc fecha a visualização ampliada", async ({ page }) => {
    await page.getByRole("button", { name: "Ampliar foto" }).click();
    await expect(page.getByRole("dialog", { name: "Imagem ampliada" })).toHaveCount(1);
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog", { name: "Imagem ampliada" })).toHaveCount(0);
  });
});
