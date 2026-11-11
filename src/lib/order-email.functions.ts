import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { ownTestRecipient } from "./order-email-model";

/** Admin test restricted to the signed-in account, with explicit test data only. */
export const testActiveOrderEmail = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator(input => z.object({
    templateId: z.string().uuid(),
    eventId: z.string().uuid(),
    recipient: z.string().trim().email("Informe um e-mail válido.").max(255),
  }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: isAdmin, error } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (error || isAdmin !== true) throw new Error("Acesso restrito ao administrador.");
    const { data: userData, error: userError } = await context.supabase.auth.getUser();
    if (userError) throw new Error("Não foi possível confirmar o e-mail da sua conta.");
    const recipient = ownTestRecipient(userData.user?.email, data.recipient);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { sendPanelEmailTest } = await import("./order-email.server");
    return sendPanelEmailTest(supabaseAdmin, data.templateId, data.eventId, recipient);
  });

/** Explicit admin retry for one paid order. The event ID dedupes browser/network retries of the same click. */
export const resendOrderEmail = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator(input => z.object({ orderId: z.string().uuid(), eventId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: isAdmin, error } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (error || isAdmin !== true) throw new Error("Acesso restrito ao administrador.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { resendPaidOrderEmail } = await import("./order-email.server");
    return resendPaidOrderEmail(supabaseAdmin, data.orderId, data.eventId);
  });