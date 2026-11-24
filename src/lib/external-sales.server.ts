const EXTERNAL_SALE_URL = "https://walkon1.lovable.app/api/public/external-sale";
const EXTERNAL_SALE_TIMEOUT_MS = 8_000;
export const EXTERNAL_SALE_BACKFILL_PAUSE_MS = 150;

export type ExternalSaleOrder = {
  charge_id: string | null;
  email: string | null;
  customer: unknown;
};

export type ExternalSalePayload = {
  charge_id: string;
  email: string;
  name: string;
};

function text(value: unknown) {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

export function externalSalePayload(order: ExternalSaleOrder): ExternalSalePayload | null {
  const customer = order.customer && typeof order.customer === "object" && !Array.isArray(order.customer)
    ? order.customer as Record<string, unknown>
    : {};
  const chargeId = text(order.charge_id);
  const email = text(order.email) ?? text(customer["email"]);
  const name = text(customer["name"]) ?? text(customer["nome"]);
  if (!chargeId || !email || !name) return null;
  return { charge_id: chargeId, email, name };
}

export async function sendExternalSale(payload: ExternalSalePayload, token: string) {
  if (!token) throw new Error("EXTERNAL_SALES_TOKEN não configurado.");
  const response = await fetch(EXTERNAL_SALE_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-sales-token": token },
    body: JSON.stringify(payload),
    redirect: "manual",
    signal: AbortSignal.timeout(EXTERNAL_SALE_TIMEOUT_MS),
  });
  await response.body?.cancel();
  if (!response.ok) throw new Error(`External sale notification rejected (${response.status}).`);
}

/** Runs only for the atomic paid claim; repeated webhooks and polling do not resend. */
export async function notifyExternalSale(claimed: boolean, order: ExternalSaleOrder, token: string | undefined) {
  const payload = claimed ? externalSalePayload(order) : null;
  if (!payload) return false;
  await sendExternalSale(payload, token ?? "");
  return true;
}

/** Sends each historical order sequentially; one failed delivery does not stop the remaining orders. */
export async function sendExternalSalesBackfill(
  orders: ExternalSaleOrder[],
  token: string,
  pause: () => Promise<void> = () => new Promise(resolve => setTimeout(resolve, EXTERNAL_SALE_BACKFILL_PAUSE_MS)),
) {
  let sent = 0;
  let failed = 0;
  const failureStatuses: Record<string, number> = {};
  for (const [index, order] of orders.entries()) {
    const payload = externalSalePayload(order);
    try {
      if (!payload) throw new Error("Incomplete external sale payload.");
      await sendExternalSale(payload, token);
      sent += 1;
    } catch (error) {
      failed += 1;
      const status = error instanceof Error ? /rejected \((\d+)\)/.exec(error.message)?.[1] : undefined;
      const key = status ? `http_${status}` : payload ? "network" : "invalid_payload";
      failureStatuses[key] = (failureStatuses[key] ?? 0) + 1;
    }
    if (index < orders.length - 1) await pause();
  }
  return { sent, failed, failureStatuses };
}
