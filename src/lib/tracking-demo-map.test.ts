import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { demoDestination, demoMapProgress, demoRoute, demoStart } from "./tracking-demo-map";
import { findTrackingDestination } from "./tracking-geography";
const start = Date.parse(demoStart);
const day = 86400000;
describe("schematic daily map", () => {
  it("starts at Guarulhos and advances to a new position every 24h for seven days", () => {
    assert.equal(demoMapProgress(demoStart, start).city, "Guarulhos - SP");
    const stops = demoRoute(demoDestination);
    for (let dayIndex = 0; dayIndex <= 7; dayIndex++) {
      const current = demoMapProgress(demoStart, start + dayIndex * day);
      assert.equal(current.stage, dayIndex);
      assert.equal(current.latitude, stops[dayIndex]?.latitude);
      assert.equal(current.longitude, stops[dayIndex]?.longitude);
      if (dayIndex > 0) assert.notEqual(current.longitude, stops[dayIndex - 1]?.longitude);
    }
  });
  it("arrives at Campinas only after seven full days (168h)", () => {
    assert.equal(demoMapProgress(demoStart, start + 7 * day - 1).completed, false);
    const final = demoMapProgress(demoStart, start + 7 * day);
    assert.equal(final.city, "Campinas - SP");
    assert.equal(final.completed, true);
    assert.equal(final.latitude, demoDestination.latitude);
    assert.equal(final.longitude, demoDestination.longitude);
  });
  it("interpolates halfway without random movement", () => {
    const halfway = demoMapProgress(demoStart, start + 2.5 * day);
    assert.equal(halfway.routeProgress, 2.5);
    assert.ok(halfway.roadIndex > demoMapProgress(demoStart, start + 2 * day).roadIndex);
    assert.notEqual(halfway.latitude, demoMapProgress(demoStart, start + 2 * day).latitude);
    assert.equal(halfway.city, "Em percurso até Campinas - SP");
  });
  it("clamps before purchase and after completion", () => {
    assert.equal(demoMapProgress(demoStart, start - day).routeProgress, 0);
    assert.equal(demoMapProgress(demoStart, start + 99 * day).routeProgress, 7);
  });
  it("reopening uses original timestamp instead of resetting", () => {
    assert.equal(demoMapProgress(demoStart, start + 3.5 * day).routeProgress, 3.5);
    assert.deepEqual(demoMapProgress(demoStart, start + 3.5 * day), demoMapProgress(demoStart, start + 3.5 * day));
  });
  it("personalizes the geographic endpoint to São Paulo and Belo Horizonte", () => {
    for (const [city, region, latitude, longitude] of [["São Paulo", "SP", -23.5329, -46.6395], ["Belo Horizonte", "MG", -19.9102, -43.9266]] as const) {
      const destination = findTrackingDestination(city, region);
      assert.ok(destination);
      const final = demoMapProgress(demoStart, start + 7 * day, destination);
      assert.equal(final.city, `${city} - ${region}`);
      assert.equal(final.latitude, latitude);
      assert.equal(final.longitude, longitude);
    }
  });
  it("matches accents/case and distinguishes cities by state without inventing destinations", () => {
    assert.equal(findTrackingDestination("  taubate  ", "sp")?.city, "Taubaté");
    assert.notEqual(findTrackingDestination("Bom Jesus", "PI")?.latitude, findTrackingDestination("Bom Jesus", "RS")?.latitude);
    assert.equal(findTrackingDestination("Cidade inexistente", "SP"), null);
    assert.equal(findTrackingDestination("São Paulo", null), null);
  });
  it("uses real road geometry without changing the seven-day schedule", () => {
    const road = [
      { city: "Guarulhos", region: "SP", latitude: -23.4538, longitude: -46.5333 },
      { city: "Guarulhos", region: "SP", latitude: -23.17955, longitude: -46.7996 },
      demoDestination,
    ];
    const halfway = demoMapProgress(demoStart, start + 3.5 * day, demoDestination, road);
    assert.equal(halfway.stage, 3);
    assert.equal(halfway.routeProgress, 3.5);
    assert.equal(halfway.completed, false);
    assert.ok(Math.abs(halfway.latitude - road[1]!.latitude) < 0.001);
    const final = demoMapProgress(demoStart, start + 7 * day, demoDestination, road);
    assert.equal(final.completed, true);
    assert.equal(final.latitude, demoDestination.latitude);
    assert.equal(final.longitude, demoDestination.longitude);
  });
  it("always starts in Guarulhos even when the destination is Guarulhos", () => {
    const destination = findTrackingDestination("Guarulhos", "SP");
    assert.ok(destination);
    const initial = demoMapProgress(demoStart, start, destination);
    assert.equal(initial.city, "Guarulhos - SP");
    assert.equal(initial.latitude, -23.4538);
    assert.equal(initial.longitude, -46.5333);
  });
});