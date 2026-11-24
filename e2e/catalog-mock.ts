import type { BrowserContext, Page } from "@playwright/test";

/** Evita tentativas reais do catálogo importado sem deixar o carrinho esperando novas tentativas. */
export async function mockEmptyImportedCatalog(page: Page | BrowserContext) {
  await page.route("**/rest/v1/products**", route => route.fulfill({
    status: 200,
    contentType: "application/json",
    headers: { "content-range": "0-0/0" },
    body: "[]",
  }));
}
