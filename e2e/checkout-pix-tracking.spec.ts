import { expect, test, type Page, type Route } from "@playwright/test";
import { fromJSON } from "seroval";
import { mockEmptyImportedCatalog } from "./catalog-mock";

const orderId = "11111111-1111-4111-8111-111111111111";
const trackingCode = "LA987654321BR";
const expectedItems = [
  { id: "ref-20449", title: "Patinete elétrico dobrável para adultos, pedal tripulado, compras ao ar livre, viagem", quantity: 2, price: 89.8 },
  { id: "ref-20450", title: "Bicicleta Spinning Ergométrica Para Exercícios Com Monitor Profissional Sport Suporta até 120kg", quantity: 1, price: 99.9 },
];
const expectedTotal = 279.5;
const productPhoto = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='80' height='80'%3E%3Crect width='80' height='80' fill='%23ddd'/%3E%3C/svg%3E";

function functionName(route: Route): string {
  const id = new URL(route.request().url()).pathname.split("/").pop() ?? "";
  try {
    // O identificador é base64url de "arquivo.ts#nomeDaFuncao" (formato atual)
    // ou de um JSON com "export" (formato antigo). Ambos são aceitos.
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

async function expectMarkerNear(page: Page, position: string | null) {
  expect(position).toBeTruthy();
  await expect.poll(async () => {
    const current = await page.locator(".demo-map-marker").getAttribute("data-position");
    if (!position || !current) return 999;
    const [expectedLat, expectedLon] = position.split(",").map(Number);
    const [currentLat, currentLon] = current.split(",").map(Number);
    return Math.hypot(currentLat - expectedLat, currentLon - expectedLon);
  }).toBeLessThan(0.001);
}

test("Pix pendente e aprovado leva ao rastreio com os dados do pedido", async ({ page }, testInfo) => {
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  let createdTrackingToken = "";
  let paymentChecks = 0;
  let trackingRequests = 0;
  const pageErrors: string[] = [];
  page.on("pageerror", error => pageErrors.push(error.message));

  // Toda chamada de servidor é interceptada: nenhuma cobrança, pedido,
  // confirmação, métrica ou integração externa pode ser executada pelo teste.
  await page.route("**/_serverFn/*", async route => {
    const name = functionName(route);

    if (name.startsWith("criarCobrancaPix")) {
      const input = functionInput(route);
      expect(input.items).toEqual(expectedItems);
      expect(input.amount).toBeCloseTo(expectedTotal, 2);
      expect(input.shippingFee).toBe(0);
      expect(input.trackingToken).toMatch(/^[a-f0-9]{64}$/);
      createdTrackingToken = input.trackingToken;
      return respond(route, {
        orderId,
        qrcode: "PIX-FICTICIO-E2E-NAO-PAGAR",
        expiresAt: "2026-11-06T04:00:00.000Z",
        real: false,
        aviso: null,
      });
    }

    if (name.startsWith("consultarPagamentoPix")) {
      const input = functionInput(route);
      expect(input.orderId).toBe(orderId);
      expect(input.trackingToken).toBe(createdTrackingToken);
      paymentChecks += 1;
      if (paymentChecks === 1) return respond(route, { status: "gerado", paid: false, trackingReady: false });
      return respond(route, { status: "pago", paid: true, trackingReady: true });
    }

    if (name.startsWith("getCustomerTracking")) {
      const input = functionInput(route);
      expect(input).toEqual({ orderId, token: createdTrackingToken });
      trackingRequests += 1;
      return respond(route, {
        verified: true,
        order: {
          id: orderId,
          createdAt: "2026-11-06T03:40:00.000Z",
          paidAt: "2026-11-06T03:45:00.000Z",
          city: "Recife",
          items: expectedItems.map(({ id, title, quantity, price }) => ({ id, title, quantity, price, image: productPhoto })),
          amount: expectedTotal,
          code: trackingCode,
          carrier: null,
          estimatedAt: null,
          url: null,
        },
        events: [],
      });
    }

    // Analytics e demais chamadas não essenciais também ficam isoladas.
    return respond(route, null);
  });

  // Não envia eventos para TikTok, Clarity, CEP ou qualquer serviço externo.
  await page.route(/^https:\/\//, route => route.abort());
  await mockEmptyImportedCatalog(page);

  await page.goto("/rastreio");
  await page.evaluate(items => {
    window.localStorage.setItem("store-cart-catalog-v2", JSON.stringify(items.map(({ id, quantity }) => ({ id, quantity }))));
    window.sessionStorage.removeItem("store-direct-catalog-v2");
    window.sessionStorage.setItem("lar-checkout-address-v1", JSON.stringify({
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
    }));
  }, expectedItems);

  await page.goto("/checkout");
  await expect(page.getByRole("heading", { name: expectedItems[0].title, exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Fazer pedido", exact: true }).click();

  // A primeira resposta é pendente: o cliente deve permanecer no checkout.
  await expect(page.getByRole("heading", { name: "Código do pagamento", exact: true })).toBeVisible();
  await expect.poll(() => paymentChecks).toBe(1);
  expect(page.url()).toContain("/checkout");

  // O QR e o código completo ficam visíveis, com cópia idêntica à exibida.
  const fakePixCode = "PIX-FICTICIO-E2E-NAO-PAGAR";
  await expect(page.getByRole("img", { name: "QR Code do Pix para pagar o pedido" })).toBeVisible();
  await expect(page.getByRole("img", { name: "QR Code do Pix para pagar o pedido" })).toHaveAttribute("src", /^data:image\/png;base64,/);
  await expect(page.locator("#pix-copy-code")).toHaveText(fakePixCode);
  await expect(page.locator("#pix-copy-code")).toBeVisible();
  await page.getByRole("button", { name: "Copiar código Pix", exact: true }).click();
  await expect(page.getByRole("button", { name: "Código copiado!", exact: true })).toBeVisible();
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(fakePixCode);
  await page.screenshot({ path: testInfo.outputPath("checkout-pix-qrcode.png") });

  // A segunda resposta simula a aprovação e o polling deve abrir o rastreio.
  await expect(page).toHaveURL(url => url.pathname === "/rastreio" && url.hash.includes(`pedido=${orderId}`), { timeout: 15_000 });
  expect(paymentChecks).toBe(2);
  expect(new URL(page.url()).hash).toContain(`acesso=${createdTrackingToken}`);

  await expect(page.getByText("Seu pedido", { exact: true })).toBeVisible();
  await expect(page.getByText(`2x ${expectedItems[0].title}`, { exact: true })).toBeVisible();
  await expect(page.getByText(`1x ${expectedItems[1].title}`, { exact: true })).toBeVisible();
  await expect(page.getByText(/R\$\s*179,60/)).toHaveCount(0);
  await expect(page.getByText(/R\$\s*77,90/)).toHaveCount(0);
  await expect(page.getByText("Total pago: R$ 279,50", { exact: true })).toBeVisible();
  await expect(page.getByText(new RegExp(`Código de rastreio:\\s*${trackingCode}`))).toBeVisible();
  await expect(page.getByText("LA123456789BR", { exact: true })).toHaveCount(0);
  await expect(page.getByText("Recife", { exact: true }).first()).toBeVisible();
  // Só a etapa atual aparece, sempre num horário da manhã depois das 8h.
  await expect(page.locator("ol > li")).toHaveCount(1);
  const visibleAt = await page.locator("ol > li time").first().getAttribute("datetime");
  const visibleHour = Number(new Date(visibleAt ?? "").toLocaleTimeString("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit" }));
  expect(visibleHour).toBeGreaterThanOrEqual(8);
  expect(visibleHour).toBeLessThan(12);
  await expect(page.getByText("Demonstração visual — movimentações e horários de exemplo.", { exact: true })).toHaveCount(0);
  await expect(page.getByText("Chegou às instalações do parceiro de transporte em Jundiaí.", { exact: true })).toHaveCount(0);
  expect(trackingRequests).toBe(1);
  expect(pageErrors).toEqual([]);

  await page.screenshot({ path: testInfo.outputPath("rastreio-pedido-aprovado.png") });
});

test("mapa demonstrativo avança a cada 24h e mantém a etapa após reabrir", async ({ page }) => {
  await page.route("**/_serverFn/*", route => respond(route, functionName(route).startsWith("getCustomerTracking") ? { verified: true, order: { id: orderId, createdAt: "2026-11-03T06:20:00Z", paidAt: "2026-11-03T06:25:00Z", city: "Taubaté", region: "SP", destination: { city: "Taubaté", region: "SP", latitude: -23.0104, longitude: -45.5593 }, code: trackingCode, carrier: null, estimatedAt: null, url: null }, events: [] } : null));
  await page.route(/^https:\/\//, route => route.abort());
  await page.clock.install({ time: new Date("2026-11-03T06:20:00Z") });
  await page.goto(`/rastreio#pedido=${orderId}&acesso=${"a".repeat(64)}`);
  await expect(page.getByRole("status")).toHaveText("Guarulhos - SP");
  await expect(page.locator("ol > li")).toHaveCount(1);
  await expect(page.locator("ol .bg-pix")).toHaveCount(1);
  await expect(page.locator("ol p", { hasText: /^Dia 1:/ })).toBeVisible();
  // A próxima etapa só chega na manhã do dia seguinte, depois das 8h.
  await page.clock.setSystemTime(new Date("2026-11-04T06:20:00Z"));
  await page.clock.runFor(1500);
  await expect(page.locator("ol p", { hasText: /^Dia 1:/ })).toBeVisible();
  await page.clock.setSystemTime(new Date("2026-11-04T12:07:00Z"));
  await page.clock.runFor(1500);
  await expect(page.locator("ol > li")).toHaveCount(1);
  await expect(page.locator("ol p", { hasText: /^Dia 2:/ })).toBeVisible();
  await expect(page.getByRole("status")).toHaveText("Em percurso");
  await page.clock.setFixedTime(new Date("2026-11-04T12:07:10Z"));
  await page.clock.runFor(1000);
  const position = await page.locator(".demo-map-marker").getAttribute("data-position");
  await page.reload();
  await expect(page.getByRole("status")).toHaveText("Em percurso");
  await expectMarkerNear(page, position);
  await page.clock.setSystemTime(new Date("2026-11-19T06:20:00Z"));
  await page.clock.runFor(1500);
  await expect(page.getByRole("status")).toHaveText("Taubaté - SP · Percurso concluído");
  await expect(page.getByText("Dia 16: Entrega efetuada para o seu vizinho \"Emerson de Souza Lima\".", { exact: true })).toBeVisible();
  await expect(page.locator("ol > li")).toHaveCount(1);
  await expect(page.locator("ol .bg-pix")).toHaveCount(1);
});

test("prévia sem pedido permanece no Dia 1 em Guarulhos", async ({ page }) => {
  await page.route("**/_serverFn/*", route => respond(route, null));
  await page.route(/^https:\/\//, route => route.abort());
  await page.clock.install({ time: new Date("2026-11-20T06:20:00Z") });
  await page.goto("/rastreio");
  await expect(page.getByRole("status")).toHaveText("Guarulhos - SP");
  await expect(page.locator("ol .bg-pix")).toHaveCount(1);
  const position = await page.locator(".demo-map-marker").getAttribute("data-position");
  await page.reload();
  await expectMarkerNear(page, position);
  await expect(page.locator("ol .bg-pix")).toHaveCount(1);
});

test("zoom suave e arrasto mantêm o mapa dentro das bordas", async ({ page }) => {
  await page.route("**/_serverFn/*", route => respond(route, null));
  await page.route(/^https:\/\//, route => route.abort());
  await page.goto("/rastreio");
  const map = page.getByRole("region", { name: "Mapa demonstrativo interativo" });
  const content = map.locator(".react-transform-component");
  const scale = () => content.evaluate(el => new DOMMatrix(getComputedStyle(el).transform).a);
  await expect(content).toBeVisible();
  const initial = await scale();
  await page.getByRole("button", { name: "Aumentar mapa", exact: true }).click();
  await expect.poll(scale).toBeGreaterThan(initial);
  await page.waitForTimeout(350);
  expect((await scale()) / initial).toBeLessThan(1.15);
  for (let i = 0; i < 4; i++) await page.getByRole("button", { name: "Aumentar mapa", exact: true }).click();
  await page.waitForTimeout(350);
  const box = await map.boundingBox();
  if (!box) throw new Error("Mapa ausente");
  for (const [dx, dy] of [[-1000, -1000], [1000, 1000]]) {
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 + dx, box.y + box.height / 2 + dy, { steps: 15 });
    await page.mouse.up();
    await page.waitForTimeout(350);
    const bounds = await content.boundingBox();
    if (!bounds) throw new Error("Conteúdo do mapa ausente");
    expect(bounds.x).toBeLessThanOrEqual(box.x + 1);
    expect(bounds.y).toBeLessThanOrEqual(box.y + 1);
    expect(bounds.x + bounds.width).toBeGreaterThanOrEqual(box.x + box.width - 1);
    expect(bounds.y + bounds.height).toBeGreaterThanOrEqual(box.y + box.height - 1);
  }
  for (let i = 0; i < 15; i++) {
    await page.getByRole("button", { name: "Diminuir mapa", exact: true }).click();
    await page.waitForTimeout(280);
  }
  expect(await scale()).toBeGreaterThanOrEqual(initial);
  expect(await scale()).toBeLessThan(initial * 1.02);
});

for (const destination of [
  { city: "Campinas", region: "SP", latitude: -22.9053, longitude: -47.0659 },
  { city: "São Paulo", region: "SP", latitude: -23.5329, longitude: -46.6395 },
  { city: "Belo Horizonte", region: "MG", latitude: -19.9102, longitude: -43.9266 },
]) {
  test(`pedido privado mostra percurso individual até ${destination.city}`, async ({ page }, testInfo) => {
    const errors: string[] = [];
    page.on("pageerror", error => errors.push(error.message));
    const token = "a".repeat(64);
    await page.route(/^https:\/\//, route => route.abort());
    await page.route("**/_serverFn/*", route => {
      if (!functionName(route).startsWith("getCustomerTracking")) return respond(route, null);
      expect(functionInput(route)).toEqual({ orderId, token });
      return respond(route, { verified: true, order: { id: orderId, createdAt: "2026-11-03T06:20:00Z", paidAt: "2026-11-03T06:25:00Z", city: destination.city, region: destination.region, destination, code: trackingCode, carrier: null, estimatedAt: null, url: null }, events: [] });
    });
    await page.clock.install({ time: new Date("2026-11-06T18:20:00Z") });
    await page.goto(`/rastreio#pedido=${orderId}&acesso=${token}`);
    await expect(page.getByRole("status")).toHaveText("Em percurso");
    await expect(page.getByRole("region", { name: "Mapa demonstrativo interativo" }).getByText(`${destination.city} - ${destination.region}`, { exact: true })).toBeVisible();
    await expect(page.getByLabel(`Percurso ilustrativo de Guarulhos - SP até ${destination.city} - ${destination.region}`)).toBeVisible();
    await page.clock.setFixedTime(new Date("2026-11-06T18:20:10Z"));
    await page.clock.runFor(1000);
    const position = await page.locator(".demo-map-marker").getAttribute("data-position");
    await page.getByRole("button", { name: "Aumentar mapa", exact: true }).click();
    await page.getByRole("button", { name: "Diminuir mapa", exact: true }).click();
    await page.getByRole("button", { name: "Centralizar encomenda simulada", exact: true }).click();
    await page.reload();
    await expectMarkerNear(page, position);
    await page.screenshot({ path: testInfo.outputPath("mapa-personalizado.png") });
    await page.clock.setSystemTime(new Date("2026-11-10T06:20:00Z"));
    await page.clock.runFor(1000);
    await expect(page.getByRole("status")).toHaveText(`${destination.city} - ${destination.region} · Percurso concluído`);
    expect(errors).toEqual([]);
  });
}

test("resumo do pedido mostra os produtos comprados e o total pago", async ({ page }, testInfo) => {
  const token = "a".repeat(64);
  await page.route(/^https:\/\//, route => route.abort());
  await page.route("**/_serverFn/*", route => respond(route, functionName(route).startsWith("getCustomerTracking") ? {
    verified: true,
    order: { id: orderId, createdAt: "2026-11-03T06:20:00Z", paidAt: "2026-11-03T06:25:00Z", city: "Recife", region: "PE",
      destination: { city: "Recife", region: "PE", latitude: -8.0476, longitude: -34.877 }, code: trackingCode, carrier: null, estimatedAt: null, url: null,
      items: expectedItems.map(({ id, title, quantity, price }) => ({ id, title, quantity, price, image: productPhoto })), amount: expectedTotal },
    events: [],
  } : null));
  await page.clock.install({ time: new Date("2026-11-04T06:20:00Z") });
  await page.goto(`/rastreio#pedido=${orderId}&acesso=${token}`);
  await expect(page.getByText(/^3 itens$/)).toBeVisible();
  await expect(page.getByText("Seu pedido", { exact: true })).toBeVisible();
  await expect(page.getByText(/Código de rastreio:\s*LA987654321BR/)).toBeVisible();
  await expect(page.getByText(`2x ${expectedItems[0].title}`)).toBeVisible();
  await expect(page.getByText(`1x ${expectedItems[1].title}`)).toBeVisible();
  await expect(page.getByText(/R\$\s*179,60/)).toHaveCount(0);
  await expect(page.getByText(/R\$\s*77,90/)).toHaveCount(0);
  await expect(page.getByText(/Total pago:\s*R\$\s*279,50/)).toBeVisible();
  await expect(page.locator("section img[alt^='Patinete'], section img[alt^='Bicicleta']")).toHaveCount(2);
  await page.screenshot({ path: testInfo.outputPath("resumo-pedido.png") });
});
