import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { paymentAmountMatches } from "@/lib/payment-validation";
const notification = z.object({ hash: z.string().regex(/^[a-zA-Z0-9_-]+$/).min(1).max(160) });
export const Route = createFileRoute("/api/public/webhooks/ironpay")({
  server: { handlers: {
    POST: async ({ request }) => {
      let payload;
      try { payload = await request.json(); } catch { return new Response("payload inválido", { status: 400 }); }
      const parsed = notification.safeParse(payload?.data ?? payload);
      if (!parsed.success) return new Response("hash inválido", { status: 400 });
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { data: order } = await supabaseAdmin.from("pix_orders").select("id,status,amount")
        .eq("provider", "ironpay").eq("charge_id", parsed.data.hash).maybeSingle();
      if (!order || order.status === "pago") return new Response("ok");
      const stale = new Date(Date.now() - 15_000).toISOString();
      const { data: slot } = await supabaseAdmin.from("pix_orders").update({ provider_checked_at: new Date().toISOString() })
        .eq("id",order.id).or(`provider_checked_at.is.null,provider_checked_at.lt.${stale}`).select("id").maybeSingle();
      if (!slot) return new Response("aguarde", { status: 429 });
      const { getIronpayCredentials, findIronpayCharge } = await import("@/lib/ironpay.server");
      const creds = await getIronpayCredentials(supabaseAdmin, false);
      if (!creds) return new Response("indisponível", { status: 503 });
      try {
        // Callback is not trusted; independently authenticate with the provider.
        const charge = await findIronpayCharge(creds, parsed.data.hash);
        const { observePayment } = await import("@/lib/payment-observation.server");
        await observePayment(supabaseAdmin, order.id, "ironpay", "webhook_lookup", charge.paid ? "paid_lookup" : charge.status);
        if (!charge.paid) return new Response("ok");
        if (!paymentAmountMatches(Number(order.amount), charge.amount)) { await observePayment(supabaseAdmin, order.id, "ironpay", "webhook_lookup", "amount_mismatch"); return new Response("valor divergente", { status: 409 }); }
        const { confirmOrderPaid } = await import("@/lib/pix-confirm.server");
        await confirmOrderPaid(supabaseAdmin, order.id);
        return new Response("ok");
      } catch { const { observePayment } = await import("@/lib/payment-observation.server"); await observePayment(supabaseAdmin, order.id, "ironpay", "webhook", "lookup_error").catch(() => {}); return new Response("erro ao conferir", { status: 502 }); }
    },
  } },
});