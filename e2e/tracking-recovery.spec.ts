import { test, expect } from "@playwright/test";
import { fromJSON } from "seroval";

const id = "22222222-2222-4222-8222-222222222222";
const token = "a".repeat(64);
test("Pix gerado na aba abre rastreio depois da confirmação do pagamento, sem enviar email", async ({ context, page }) => {
  const calls: string[] = [];
  await context.route(/^https:\/\//, route => route.abort());
  await context.route("**/_serverFn/*", async route => {
    const encoded = new URL(route.request().url()).pathname.split("/").pop() ?? "";
    const decoded = Buffer.from(encoded, "base64url").toString("utf8");
    const name = decoded.includes("#") ? decoded.slice(decoded.lastIndexOf("#") + 1) : (JSON.parse(decoded) as { export: string }).export;
    calls.push(name);
    let result: unknown = null;
    if (name.startsWith("requestTrackingRecovery")) {
      const input = (fromJSON(route.request().postDataJSON()) as { data: { email: string; orderId: string; token: string } }).data;
      expect(input).toEqual({ email: "buyer@example.invalid", orderId: id, token });
      result = { allowed: true };
    } else if (name.startsWith("getCustomerTracking")) result = { verified: true, order: { id, createdAt: "2026-11-10T12:00:00Z", paidAt: "2026-11-10T12:05:00Z", city: "São Paulo", region: "SP", destination: null, items: [], amount: 79.9, code: null, carrier: null, estimatedAt: null, url: null }, events: [] };
    else throw new Error(`Unexpected call ${name}`);
    await route.fulfill({ contentType: "application/json", body: JSON.stringify({ result, context: {} }) });
  });
  await page.goto("/acompanhar-pedido");
  await page.waitForLoadState("networkidle");
  await page.evaluate(({ id, token }) => sessionStorage.setItem("lar-tracking-candidate-v1", JSON.stringify({ id, total: 79.9, email: "buyer@example.invalid", trackingToken: token })), { id, token });
  await page.getByLabel("E-mail da compra").fill("other@example.invalid");
  await page.getByRole("button", { name: "Acompanhar meu pedido" }).click();
  await expect(page.getByRole("alert")).toBeVisible();
  expect(calls).toHaveLength(0);
  await page.getByLabel("E-mail da compra").fill("buyer@example.invalid");
  await page.getByRole("button", { name: "Acompanhar meu pedido" }).click();
  await expect(page).toHaveURL(url => url.pathname === "/rastreio" && new URLSearchParams(url.hash.slice(1)).get("pedido") === id);
  await expect(page.getByRole("heading", { name: "Rastrear pacote" })).toBeAttached();
  await expect(page.getByText("São Paulo", { exact: true }).first()).toBeVisible();
  expect(calls.some(name => name.startsWith("getCustomerTracking"))).toBe(true);
  expect(calls.every(name => name.startsWith("getCustomerTracking") || name.startsWith("requestTrackingRecovery"))).toBe(true);
});
test("outro aparelho sem compra salva não consulta nem envia email", async ({ context, page }) => {
  const calls: string[] = [];
  await context.route(/^https:\/\//, route => route.abort());
  await context.route("**/_serverFn/*", async route => { calls.push(route.request().url()); await route.abort(); });
  await page.goto("/acompanhar-pedido");
  await page.waitForLoadState("networkidle");
  await page.getByLabel("E-mail da compra").fill("buyer@example.invalid");
  await page.getByRole("button", { name: "Acompanhar meu pedido" }).click();
  await expect(page.getByRole("alert")).toContainText("Abra o link de rastreio");
  expect(calls).toHaveLength(0);
});