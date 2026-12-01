import { expect, test } from "@playwright/test";
import { fromJSON } from "seroval";

test("Pix da referência copia o código completo, mostra o pedido e confirma sem duplicar", async ({ page }, testInfo) => {
  const pix = `PIX-FICTICIO-NAO-PAGAR-${"1234567890".repeat(25)}`;
  const orderId = "11111111-1111-4111-8111-111111111111";
  let creations = 0;
  let approved = false;
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.route(/^https:\/\//, route => route.abort());
  await page.route("**/_serverFn/*", async route => {
    const id = new URL(route.request().url()).pathname.split("/").pop() ?? "";
    const decoded = Buffer.from(id, "base64url").toString();
    const separator = decoded.lastIndexOf("#");
    const name = separator >= 0 ? decoded.slice(separator + 1) : (JSON.parse(decoded) as { export?: string }).export ?? "";
    let result: unknown = null;
    if (name.startsWith("criarCobrancaPix")) {
      creations += 1;
      const input = (fromJSON(route.request().postDataJSON()) as { data: { amount: number; shippingFee: number; items: { id: string; price: number }[] } }).data;
      expect(input.amount).toBe(83.9);
      expect(input.shippingFee).toBe(0);
      expect(input.items).toEqual([expect.objectContaining({ id: "ref-20455", price: 83.9 })]);
      result = { orderId, qrcode: pix, aviso: null, real: false };
    } else if (name.startsWith("consultarPagamentoPix")) {
      result = { paid: approved, trackingReady: approved, status: approved ? "pago" : "gerado" };
    }
    await route.fulfill({ contentType: "application/json", body: JSON.stringify({ result, context: {} }) });
  });
  await page.goto("/rastreio");
  await page.evaluate(() => {
    localStorage.setItem("store-cart-catalog-v2", JSON.stringify([{ id: "ref-20455", quantity: 1 }]));
    sessionStorage.removeItem("store-direct-catalog-v2");
    sessionStorage.setItem("lar-checkout-address-v1", JSON.stringify({ nome: "Teste Automatizado", telefone: "(11) 99999-9999", email: "teste@example.invalid", cpf: "123.456.789-09", cep: "01001-000", estado: "SP", cidade: "São Paulo", bairro: "Sé", endereco: "Praça da Sé", numero: "100", complemento: "" }));
  });
  await page.goto("/checkout");
  await expect(page.getByText("Lar Achadinhos (1 item)", { exact: true })).toBeVisible({ timeout: 20_000 });
  await page.getByRole("button", { name: "Fazer pedido", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Código do pagamento" })).toBeVisible();
  await page.getByRole("button", { name: "Copiar", exact: true }).click();
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(pix);
  await page.getByRole("button", { name: "Ver pedido", exact: true }).click();
  await expect(page.getByText(/Itens do pedido/)).toBeVisible();
  await expect(page.getByText("R$ 83,90", { exact: true }).last()).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("pix-reference-order.png") });
  await page.getByRole("button", { name: "Ocultar pedido", exact: true }).click();
  await page.setViewportSize({ width: 932, height: 855 });
  await page.screenshot({ path: testInfo.outputPath("pix-reference-desktop.png") });
  approved = true;
  await expect(page).toHaveURL(url => url.pathname === "/obrigado", { timeout: 15_000 });
  expect(creations).toBe(1);
  expect(errors).toEqual([]);
});