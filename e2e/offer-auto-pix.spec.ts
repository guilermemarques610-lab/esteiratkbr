import { expect, test, type Page, type Route } from "@playwright/test";
import { fromJSON } from "seroval";

const address = {
  nome: "Teste Automatizado",
  telefone: "(11) 99999-9999",
  email: "teste-e2e@example.invalid",
  cep: "01001-000",
  estado: "SP",
  cidade: "São Paulo",
  bairro: "Sé",
  endereco: "Praça da Sé",
  numero: "100",
  complemento: "",
  cpf: "123.456.789-09",
};

function functionName(route: Route): string {
  const id = new URL(route.request().url()).pathname.split("/").pop() ?? "";
  try {
    const decoded = Buffer.from(id, "base64url").toString("utf8");
    const separator = decoded.lastIndexOf("#");
    if (separator >= 0) return decoded.slice(separator + 1);
    const metadata = JSON.parse(decoded) as { export?: string };
    return metadata.export ?? decoded;
  } catch {
    return id;
  }
}

function functionInput(route: Route): any {
  const payload = route.request().postDataJSON() as unknown;
  return (fromJSON(payload as never) as { data: unknown }).data;
}

async function respond(route: Route, result: unknown) {
  await route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ result, context: {} }),
  });
}

async function isolate(page: Page, created: any[]) {
  await page.route("**/_serverFn/*", async route => {
    const name = functionName(route);
    if (name.startsWith("criarCobrancaPix")) {
      created.push(functionInput(route));
      return respond(route, {
        orderId: "11111111-1111-4111-8111-111111111111",
        qrcode: "PIX-FICTICIO-E2E-NAO-PAGAR",
        expiresAt: "2026-11-06T04:00:00.000Z",
        real: false,
        aviso: null,
      });
    }
    if (name.startsWith("consultarPagamentoPix")) {
      return respond(route, { status: "gerado", paid: false, trackingReady: false });
    }
    return respond(route, null);
  });
  await page.route(/^https:\/\//, route => route.abort());
}

async function acceptMainOffer(page: Page) {
  await page.goto("/upsell");
  await page.getByRole("button", { name: "SIM! Quero completar minha academia", exact: true }).click();
  await expect(page).toHaveURL(url => url.pathname === "/checkout" && url.searchParams.get("origem") === "oferta");
}

test("aceitar oferta abre um único Pix com os dados reais salvos", async ({ page }) => {
  const created: any[] = [];
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await isolate(page, created);
  await page.goto("/upsell");
  await page.evaluate(saved => {
    window.sessionStorage.setItem("lar-checkout-address-v1", JSON.stringify(saved));
  }, address);

  await page.getByRole("button", { name: "SIM! Quero completar minha academia", exact: true }).click();
  await expect(page).toHaveURL(url => url.pathname === "/checkout" && url.searchParams.get("origem") === "oferta");
  await expect(page.getByRole("heading", { name: "Pedido gerado!", exact: true })).toBeVisible();
  await expect.poll(() => created.length).toBe(1);

  expect(created[0].items).toEqual([
    expect.objectContaining({ id: "upsell-bicicleta-spinning", quantity: 1, price: 79.9 }),
  ]);
  expect(created[0].amount).toBeCloseTo(79.9, 2);
  expect(created[0].shippingFee).toBe(0);
  expect(created[0].customer).toMatchObject({
    nome: address.nome,
    telefone: address.telefone,
    email: address.email,
    documento: address.cpf,
    cep: address.cep,
    endereco: address.endereco,
    numero: address.numero,
    bairro: address.bairro,
    cidade: address.cidade,
    estado: address.estado,
  });
  expect(created[0].paymentAttempt).toEqual(expect.any(String));
  expect(created[0].trackingToken).toMatch(/^[a-f0-9]{64}$/);
  await page.waitForTimeout(600);
  expect(created).toHaveLength(1);
  expect(errors).toEqual([]);
});

test("aceitar oferta do pop-up também abre o Pix direto", async ({ page }) => {
  const created: any[] = [];
  await isolate(page, created);
  await page.goto("/upsell");
  await page.evaluate(saved => {
    window.sessionStorage.setItem("lar-checkout-address-v1", JSON.stringify(saved));
  }, address);
  await page.waitForFunction(() => document.body.innerText.includes("09:5"));
  await page.getByRole("button", { name: "Não, obrigado. Vou ficar só com a esteira.", exact: true }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByRole("button", { name: /SIM! Levo a bicicleta/ }).click();

  await expect(page.getByRole("heading", { name: "Pedido gerado!", exact: true })).toBeVisible();
  await expect.poll(() => created.length).toBe(1);
  expect(created[0].items).toEqual([
    expect.objectContaining({ id: "downsell-bicicleta-spinning", quantity: 1, price: 59.9 }),
  ]);
  expect(created[0].amount).toBeCloseTo(59.9, 2);
});

test("sem endereço salvo não gera Pix nem inventa dados", async ({ page }) => {
  const created: any[] = [];
  await isolate(page, created);
  await page.goto("/upsell");
  await page.evaluate(() => window.sessionStorage.removeItem("lar-checkout-address-v1"));
  await acceptMainOffer(page);

  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Pedido gerado!", exact: true })).toHaveCount(0);
  expect(created).toHaveLength(0);
});
