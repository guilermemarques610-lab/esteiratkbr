const HIDEFY_EXTERNAL_SALE_URL = "https://stepup1.lovable.app/api/public/external-sale";
const EXTERNAL_SALE_TIMEOUT_MS = 8_000;

export type HidefyExternalSaleOrder = {
  provider: string | null;
  charge_id: string | null;
  email: string | null;
  customer: unknown;
};

function text(value: unknown) {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

export function hidefyExternalSalePayload(order: HidefyExternalSaleOrder) {
  if (order.provider !== "hidefy") return null;
  const customer = order.customer && typeof order.customer === "object" && !Array.isArray(order.customer)
    ? order.customer as Record<string, unknown>
    : {};
  const chargeId = text(order.charge_id);
  const email = text(order.email) ?? text(customer["email"]);
  const name = text(customer["name"]) ?? text(customer["nome"]);
  if (!chargeId || !email || !name) return null;
  return { charge_id: chargeId, email, name };
}

/** Runs only for the atomic paid claim; repeated webhooks and polling do not resend. */
export async function notifyHidefyExternalSale(claimed: boolean, order: HidefyExternalSaleOrder) {
  const payload = claimed ? hidefyExternalSalePayload(order) : null;
  if (!payload) return false;
  const response = await fetch(HIDEFY_EXTERNAL_SALE_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    redirect: "manual",
    signal: AbortSignal.timeout(EXTERNAL_SALE_TIMEOUT_MS),
  });
  await response.body?.cancel();
  if (!response.ok) throw new Error(`External sale notification rejected (${response.status}).`);
  return true;
}
