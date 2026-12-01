import { z } from "zod";
import { paymentAmountMatches } from "./payment-validation";

export type TrackerOrder = {
  id: string; provider: string | null; charge_id: string | null;
  status: string; payment_verified_at: string | null; amount: number;
  customer: unknown; email: string | null; items: unknown;
};
const record = (v: unknown): Record<string, unknown> =>
  v !== null && typeof v === "object" && !Array.isArray(v) ? v as Record<string, unknown> : {};
const field = (r: Record<string, unknown>, ...keys: string[]) => {
  for (const key of keys) if (typeof r[key] === "string" && r[key].trim()) return r[key].trim();
  return "";
};
export function trackerExternalId(order: TrackerOrder) {
  if (!order.provider || !order.charge_id) throw new Error("missing_transaction");
  return `pix-${order.provider}-${order.charge_id}`;
}
export function trackerPaymentAllowed(order: TrackerOrder, charge: { paid: boolean; amount: number }) {
  return order.status === "pago" && Boolean(order.payment_verified_at) && Boolean(order.provider && order.charge_id)
    && charge.paid && paymentAmountMatches(order.amount, charge.amount);
}
const itemSchema = z.object({ name: z.string().min(1).max(1000), qty: z.number().int().positive().max(1000), price: z.number().nonnegative().max(1_000_000) });
const payloadSchema = z.object({
  customer_name: z.string().min(1).max(200), customer_email: z.string().email().max(254),
  customer_phone: z.string().regex(/^\+55\d{10,11}$/), customer_cpf: z.string().regex(/^\d{11,14}$/),
  customer_address: z.string().min(1).max(2000), order_items: z.string().max(100_000),
  total_value: z.number().positive().max(1_000_000), external_order_id: z.string().min(1).max(300),
});
export function trackerPayload(order: TrackerOrder) {
  const c = record(order.customer);
  const address = record(c["address"]);
  const a = Object.keys(address).length ? address : c;
  const phone = field(c, "telefone", "phone").replace(/\D/g, "");
  const national = phone.length >= 12 && phone.startsWith("55") ? phone.slice(2) : phone;
  const street = field(a, "endereco", "logradouro", "street", "streetName");
  const number = field(a, "numero", "number", "streetNumber");
  const city = field(a, "cidade", "city");
  const state = field(a, "estado", "state", "uf");
  const zip = field(a, "cep", "zipCode", "zipcode").replace(/\D/g, "");
  const formatted = [
    [street, number].filter(Boolean).join(", "), field(a, "complemento", "complement"),
    field(a, "bairro", "neighborhood"), [city, state].filter(Boolean).join("/"), zip ? `CEP ${zip}` : "",
  ].filter(Boolean).join(" - ");
  if (!Array.isArray(order.items) || !order.items.length || order.items.length > 40) throw new Error("invalid_items");
  const items = order.items.map(v => {
    const i = record(v);
    return itemSchema.parse({ name: field(i, "title", "name"), qty: i["quantity"] ?? i["qty"], price: i["price"] });
  });
  return payloadSchema.parse({
    customer_name: field(c, "nome", "name"), customer_email: order.email || field(c, "email"),
    customer_phone: `+55${national}`, customer_cpf: field(c, "cpf", "documento", "document").replace(/\D/g, ""),
    customer_address: typeof c["address"] === "string" ? c["address"] : formatted,
    order_items: JSON.stringify(items), total_value: order.amount, external_order_id: trackerExternalId(order),
  });
}
export type TrackerResult = { state: "delivered" | "pending_credits" | "retry" | "failed"; trackingCode: string | null; error: string | null };
export function trackerResponse(status: number, body: unknown): TrackerResult {
  if (status === 429 || status >= 500) return { state: "retry", trackingCode: null, error: `http_${status === 429 ? "429" : "5xx"}` };
  if (status < 200 || status >= 300) return { state: "failed", trackingCode: null, error: "http_rejected" };
  const b = record(body);
  const code = typeof b["tracking_code"] === "string" && /^[a-zA-Z0-9_-]{1,120}$/.test(b["tracking_code"]) ? b["tracking_code"] : null;
  if (b["pending_credits"] === true) return { state: "pending_credits", trackingCode: code, error: "pending_credits" };
  if ((b["success"] === true || b["duplicate"] === true) && code) return { state: "delivered", trackingCode: code, error: null };
  return { state: "retry", trackingCode: null, error: "invalid_response" };
}
export async function postTrackerOrder(order: TrackerOrder, config: { webhookKey: string; anonKey: string }, request: typeof fetch = fetch): Promise<TrackerResult> {
  let payload;
  try { payload = trackerPayload(order); }
  catch { return { state: "failed", trackingCode: null, error: "invalid_checkout_data" }; }
  try {
    const endpoint = new URL("https://api.trackerorders.online/v1/webhook");
    endpoint.searchParams.set("key", config.webhookKey);
    const response = await request(endpoint.toString(), {
      method: "POST", redirect: "manual", signal: AbortSignal.timeout(8000),
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${config.anonKey}` },
      body: JSON.stringify({ ...payload, webhook_key: config.webhookKey }),
    });
    let body: unknown = null;
    try { body = await response.json(); } catch { /* Invalid JSON is not a successful delivery. */ }
    return trackerResponse(response.status, body);
  } catch { return { state: "retry", trackingCode: null, error: "network" }; }
}