import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { needsNewVisit, visitDay } from "./visit-session";

describe("visitas por dia da loja", () => {
  it("mantém a identidade entre verificação e loja no mesmo dia", () => {
    assert.equal(needsNewVisit("visitor", "2026-10-18", new Date("2026-10-19T02:59:59Z")), false);
  });
  it("conta novamente quem retorna no dia seguinte em São Paulo", () => {
    assert.equal(visitDay(new Date("2026-10-19T03:00:00Z")), "2026-10-19");
    assert.equal(needsNewVisit("visitor", "2026-10-18", new Date("2026-10-19T03:00:00Z")), true);
  });
  it("substitui a identidade antiga sem data", () => {
    assert.equal(needsNewVisit("legacy", null, new Date("2026-10-19T14:00:00Z")), true);
  });
});