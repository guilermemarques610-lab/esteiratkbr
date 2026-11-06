import { UPSELL_BIKE_ID, UPSELL_OFFER_ID, DOWNSELL_BIKE_ID, DOWNSELL_BOX_ID, DOWNSELL_JBL_ID, DOWNSELL_JBL_FINAL_ID, orderBumps } from "@/data/products";
export function purchaseMetadata(items: readonly { id: string }[]) {
  const id = items[0]?.id ?? "";
  if (id === UPSELL_BIKE_ID) return { role: "upsell", offerIndex: 1 };
  if (id === UPSELL_OFFER_ID) return { role: "upsell", offerIndex: 2 };
  if ([DOWNSELL_BIKE_ID, DOWNSELL_BOX_ID, DOWNSELL_JBL_ID, DOWNSELL_JBL_FINAL_ID].includes(id)) return { role: "downsell", offerIndex: id === DOWNSELL_BIKE_ID ? 1 : id === DOWNSELL_BOX_ID ? 2 : 3 };
  if (items.every(item => orderBumps.some(bump => bump.id === item.id)) && items.length) return { role: "order_bump" };
  if (id.startsWith("ref-20455")) return { role: "front" };
  return { role: "additional" };
}
export function vantraRetryMs(attempt: number) { return Math.min(60 * 60_000, 30_000 * 2 ** Math.min(Math.max(attempt - 1, 0), 7)); }
export function campaignDestination(path: string, search: string) {
  return `${path}${search && !search.startsWith("?") ? "?" : ""}${search}`;
}
export function offerCheckoutDestination(search: string) {
  const params = new URLSearchParams(search);
  params.set("origem", "oferta");
  return campaignDestination("/checkout", `?${params.toString()}`);
}