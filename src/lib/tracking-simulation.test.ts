import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { trackingSimulation, SIMULATION_DAY_MS } from "./tracking-simulation";

const paidAt = "2026-11-06T04:00:00Z";
const start = Date.parse(paidAt);
describe("identified daily tracking simulation", () => {
  it("starts only at approved payment time", () => {
    assert.equal(trackingSimulation(paidAt, "Recife", start - 1).length, 0);
    assert.equal(trackingSimulation(paidAt, "Recife", start).filter(e => e.reached).length, 1);
  });
  it("advances exactly every 24 hours, not at midnight", () => {
    assert.equal(SIMULATION_DAY_MS, 86400000);
    assert.equal(trackingSimulation(paidAt, "Recife", start + 86400000 - 1).filter(e => e.reached).length, 1);
    assert.equal(trackingSimulation(paidAt, "Recife", start + 86400000).filter(e => e.reached).length, 2);
    assert.equal(trackingSimulation(paidAt, "Recife", start + 2 * 86400000).filter(e => e.reached).length, 3);
  });
  it("uses only the supplied buyer city", () => {
    assert.ok(trackingSimulation(paidAt, "Recife", start).every(e => e.city === "Recife"));
    assert.ok(trackingSimulation(paidAt, null, start).every(e => e.city === null));
  });
  it("stops after the final demonstration stage", () => {
    assert.equal(trackingSimulation(paidAt, "Recife", start + 30 * 86400000).filter(e => e.reached).length, 5);
  });
});