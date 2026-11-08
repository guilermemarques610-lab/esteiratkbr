import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
const event = z.object({ id: z.string().max(160), type: z.string().max(60), data: z.object({ id: z.string().regex(/^[a-zA-Z0-9_-]+$/).min(1).max(160) }).passthrough() });
export const Route = createFileRoute("/api/public/webhooks/hidefy")({
  server: { handlers: {
    POST: async ({ request }) => {
      const raw = await request.text();
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { getHidefyCredentials, verifyHidefySignature } = await import("@/lib/freepay-hidefy.server");
      const creds = await getHidefyCredentials(supabaseAdmin).catch(() => null);
      if (!creds) return new Response("indisponível", { status: 503 });
      if (!(await verifyHidefySignature(creds.webhookSecret, request.headers.get("x-hidefy-signature"), raw))) return new Response("assinatura inválida", { status: 400 });
      let parsed;
      try { parsed = event.safeParse(JSON.parse(raw)); } catch { return new Response("payload inválido", { status: 400 }); }
      if (!parsed.success) return new Response("ok"); // evento de teste do painel
      console.info("HideFy webhook", { delivery: request.headers.get("x-hidefy-delivery-id"), type: parsed.data.type, charge: parsed.data.data.id });
      if (parsed.data.type !== "charge.paid") return new Response("ok"); // pago nunca volta atrás; demais eventos não liberam
      const { data: order } = await supabaseAdmin.from("pix_orders").select("id,status,amount,charge_id")
        .eq("provider", "hidefy").eq("charge_id", parsed.data.data.id).maybeSingle();
      if (!order) return new Response("ok");
      const { confirmByLookup } = await import("@/lib/provider-webhook.server");
      return confirmByLookup(supabaseAdmin, "hidefy", order); // confirmOrderPaid é idempotente (claim atômico)
    },
  } },
});
