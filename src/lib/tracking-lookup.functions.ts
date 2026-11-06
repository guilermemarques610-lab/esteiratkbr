import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

/** Consulta pública por código de rastreio: devolve só status e eventos reais, nunca dados do cliente. */
export const lookupTrackingCode = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ code: z.string().trim().min(5).max(40).regex(/^[A-Za-z0-9-]+$/) }).parse(d))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: order } = await supabaseAdmin.from("pix_orders")
      .select("id, status, payment_verified_at, tracking_code")
      .ilike("tracking_code", data.code).not("payment_verified_at", "is", null).eq("status", "pago")
      .limit(1).maybeSingle();
    if (!order) return { found: false as const };
    const { data: events } = await supabaseAdmin.from("order_tracking_events")
      .select("status, description, occurred_at, city, region")
      .eq("order_id", order.id).order("occurred_at", { ascending: false }).limit(50);
    return { found: true as const, code: order.tracking_code ?? data.code, events: events ?? [] };
  });
