import { test, expect } from "@playwright/test";
import { fromJSON } from "seroval";

test("consulta por email não expõe pedidos, envia solicitação e permite tentar novamente sem integrações reais", async ({ context, page }) => {
  const calls: string[] = [];
  await context.route(/^https:\/\//, route => route.abort());
  await context.route("**/_serverFn/*", async route => {
    const id = new URL(route.request().url()).pathname.split("/").pop() ?? "";
    const decoded = Buffer.from(id, "base64url").toString("utf8");
    const name = decoded.includes("#") ? decoded.slice(decoded.lastIndexOf("#") + 1) : (JSON.parse(decoded) as { export: string }).export;
    expect(name.startsWith("requestTrackingRecovery")).toBe(true);
    const input = (fromJSON(route.request().postDataJSON()) as { data: { email: string } }).data;
    calls.push(input.email);
    await route.fulfill({ contentType: "application/json", body: JSON.stringify({ result: { message: "Se houver uma compra com pagamento confirmado nesse e-mail, você receberá os links de acompanhamento. Confira seu e-mail e a caixa de spam." }, context: {} }) });
  });
  await page.goto("/acompanhar-pedido");
  await page.waitForLoadState("networkidle");
  await expect(page.getByRole("heading", { name: "Onde está meu pedido?" })).toBeVisible();
  await page.getByLabel("E-mail da compra").fill("buyer@example.invalid");
  await page.getByRole("button", { name: "Receber link de rastreio" }).click();
  await expect(page.getByRole("heading", { name: "Confira seu e-mail" })).toBeVisible();
  expect(calls).toEqual(["buyer@example.invalid"]);
  expect(new URL(page.url()).search).toBe("");
  await page.getByRole("button", { name: "Consultar outro e-mail" }).click();
  await expect(page.getByLabel("E-mail da compra")).toBeVisible();
  expect(await page.locator("#vantra-funnel-tracker").count()).toBe(0);
});