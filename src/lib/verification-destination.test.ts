import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { verificationDestination } from "./verification-destination";

describe("verification offer destination", () => {
  it("opens the ergonomic treadmill rather than the storefront", () => {
    assert.equal(verificationDestination(""), "/produto?id=ref-20455");
  });
  it("preserves campaign attribution without opening a purchase sheet", () => {
    const destination = verificationDestination("?ttclid=campaign123&utm_source=tiktok&id=ref-20449&add=1");
    const url = new URL(destination, "https://example.com");
    assert.equal(url.pathname, "/produto");
    assert.equal(url.searchParams.get("id"), "ref-20455");
    assert.equal(url.searchParams.get("ttclid"), "campaign123");
    assert.equal(url.searchParams.get("utm_source"), "tiktok");
    assert.equal(url.searchParams.has("add"), false);
  });
});