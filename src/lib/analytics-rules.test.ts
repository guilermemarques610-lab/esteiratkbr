import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { analyticsStart, trafficSource, terminalPaymentStatus, ONLINE_WINDOW_MS, SESSION_IDLE_MS, journeyEventKey } from "./analytics-rules";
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