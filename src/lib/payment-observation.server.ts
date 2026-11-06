import { terminalPaymentStatus } from "./analytics-rules";
type AdminClient = Awaited<typeof import("@/integrations/supabase/client.server")>["supabaseAdmin"];
export async function observePayment(client: AdminClient, orderId: string, provider: string, source: string, outcome: string) {
  const { error } = await client.from("payment_observations").upsert({ order_id: orderId, provider, source, outcome, event_key: `${orderId}:${source}:${outcome}` }, { onConflict: "event_key", ignoreDuplicates: true });
  if (error) throw error;
  if (["refunded", "refund", "reembolsado"].includes(outcome.toLowerCase())) {
    const { data: order } = await client.from("pix_orders").select("vantra_enabled,payment_verified_at").eq("id",orderId).maybeSingle();
    if (order?.vantra_enabled && order.payment_verified_at) {
      const { data: paid } = await client.from("vantra_deliveries").select("transaction_id,payload").eq("order_id",orderId).eq("status","paid").maybeSingle();
      if (paid) await client.from("vantra_deliveries").upsert({ order_id:orderId,transaction_id:paid.transaction_id,status:"refunded",payload:{...(paid.payload as Record<string,unknown>),event_id:`${orderId}:refunded`,status:"refunded"} },{onConflict:"order_id,status",ignoreDuplicates:true});
    }
  }
  const status = terminalPaymentStatus(outcome);
  if (!status) {
    const { deliverVantra } = await import("./vantra-delivery.server");
    await deliverVantra(client, process.env['VANTRA_WEBHOOK_URL'], orderId).catch(() => {});
    return;
  }
  const { error: updateError } = await client.from("pix_orders").update({ status }).eq("id", orderId).neq("status", "pago");
  if (updateError) throw updateError;
  const { deliverVantra } = await import("./vantra-delivery.server");
  await deliverVantra(client, process.env['VANTRA_WEBHOOK_URL'], orderId).catch(() => {});
}