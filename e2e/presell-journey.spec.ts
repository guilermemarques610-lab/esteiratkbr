import { test, expect, type Route } from "@playwright/test";
import { fromJSON } from "seroval";

function functionName(route: Route) {
  const id = new URL(route.request().url()).pathname.split("/").pop() ?? "";
  try { const decoded = Buffer.from(id, "base64url").toString("utf8"); const split = decoded.lastIndexOf("#"); return split >= 0 ? decoded.slice(split + 1) : (JSON.parse(decoded) as { export: string }).export; } catch { return id; }
}
test("verificação registra tentativa, só conclui na sequência correta e mantém identidade ao abrir oferta", async ({ context, page }) => {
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
  const orderLabel = await page.locator('[aria-label^="Ordem:"]').getAttribute("aria-label");
  const sequence = (orderLabel ?? "").replace("Ordem: ", "").split(", ");
  const wrong = ["⭐", "🎉", "😂", "💖", "🎵", "🔥"].find(e => e !== sequence[0]) ?? "😂";
  await page.getByRole("button", { name: `Emoji ${wrong}`, exact: true }).click();
  await expect.poll(() => events.some(e => e.name === "VerificationStarted")).toBe(true);
  expect(events.some(e => e.name === "VerificationCompleted")).toBe(false);
  await page.waitForTimeout(500);
  await page.getByRole("button", { name: `Emoji ${sequence[0]}`, exact: true }).click();
  await page.waitForTimeout(300);
  await page.getByRole("button", { name: `Emoji ${sequence[1]}`, exact: true }).click();
  expect(events.some(e => e.name === "VerificationCompleted")).toBe(false);
  await page.waitForTimeout(300);
  const popupPromise = context.waitForEvent("page");
  await page.getByRole("button", { name: `Emoji ${sequence[2]}`, exact: true }).click();
  const offer = await popupPromise;
  await offer.waitForLoadState("domcontentloaded");
  await expect.poll(() => events.some(e => e.name === "OfferView" && e.path === "/produto")).toBe(true);
  console.log("EVENTS", JSON.stringify(events.map(e => [e.name, e.path, e.sessionId.slice(0, 8), e.visitorId.slice(0, 8)])));
  expect(events.filter(e => e.name === "VerificationCompleted")).toHaveLength(1);
  expect(new Set(events.map(e => e.visitorId)).size).toBe(1);
  expect(new Set(events.map(e => e.sessionId)).size).toBe(1);
  expect(offer.url()).toContain("utm_campaign=presell-test");
  expect(offer.url()).not.toContain(events[0]?.sessionId ?? "session-id");
  await offer.screenshot({ path: "/tmp/browser/presell-offer.png" });
});

test("the old verification address reaches the gate without losing the campaign", async ({ page }) => {
  await page.route("**/_serverFn/*", route => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ result: { ok: true }, context: {} }) }));
  await page.route(/^https:\/\//, route => route.abort());
  await page.goto("/verificar?utm_source=instagram&utm_campaign=presell-test");
  await expect(page).toHaveURL(url => url.pathname === "/" && url.searchParams.get("utm_campaign") === "presell-test");
});