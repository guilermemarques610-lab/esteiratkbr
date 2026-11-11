import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { recoveryEmailSchema } from "./tracking-recovery";
import { hasVerifiedPayment, trackingAccessMatches } from "./order-tracking";

export const requestTrackingRecovery = createServerFn({ method: "POST" })
  .inputValidator(input => recoveryEmailSchema.extend({ orderId: z.string().uuid(), token: z.string().regex(/^[a-f0-9]{64}$/) }).parse(input))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: order, error } = await supabaseAdmin.from("pix_orders")
      .select("id,email,customer,status,payment_verified_at,tracking_access_hash").eq("id", data.orderId).maybeSingle();
    if (error || !order || !hasVerifiedPayment(order) || !await trackingAccessMatches(data.token, order.tracking_access_hash)) return { allowed: false };
    const customer = order.customer && typeof order.customer === "object" && !Array.isArray(order.customer) ? order.customer : {};
    const email = order.email || (typeof customer["email"] === "string" ? customer["email"] : "");
    return { allowed: email.trim().toLowerCase() === data.email };
  });
