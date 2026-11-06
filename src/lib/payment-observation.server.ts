import { terminalPaymentStatus } from "./analytics-rules";
type AdminClient = Awaited<typeof import("@/integrations/supabase/client.server")>["supabaseAdmin"];
export async function observePayment(client: AdminClient, orderId: string, provider: string, source: string, outcome: string) {
  const { error } = await client.from("payment_observations").upsert({ order_id: orderId, provider, source, outcome, event_key: `${orderId}:${source}:${outcome}` }, { onConflict: "event_key", ignoreDuplicates: true });
  if (error) throw error;
  const status = terminalPaymentStatus(outcome);
  if (!status) return;
  const { error: updateError } = await client.from("pix_orders").update({ status }).eq("id", orderId).neq("status", "pago");
  if (updateError) throw updateError;
}