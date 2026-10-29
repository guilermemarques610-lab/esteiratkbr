import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { publicSiteUrl } from "./payment-providers";

describe("publicSiteUrl", () => {
  it("usa o endereço https configurado", () => {
    assert.equal(publicSiteUrl("https://minhaloja.com/"), "https://minhaloja.com");
  });
  it("ignora valor sem https e volta para a loja publicada", () => {
    assert.equal(publicSiteUrl("placeholder"), "https://larachadoshop.lovable.app");
    assert.equal(publicSiteUrl("http://localhost:8080"), "https://larachadoshop.lovable.app");
    assert.equal(publicSiteUrl(undefined), "https://larachadoshop.lovable.app");
  });
});
