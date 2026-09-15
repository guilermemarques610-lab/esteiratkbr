import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

async function assertAdmin(context: { supabase: any; userId: string }) {
  const { data, error } = await context.supabase.rpc("has_role", {
    _user_id: context.userId,
    _role: "admin",
  });
  if (error) throw error;
  if (data !== true) throw new Error("Acesso restrito ao administrador.");
}

/** Marca o pedido como pago: agenda os e-mails e envia a compra ao TikTok. */
export const markOrderPaid = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { orderId: string }) => {
    if (!input?.orderId) throw new Error("Pedido inválido.");
    return input;
  })
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { error: paidError } = await supabaseAdmin.rpc("mark_pix_paid", {
      _order_id: data.orderId,
    });
    if (paidError) throw paidError;

    const { data: order, error: orderError } = await supabaseAdmin
      .from("pix_orders")
      .select("id, amount, items, customer, email")
      .eq("id", data.orderId)
      .maybeSingle();
    if (orderError) throw orderError;
    if (!order) throw new Error("Pedido não encontrado.");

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

    return { ok: true, tiktok };
  });

/** Salva o código de rastreio e o link de acompanhamento do pedido. */
export const saveTracking = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { orderId: string; code: string; url: string }) => {
    if (!input?.orderId) throw new Error("Pedido inválido.");
    return input;
  })
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("pix_orders")
      .update({ tracking_code: data.code || null, tracking_url: data.url || null })
      .eq("id", data.orderId);
    if (error) throw error;

    // Atualiza os e-mails que ainda não saíram com o rastreio novo.
    const { data: pending } = await supabaseAdmin
      .from("email_queue")
      .select("id, subject, body")
      .eq("order_id", data.orderId)
      .eq("status", "pendente");
    for (const row of pending ?? []) {
      await supabaseAdmin
        .from("email_queue")
        .update({
          subject: String(row.subject).replaceAll("{{rastreio}}", data.code),
          body: String(row.body)
            .replaceAll("{{rastreio}}", data.code)
            .replaceAll("{{link_rastreio}}", data.url),
        })
        .eq("id", row.id);
    }
    return { ok: true };
  });

/** Dispara agora os e-mails que já venceram na fila. */
export const runEmailQueue = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const { processEmailQueue } = await import("@/lib/emails.server");
    return processEmailQueue();
  });
