import { test, expect, type Route } from "@playwright/test";
import { fromJSON } from "seroval";
import { mockEmptyImportedCatalog } from "./catalog-mock";
const transaction = "gateway_Exact-ID_123";
function functionName(route: Route) {
  const id = new URL(route.request().url()).pathname.split("/").pop() ?? "";
  try { const decoded=Buffer.from(id,"base64url").toString("utf8"); const split=decoded.lastIndexOf("#"); return split>=0?decoded.slice(split+1):(JSON.parse(decoded) as {export:string}).export; } catch {return id;}
}
test("tracker atrasado, checkout único, ID exato e campanha preservada até Obrigado sem Purchase do navegador", async ({ context, page }) => {
  const calls: { kind:string; value:unknown }[]=[];
  await context.exposeBinding("captureVantra",(_,kind:string,value:unknown)=>{calls.push({kind,value});});
  await context.route(/^https:\/\//,r=>r.abort());
  await mockEmptyImportedCatalog(context);
  await context.route("https://vantratrack.com/tracker.js", async route => {
    await route.fulfill({contentType:"application/javascript",body:`setTimeout(()=>{window.Vantra={track:n=>window.captureVantra('track',n),linkOrder:v=>window.captureVantra('link',v)}},500)`});
  });
  await context.route("**/_serverFn/*",async route=>{
    const name=functionName(route); let result:unknown=null;
    if(name.startsWith("record"))result={ok:true};
    if(name.startsWith("criarCobrancaPix")) {
      const input=(fromJSON(route.request().postDataJSON()) as {data:{campaignParams:Record<string,string>}}).data;
      expect(input.campaignParams["utm_campaign"]).toBe("teste_vantra");
      expect(input.campaignParams["ttclid"]).toBe("TESTE_123");
      result={orderId:"22222222-2222-4222-8222-222222222222",transactionId:transaction,trackingToken:"a".repeat(64),qrcode:"PIX-TESTE-ISOLADO-NAO-PAGAR",expiresAt:null,real:false,aviso:null};
    }
    if(name.startsWith("consultarPagamentoPix"))result={status:"pago",paid:true,trackingReady:true};
    await route.fulfill({contentType:"application/json",body:JSON.stringify({result,context:{}})});
  });
  await page.goto("/checkout?utm_campaign=teste_vantra&ttclid=TESTE_123&utm_term=a%20b&other=keep");
  await expect.poll(()=>calls.filter(c=>c.kind==="track"&&c.value==="InitiateCheckout").length).toBe(1);
  await page.reload(); await page.waitForTimeout(1000);
  expect(calls.filter(c=>c.kind==="track")).toHaveLength(1);
  await page.evaluate(()=>{
    sessionStorage.setItem("lar-checkout-address-v1",JSON.stringify({nome:"Teste Isolado",telefone:"(11) 99999-9999",email:"test@example.invalid",cpf:"123.456.789-09",cep:"01001-000",estado:"SP",cidade:"São Paulo",bairro:"Sé",endereco:"Praça da Sé",numero:"1",complemento:""}));
    localStorage.setItem("store-cart-catalog-v2",JSON.stringify([{id:"ref-20455",quantity:1}]));
  });
  await page.reload();
  await page.waitForFunction(() => document.body.innerText.includes("O cupom expira em 04:59"));
  await page.getByRole("button",{name:"Fazer pedido",exact:true}).click();
  await expect(page).toHaveURL(url=>url.pathname==="/obrigado");
  await expect.poll(()=>calls.filter(c=>c.kind==="link").length).toBe(1);
  expect(calls.find(c=>c.kind==="link")?.value).toEqual({transaction_id:transaction});
  expect(new URL(page.url()).searchParams.get("utm_campaign")).toBe("teste_vantra");
  expect(new URL(page.url()).searchParams.get("other")).toBe("keep");
  await expect(page.getByRole("heading",{name:"Pedido confirmado!"})).toBeVisible();
  const trackingLink = page.getByRole("link", { name: "Acompanhar meu pedido", exact: true });
  const trackingHref = await trackingLink.getAttribute("href");
  const trackingUrl = new URL(trackingHref ?? "", page.url());
  expect(trackingUrl.pathname).toBe("/rastreio");
  const trackingParams = new URLSearchParams(trackingUrl.hash.slice(1));
  expect(trackingParams.get("pedido")).toBe("22222222-2222-4222-8222-222222222222");
  const savedToken = await page.evaluate(() => JSON.parse(sessionStorage.getItem("lar-last-order-v1") ?? "{}").trackingToken);
  expect(savedToken).toMatch(/^[a-f0-9]{64}$/);
  expect(trackingParams.get("acesso")).toBe(savedToken);
  expect(calls.filter(c=>c.kind==="track")).toHaveLength(1);
  await trackingLink.click();
  await expect(page).toHaveURL(url => url.pathname === "/rastreio");
});