import { ironpayProductHash } from "./payment-providers";
export type IronpayMappings = { offers: Record<string, string>; products: Record<string, string> };
export type IronpayInput = {
  amount: number; items: { id: string; title: string; price: number; quantity: number }[];
  customer: Record<string, string>; postbackUrl?: string | null;
};
export function ironpayPayload(input: IronpayInput, mappings: IronpayMappings) {
  const first = input.items[0];
  if (!first) throw new Error("Pedido vazio.");
  const c = input.customer;
  const email = c['email'] ?? "";
  const document = (c['documento'] || c['cpf'] || "").replace(/\D/g, "");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !/^\d{11}$|^\d{14}$/.test(document)) {
    throw new Error("Para pagar pela IronPay, preencha e-mail e CPF no endereço de entrega.");
  }
  return {
    amount: Math.round(input.amount * 100),
    offer_hash: ironpayProductHash(first.id, mappings.offers),
    payment_method: "pix", installments: 1, transaction_origin: "api",
    customer: { name: c['nome'], email, phone_number: (c['telefone'] ?? "").replace(/\D/g, ""), document,
      street_name: c['endereco'], number: c['numero'], complement: c['complemento'], neighborhood: c['bairro'],
      city: c['cidade'], state: c['estado'], zip_code: (c['cep'] ?? "").replace(/\D/g, "") },
    cart: input.items.map(item => ({ product_hash: ironpayProductHash(item.id, mappings.products), title: item.title,
      price: Math.round(item.price * 100), quantity: item.quantity, operation_type: 1, tangible: true })),
    tracking: Object.fromEntries(['utm_source','utm_medium','utm_campaign','utm_content','utm_term','src'].map(key => [key,c[key] ?? ""])),
    ...(input.postbackUrl ? { postback_url: input.postbackUrl } : {}),
  };
}
export function ironpayStatus(payload: any) {
  const data = payload?.data ?? payload;
  const status = String(data?.payment_status ?? data?.status ?? "unknown");
  return { status, paid: status === "paid", amount: Number(data?.amount_total ?? data?.amount ?? 0) / 100 };
}