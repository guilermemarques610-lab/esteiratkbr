import { test, expect, type Route } from "@playwright/test";
import { fromJSON } from "seroval";

function functionName(route: Route) {
  const id = new URL(route.request().url()).pathname.split("/").pop() ?? "";
  try { const decoded = Buffer.from(id,"base64url").toString("utf8"); const split = decoded.lastIndexOf("#"); return split >= 0 ? decoded.slice(split+1) : (JSON.parse(decoded) as { export: string }).export; } catch { return id; }
}
async function respond(route: Route, result: unknown) {
  await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ result, context: {} }) });
}

test("jornada isolada registra formulário, pagamento e Pix sem chamadas reais e preserva campanhas", async ({ page }) => {
  const events: { name: string; sessionId: string; attribution: Record<string,string> }[] = [];
  let checks = 0;
  let token = "";
  await page.route("**/_serverFn/*", async route => {
    const name = functionName(route);
    if (name.startsWith("recordStoreEvent")) {
      const input = (fromJSON(route.request().postDataJSON()) as { data: typeof events[number] }).data;
      events.push(input);
      return respond(route, { ok: true });
    }
    if (name.startsWith("recordPresence")) return respond(route, { ok: true });
    if (name.startsWith("criarCobrancaPix")) {
      const input = (fromJSON(route.request().postDataJSON()) as { data: { trackingToken: string; customer: Record<string,string> } }).data;
      token = input.trackingToken;
      expect(input.customer["utm_source"]).toBe("instagram");
      expect(input.customer["campaign_id"]).toBe("campaign-test");
      return respond(route,{ orderId:"22222222-2222-4222-8222-222222222222", qrcode:"PIX-TESTE-ISOLADO-NAO-PAGAR", expiresAt:null, real:false, aviso:null });
    }
    if (name.startsWith("consultarPagamentoPix")) { checks++; return respond(route,{status:"gerado",paid:false}); }
    return respond(route,null);
  });
  await page.route(/^https:\/\//, route => route.abort());
  await page.goto("/loja?utm_source=instagram&utm_campaign=auditoria&utm_medium=paid_social&campaign_id=campaign-test");
  await expect.poll(() => events.some(e => e.name === "OfferView")).toBe(true);
  await page.goto("/produto?id=ref-20449");
  await expect.poll(() => events.some(e => e.name === "ViewContent")).toBe(true);
  await page.getByTestId("bar-add-to-cart").click();
  await page.getByRole("button",{name:"Adicionar ao carrinho",exact:true}).last().click();
  await expect.poll(() => events.some(e => e.name === "AddToCart")).toBe(true);
  await page.getByRole("button",{name:"Comprar agora",exact:false}).last().click();
  await expect.poll(() => events.some(e => e.name === "ClickButton")).toBe(true);
  // Synthetic identity stays inside this intercepted browser; never sent to the backend.
  await page.evaluate(() => {
    window.localStorage.setItem("store-cart-catalog-v2",JSON.stringify([{id:"ref-20449",quantity:1}]));
    window.sessionStorage.removeItem("store-direct-catalog-v2");
    window.sessionStorage.setItem("lar-checkout-address-v1",JSON.stringify({nome:"Teste Isolado",telefone:"(11) 99999-9999",email:"test@example.invalid",cpf:"123.456.789-09",cep:"01001-000",estado:"SP",cidade:"São Paulo",bairro:"Sé",endereco:"Praça da Sé",numero:"1",complemento:""}));
  });
  await page.goto("/checkout");
  await expect(page.getByRole("button",{name:/Teste •/})).toBeVisible();
  await page.getByRole("button",{name:/Teste •/}).click();
  await page.locator("#nome").fill("Teste Isolado Editado");
  await expect.poll(() => events.some(e => e.name === "FormStarted")).toBe(true);
  await page.getByRole("button",{name:"Salvar",exact:true}).click();
  await expect.poll(() => events.some(e => e.name === "CheckoutContinue")).toBe(true);
  await page.getByRole("button",{name:"Fazer pedido",exact:true}).click();
  await expect(page.getByRole("heading",{name:"Código do pagamento",exact:true})).toBeVisible();
  await expect.poll(() => events.some(e => e.name === "AddPaymentInfo")).toBe(true);
  await expect.poll(() => events.some(e => e.name === "Etapa:pix_gerado")).toBe(true);
  expect(token).toMatch(/^[a-f0-9]{64}$/);
  expect(new Set(events.map(e => e.sessionId)).size).toBe(1);
  expect(events.some(e => e.name === "CompletePayment")).toBe(false);
  await page.reload();
  await expect.poll(() => events.filter(e => e.name === "Etapa:checkout_aberto").length).toBeGreaterThan(1);
  expect(new Set(events.filter(e => e.name === "Etapa:checkout_aberto").map(e => e.sessionId)).size).toBe(1);
  expect(checks).toBeGreaterThanOrEqual(1);
});