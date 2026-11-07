import { vantraDeliveryTimeoutMs, vantraRetryMs } from "./vantra-model";
type Client = Awaited<typeof import("@/integrations/supabase/client.server")>["supabaseAdmin"];
/** URL stays inside server handler call sites. No payloads or token-bearing URLs logged. */
export async function deliverVantra(client: Client, url: string | undefined, orderId?: string) {
  if (!url) return;
  const target = new URL(url);
  if (target.protocol !== "https:" || target.hostname !== "vantratrack.com") return;
  const { data: rows, error } = await client.rpc("claim_vantra_deliveries", { ...(orderId ? { _order_id: orderId } : {}) });
  if (error) throw error;
  for (const row of rows ?? []) {
    let delivered = false;
    try {
      // Workers reject redirect:"error" before sending; "manual" keeps redirects unfollowed and 3xx is not ok.
      const response = await fetch(url, { method: "POST", redirect: "manual", headers: { "Content-Type": "application/json" }, body: JSON.stringify(row.payload), signal: AbortSignal.timeout(vantraDeliveryTimeoutMs) });
      delivered = response.ok;
      await response.body?.cancel();
    } catch { /* durable retry; never log response or URL */ }
    const { error: saved } = await client.from("vantra_deliveries").update({ locked_until: null, ...(delivered ? { delivered_at: new Date().toISOString() } : { next_attempt_at: new Date(Date.now() + vantraRetryMs(row.attempts)).toISOString() }) }).eq("id", row.id).eq("attempts", row.attempts);
    if (saved) throw saved;
  }
}