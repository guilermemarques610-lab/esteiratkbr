import { test } from "node:test";
import assert from "node:assert/strict";
import { checkoutOutcomes, entryCounts, entryLabel, scrollBands, type PanelVisitor } from "./admin-journey-panels";

const v = (key: string, extra: Partial<PanelVisitor> = {}): PanelVisitor => ({
  key, stage_rank: 1, max_scroll: 0, seconds: 0, entry_path: "/", ...extra,
});

test("junta / e o link antigo /verificar como entrada pela pré-sell", () => {
  assert.equal(entryLabel("/"), "Pré-sell");
  assert.equal(entryLabel("/verificar"), "Pré-sell");
  assert.deepEqual(
    entryCounts([v("a"), v("b", { entry_path: "/verificar" }), v("c", { entry_path: "/produto" })]),
    [["Pré-sell", 2], ["Página do produto (sem pré-sell)", 1]],
  );
});

test("cada pré-sell alternativa tem o próprio nome na entrada", () => {
  assert.equal(entryLabel("/verificacao01"), "Pré-sell (cupom)");
  assert.equal(entryLabel("/verificacao02"), "Pré-sell (cupom digitado)");
  assert.equal(entryLabel("/verificacao03"), "Pré-sell (estoque)");
});

test("rolagem conta só quem chegou à página do produto", () => {
  const { base, bands } = scrollBands(
    [v("presell-only"), v("p1", { max_scroll: 90 }), v("p2", { max_scroll: 10 })],
    new Set(["p1", "p2"]),
  );
  assert.equal(base, 2);
  assert.deepEqual(bands.map((b) => b.value), [1, 0, 0, 1]);
});

test("checkout separa Pix gerado, pagamento sem Pix e desistência no formulário", () => {
  const visitors = [v("gerou", { stage_rank: 4 }), v("falhou", { stage_rank: 4 }), v("desistiu", { stage_rank: 3 }), v("fora")];
  const r = checkoutOutcomes(visitors, new Set(["desistiu"]), new Set(["gerou", "falhou"]), new Set(["gerou"]));
  assert.deepEqual(r.reached.map((x) => x.key), ["gerou", "falhou", "desistiu"]);
  assert.deepEqual(r.generated.map((x) => x.key), ["gerou"]);
  assert.deepEqual(r.failed.map((x) => x.key), ["falhou"]);
  assert.deepEqual(r.quit.map((x) => x.key), ["desistiu"]);
});
