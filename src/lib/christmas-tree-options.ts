const branchesByHeight: Record<string, number> = { "1,80 m": 800, "2,10 m": 1100, "2,40 m": 1500 };

/** Add branch counts only to this product's option labels; keep SKU names stable. */
export function christmasTreeOptionLabel(productId: string, name: string) {
  const branches = branchesByHeight[name];
  if (!/^(draft-)?ref-20457$/.test(productId) || !branches) return name;
  return `${name} - ${branches.toLocaleString("pt-BR")} galhos`;
}