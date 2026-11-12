import { test, expect, type BrowserContext, type Page } from "@playwright/test";
import { fromJSON } from "seroval";

const id = "22222222-2222-4222-8222-222222222222";
const secondId = "33333333-3333-4333-8333-333333333333";
const token = "a".repeat(64);
const secondToken = "b".repeat(64);

type LookupOrder = { id: string; createdAt: string; total: number; email: string; trackingToken: string; items: { id: string; title: string; quantity: number; price: number }[] };
const recoveredOrder: LookupOrder = { id, createdAt: "2026-11-10T12:00:00Z", total: 89.9, email: "buyer@example.invalid", trackingToken: token, items: [{ id: "ref-20455", title: "Esteira elétrica", quantity: 1, price: 89.9 }] };

async function mockRecovery(context: BrowserContext, page: Page, lookupResult: (email: string) => unknown) {
  const calls: string[] = [];
  await context.route(/^https:\/\//, route => route.abort());
  await context.route("**/_serverFn/*", async route => {
    const encoded = new URL(route.request().url()).pathname.split("/").pop() ?? "";
    const decoded = Buffer.from(encoded, "base64url").toString("utf8");
    const name = decoded.includes("#") ? decoded.slice(decoded.lastIndexOf("#") + 1) : (JSON.parse(decoded) as { export: string }).export;
    calls.push(name);
    let result: unknown = null;
    if (name.startsWith("lookupTrackingOrders")) {
      const input = (fromJSON(route.request().postDataJSON()) as { data: { email: string } }).data;
      result = lookupResult(input.email);
    } else if (name.startsWith("getCustomerTracking")) {
      const input = (fromJSON(route.request().postDataJSON()) as { data: { orderId: string } }).data;
      result = { verified: true, order: { id: input.orderId, createdAt: "2026-11-10T12:00:00Z", paidAt: "2026-11-10T12:05:00Z", city: "São Paulo", region: "SP", destination: null, items: [], amount: 89.9, code: null, carrier: null, estimatedAt: null, url: null }, events: [] };
    } else throw new Error(`Unexpected call ${name}`);
    await route.fulfill({ contentType: "application/json", body: JSON.stringify({ result, context: {} }) });
  });
  await page.goto("/acompanhar-pedido");
  await page.waitForLoadState("networkidle");
  return calls;
}

test("consulta central encontra compra paga em navegador novo, sem armazenamento local", async ({ context, page }) => {
  const calls = await mockRecovery(context, page, email => {
    expect(email).toBe("buyer@example.invalid");
    return { status: "found", orders: [recoveredOrder] };
  });
  expect(await page.evaluate(() => sessionStorage.length)).toBe(0);
  await page.getByLabel("E-mail da compra").fill(" Buyer@Example.invalid ");
  await page.getByRole("button", { name: "Acompanhar meu pedido" }).click();
  await expect(page).toHaveURL(url => url.pathname === "/rastreio" && new URLSearchParams(url.hash.slice(1)).get("pedido") === id);
  await expect(page.getByRole("heading", { name: "Rastrear pacote" })).toBeAttached();
  await expect(page.getByText("São Paulo", { exact: true }).first()).toBeVisible();
  expect(calls.some(name => name.startsWith("lookupTrackingOrders"))).toBe(true);
  expect(calls.some(name => name.startsWith("getCustomerTracking"))).toBe(true);
});

test("mesmo e-mail apresenta cada compra separadamente e abre a escolhida", async ({ context, page }) => {
  const second = { ...recoveredOrder, id: secondId, trackingToken: secondToken, createdAt: "2026-11-11T12:00:00Z", items: [{ id: "ref-20450", title: "Bicicleta", quantity: 1, price: 79.9 }] };
  await mockRecovery(context, page, () => ({ status: "found", orders: [recoveredOrder, second] }));
  await page.getByLabel("E-mail da compra").fill("buyer@example.invalid");
  await page.getByRole("button", { name: "Acompanhar meu pedido" }).click();
  await expect(page.getByRole("heading", { name: "Escolha seu pedido" })).toBeVisible();
  await expect(page.getByText(/Esteira elétrica x1/)).toBeVisible();
  await expect(page.getByText(/Bicicleta x1/)).toBeVisible();
  await page.getByRole("button", { name: new RegExp(`Pedido ${secondId.slice(0, 8).toUpperCase()}`) }).click();
  await expect(page).toHaveURL(url => url.pathname === "/rastreio" && new URLSearchParams(url.hash.slice(1)).get("pedido") === secondId);
  await expect(page.getByText("São Paulo", { exact: true }).first()).toBeVisible();
});

test("e-mail sem compra aprovada mostra pedido não encontrado", async ({ context, page }) => {
  const calls = await mockRecovery(context, page, () => ({ status: "not_found", orders: [] }));
  await page.getByLabel("E-mail da compra").fill("unknown@example.invalid");
  await page.getByRole("button", { name: "Acompanhar meu pedido" }).click();
  await expect(page.getByRole("alert")).toContainText("Não encontramos uma compra aprovada");
  expect(calls.filter(name => name.startsWith("lookupTrackingOrders"))).toHaveLength(1);
});

test("excesso de consultas não abre nenhum pedido", async ({ context, page }) => {
  await mockRecovery(context, page, () => ({ status: "rate_limited", orders: [] }));
  await page.getByLabel("E-mail da compra").fill("buyer@example.invalid");
  await page.getByRole("button", { name: "Acompanhar meu pedido" }).click();
  await expect(page.getByRole("alert")).toContainText("Muitas tentativas");
  await expect(page).toHaveURL(/\/acompanhar-pedido$/);
});
