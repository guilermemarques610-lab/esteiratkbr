import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { trackingSimulation, SIMULATION_DAY_MS, simulationDate, visibleTrackingStages } from "./tracking-simulation";

const paidAt = "2026-11-06T04:00:00Z"; // 01:00 de 6/nov em Brasília
const start = Date.parse(paidAt);
const events = trackingSimulation(paidAt, "Recife", Date.parse("2026-11-21T15:00:00Z"));
const hourInBrasilia = (timestamp: string) => new Date(timestamp).toLocaleTimeString("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit" });

describe("identified daily tracking simulation", () => {
  it("starts only at approved payment time", () => {
    assert.equal(trackingSimulation(paidAt, "Recife", start - 1).length, 0);
    assert.equal(trackingSimulation(paidAt, "Recife", start).filter(e => e.reached).length, 1);
  });
  it("keeps day 1 at the real purchase time and puts day 2 in the morning", () => {
    assert.equal(events[0]?.occurred_at, "2026-11-06T04:00:00.000Z");
    assert.equal(events[1]?.occurred_at, "2026-11-07T12:07:00.000Z");
    assert.equal(hourInBrasilia(events[1]?.occurred_at ?? ""), "09:07");
  });
  it("puts every stage after day 1 in a morning hour after 8h", () => {
    const hours = events.slice(1).map(e => Number(hourInBrasilia(e.occurred_at).slice(0, 2)));
    assert.equal(hours.length, 15);
    assert.ok(hours.every(hour => hour >= 8 && hour < 12), `fora da manhã: ${hours.join(",")}`);
  });
  it("interleaves the morning hours instead of repeating one clock", () => {
    const times = new Set(events.slice(1).map(e => hourInBrasilia(e.occurred_at)));
    assert.equal(times.size, 15);
  });
  it("advances one stage at each morning slot, not at midnight", () => {
    assert.equal(SIMULATION_DAY_MS, 86400000);
    const second = Date.parse("2026-11-07T12:07:00.000Z");
    const third = Date.parse("2026-11-08T13:41:00.000Z");
    assert.equal(trackingSimulation(paidAt, "Recife", second - 1).filter(e => e.reached).length, 1);
    assert.equal(trackingSimulation(paidAt, "Recife", second).filter(e => e.reached).length, 2);
    assert.equal(trackingSimulation(paidAt, "Recife", third).filter(e => e.reached).length, 3);
  });
  it("uses only the supplied buyer city", () => {
    assert.ok(trackingSimulation(paidAt, "Recife", start).every(e => e.city === "Recife"));
    assert.ok(trackingSimulation(paidAt, null, start).every(e => e.city === null));
  });
  it("stops after the final demonstration stage", () => {
    const last = Date.parse("2026-11-21T14:38:00.000Z");
    assert.equal(trackingSimulation(paidAt, "Recife", last - 1).filter(e => e.reached).length, 15);
    assert.equal(trackingSimulation(paidAt, "Recife", last).filter(e => e.reached).length, 16);
    assert.equal(trackingSimulation(paidAt, "Recife", last + 30 * 86400000).filter(e => e.reached).length, 16);
  });
  it("fills half a segment halfway between two morning slots", () => {
    const from = Date.parse(events[0]?.occurred_at ?? "");
    const gap = Date.parse(events[1]?.occurred_at ?? "") - from;
    assert.equal(trackingSimulation(paidAt, null, from + gap / 2)[0]?.segmentProgress, 0.5);
    assert.equal(trackingSimulation(paidAt, null, from + gap)[0]?.segmentProgress, 1);
    assert.equal(trackingSimulation(paidAt, null, from + gap)[1]?.reached, true);
  });
  it("uses original purchase timestamp in Brasília", () => {
    const purchase = "2026-11-03T06:20:00Z";
    assert.match(simulationDate(purchase), /03 de nov/);
    assert.equal(hourInBrasilia(trackingSimulation(purchase, null, Date.parse(purchase))[0]?.occurred_at ?? ""), "03:20");
  });
  it("reopening at the same time does not reset progress", () => {
    const now = Date.parse("2026-11-09T00:00:00Z");
    assert.deepEqual(trackingSimulation(paidAt, "Recife", now), trackingSimulation(paidAt, "Recife", now));
  });

  it("dia 8 avisa reenvio e dia 16 entrega ao vizinho", () => {
    const e = trackingSimulation("2026-01-01T12:00:00.000Z", null, Date.parse("2026-02-01T00:00:00.000Z"));
    assert.equal(e[6]?.description.startsWith("Tentativa de entrega"), true);
    assert.equal(
      e[7]?.description,
      "Houve um problema com a carga. Sua mercadoria foi danificada. Já entramos em contato com a loja e seu produto será reenviado.",
    );
    assert.equal(e[14]?.description.startsWith("Tentativa de entrega"), true);
    assert.equal(e[15]?.description.includes("Emerson de Souza Lima"), true);
  });

  it("mostra somente a etapa atual, sem histórico ou dias futuros", () => {
    const reached = trackingSimulation(paidAt, "Recife", Date.parse("2026-11-13T13:16:00.000Z"));
    const visible = visibleTrackingStages(reached);
    assert.equal(reached.filter(event => event.reached).length, 8);
    assert.equal(visible.length, 1);
    assert.equal(visible[0]?.description, "Houve um problema com a carga. Sua mercadoria foi danificada. Já entramos em contato com a loja e seu produto será reenviado.");
  });
});
