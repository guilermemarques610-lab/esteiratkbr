import { it } from "node:test";
import assert from "node:assert/strict";
import { emptyEmailCounts, healthVerdict, spamRisk, domainAdvice, summarizeEmailEvents } from "./email-domain-health";

const counts = (patch: Partial<ReturnType<typeof emptyEmailCounts>>) => ({ ...emptyEmailCounts(), ...patch });

it("no sends means no data, never a verdict", () => {
  assert.equal(healthVerdict(emptyEmailCounts()).tone, "sem_dados");
  assert.equal(spamRisk("sem_dados"), "Sem dados");
  assert.equal(domainAdvice("sem_dados").action, "manter");
});

it("one bounce in nine sales stays healthy (small volume uses absolute counts)", () => {
  const v = healthVerdict(counts({ sent: 8, bounced: 1 }));
  assert.equal(v.tone, "ok");
});

it("three bounces in small volume calls for attention, not a domain swap", () => {
  const v = healthVerdict(counts({ sent: 9, bounced: 3 }));
  assert.equal(v.tone, "atencao");
  assert.equal(domainAdvice(v.tone).action, "investigar");
});

it("two spam complaints in small volume is critical", () => {
  const v = healthVerdict(counts({ sent: 9, complained: 2 }));
  assert.equal(v.tone, "critico");
  assert.equal(spamRisk(v.tone), "Alto");
  assert.equal(domainAdvice(v.tone).action, "considerar_troca");
});

it("a single complaint in small volume is attention", () => {
  assert.equal(healthVerdict(counts({ sent: 9, complained: 1 })).tone, "atencao");
});

it("from 50 attempts, 5% bounces is attention and 10% is critical", () => {
  assert.equal(healthVerdict(counts({ sent: 95, bounced: 5 })).tone, "atencao");
  assert.equal(healthVerdict(counts({ sent: 96, bounced: 4 })).tone, "ok");
  assert.equal(healthVerdict(counts({ sent: 90, bounced: 10 })).tone, "critico");
});

it("complaint rates follow the Gmail 0.1% attention and 0.3% critical limits", () => {
  assert.equal(healthVerdict(counts({ sent: 1000, complained: 1 })).tone, "atencao");
  assert.equal(healthVerdict(counts({ sent: 1000, complained: 3 })).tone, "critico");
});

it("summarize splits 7-day and 30-day windows and tracks the last accepted send", () => {
  const now = new Date("2026-11-08T12:00:00Z").getTime();
  const { d7, d30, lastSentAt } = summarizeEmailEvents([
    { timestamp: "2026-11-08T02:00:00Z", event_type: "sent" },
    { timestamp: "2026-11-05T02:00:00Z", event_type: "bounced" },
    { timestamp: "2026-10-30T02:00:00Z", event_type: "sent" },
    { timestamp: "2026-10-15T02:00:00Z", event_type: "complained" },
    { timestamp: "2026-09-01T02:00:00Z", event_type: "sent" },
  ], now);
  assert.equal(d7.sent, 1);
  assert.equal(d7.bounced, 1);
  assert.equal(d7.complained, 0);
  assert.equal(d30.sent, 2);
  assert.equal(d30.bounced, 1);
  assert.equal(d30.complained, 1);
  assert.equal(lastSentAt, "2026-11-08T02:00:00Z");
});
