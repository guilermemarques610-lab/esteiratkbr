import { describe, expect, it } from "vitest";
import { checkoutOutcomes, entryCounts, entryLabel, scrollBands, type PanelVisitor } from "./admin-journey-panels";

const v = (key: string, extra: Partial<PanelVisitor> = {}): PanelVisitor => ({
  key, stage_rank: 1, max_scroll: 0, seconds: 0, entry_path: "/", ...extra,
});

describe("quadros da jornada dos visitantes", () => {
  it("junta / e o link antigo /verificar como entrada pela pré-sell", () => {
    expect(entryLabel("/")).toBe("Pré-sell (cupom)");
    expect(entryLabel("/verificar")).toBe("Pré-sell (cupom)");
    expect(entryCounts([v("a"), v("b", { entry_path: "/verificar" }), v("c", { entry_path: "/produto" })]))
      .toEqual([["Pré-sell (cupom)", 2], ["Página do produto (sem pré-sell)", 1]]);
  });

  it("rolagem conta só quem chegou à página do produto", () => {
    const { base, bands } = scrollBands(
      [v("presell-only"), v("p1", { max_scroll: 90 }), v("p2", { max_scroll: 10 })],
      new Set(["p1", "p2"]),
    );
    expect(base).toBe(2);
    expect(bands.map((b) => b.value)).toEqual([1, 0, 0, 1]);
  });

  it("checkout separa Pix gerado, pagamento sem Pix e desistência no formulário", () => {
    const visitors = [v("gerou", { stage_rank: 4 }), v("falhou", { stage_rank: 4 }), v("desistiu", { stage_rank: 3 }), v("fora")];
    const r = checkoutOutcomes(visitors, new Set(["desistiu"]), new Set(["gerou", "falhou"]), new Set(["gerou"]));
    expect(r.reached.map((x) => x.key)).toEqual(["gerou", "falhou", "desistiu"]);
    expect(r.generated.map((x) => x.key)).toEqual(["gerou"]);
    expect(r.failed.map((x) => x.key)).toEqual(["falhou"]);
    expect(r.quit.map((x) => x.key)).toEqual(["desistiu"]);
  });
});
