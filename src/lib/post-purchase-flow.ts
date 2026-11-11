import {
  DOWNSELL_BIKE_ID,
  DOWNSELL_BOX_ID,
  DOWNSELL_JBL_FINAL_ID,
  DOWNSELL_JBL_ID,
  UPSELL_BIKE_ID,
  UPSELL_OFFER_ID,
} from "@/data/products";

export type PostPurchaseDestination = "/upsell" | "/upsell2" | "/obrigado";

/** Próxima página após um Pix aprovado; null mantém o rastreio das compras fora do funil. */
export function getPostPurchaseDestination(items: readonly { id: string }[]): PostPurchaseDestination | null {
  const ids = new Set(items.map(item => item.id));
  if (ids.has(UPSELL_BIKE_ID) || ids.has(DOWNSELL_BIKE_ID)) return "/upsell2";
  if (ids.has(UPSELL_OFFER_ID) || ids.has(DOWNSELL_BOX_ID) || ids.has(DOWNSELL_JBL_ID) || ids.has(DOWNSELL_JBL_FINAL_ID)) return "/obrigado";
  if (items.some(item => item.id.startsWith("ref-20455")) && !items.some(item => item.id.startsWith("upsell-") || item.id.startsWith("downsell-"))) return "/obrigado";
  return null;
}
