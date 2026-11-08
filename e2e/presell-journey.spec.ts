import { test, expect, type Route } from "@playwright/test";
import { fromJSON } from "seroval";

function functionName(route: Route) {
  const id = new URL(route.request().url()).pathname.split("/").pop() ?? "";
  try { const decoded = Buffer.from(id, "base64url").toString("utf8"); const split = decoded.lastIndexOf("#"); return split >= 0 ? decoded.slice(split + 1) : (JSON.parse(decoded) as { export: string }).export; } catch { return id; }
}
test("pré-sell de 1 clique abre a oferta na mesma aba mantendo campanha e identidade", async ({ context, page }) => {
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
  await expect(page.getByLabel(/cupom/i)).toHaveCount(0);
  await expect.poll(async () => { if (page.url().includes("/produto")) return true; await page.locator("[data-presell-cta]").click().catch(() => {}); return page.url().includes("/produto"); }, { timeout: 10_000 }).toBe(true);
  expect(context.pages()).toHaveLength(1);
  await expect.poll(() => events.some(e => e.name === "OfferView" && e.path === "/produto")).toBe(true);
  expect(events.filter(e => e.name === "VerificationCompleted")).toHaveLength(1);
  expect(new Set(events.map(e => e.visitorId)).size).toBe(1);
  expect(page.url()).toContain("utm_campaign=presell-test");
});

test("the old verification address reaches the gate without losing the campaign", async ({ page }) => {
  await page.route("**/_serverFn/*", route => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ result: { ok: true }, context: {} }) }));
  await page.route(/^https:\/\//, route => route.abort());
  await page.goto("/verificar?utm_source=instagram&utm_campaign=presell-test");
  await expect(page).toHaveURL(url => url.pathname === "/" && url.searchParams.get("utm_campaign") === "presell-test");
});