export const paymentProviders = ["speedpag", "ironpay"] as const;
export type PaymentProvider = typeof paymentProviders[number];
export const providerNames = { speedpag: "Speed Pag", ironpay: "IronPay" };
export const providerBases = {
  speedpag: "https://api.speedpag.com.br/v1",
  ironpay: "https://api.ironpayapp.com.br/api/public/v1",
};
export function parseProvider(value: unknown): PaymentProvider {
  if (value === "speedpag" || value === "ironpay") return value;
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