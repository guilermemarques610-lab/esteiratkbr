import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { getPaymentGateway } from "./payment-gateway.server";
import { speedpagCredentialsFromRow } from "./speedpag.server";
import { ironpayCredentialsFromRow } from "./ironpay.server";
import { existingPixResult } from "./payment-providers";

describe("payment configuration reads", () => {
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
});