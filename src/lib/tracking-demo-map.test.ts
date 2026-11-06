import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { demoMapProgress, demoStart } from "./tracking-demo-map";
const start = Date.parse(demoStart);
const day = 86400000;
describe("schematic daily map", () => {
  it("follows the chosen cities in order at 24h stage boundaries", () => {
    assert.equal(demoMapProgress(demoStart, start + 2 * day).city, "Vinhedo");
    assert.equal(demoMapProgress(demoStart, start + 3 * day).city, "Barueri");
    assert.equal(demoMapProgress(demoStart, start + 4 * day).city, "Guarulhos");
    assert.equal(demoMapProgress(demoStart, start + 5 * day).city, "Taubaté");
  });
  it("interpolates halfway without random movement", () => {
    const halfway = demoMapProgress(demoStart, start + 2.5 * day);
    assert.equal(halfway.routeProgress, 0.5);
    assert.equal(halfway.latitude, -23.245);
    assert.equal(halfway.city, "Vinhedo");
  });
  it("clamps before purchase and after completion", () => {
    assert.equal(demoMapProgress(demoStart, start - day).routeProgress, 0);
    assert.equal(demoMapProgress(demoStart, start + 99 * day).routeProgress, 3);
  });
  it("reopening uses original timestamp instead of resetting", () => {
    assert.equal(demoMapProgress(demoStart, start + 3.5 * day).routeProgress, 1.5);
  });
});