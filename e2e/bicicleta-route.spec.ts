import { test, expect } from "@playwright/test";

/** /bicicleta must always land on the spinning-bike offer, never on another product. */
const BICYCLE_ID = "ref-20450";

async function stubServerFunctions(page: import("@playwright/test").Page) {
  await page.route("**/_serverFn/*", route =>
    route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ result: { ok: true }, context: {} }) }),
  );
  await page.route(/^https:\/\//, route => route.abort());
}

test("/bicicleta abre a oferta da bicicleta mantendo a campanha", async ({ page }) => {
  await stubServerFunctions(page);
  await page.goto("/bicicleta?utm_source=tiktok&utm_campaign=bike-test");
  await expect(page).toHaveURL(url =>
    url.pathname === "/produto" &&
    url.searchParams.get("id") === BICYCLE_ID &&
    url.searchParams.get("utm_campaign") === "bike-test",
  );
  await expect(page.getByRole("heading", { name: /Bicicleta Spinning Ergométrica/i }).first()).toBeVisible();
});

test("/bicicleta ignora um id trocado na URL e mantém o hash", async ({ page }) => {
  await stubServerFunctions(page);
  await page.goto("/bicicleta?id=ref-20455&add=1&utm_source=instagram#oferta");
  await expect(page).toHaveURL(url =>
    url.pathname === "/produto" &&
    url.searchParams.get("id") === BICYCLE_ID &&
    url.searchParams.get("add") === null &&
    url.hash === "#oferta",
  );
});
