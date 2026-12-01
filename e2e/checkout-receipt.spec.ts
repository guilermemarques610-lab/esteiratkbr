import { expect, test } from "@playwright/test";
import { fromJSON } from "seroval";

test("envia comprovante do pedido sem confirmar o Pix", async ({ page }, testInfo) => {
  const orderId = "11111111-1111-4111-8111-111111111111";
  let token = "";
  let finished = false;
  let uploaded = false;
  const errors: string[] = [];
  page.on("pageerror", e => errors.push(e.message));
  await page.route("**/_serverFn/*", async route => {
    const id = new URL(route.request().url()).pathname.split("/").pop() ?? "";
    const decoded = Buffer.from(id, "base64url").toString();
    const name = decoded.includes("#") ? decoded.split("#").pop() ?? "" : (JSON.parse(decoded) as { export?: string }).export ?? id;
    let result: unknown = null;
    if (name.startsWith("criarCobrancaPix")) {
      const data = (fromJSON(route.request().postDataJSON()) as { data: { trackingToken: string } }).data;
      token = data.trackingToken;
      result = { orderId, qrcode: "PIX-TESTE-NAO-PAGAR", expiresAt: "2026-11-15T03:00:00Z", real: false, aviso: null };
    } else if (name.startsWith("consultarPagamentoPix")) result = { paid: false, trackingReady: false };
    else if (name.startsWith("preparePaymentReceipt")) {
      const data = (fromJSON(route.request().postDataJSON()) as { data: { orderId: string; token: string; mime: string } }).data;
      expect(data.orderId).toBe(orderId); expect(data.token).toBe(token); expect(data.mime).toBe("image/png");
      result = { received: false, url: "http://localhost:8080/test-receipt-upload" };
    } else if (name.startsWith("finishPaymentReceipt")) { finished = true; result = { received: true }; }
    await route.fulfill({ contentType: "application/json", body: JSON.stringify({ result, context: {} }) });
  });
  await page.route("**/test-receipt-upload", async route => { expect(route.request().method()).toBe("PUT"); uploaded = true; await route.fulfill({ status: 200, body: "{}" }); });
  await page.route(/^https:\/\//, route => route.abort());
  await page.goto("/rastreio");
  await page.evaluate(() => {
    localStorage.setItem("store-cart-catalog-v2", JSON.stringify([{ id: "ref-20455", quantity: 1 }]));
    sessionStorage.setItem("lar-checkout-address-v1", JSON.stringify({ nome: "Teste Automatizado", telefone: "(11) 99999-9999", email: "teste@example.invalid", cep: "01001-000", estado: "SP", cidade: "São Paulo", bairro: "Sé", endereco: "Praça da Sé", numero: "100", complemento: "", cpf: "123.456.789-09" }));
  });
  await page.goto("/checkout01");
  await expect(page.getByText("Lar Achadinhos (1 item)", { exact: true })).toBeVisible({ timeout: 20_000 });
  await expect(page.getByRole("button", { name: /Teste •/ })).toBeVisible();
  await page.getByRole("button", { name: "Fazer pedido", exact: true }).click();
  await expect(page.getByRole("img", { name: "QR Code do Pix para pagar o pedido" })).toBeVisible();
  await page.setInputFiles("#pix-receipt", { name: "comprovante.png", mimeType: "image/png", buffer: Buffer.from([137,80,78,71,13,10,26,10]) });
  await page.getByRole("button", { name: "Enviar comprovante", exact: true }).click();
  await expect(page.getByText("Comprovante recebido.", { exact: true })).toBeVisible();
  expect(uploaded).toBe(true); expect(finished).toBe(true);
  expect(new URL(page.url()).pathname).toBe("/checkout01");
  expect(errors).toEqual([]);
  await page.screenshot({ path: testInfo.outputPath("pix-comprovante.png") });
  await page.setViewportSize({ width: 1280, height: 1800 });
  await page.getByText("Comprovante recebido.", { exact: true }).scrollIntoViewIfNeeded();
  await expect(page.getByRole("img", { name: "QR Code do Pix para pagar o pedido" })).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("pix-comprovante-desktop.png") });
});