import { postTrackerOrder, trackerExternalId, trackerPaymentAllowed, type TrackerOrder } from "./trackerorders";
type Client = Awaited<typeof import("@/integrations/supabase/client.server")>["supabaseAdmin"];

export async function trackerMode(client: Client) {
  const { data, error } = await client.from("tracker_order_settings").select("enabled,replace_legacy").eq("id", "default").single();
  if (error) throw error;
  return data;
}

/** No raw customer/provider responses or credentials are logged or persisted in the outbox. */
export async function deliverTrackerOrders(client: Client, orderId?: string) {
  const webhookKey = process.env["TRACKER_WEBHOOK_KEY"];
  const anonKey = process.env["TRACKER_ANON_KEY"];
  if (!webhookKey || !anonKey) return;
  const { data: deliveries, error } = await client.rpc("claim_tracker_orders", orderId ? { _order_id: orderId } : {});
  if (error) throw error;
  for (const delivery of deliveries ?? []) {
    let result: Awaited<ReturnType<typeof postTrackerOrder>> = { state: "retry", trackingCode: null, error: "verification_unavailable" };
    try {
      const { data: saved, error: readError } = await client.from("pix_orders")
        .select("id,provider,charge_id,status,payment_verified_at,amount,customer,email,items").eq("id", delivery.order_id).single();
      if (readError) throw readError;
      const order: TrackerOrder = { ...saved, amount: Number(saved.amount) };
      if (order.status !== "pago" || !order.payment_verified_at || !order.provider || !order.charge_id || trackerExternalId(order) !== delivery.external_order_id) {
        result = { state: "failed", trackingCode: null, error: "payment_not_verified" };
      } else {
        const { getPaymentGateway } = await import("./payment-gateway.server");
        const gateway = await getPaymentGateway(client, order.provider);
        const charge = gateway?.provider === order.provider ? await gateway.find(order.charge_id) : null;
        if (charge && trackerPaymentAllowed(order, charge)) result = await postTrackerOrder(order, { webhookKey, anonKey });
        else if (charge) result = { state: "failed", trackingCode: null, error: "payment_not_verified" };
      }
    } catch { /* Retry verification/network failures without leaking upstream data. */ }
    const { error: updateError } = await client.from("tracker_order_deliveries").update({
      state: result.state, tracking_code: result.trackingCode, last_error: result.error, locked_until: null,
      next_attempt_at: new Date(Date.now() + Math.min(24, 2 ** Math.min(delivery.attempts - 1, 5)) * 3_600_000).toISOString(),
      ...(result.state === "delivered" ? { delivered_at: new Date().toISOString() } : {}),
    }).eq("order_id", delivery.order_id).eq("attempts", delivery.attempts);
    if (updateError) throw updateError;
  }
}