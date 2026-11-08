import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/** Dedicated, admin-authorized test to the store owner's requested address only. */
export const testActiveOrderEmail = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator(input => z.object({ templateId: z.string().uuid(), eventId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: isAdmin, error } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (error || isAdmin !== true) throw new Error("Acesso restrito ao administrador.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { sendPanelEmailTest } = await import("./order-email.server");
    return sendPanelEmailTest(supabaseAdmin, data.templateId, data.eventId);
  });

/** Explicit admin retry for one paid order. The event ID dedupes browser/network retries of the same click. */
export const resendOrderEmail = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator(input => z.object({ orderId: z.string().uuid(), eventId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: isAdmin, error } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (error || isAdmin !== true) throw new Error("Acesso restrito ao administrador.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { sendPaidOrderEmail } = await import("./order-email.server");
    return sendPaidOrderEmail(supabaseAdmin, data.orderId, undefined, {
      idempotencyKey: `paid-order-confirmation-resend-${data.orderId}-${data.eventId}`,
    });
  });