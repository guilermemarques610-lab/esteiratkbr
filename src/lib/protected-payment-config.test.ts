import { it } from "node:test";
import assert from "node:assert/strict";
import { protectedConfig } from "./protected-payment-config.server";
it("FreePay requires both keys and its own callback", () => {
  assert.equal(protectedConfig("freepay", { secretKey: "fixture" }), null);
  assert.equal(protectedConfig("freepay", { publicKey: "fixture", secretKey: "fixture" })?.webhook_url, "https://esteiratkbr.lovable.app/api/public/webhooks/freepay");
});
it("HideFy requires webhook secret and never configures unknown providers", () => {
  assert.equal(protectedConfig("hidefy", { secretKey: "fixture" }), null);
  assert.equal(protectedConfig("hidefy", { secretKey: "fixture", webhookSecret: "fixture" })?.public_key, null);
  assert.equal(protectedConfig("unknown", { secretKey: "fixture", publicKey: "fixture" }), null);
});
it("LulaPay needs only its token and receives its own signed callback", () => {
  assert.equal(protectedConfig("lulapay", {}), null);
  const config = protectedConfig("lulapay", { secretKey: "fixture" });
  assert.equal(config?.public_key, null);
  assert.equal(config?.webhook_url, "https://esteiratkbr.lovable.app/api/public/webhooks/lulapay");
});