import { createServerFn } from "@tanstack/react-start";
import { recoveryEmailSchema, recoveryMessage } from "./tracking-recovery";

export const requestTrackingRecovery = createServerFn({ method: "POST" })
  .inputValidator(input => recoveryEmailSchema.parse(input))
  .handler(async ({ data }) => {
    const secret = process.env["LOVABLE_API_KEY"];
    if (!secret) throw new Error("A consulta está indisponível. Tente novamente mais tarde.");
    // Email possession is verified by delivery: no order data or capability is returned to the caller.
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { sendTrackingRecovery } = await import("./tracking-recovery.server");
    try { await sendTrackingRecovery(supabaseAdmin, data.email, secret); }
    catch { /* Identical response prevents revealing which addresses have bought. */ }
    return { message: recoveryMessage };
  });