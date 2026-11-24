import { expect, test, type Route } from "@playwright/test";
import { fromJSON } from "seroval";
import { mockEmptyImportedCatalog } from "./catalog-mock";

test.use({
  viewport: { width: 412, height: 915 },
  isMobile: true,
  hasTouch: true,
  userAgent: "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36 musical_ly_2023309030 JsSdk/1.0 NetType/WIFI Channel/googleplay AppName/musical_ly app_version/33.9.3 ByteLocale/pt-BR ByteFullLocale/pt-BR Region/BR",
});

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

function respond(route: Route, result: unknown) {
  return route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ result, context: {} }),
  });
}

test("Android no TikTok começa pelo contato, passa do CEP ao número e conclui o pedido", async ({ page }, testInfo) => {
  let paymentInput: any;
  const pageErrors: string[] = [];
  page.on("pageerror", error => pageErrors.push(error.message));

  await page.addInitScript(() => {
    window.localStorage.removeItem("store-cart-catalog-v2");
    window.sessionStorage.removeItem("lar-checkout-address-v1");
    window.sessionStorage.setItem("store-direct-catalog-v2", JSON.stringify([{ id: "ref-20455-0", quantity: 1 }]));
  });
  await page.route(/^https:\/\//, route => route.abort());
  await mockEmptyImportedCatalog(page);
  await page.route("https://viacep.com.br/ws/01001000/json/", route => route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ uf: "SP", localidade: "São Paulo", bairro: "Sé", logradouro: "Praça da Sé" }),
  }));
  await page.route("**/_serverFn/*", route => {
    if (functionName(route).startsWith("criarCobrancaPix")) {
      paymentInput = functionInput(route);
      return respond(route, {
        orderId: "11111111-1111-4111-8111-111111111111",
        qrcode: "PIX-FICTICIO-E2E-NAO-PAGAR",
        real: false,
        aviso: null,
      });
    }
    return respond(route, null);
  });

  await page.goto("/checkout");
  const dialog = page.getByRole("dialog", { name: "Endereço de envio" });
  await expect(dialog).toBeVisible();
  await expect(page.getByText("Preencha agora as informações do seu endereço para receber a sua compra")).toHaveCount(0);
  await expect(dialog.getByText("Passo 1 de 2", { exact: true })).toBeVisible();
  await expect(page.locator("#nome")).toBeFocused();

  await page.locator("#nome").fill("Madalena");
  await page.locator("#telefone").fill("11999999999");
  await expect(page.getByText("Digite nome e sobrenome.")).toHaveCount(0);
  await page.locator("#email").fill("madalena@example.invalid");
  await page.locator("#cpf").fill("11111111111");
  await page.locator("#cpf").blur();
  await expect(page.locator("#cpf-error")).toBeVisible();
  await page.locator("#cpf").fill("52998224725");
  await expect(page.locator("#cpf")).toHaveValue("529.982.247-25");
  await expect(page.locator("#cpf-error")).toHaveCount(0);

  await page.locator("#cep").fill("01001000");
  await expect(page.locator("#endereco")).toHaveValue("Praça da Sé");
  await expect(page.locator("#bairro")).toHaveValue("Sé");
  await expect(page.locator("#cidade")).toHaveValue("São Paulo");
  await expect(page.locator("#estado")).toHaveValue("SP");

  await expect(page.locator("#numero")).toBeFocused();

  await page.getByLabel("Meu endereço não tem número").check();
  await expect(page.locator("#numero")).toHaveValue("S/N");
  await page.screenshot({ path: testInfo.outputPath("android-formulario-simples.png") });
  await page.getByRole("button", { name: "Salvar", exact: true }).click();

  await expect(dialog).toHaveCount(0);
  await expect(page.getByText("Passo 2 de 2", { exact: true })).toBeVisible();
  await expect(page.locator("footer")).toContainText("Total (1 item)");
  await expect(page.locator("footer")).toContainText("R$ 89,95");
  await expect(page.locator("footer")).toContainText("Compra segura");
  await expect(page.locator("footer")).toContainText("Devolução gratuita");
  await page.screenshot({ path: testInfo.outputPath("android-checkout-seguro.png") });

  await page.getByRole("button", { name: "Fazer pedido", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Código do pagamento", exact: true })).toBeVisible();
  expect(paymentInput.customer.nome).toBe("Madalena");
  expect(paymentInput.customer.numero).toBe("S/N");
  expect(paymentInput.customer.documento).toBe("529.982.247-25");
  expect(paymentInput.customer.endereco).toBe("Praça da Sé");
  expect(paymentInput.amount).toBe(89.95);
  expect(pageErrors).toEqual([]);
});
