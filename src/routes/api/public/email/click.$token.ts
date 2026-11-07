import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/public/email/click/$token")({
  server: { handlers: {
    GET: async ({ params }) => {
      const { siteOrigin, privateTrackingLink } = await import("@/lib/order-email.server");
      const origin = siteOrigin();
      let location = `${origin}/rastreio`;
      if (/^[a-f0-9]{64}$/.test(params.token)) {
        try {
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const { data } = await supabaseAdmin.rpc("record_order_email_engagement", { _token: params.token, _kind: "click" });
          const row = Array.isArray(data) ? data[0] : null;
          const secret = process.env["LOVABLE_API_KEY"];
          if (row?.out_order_id && !row.out_is_test && secret) {
            const { data: order } = await supabaseAdmin.from("pix_orders")
              .select("id,tracking_access_hash").eq("id", row.out_order_id).maybeSingle();
            if (order?.tracking_access_hash) {
              const { emailTrackingToken } = await import("@/lib/email-tracking-access.server");
              // Same private link the email used to carry; it is recomputed, never stored.
              location = privateTrackingLink(origin, order.id, await emailTrackingToken(order.id, order.tracking_access_hash, secret));
            }
          }
        } catch { /* Always take the buyer to tracking, even if counting fails. */ }
      }
      return new Response(null, { status: 302, headers: {
        Location: location,
        "Cache-Control": "no-store",
        "Referrer-Policy": "no-referrer",
      } });
    },
  } },
});
