import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { getPaymentGateway } from "./payment-gateway.server";

describe("payment configuration reads", () => {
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