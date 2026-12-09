/**
 * Kits com cor por unidade (ex.: 2 projetores, cada um com a sua cor).
 * A escolha por unidade é resolvida para a variação plana do catálogo que tem a mesma
 * composição de cores, então carrinho, checkout e validação continuam usando o mesmo id.
 */
export interface UnitVariation { group?: string; units?: string[]; image?: string }

const key = (units: readonly string[]) => [...units].sort().join("\u0000");

/** Cores que podem ser escolhidas para cada unidade, na ordem do catálogo. */
export function unitChoices(variations: readonly UnitVariation[]): { name: string; image?: string }[] {
  const names = [...new Set(variations.flatMap((v) => v.units ?? []))];
  return names.map((name) => {
    const image = variations.find((v) => v.units?.length === 1 && v.units[0] === name)?.image;
    return image ? { name, image } : { name };
  });
}

/** Seletores vazios para o kit: um por unidade, nunca herdando escolhas de outro kit. */
export function emptyUnitPicks(variation: UnitVariation | undefined): (string | null)[] {
  return Array.from({ length: variation?.units?.length ?? 0 }, () => null);
}

/** Índice da variação do kit com exatamente as cores escolhidas; -1 enquanto faltar alguma. */
export function resolveUnitVariation(variations: readonly UnitVariation[], group: string | undefined, picks: readonly (string | null)[]): number {
  if (!picks.length || picks.some((pick) => !pick)) return -1;
  const wanted = key(picks as string[]);
  return variations.findIndex((v) => v.group === group && v.units?.length === picks.length && key(v.units) === wanted);
}
