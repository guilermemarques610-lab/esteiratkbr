export const PRESELL_COUPON = "75OFF";

/** Libera a oferta quando o cupom digitado começa com "75" (igual à pré-sell de origem). */
export function isValidPresellCoupon(value: string): boolean {
  return value.trim().startsWith("75");
}
