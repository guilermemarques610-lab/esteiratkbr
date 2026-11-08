import { visitDay } from "./visit-session";

export type AnalyticsPeriod = "hoje" | "2h" | "ontem" | "7d" | "30d";
export const ONLINE_WINDOW_MS = 70_000;
export const SESSION_IDLE_MS = 30 * 60_000;
export function journeyEventKey(sessionId: string, name: string, path: string) {
  return `visit:${sessionId}:${name}:${path}`;
}
export function analyticsStart(period: AnalyticsPeriod, now = new Date()): Date {
  if (period === "2h") return new Date(now.getTime() - 2 * 60 * 60_000);
  const midnight = new Date(`${visitDay(now)}T00:00:00-03:00`);
  return new Date(midnight.getTime() - (period === "ontem" ? 1 : period === "7d" ? 6 : period === "30d" ? 29 : 0) * 86400_000);
}
/** Calendar periods include the start and exclude the next day's midnight. */
export function analyticsEnd(period: AnalyticsPeriod, now = new Date()): Date {
  return period === "ontem" ? analyticsStart("hoje", now) : now;
}
export function inAnalyticsWindow(value: string, since: string, until: string): boolean {
  const timestamp = Date.parse(value);
  return timestamp >= Date.parse(since) && timestamp < Date.parse(until);
}
export function trafficSource(v: { utm_source?: string | null; referrer?: string | null; ttclid?: string | null; attribution?: Record<string, string> }): string {
  const s = (v.utm_source ?? "").toLowerCase();
  const ref = (v.referrer ?? "").toLowerCase();
  const paid = /^(cpc|ppc|paid|paid_social|ads)$/.test(v.attribution?.["utm_medium"] ?? "");
  if (v.ttclid || (s === "tiktok" && paid)) return "TikTok Ads";
  if (s === "tiktok" || ref.includes("tiktok.com")) return "TikTok";
  if (/^(ig|instagram)$/.test(s) || ref.includes("instagram.com")) return "Instagram";
  if (/^(fb|facebook|meta)$/.test(s) || ref.includes("facebook.com")) return "Facebook";
  if (s) return s;
  if (ref) { try { return new URL(ref).hostname.replace(/^www\./, ""); } catch { return "Outros"; } }
  return "Link direto";
}
export function terminalPaymentStatus(status: string): "expirado" | "recusado" | "cancelado" | null {
  const normalized = status.toLowerCase();
  if (["expired", "expirado", "expiration"].includes(normalized)) return "expirado";
  if (["failed", "rejected", "refused", "declined", "recusado"].includes(normalized)) return "recusado";
  if (["cancelled", "canceled", "cancelado"].includes(normalized)) return "cancelado";
  return null;
}
export const JOURNEY_LABELS: Record<string, string> = {
  OfferView: "Entrou na oferta", ViewContent: "Visualizou o produto", ClickButton: "Clicou para comprar",
  AddToCart: "Adicionou ao carrinho", InitiateCheckout: "Foi para o checkout",
  "Etapa:checkout_aberto": "Abriu o checkout", FormStarted: "Começou a preencher os dados",
  CheckoutContinue: "Clicou em continuar", AddPaymentInfo: "Acessou o pagamento",
  PixRequested: "Solicitou Pix", PlaceAnOrder: "Pix efetivamente gerado", CompletePayment: "Pagamento confirmado",
  PaymentRejected: "Pagamento recusado", PaymentExpired: "Pagamento expirado", PaymentCancelled: "Pagamento cancelado",
  VerificationView: "Abriu a verificação", VerificationContinue: "Concluiu a verificação",
  VerificationStarted: "Começou a verificação", VerificationCompleted: "Concluiu a verificação", VerificationCouponError: "Errou o cupom",
};