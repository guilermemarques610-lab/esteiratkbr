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
export function ironpayProductHash(id: string, mappings: Record<string, string>): string {
  const hash = mappings[id] ?? mappings[id.replace(/-\d+$/, "")];
  if (!hash) throw new Error("Este produto ainda não foi configurado na IronPay.");
  return hash;
}