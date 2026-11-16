import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { trackingSimulation, SIMULATION_DAY_MS, simulationDate, visibleTrackingStages } from "./tracking-simulation";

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
    assert.equal(trackingSimulation(paidAt, "Recife", start + 6 * 86400000 - 1).filter(e => e.reached).length, 6);
    assert.equal(trackingSimulation(paidAt, "Recife", start + 6 * 86400000).filter(e => e.reached).length, 7);
    assert.equal(trackingSimulation(paidAt, "Recife", start + 30 * 86400000).filter(e => e.reached).length, 16);
  });
  it("fills half a segment after twelve hours and reaches its next check at 24h", () => {
    assert.equal(trackingSimulation(paidAt, null, start + 12 * 3600000)[0]?.segmentProgress, 0.5);
    assert.equal(trackingSimulation(paidAt, null, start + 86400000)[0]?.segmentProgress, 1);
    assert.equal(trackingSimulation(paidAt, null, start + 86400000)[1]?.reached, true);
  });
  it("uses original purchase timestamp in Brasília and preserves exact daily timestamps", () => {
    const purchase = "2026-11-03T06:20:00Z";
    const events = trackingSimulation(purchase, null, Date.parse(purchase) + 86400000);
    assert.match(simulationDate(purchase), /03 de nov/);
    assert.equal(new Date(events[0]?.occurred_at ?? "").toLocaleTimeString("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit" }), "03:20");
    assert.equal(events[1]?.occurred_at, "2026-11-04T06:20:00.000Z");
  });
  it("reopening at the same time does not reset progress", () => {
    const now = start + 3.5 * 86400000;
    assert.deepEqual(trackingSimulation(paidAt, "Recife", now), trackingSimulation(paidAt, "Recife", now));
    assert.equal(trackingSimulation(paidAt, "Recife", now)[3]?.segmentProgress, 0.5);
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
    const events = trackingSimulation(paidAt, "Recife", start + 7 * SIMULATION_DAY_MS);
    const visible = visibleTrackingStages(events);
    assert.equal(events.filter(event => event.reached).length, 8);
    assert.equal(visible.length, 1);
    assert.equal(visible[0]?.description, "Houve um problema com a carga. Sua mercadoria foi danificada. Já entramos em contato com a loja e seu produto será reenviado.");
  });
});
