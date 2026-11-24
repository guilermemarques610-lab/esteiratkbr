import { expect, test, type Route } from "@playwright/test";
import { fromJSON } from "seroval";
import { mockEmptyImportedCatalog } from "./catalog-mock";

function functionName(route: Route): string {
  const id = new URL(route.request().url()).pathname.split("/").pop() ?? "";
  try {
    const decoded = Buffer.from(id, "base64url").toString("utf8");
    const separator = decoded.lastIndexOf("#");
    if (separator >= 0) return decoded.slice(separator + 1);
    return (JSON.parse(decoded) as { export?: string }).export ?? decoded;
  } catch {
    return id;
  }
}

function functionInput(route: Route): any {
  return (fromJSON(route.request().postDataJSON() as never) as { data: unknown }).data;
}

test("compra direta da esteira adiciona e remove order bump no total", async ({ page }, testInfo) => {
  let paymentInput: any;
  await page.route("**/_serverFn/*", route => {
    if (functionName(route).startsWith("criarCobrancaPix")) {
      paymentInput = functionInput(route);
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ result: { orderId: "11111111-1111-4111-8111-111111111111", qrcode: "PIX-FICTICIO-E2E-NAO-PAGAR", real: false, aviso: null }, context: {} }),
      });
    }
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ result: null, context: {} }),
    });
  });
  await page.route(/^https:\/\//, route => route.abort());
  await mockEmptyImportedCatalog(page);

  await page.addInitScript(() => {
    window.localStorage.removeItem("store-cart-catalog-v2");
    window.sessionStorage.setItem("lar-checkout-address-v1", JSON.stringify({
      nome: "Teste Automatizado", telefone: "(11) 99999-9999", email: "teste-e2e@example.invalid",
      cep: "01001-000", estado: "SP", cidade: "São Paulo", bairro: "Sé",
      endereco: "Praça da Sé", numero: "100", complemento: "", cpf: "123.456.789-09",
    }));
    window.sessionStorage.setItem("store-direct-catalog-v2", JSON.stringify([{ id: "ref-20455-0", quantity: 1 }]));
  });
  await page.goto("/checkout");

  const offers = page.getByRole("heading", { name: "Acho que você vai gostar destas ofertas ;)", exact: true }).locator("..");
  await expect(offers.getByRole("button")).toHaveCount(5);
  await expect(page.locator("footer")).toContainText("R$ 89,95");

  const airConditioner = offers.getByRole("button", { name: /Ar Condicionado Split LG Inverter 9000 BTUs/ });
  await expect(airConditioner).toContainText("R$ 129,90");
  await expect(airConditioner).toContainText("R$ 1.590,00");
  await airConditioner.click();
  await expect(airConditioner).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("footer")).toContainText("R$ 219,85");
  await airConditioner.click();
  await expect(airConditioner).toHaveAttribute("aria-pressed", "false");
  await expect(page.locator("footer")).toContainText("R$ 89,95");

  const bicycle = offers.getByRole("button", { name: /Bicicleta spinning/ });
  await bicycle.click();
  await expect(bicycle).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("footer")).toContainText("R$ 189,85");
  await expect.poll(() => page.evaluate(() => {
    const items = JSON.parse(window.sessionStorage.getItem("store-direct-catalog-v2") ?? "[]") as { id: string; quantity: number }[];
    return items.map(({ id, quantity }) => ({ id, quantity }));
  })).toEqual([
    { id: "ref-20455-0", quantity: 1 },
    { id: "order-bump-ref-20450", quantity: 1 },
  ]);

  await page.screenshot({ path: testInfo.outputPath("checkout-order-bump-adicionado.png") });
  await bicycle.click();
  await expect(page.locator("footer")).toContainText("R$ 89,95");
  await expect(bicycle).toHaveAttribute("aria-pressed", "false");

  const warranty = offers.getByRole("button", { name: /Garantia estendida de 12 meses/ });
  await expect(warranty).toContainText("R$ 19,90");
  await expect(warranty).not.toContainText("% OFF");
  await warranty.evaluate(element => element.scrollIntoView({ block: "center" }));
  await warranty.screenshot({ path: testInfo.outputPath("garantia-estendida.png") });
  await warranty.click();
  await expect(page.locator("footer")).toContainText("R$ 109,85");
  await warranty.click();
  await expect(page.locator("footer")).toContainText("R$ 89,95");

  await bicycle.click();
  await page.getByRole("button", { name: "Fazer pedido", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Código do pagamento", exact: true })).toBeVisible();
  expect(Math.round(paymentInput.amount * 100)).toBe(18985);
  expect(paymentInput.items).toEqual([
    { id: "ref-20455-0", title: "Esteira Elétrica Ergométrica Ginástica Corrida Dobrável — 120V", price: 89.95, quantity: 1 },
    { id: "order-bump-ref-20450", title: "Bicicleta spinning", price: 99.9, quantity: 1 },
  ]);
  expect(paymentInput.shippingFee).toBe(0);
});
