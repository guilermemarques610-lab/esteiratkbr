export const MAX_ITEM_QUANTITY = 99;

export function normalizeQuantity(value: number): number {
  return Math.max(1, Math.min(MAX_ITEM_QUANTITY, Number.isFinite(value) ? Math.round(value) : 1));
}