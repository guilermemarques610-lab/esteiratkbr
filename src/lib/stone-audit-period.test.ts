import { it } from "node:test";
import assert from "node:assert/strict";
import { stoneAuditBounds, stoneAuditPeriodSchema } from "./stone-audit-period";
import { inAnalyticsWindow } from "./analytics-rules";

const now = new Date("2026-11-25T11:00:00Z");
it("Hoje usa a meia-noite de Brasília até o momento atual", () => {
  assert.deepEqual(stoneAuditBounds({ period: "hoje" }, now), { since: "2026-11-25T03:00:00.000Z", until: "2026-11-25T11:00:00.000Z" });
});
it("Ontem inclui as últimas três horas UTC e exclui o dia seguinte", () => {
  const bounds = stoneAuditBounds({ period: "ontem" }, now);
  assert.deepEqual(bounds, { since: "2026-11-24T03:00:00.000Z", until: "2026-11-25T03:00:00.000Z" });
  assert.equal(inAnalyticsWindow("2026-11-25T02:59:59Z", bounds.since, bounds.until), true);
  assert.equal(inAnalyticsWindow(bounds.until, bounds.since, bounds.until), false);
});
it("7 dias inclui hoje e os seis dias anteriores", () => {
  assert.deepEqual(stoneAuditBounds({ period: "7d" }, now), { since: "2026-11-19T03:00:00.000Z", until: now.toISOString() });
});
it("30 dias inclui hoje e os 29 dias anteriores", () => {
  assert.deepEqual(stoneAuditBounds({ period: "30d" }, now), { since: "2026-10-27T03:00:00.000Z", until: now.toISOString() });
});
it("Personalizado inclui integralmente o último dia escolhido", () => {
  assert.deepEqual(stoneAuditBounds({ period: "custom", start: "2026-11-19", end: "2026-11-24" }, now), { since: "2026-11-19T03:00:00.000Z", until: "2026-11-25T03:00:00.000Z" });
  assert.deepEqual(stoneAuditBounds({ period: "custom", start: "2026-11-24", end: "2026-11-24" }), { since: "2026-11-24T03:00:00.000Z", until: "2026-11-25T03:00:00.000Z" });
});
it("rejeita datas inexistentes e intervalos invertidos", () => {
  assert.equal(stoneAuditPeriodSchema.safeParse({ period: "custom", start: "2026-02-30", end: "2026-03-01" }).success, false);
  assert.equal(stoneAuditPeriodSchema.safeParse({ period: "custom", start: "2026-11-25", end: "2026-11-24" }).success, false);
});