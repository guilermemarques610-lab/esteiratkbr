import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { nextProductSearch, previousProductSearch } from "./product-navigation";

describe("sequential product navigation", () => {
  it("returns from scooter to bicycle and then treadmill, retaining campaign data", () => {
    const bicycle = nextProductSearch({ id: "ref-20455", ttclid: "campaign" }, "ref-20455", "ref-20454");
    const scooter = nextProductSearch(bicycle, "ref-20454", "ref-20453");
    assert.deepEqual(previousProductSearch(scooter), bicycle);
    assert.deepEqual(previousProductSearch(bicycle), { id: "ref-20455", ttclid: "campaign" });
  });
  it("uses the treadmill, never the catalog, when there is no previous product", () => {
    assert.deepEqual(previousProductSearch({ id: "ref-20453", add: "1", trail: "/admin/catalogo" }), { id: "ref-20455" });
  });
});