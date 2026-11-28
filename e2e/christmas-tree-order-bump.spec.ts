import { expect, test } from "@playwright/test";

test("árvore oferece somente kit de R$ 29,90 e atualiza o total ao marcar e desmarcar", async ({ page }, testInfo) => {
  await page.route("**/_serverFn/*", route => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ result: null, context: {} }) }));
  await page.route(/^https:\/\//, route => route.abort());
  await page.route("**/rest/v1/products*", route => {
      return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify([{
        id: "ref-20457", title: "Árvore de Natal", price: 79.9, original_price: 379.99,
        images: [], reviews: [], variations: [{ name: "1,80 m", price: 79.9 }],
      }]) });
  });
  await page.addInitScript(() => {
    window.localStorage.removeItem("store-cart-catalog-v2");
    window.sessionStorage.setItem("store-direct-catalog-v2", JSON.stringify([{ id: "ref-20457-0", quantity: 1 }]));
    window.sessionStorage.setItem("lar-checkout-address-v1", JSON.stringify({
      nome: "Teste Automatizado", telefone: "(11) 99999-9999", email: "teste@example.invalid",
      cep: "01001-000", estado: "SP", cidade: "São Paulo", bairro: "Sé",
      endereco: "Praça da Sé", numero: "100", complemento: "", cpf: "123.456.789-09",
    }));
  });
  await page.goto("/checkout");
  const offers = page.getByRole("heading", { name: "Acho que você vai gostar destas ofertas ;)", exact: true }).locator("..");
  await expect(offers.getByRole("button")).toHaveCount(1, { timeout: 20000 });
  const kit = offers.getByRole("button", { name: /Kit 140 Enfeites Pendentes/ });
  await expect(kit).toContainText("R$ 29,90");
  await expect(page.locator("footer")).toContainText("R$ 79,90");
  await kit.click();
  await expect(kit).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("footer")).toContainText("R$ 109,80");
  await expect.poll(() => page.evaluate(() => JSON.parse(window.sessionStorage.getItem("store-direct-catalog-v2") ?? "[]").map((item: { id: string }) => item.id))).toEqual(["ref-20457-0", "order-bump-kit-140-enfeites-natal"]);
  await kit.screenshot({ path: testInfo.outputPath("kit-selecionado.png") });
  await kit.click();
  await expect(kit).toHaveAttribute("aria-pressed", "false");
  await expect(page.locator("footer")).toContainText("R$ 79,90");
});