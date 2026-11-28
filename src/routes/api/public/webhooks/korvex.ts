import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { paymentAmountMatches } from "@/lib/payment-validation";
import { kirvusMayCheck } from "@/lib/payment-providers";
const notification = z.object({
  event: z.string().max(60),
  token: z.string().max(300).optional(),
  transaction: z.object({ id: z.string().regex(/^[a-zA-Z0-9_-]+$/).min(1).max(160) }),
});
export const Route = createFileRoute("/api/public/webhooks/korvex")({
  server: { handlers: {
    POST: async ({ request }) => {
      let payload;
      try { payload = await request.json(); } catch { return new Response("payload inválido", { status: 400 }); }
      const parsed = notification.safeParse(payload);
      if (!parsed.success) return new Response("aviso inválido", { status: 400 });
      // Non-paid notifications also require an authenticated provider lookup.
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { data: order } = await supabaseAdmin.from("pix_orders")
        .select("id,status,amount,created_at,provider_webhook_token,provider_checked_at")
        .eq("provider", "korvex").eq("charge_id", parsed.data.transaction.id).maybeSingle();
      if (!order) return new Response("ok");
      const { getKirvusCredentials, findKirvusCharge, sameToken, shouldCheckKirvusNotification } = await import("@/lib/kirvus.server");
      if (order.provider_webhook_token) {
        if (!sameToken(order.provider_webhook_token, parsed.data.token)) return new Response("token inválido", { status: 401 });
      } else {
        // Token-less callbacks are untrusted hints. A database claim limits provider lookups.
        if (!kirvusMayCheck(new Date(0).toISOString(), order.provider_checked_at)) return new Response("aguarde", { status: 429 });
      }
      if (!shouldCheckKirvusNotification(order.status, parsed.data.event)) return new Response("ok");
      // Authenticated (token-matched) notifications always get a lookup: buyers often pay
      // seconds after the "created" callback, and throttling them silently lost paid orders.
      if (!order.provider_webhook_token) {
        const stale = new Date(Date.now() - 60_000).toISOString();
        const { data: slot } = await supabaseAdmin.from("pix_orders").update({ provider_checked_at: new Date().toISOString() })
          .eq("id",order.id).or(`provider_checked_at.is.null,provider_checked_at.lt.${stale}`).select("id").maybeSingle();
        if (!slot) return new Response("aguarde", { status: 429 });
      }

      const creds = await getKirvusCredentials(supabaseAdmin, false, "korvex");
      if (!creds) return new Response("indisponível", { status: 503 });
      try {
        await supabaseAdmin.from("pix_orders").update({ provider_checked_at: new Date().toISOString() }).eq("id", order.id);
        // The callback is not trusted on its own: confirm status and amount with the provider.
        const charge = await findKirvusCharge(creds, parsed.data.transaction.id);
        const { observePayment } = await import("@/lib/payment-observation.server");
        if (["REFUNDED", "CHARGED_BACK"].includes(charge.status) && !paymentAmountMatches(Number(order.amount), charge.amount)) return new Response("valor divergente", { status: 409 });
        await observePayment(supabaseAdmin, order.id, "korvex", "webhook_lookup", charge.paid ? "paid_lookup" : charge.status);
        if (!charge.paid) return new Response("ok");
        if (!paymentAmountMatches(Number(order.amount), charge.amount)) { await observePayment(supabaseAdmin, order.id, "korvex", "webhook_lookup", "amount_mismatch"); return new Response("valor divergente", { status: 409 }); }
        const { confirmOrderPaid } = await import("@/lib/pix-confirm.server");
        await confirmOrderPaid(supabaseAdmin, order.id);
        return new Response("ok");
      } catch { const { observePayment } = await import("@/lib/payment-observation.server"); await observePayment(supabaseAdmin, order.id, "korvex", "webhook", "lookup_error").catch(() => {}); return new Response("erro ao conferir", { status: 502 }); }
    },
  } },
});
