import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { GATEWAY_ITEM_NAME, getPaymentGateway } from "./payment-gateway.server";
import { speedpagCredentialsFromRow, getSpeedpagCredentials } from "./speedpag.server";
import { ironpayCredentialsFromRow, getIronpayCredentials } from "./ironpay.server";
import { existingPixResult } from "./payment-providers";

describe("payment configuration reads", () => {
  it("validates Kirvus multi-product checkout with free, 12.90 and 19.90 shipping", async () => {
    const row = { provider: "kirvus", public_key: "local-public", secret_key: "local-secret", webhook_url: null };
    const chain = { select: () => chain, eq: () => chain, maybeSingle: async () => ({ data: row }) };
    const gateway = await getPaymentGateway({ from: () => chain } as unknown as Parameters<typeof getPaymentGateway>[0]);
    assert.ok(gateway);
    assert.equal(gateway.provider, "kirvus");
    for (const shippingFee of [0, 12.9, 19.9]) {
      const input = { amount: 180 + shippingFee, shippingFee,
        customer: { nome: "Teste Local", email: "local@example.com", cpf: "529.982.247-25" },
        items: [{ id: "ref-20449", title: "A", price: 50, quantity: 2 }, { id: "ref-20455", title: "B", price: 80, quantity: 1 }] };
      assert.doesNotThrow(() => gateway.validate(input));
      if (shippingFee > 0) assert.throws(() => gateway.validate({ ...input, shippingFee: 0 }), /Valor do pedido inválido/);
    }
  });
  it("uses only IronPay credentials when IronPay is selected", async () => {
    const chain = { select: () => chain, eq: () => chain,
      maybeSingle: async () => ({ data: { provider: "ironpay", secret_key: "local-ironpay", provider_config: {}, webhook_url: null } }) };
    const gateway = await getPaymentGateway({ from: () => chain } as unknown as Parameters<typeof getPaymentGateway>[0]);
    assert.equal(gateway?.provider, "ironpay");
  });
  it("does not choose either platform when multiple active rows make selection ambiguous", async () => {
    const chain = { select: () => chain, eq: () => chain,
      maybeSingle: async () => ({ data: null, error: { code: "PGRST116" } }) };
    await assert.rejects(getPaymentGateway({ from: () => chain } as unknown as Parameters<typeof getPaymentGateway>[0]));
  });
  it("never passes IronPay credentials to Speed Pag or Speed Pag credentials to IronPay", () => {
    assert.equal(speedpagCredentialsFromRow({ id: "local", name: "local", provider: "ironpay", public_key: "local", secret_key: "local", api_url: null, environment: "test", webhook_url: null }), null);
    assert.equal(ironpayCredentialsFromRow({ provider: "speedpag", secret_key: "local", provider_config: {}, webhook_url: null }), null);
  });
  it("never returns a saved IronPay Pix when Speed Pag is selected, or vice versa", () => {
    for (const [provider, selected] of [["ironpay", "speedpag"], ["speedpag", "ironpay"]] as const) {
      const result = existingPixResult({ id: "existing", provider, pix_qrcode: "saved-pix", pix_expires_at: null }, selected);
      assert.equal(result.qrcode, null);
      assert.equal(result.real, false);
      assert.equal(result.orderId, "existing");
    }
  });
  it("reuses the existing code for the same provider without another charge", () => {
    const result = existingPixResult({ id: "existing", provider: "speedpag", pix_qrcode: "saved-pix", pix_expires_at: null }, "speedpag");
    assert.equal(result.qrcode, "saved-pix");
    assert.equal(result.real, true);
  });
  it("reads the active provider and credentials once without requesting a charge", async () => {
    let reads = 0;
    const row = { id: "local", name: "Local", provider: "speedpag", api_url: null,
      public_key: "local-only", secret_key: "local-only", environment: "test", webhook_url: null, provider_config: {} };
    const chain = {
      select: () => chain, eq: () => chain, order: () => chain, limit: () => chain,
      maybeSingle: async () => ({ data: row }),
    };
    const client = { from: () => { reads += 1; return chain; } };
    const gateway = await getPaymentGateway(client as unknown as Parameters<typeof getPaymentGateway>[0]);
    assert.equal(gateway?.provider, "speedpag");
    assert.equal(reads, 1);
  });
  it("does not fall back to another credential source when either account read fails", async () => {
    const chain = { select: () => chain, eq: () => chain, order: () => chain, limit: () => chain,
      maybeSingle: async () => ({ data: null, error: { code: "unavailable" } }) };
    const client = { from: () => chain } as unknown as Parameters<typeof getPaymentGateway>[0];
    await assert.rejects(getIronpayCredentials(client, false));
    await assert.rejects(getSpeedpagCredentials(client, { onlyEnabled: false }));
  });
  it("dispatches multi-product orders and all three shipping values only to the selected API", async () => {
    const original = globalThis.fetch;
    try {
      for (const provider of ["speedpag", "ironpay"] as const) {
        const row = { id: "local", name: "Local", provider, api_url: "https://api.speedpag.com.br/v1",
          public_key: "local-speed-public", secret_key: provider === "speedpag" ? "local-speed-secret" : "local-iron-token",
          environment: "test", webhook_url: null,
          provider_config: { offers: { "ref-20449": "offer-a" }, products: { "ref-20449": "product-a", "ref-20455": "product-b" } } };
        const chain = { select: () => chain, eq: () => chain, maybeSingle: async () => ({ data: row }) };
        const gateway = await getPaymentGateway({ from: () => chain } as unknown as Parameters<typeof getPaymentGateway>[0]);
        assert.ok(gateway);
        for (const shippingFee of [0, 12.9, 19.9]) {
          let calls = 0;
          globalThis.fetch = async (url, init) => {
            calls++;
            const endpoint = new URL(String(url));
            const body = JSON.parse(String(init?.body));
            assert.equal(body.amount, Math.round((180 + shippingFee) * 100));
            assert.equal(init?.method, "POST");
            assert.equal(init?.redirect, "manual");
            if (provider === "speedpag") {
              assert.equal(endpoint.origin, "https://api.speedpag.com.br");
              assert.equal(endpoint.search, "");
              assert.equal(new Headers(init?.headers).get("Authorization"), `Basic ${btoa("local-speed-public:local-speed-secret")}`);
              assert.equal(body.items.length, 2);
              assert.deepEqual(body.items.map((item: { title: string }) => item.title), ["WALKON", "WALKON"]);
              assert.equal(body.shipping.fee, Math.round(shippingFee * 100));
              assert.equal(body.customer.document.number, "52998224725");
              return Response.json({ id: 1, pix: { qrcode: "speed-pix" } });
            }
            assert.equal(endpoint.origin, "https://api.ironpayapp.com.br");
            assert.equal(endpoint.searchParams.get("api_token"), "local-iron-token");
            assert.equal(new Headers(init?.headers).has("Authorization"), false);
            assert.equal(body.cart.length, 2);
            assert.deepEqual(body.cart.map((item: { title: string }) => item.title), ["WALKON", "WALKON"]);
            assert.equal(body.cart[1].product_hash, "product-b");
            return Response.json({ hash: "iron-charge", pix: { pix_qr_code: "iron-pix" } });
          };
          const input = { amount: 180 + shippingFee, shippingFee,
            customer: { nome: "Local", email: "local@example.com", cpf: "529.982.247-25" },
            items: [{ id: "ref-20449", title: "A", price: 50, quantity: 2 }, { id: "ref-20455", title: "B", price: 80, quantity: 1 }] };
          gateway.validate(input);
          const result: { qrcode: string } = await gateway.create(input);
          assert.equal(result.qrcode, provider === "speedpag" ? "speed-pix" : "iron-pix");
          assert.equal(calls, 1);
        }
      }
    } finally { globalThis.fetch = original; }
  });
});