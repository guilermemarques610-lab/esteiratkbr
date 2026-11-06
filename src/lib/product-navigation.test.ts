import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { catalogSearch, nextProductSearch, previousProductDestination } from "./product-navigation";

describe("public catalog navigation", () => {
  it("returns to the menu retaining campaign attribution, not purchase state", () => {
    assert.deepEqual(catalogSearch({ id: "ref-20455", add: "1", trail: "ref-20454", ttclid: "campaign", utm_source: "tiktok" }), { ttclid: "campaign", utm_source: "tiktok" });
  });
  it("returns through three visited products one at a time then to the menu", () => {
    const second = nextProductSearch({ id: "ref-20455", ttclid: "campaign" }, "ref-20455", "ref-20454");
    const third = nextProductSearch(second, "ref-20454", "ref-20453");
    const back = previousProductDestination({ ...third, add: "1" });
    assert.deepEqual(back, { to: "/produto", search: { id: "ref-20454", trail: "ref-20455", ttclid: "campaign" } });
    const first = previousProductDestination(back.search);
    assert.deepEqual(first, { to: "/produto", search: { id: "ref-20455", ttclid: "campaign" } });
    assert.deepEqual(previousProductDestination(first.search), { to: "/loja", search: { ttclid: "campaign" } });
  });
});