/** Confirmação de pagamento: agenda os e-mails e envia a compra ao TikTok. */

type AdminClient = Awaited<
  typeof import("@/integrations/supabase/client.server")
>["supabaseAdmin"];

export async function confirmOrderPaid(supabaseAdmin: AdminClient, orderId: string) {
  const { data: before } = await supabaseAdmin
    .from("pix_orders")
    .select("status")
    .eq("id", orderId)
    .maybeSingle();
  const wasPaid = before?.status === "pago";

  const { error: paidError } = await supabaseAdmin.rpc("mark_pix_paid", {
    _order_id: orderId,
  });
  if (paidError) throw paidError;
  const { error: verifiedError } = await supabaseAdmin.from("pix_orders")
    .update({ payment_verified_at: new Date().toISOString() })
    .eq("id", orderId).eq("status", "pago").is("payment_verified_at", null);
  if (verifiedError) throw verifiedError;
  const digits = Array.from(crypto.getRandomValues(new Uint8Array(9)), n => n % 10).join("");
  await supabaseAdmin.from("pix_orders").update({ tracking_code: `LA${digits}BR` })
    .eq("id", orderId).eq("status", "pago").is("tracking_code", null);

  const { data: order, error: orderError } = await supabaseAdmin
    .from("pix_orders")
    .select("id, amount, items, customer, email, paid_at, created_at")
    .eq("id", orderId)
    .maybeSingle();
  if (orderError) throw orderError;
  if (!order) throw new Error("Pedido não encontrado.");

  if (!wasPaid) {
    const [{ notifyPushcut }, { finishNoncriticalTask }] = await Promise.all([
      import("@/lib/pushcut.server"), import("@/lib/background-task.server"),
    ]);
    await finishNoncriticalTask(notifyPushcut("pago", { amount: Number(order.amount) }));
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

  const { data: settings } = await supabaseAdmin
    .from("tracking_settings")
    .select("tiktok_pixel_id, tiktok_access_token, tiktok_events_api_enabled, tiktok_test_event_code")
    .eq("id", "default")
    .maybeSingle();

  let tiktok = { sent: false, detail: "Configurações do pixel não encontradas." };
  if (settings) {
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
