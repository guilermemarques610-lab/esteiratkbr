import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { analyticsStart, analyticsEnd, inAnalyticsWindow, trafficSource, terminalPaymentStatus, ONLINE_WINDOW_MS, SESSION_IDLE_MS, journeyEventKey } from "./analytics-rules";
describe("regras reais do painel", () => {
  it("reenvios da mesma etapa usam a mesma chave, outras sessões e páginas não", () => {
    assert.equal(journeyEventKey("session1","AddToCart","/produto"),journeyEventKey("session1","AddToCart","/produto"));
    assert.notEqual(journeyEventKey("session1","AddToCart","/produto"),journeyEventKey("session2","AddToCart","/produto"));
    assert.notEqual(journeyEventKey("session1","ViewContent","/produto"),journeyEventKey("session1","ViewContent","/"));
  });
  it("Hoje começa à meia-noite de São Paulo, inclusive perto da virada UTC", () => {
    assert.equal(analyticsStart("hoje", new Date("2026-11-06T02:59:00Z")).toISOString(), "2026-11-05T03:00:00.000Z");
  });
  it("últimas duas horas não significa dois dias", () => {
    assert.equal(analyticsStart("2h", new Date("2026-11-06T14:00:00Z")).toISOString(), "2026-11-06T12:00:00.000Z");
  });
  it("Ontem cobre o dia completo anterior em Brasília às 01h14", () => {
    const now = new Date("2026-11-08T04:14:00Z");
    const since = analyticsStart("ontem", now).toISOString();
    const until = analyticsEnd("ontem", now).toISOString();
    assert.equal(since, "2026-11-07T03:00:00.000Z");
    assert.equal(until, "2026-11-08T03:00:00.000Z");
    assert.equal(inAnalyticsWindow("2026-11-07T02:59:59.999Z", since, until), false);
    assert.equal(inAnalyticsWindow(since, since, until), true);
    assert.equal(inAnalyticsWindow("2026-11-08T02:59:59.999Z", since, until), true);
    assert.equal(inAnalyticsWindow(until, since, until), false);
    assert.equal(inAnalyticsWindow("2026-11-08T04:00:00Z", since, until), false);
  });
  it("Ontem respeita a virada de mês e ano e não a data UTC", () => {
    assert.equal(analyticsStart("ontem", new Date("2027-01-01T04:00:00Z")).toISOString(), "2026-12-31T03:00:00.000Z");
    assert.equal(analyticsEnd("ontem", new Date("2026-11-08T02:59:00Z")).toISOString(), "2026-11-07T03:00:00.000Z");
  });
  it("os demais períodos terminam no instante atual", () => {
    const now = new Date("2026-11-08T04:14:00Z");
    for (const period of ["hoje", "2h", "7d", "30d"] as const) assert.equal(analyticsEnd(period, now).toISOString(), now.toISOString());
  });
  it("7 e 30 dias incluem o dia atual em São Paulo", () => {
    assert.equal(analyticsStart("7d", new Date("2026-11-06T14:00:00Z")).toISOString(), "2026-10-31T03:00:00.000Z");
    assert.equal(analyticsStart("30d", new Date("2026-11-06T14:00:00Z")).toISOString(), "2026-10-08T03:00:00.000Z");
  });
  it("origem direta não herda TikTok pela página e TikTok orgânico não é Ads", () => {
    assert.equal(trafficSource({}), "Link direto");
    assert.equal(trafficSource({ utm_source: "tiktok" }), "TikTok");
    assert.equal(trafficSource({ ttclid: "click" }), "TikTok Ads");
    assert.equal(trafficSource({ utm_source: "instagram" }), "Instagram");
    assert.equal(trafficSource({ referrer: "https://facebook.com/" }), "Facebook");
  });
  it("só estados explícitos do provedor viram estados terminais", () => {
    assert.equal(terminalPaymentStatus("EXPIRED"), "expirado");
    assert.equal(terminalPaymentStatus("FAILED"), "recusado");
    assert.equal(terminalPaymentStatus("CANCELLED"), "cancelado");
    assert.equal(terminalPaymentStatus("unknown"), null);
    assert.equal(terminalPaymentStatus("pending"), null);
  });
  it("online expira em 70 segundos e uma sessão inativa em 30 minutos", () => {
    assert.equal(ONLINE_WINDOW_MS, 70_000);
    assert.equal(SESSION_IDLE_MS, 1_800_000);
  });
});