/**
 * Regras dos quadros da "Jornada dos visitantes" no painel.
 * Tudo conta pessoas (visitante do dia), nunca abas/sessões, para bater com o topo do painel.
 */

export type PanelVisitor = {
  key: string;
  stage_rank: number;
  max_scroll: number;
  seconds: number;
  entry_path: string | null;
};

/** Nome amigável do primeiro endereço aberto. */
export function entryLabel(path: string | null | undefined): string {
  const p = (path ?? "").trim() || "/";
  // "/" já abrigou mais de uma pré-sell, então o rótulo dessa entrada é genérico.
  if (p === "/" || p === "/verificar") return "Pré-sell";
  if (p === "/verificacao01") return "Pré-sell (cupom)";
  if (p === "/verificacao02") return "Pré-sell (cupom digitado)";
  if (p === "/verificacao03") return "Pré-sell (estoque)";
  if (p.startsWith("/produto")) return "Página do produto (sem pré-sell)";
  if (p.startsWith("/loja")) return "Loja";
  if (p.startsWith("/checkout")) return "Checkout";
  return p;
}

export function entryCounts(visitors: PanelVisitor[]): [string, number][] {
  const map = new Map<string, number>();
  for (const v of visitors) {
    const label = entryLabel(v.entry_path);
    map.set(label, (map.get(label) ?? 0) + 1);
  }
  return [...map.entries()].sort((a, b) => b[1] - a[1]);
}

/**
 * Rolagem só faz sentido na página do produto: a pré-sell cabe inteira na tela
 * e não mede rolagem. A base é quem chegou à oferta/produto.
 */
export function scrollBands(visitors: PanelVisitor[], sawOffer: Set<string>) {
  const base = visitors.filter((v) => sawOffer.has(v.key));
  const bands = [
    { label: "Só o topo (até 25%)", value: base.filter((v) => v.max_scroll < 25).length },
    { label: "Metade da página (25-50%)", value: base.filter((v) => v.max_scroll >= 25 && v.max_scroll < 50).length },
    { label: "Boa parte (50-75%)", value: base.filter((v) => v.max_scroll >= 50 && v.max_scroll < 75).length },
    { label: "Até o fim (75-100%)", value: base.filter((v) => v.max_scroll >= 75).length },
  ];
  return { base: base.length, bands };
}

/** Quem chegou ao checkout e como terminou: Pix real gerado, clicou em pagar sem Pix, ou parou no formulário. */
export function checkoutOutcomes(
  visitors: PanelVisitor[],
  opened: Set<string>,
  clickedPay: Set<string>,
  generatedPix: Set<string>,
) {
  const reached = visitors.filter((v) => v.stage_rank >= 3 || opened.has(v.key) || generatedPix.has(v.key));
  const generated = reached.filter((v) => generatedPix.has(v.key));
  const failed = reached.filter((v) => clickedPay.has(v.key) && !generatedPix.has(v.key));
  const quit = reached.filter((v) => !clickedPay.has(v.key) && !generatedPix.has(v.key));
  return { reached, generated, failed, quit };
}
