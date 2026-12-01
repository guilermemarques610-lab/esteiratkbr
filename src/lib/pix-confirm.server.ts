/** Confirmação do provedor: envia confirmação individual gerenciada e compra ao TikTok. */

type AdminClient = Awaited<
  typeof import("@/integrations/supabase/client.server")
>["supabaseAdmin"];
import { claimVerifiedPayment } from "./payment-confirmation.server";

export async function confirmOrderPaid(supabaseAdmin: AdminClient, orderId: string) {
  const verifiedAt = new Date().toISOString();
  // The affected row is the atomic claim, never a preceding read.
  const claimed = await claimVerifiedPayment(supabaseAdmin, orderId, verifiedAt);
  // A provider-verified retry may repair an older paid row without inventing its receipt date.
  if (!claimed) {
    const { error } = await supabaseAdmin.from("pix_orders").update({ payment_verified_at: verifiedAt })
      .eq("id",orderId).eq("status","pago").is("payment_verified_at",null);
    if (error) throw error;
  }
  const digits = Array.from(crypto.getRandomValues(new Uint8Array(9)), n => n % 10).join("");
  await supabaseAdmin.from("pix_orders").update({ tracking_code: `LA${digits}BR` })
    .eq("id", orderId).eq("status", "pago").is("tracking_code", null);

  const { data: order, error: orderError } = await supabaseAdmin
    .from("pix_orders")
    .select("id, amount, items, customer, email, paid_at, created_at, provider, charge_id")
    .eq("id", orderId)
    .maybeSingle();
  if (orderError) throw orderError;
  if (!order) throw new Error("Pedido não encontrado.");

  const { finishNoncriticalTask: finishEmail } = await import("@/lib/background-task.server");
  const { trackerMode, deliverTrackerOrders } = await import("./trackerorders.server");
  // Ambiguous settings must not accidentally send to both tracking platforms.
  let replaceLegacy = true;
  try {
    const mode = await trackerMode(supabaseAdmin);
    replaceLegacy = mode.enabled && mode.replace_legacy;
    if (mode.enabled) await finishEmail(deliverTrackerOrders(supabaseAdmin, orderId));
  } catch { console.warn("TrackerOrders delivery unavailable"); }
  const { sendPaidOrderEmail } = await import("@/lib/order-email.server");
  // Stable event key lets the managed service dedupe polling/webhook races.
  // A failed call can retry on reconciliation without resetting payment state.
  await finishEmail(sendPaidOrderEmail(supabaseAdmin, orderId));
  const { deliverVantra } = await import("./vantra-delivery.server");
  await finishEmail(deliverVantra(supabaseAdmin, process.env['VANTRA_WEBHOOK_URL'], orderId));
  const { notifyExternalSale } = await import("./external-sales.server");
  await finishEmail(notifyExternalSale(claimed, order, process.env["EXTERNAL_SALES_TOKEN"]));

  if (claimed) {
    const [{ notifyPushcut }, { finishNoncriticalTask }] = await Promise.all([
      import("@/lib/pushcut.server"), import("@/lib/background-task.server"),
    ]);
    await finishNoncriticalTask(notifyPushcut("pago", { amount: Number(order.amount) }));
    if (!replaceLegacy) {
      const { sendTrackrOrder } = await import("@/lib/trackr-webhook.server");
      await finishNoncriticalTask(sendTrackrOrder({
      id: order.id,
      amount: Number(order.amount),
      items: order.items,
      customer: order.customer as Record<string, unknown> | null,
      email: order.email ?? null,
      paid_at: order.paid_at,
      created_at: order.created_at,
      }));
    }
  }

  const { data: settings } = await supabaseAdmin
    .from("tracking_settings")
    .select("tiktok_pixel_id, tiktok_access_token, tiktok_events_api_enabled, tiktok_test_event_code")
    .eq("id", "default")
    .maybeSingle();

  let tiktok = { sent: false, detail: "Configurações do pixel não encontradas." };
  if (settings && claimed && !process.env['VANTRA_WEBHOOK_URL']) {
    const { sendPurchaseEvent } = await import("@/lib/tiktok-events.server");
    tiktok = await sendPurchaseEvent(
      {
        id: order.id,
        amount: Number(order.amount),
        items: order.items,
        customer: order.customer as Record<string, unknown> | null,
        email: order.email ?? null,
      },
      settings,
    );
  }

  return { ok: true as const, tiktok };
}
