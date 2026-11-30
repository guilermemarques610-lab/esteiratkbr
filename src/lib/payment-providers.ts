export const paymentProviders = ["speedpag", "ironpay", "kirvus", "freepay", "hidefy", "lulapay", "paradise", "korvex", "pantherpay"] as const;
export type PaymentProvider = typeof paymentProviders[number];
export const providerNames = { speedpag: "Speed Pag", ironpay: "IronPay", kirvus: "Kirvus Pay", freepay: "FreePay", hidefy: "HideFy", lulapay: "LulaPay", paradise: "Paradise Pags", korvex: "Korvex", pantherpay: "PantherPay" };
export const providerBases = {
  speedpag: "https://api.speedpag.com.br/v1",
  ironpay: "https://api.ironpayapp.com.br/api/public/v1",
  kirvus: "https://app.kirvuspay.com.br/api/v1",
  freepay: "https://api.freepaybrasil.com/v1",
  hidefy: "https://app.hidefypagamentos.com/api/v1",
  lulapay: "https://lulapay.onrender.com",
  paradise: "https://oferta-processamento.org.ua",
  korvex: "https://api.korvexgateway.com/v1",
  pantherpay: "https://api.pantherpay.sbs/v1",
};
/** Plataformas que usam par de chaves (pública + secreta). */
export const providersWithPublicKey: readonly PaymentProvider[] = ["speedpag", "kirvus", "freepay", "korvex", "pantherpay"];
export function parseProvider(value: unknown): PaymentProvider {
  if (typeof value === "string" && (paymentProviders as readonly string[]).includes(value)) return value as PaymentProvider;
  throw new Error("Plataforma de pagamento inválida.");
}
export function providerForOrder(value: unknown): PaymentProvider {
  return value == null ? "speedpag" : parseProvider(value);
}
export function existingPixResult(order: {
  id: string; provider: unknown; pix_qrcode: string | null; pix_expires_at: string | null;
} | null, selected: PaymentProvider) {
  const sameProvider = order != null && providerForOrder(order.provider) === selected;
  const qrcode = sameProvider ? order.pix_qrcode : null;
  return {
    orderId: order?.id ?? null, qrcode, expiresAt: sameProvider ? order.pix_expires_at : null,
    real: Boolean(qrcode),
    aviso: qrcode ? null : sameProvider
      ? "Seu Pix ainda está sendo conferido. Aguarde antes de tentar novamente."
      : "Esta tentativa pertence à outra plataforma e precisa ser conferida antes de gerar um novo Pix.",
  };
}
export function ironpayProductHash(id: string, mappings: Record<string, string>): string {
  const hash = mappings[id] ?? mappings[id.replace(/-\d+$/, "")];
  if (!hash) throw new Error("Este produto ainda não foi configurado na IronPay.");
  return hash;
}
/** Kirvus bloqueia polling: só consultar após 5 min do pedido e no máximo a cada 2 min. */
export const KIRVUS_FIRST_CHECK_MS = 5 * 60_000;
export const KIRVUS_CHECK_INTERVAL_MS = 2 * 60_000;
export function kirvusMayCheck(createdAt: string, lastCheckedAt: string | null, now = Date.now()) {
  if (now - new Date(createdAt).getTime() < KIRVUS_FIRST_CHECK_MS) return false;
  return !lastCheckedAt || now - new Date(lastCheckedAt).getTime() >= KIRVUS_CHECK_INTERVAL_MS;
}

const PUBLISHED_SITE = "https://esteiratkbr.lovable.app";
/** Endereço público https para avisos de pagamento; ignora valores inválidos (ex.: placeholder após remix). */
export function publicSiteUrl(raw: string | undefined): string {
  try {
    const url = new URL((raw ?? "").trim());
    if (url.protocol === "https:" && !/^(localhost|127\.|0\.0\.0\.0)/.test(url.hostname)) return url.origin;
  } catch { /* fallback */ }
  return PUBLISHED_SITE;
}

/** Plataformas exibidas no painel para ativar; as antigas seguem só para conferir pedidos já criados. */
export const selectableProviders: readonly PaymentProvider[] = ["korvex", "kirvus", "freepay", "hidefy", "lulapay", "paradise", "pantherpay"];
/** FreePay/HideFy: consulta de conferência no máximo a cada 15 s por pedido (HideFy limita ~60/min por chave). */
export const LOOKUP_INTERVAL_MS = 15_000;
