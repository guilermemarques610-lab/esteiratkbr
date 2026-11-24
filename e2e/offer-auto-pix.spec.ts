import { expect, test, type Page, type Route } from "@playwright/test";
import { fromJSON } from "seroval";
import { mockEmptyImportedCatalog } from "./catalog-mock";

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

async function isolate(page: Page, created: any[], paid = false) {
  await page.route("**/_serverFn/*", async route => {
    const name = functionName(route);
    if (name.startsWith("criarCobrancaPix")) {
      created.push(functionInput(route));
      return respond(route, {
        orderId: `11111111-1111-4111-8111-${String(created.length).padStart(12, "0")}`,
        qrcode: "PIX-FICTICIO-E2E-NAO-PAGAR",
        expiresAt: "2026-11-06T04:00:00.000Z",
        real: false,
        aviso: null,
      });
    }
    if (name.startsWith("consultarPagamentoPix")) {
      return respond(route, paid
        ? { status: "pago", paid: true, trackingReady: true }
        : { status: "gerado", paid: false, trackingReady: false });
    }
    return respond(route, null);
  });
  await page.route(/^https:\/\//, route => route.abort());
  await mockEmptyImportedCatalog(page);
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
  await expect(page.getByRole("heading", { name: "Código do pagamento", exact: true })).toBeVisible();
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

  await expect(page.getByRole("heading", { name: "Código do pagamento", exact: true })).toBeVisible();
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
  await expect(page.getByRole("heading", { name: "Código do pagamento", exact: true })).toHaveCount(0);
  expect(created).toHaveLength(0);
});

test("Front, Up1 e Up2 aceitos seguem a sequência até Obrigado", async ({ page }, testInfo) => {
  const created: any[] = [];
  await isolate(page, created, true);
  await page.goto("/loja");
  await page.evaluate(saved => {
    window.localStorage.setItem("store-cart-catalog-v2", JSON.stringify([{ id: "ref-20455", quantity: 1 }]));
    window.sessionStorage.removeItem("store-direct-catalog-v2");
    window.sessionStorage.setItem("lar-checkout-address-v1", JSON.stringify(saved));
  }, address);
  await page.goto("/checkout");
  await page.waitForFunction(() => document.body.innerText.includes("O cupom expira em 04:59"));
  await page.getByRole("button", { name: "Fazer pedido", exact: true }).click();
  await expect(page).toHaveURL(url => url.pathname === "/upsell");

  await page.waitForFunction(() => document.body.innerText.includes("09:5"));
  await page.getByRole("button", { name: "SIM! Quero completar minha academia", exact: true }).click();
  await expect(page).toHaveURL(url => url.pathname === "/upsell2");

  await page.waitForFunction(() => document.body.innerText.includes("09:5"));
  await page.getByRole("button", { name: /SIM! Quero minha JBL/ }).click();
  await expect(page).toHaveURL(url => url.pathname === "/obrigado");
  await expect(page.getByRole("heading", { name: "Pedido confirmado! 🎉", exact: true })).toBeVisible();
  await expect(page.getByText(address.email, { exact: false })).toBeVisible();
  await expect(page.getByText("R$ 69,90", { exact: true }).first()).toBeVisible();
  await expect.poll(() => created.length).toBe(3);
  expect(created.map(input => input.items[0].id)).toEqual([
    "ref-20455",
    "upsell-bicicleta-spinning",
    "upsell-partybox-stage-320",
  ]);
  await page.screenshot({ path: testInfo.outputPath("funil-obrigado.png") });

  let trackingReads = 0;
  await page.route("**/_serverFn/*", async route => {
    if (!functionName(route).startsWith("getCustomerTracking")) return respond(route, null);
    const { orderId, token } = functionInput(route);
    const index = Number(orderId.slice(-12)) - 1;
    const purchase = created[index];
    expect(purchase).toBeTruthy();
    expect(token).toBe(purchase.trackingToken);
    trackingReads += 1;
    return respond(route, { verified: true, order: {
      id: orderId, createdAt: "2026-11-06T03:40:00Z", paidAt: "2026-11-06T03:45:00Z",
      city: address.cidade, region: address.estado,
      destination: { city: address.cidade, region: address.estado, latitude: -23.5329, longitude: -46.6395 },
      code: `LA98765432${index}BR`, amount: purchase.amount, items: purchase.items,
      carrier: null, estimatedAt: null, url: null,
    }, events: [] });
  });
  const finalUrl = page.url();
  const earlierLinks = await page.getByRole("link", { name: /^Acompanhar / }).evaluateAll(links => links.map(link => (link as HTMLAnchorElement).href));
  expect(earlierLinks).toHaveLength(3);
  await page.getByRole("link", { name: "Acompanhar meu pedido", exact: true }).click();
  await expect(page).toHaveURL(url => url.pathname === "/rastreio" && url.hash.includes("pedido=11111111-1111-4111-8111-000000000003"));
  await expect(page.getByText(`1x ${created[2].items[0].title}`, { exact: true })).toBeVisible();
  await expect(page.getByText(/Total pago:\s*R\$\s*69,90/)).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("obrigado-rastreio-compra.png") });
  for (const [index, link] of earlierLinks.entries()) {
    if (index === 0) continue;
    await page.goto(finalUrl);
    await page.goto(link);
    await expect(page.getByText(`1x ${created[index - 1].items[0].title}`, { exact: true })).toBeVisible();
  }
  expect(trackingReads).toBeGreaterThanOrEqual(3);
});

test("recusas seguem Up1, Up2, Downsell e Obrigado sem gerar Pix", async ({ page }) => {
  const created: any[] = [];
  await isolate(page, created);
  await page.goto("/upsell");
  await page.waitForFunction(() => document.body.innerText.includes("09:5"));
  await page.getByRole("button", { name: "Não, obrigado. Vou ficar só com a esteira.", exact: true }).click();
  await page.getByRole("button", { name: "Não, obrigado. Quero só a esteira.", exact: true }).click();
  await expect(page).toHaveURL(url => url.pathname === "/upsell2");

  await page.waitForFunction(() => document.body.innerText.includes("09:5"));
  await page.getByRole("button", { name: "Não, obrigado. Prefiro treinar sem música.", exact: true }).click();
  await page.getByRole("button", { name: "Não, obrigado. Dispenso a caixa.", exact: true }).click();
  await expect(page).toHaveURL(url => url.pathname === "/downsell");

  await page.waitForFunction(() => document.body.innerText.includes("04:5"));
  await page.getByRole("button", { name: "Não, obrigado. Dispenso essa oferta.", exact: true }).click();
  await page.getByRole("button", { name: "Não, obrigado. Vou ficar só com a esteira.", exact: true }).click();
  await expect(page).toHaveURL(url => url.pathname === "/obrigado");
  expect(created).toHaveLength(0);
});

test("Downsell aceito termina em Obrigado após o Pix", async ({ page }) => {
  const created: any[] = [];
  await isolate(page, created, true);
  await page.goto("/downsell");
  await page.evaluate(saved => {
    window.sessionStorage.setItem("lar-checkout-address-v1", JSON.stringify(saved));
  }, address);
  await page.waitForFunction(() => document.body.innerText.includes("04:5"));
  await page.getByRole("button", { name: /SIM! Quero a JBL/ }).click();
  await expect(page).toHaveURL(url => url.pathname === "/obrigado");
  await expect.poll(() => created.length).toBe(1);
  expect(created[0].items[0].id).toBe("downsell-jbl-charge-6");
});
