import { createFileRoute } from "@tanstack/react-router";
import { paymentAmountMatches } from "@/lib/payment-validation";

/**
 * Aviso de pagamento (postback) da SpeedPag.
 * A SpeedPag não assina o postback, então ele é apenas um alerta: o pagamento
 * é sempre reconferido na API antes de confirmar o pedido.
 */
export const Route = createFileRoute("/api/public/webhooks/speedpag")({
  server: {
    handlers: {
      GET: async () => new Response("ok"),
      POST: async ({ request }) => {
        let payload: any = null;
        try {
          payload = await request.json();
        } catch {
          return new Response("payload inválido", { status: 400 });
        }

        const tx = payload?.data ?? payload;
        const chargeId = tx?.id ?? payload?.objectId;
        if (typeof chargeId !== "string" && typeof chargeId !== "number") return new Response("sem id", { status: 400 });
        if (String(chargeId).length > 160) return new Response("id inválido", { status: 400 });

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data: order } = await supabaseAdmin
          .from("pix_orders")
          .select("id, status, amount")
          .eq("provider", "speedpag")
          .eq("charge_id", String(chargeId))
          .maybeSingle();
        if (!order) return new Response("ok");
        if (order.status === "pago") return new Response("ok");

        const { getSpeedpagCredentials, findPixCharge } = await import("@/lib/speedpag.server");
        const creds = await getSpeedpagCredentials(supabaseAdmin, { onlyEnabled: false });
        if (!creds) return new Response("ok");

        try {
          const charge = await findPixCharge(creds, String(chargeId));
          if (!charge.paid) return new Response("ok");
          if (!paymentAmountMatches(Number(order.amount), charge.amount)) return new Response("valor divergente", { status: 409 });
          const { confirmOrderPaid } = await import("@/lib/pix-confirm.server");
          await confirmOrderPaid(supabaseAdmin, String(order.id));
        } catch {
          return new Response("erro ao conferir", { status: 502 });
        }
        return new Response("ok");
      },
    },
  },
});
