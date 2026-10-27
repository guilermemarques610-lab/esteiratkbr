import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { catalogSearch, nextProductSearch } from "./product-navigation";

describe("public catalog navigation", () => {
  it("returns to the menu retaining campaign attribution, not purchase state", () => {
    assert.deepEqual(catalogSearch({ id: "ref-20455", add: "1", trail: "ref-20454", ttclid: "campaign", utm_source: "tiktok" }), { ttclid: "campaign", utm_source: "tiktok" });
  });
  it("opens the selected offer without retaining the old sequential trail", () => {
    assert.deepEqual(nextProductSearch({ id: "ref-20455", add: "1", trail: "ref-20454", ttclid: "campaign" }, "ref-20455", "ref-20453"), { id: "ref-20453", ttclid: "campaign" });
  });
});