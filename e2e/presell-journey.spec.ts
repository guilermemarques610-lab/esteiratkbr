import { test, expect, type Route } from "@playwright/test";
import { fromJSON } from "seroval";

function functionName(route: Route) {
  const id = new URL(route.request().url()).pathname.split("/").pop() ?? "";
  try { const decoded = Buffer.from(id, "base64url").toString("utf8"); const split = decoded.lastIndexOf("#"); return split >= 0 ? decoded.slice(split + 1) : (JSON.parse(decoded) as { export: string }).export; } catch { return id; }
}
test("pré-sell registra tentativa, só conclui com cupom válido e mantém identidade ao abrir oferta", async ({ context, page }) => {
  const events: { name: string; sessionId: string; visitorId: string; path: string }[] = [];
  await context.route("**/_serverFn/*", async route => {
    const name = functionName(route);
    if (name.startsWith("recordStoreEvent")) events.push((fromJSON(route.request().postDataJSON()) as { data: typeof events[number] }).data);
    expect(name).not.toMatch(/criarCobrancaPix|confirmPaid|consultarPagamentoPix/);
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ result: name.startsWith("record") ? { ok: true } : null, context: {} }) });
  });
  await context.route(/^https:\/\//, route => route.abort());
  await page.goto("/?utm_source=instagram&utm_campaign=presell-test");
  await expect.poll(() => events.some(e => e.name === "VerificationView")).toBe(true);
  const coupon = page.getByLabel(/Digite seu cupom/);
  await coupon.fill("DESCONTO");
  await expect(page.getByRole("button", { name: /^Liberar$/ })).toBeVisible();
  await expect(page.locator("[data-presell-cta]")).not.toHaveClass(/presell-cta-live/);
  await page.locator("[data-presell-cta]").click();
  await expect.poll(() => events.some(e => e.name === "VerificationStarted")).toBe(true);
  await expect(page.getByRole("alert")).toContainText("Cupom inválido");
  await expect.poll(() => events.filter(e => e.name === "VerificationCouponError" && e.path === "/").length).toBe(1);
  expect(events.some(e => e.name === "VerificationCompleted")).toBe(false);
  await coupon.fill("75OFF");
  await expect(page.locator("[data-presell-cta]")).toHaveClass(/presell-cta-live/);
  const popupPromise = context.waitForEvent("page");
  await page.getByRole("button", { name: /^Liberar$/ }).click();
  const offer = await popupPromise;
  await offer.waitForLoadState("domcontentloaded");
  await expect.poll(() => events.some(e => e.name === "OfferView" && e.path === "/produto")).toBe(true);
  expect(events.filter(e => e.name === "VerificationCompleted")).toHaveLength(1);
  expect(new Set(events.map(e => e.visitorId)).size).toBe(1);
  expect(new Set(events.map(e => e.sessionId)).size).toBe(1);
  expect(offer.url()).toContain("utm_campaign=presell-test");
  expect(offer.url()).not.toContain(events[0]?.sessionId ?? "session-id");
  await offer.screenshot({ path: "/tmp/browser/presell-offer.png" });
});

test("the coupon chip copies exactly the code shown on screen", async ({ context, page }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.route("**/_serverFn/*", route => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ result: { ok: true }, context: {} }) }));
  await page.route(/^https:\/\//, route => route.abort());
  await page.goto("/");
  const chip = page.locator("[data-presell-copy]");
  await expect(chip).toHaveText("75OFF");
  // O clique pode cair antes da hidratação do React; repetir até a cópia acontecer.
  await expect.poll(async () => {
    await chip.click();
    return page.evaluate(() => navigator.clipboard.readText());
  }, { timeout: 10_000 }).toBe("75OFF");
  await expect(chip).toHaveText("75OFF");
});

test("the old verification address reaches the gate without losing the campaign", async ({ page }) => {
  await page.route("**/_serverFn/*", route => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ result: { ok: true }, context: {} }) }));
  await page.route(/^https:\/\//, route => route.abort());
  await page.goto("/verificar?utm_source=instagram&utm_campaign=presell-test");
  await expect(page).toHaveURL(url => url.pathname === "/" && url.searchParams.get("utm_campaign") === "presell-test");
});