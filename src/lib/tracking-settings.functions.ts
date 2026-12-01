import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { trackingEmailProviders } from "./tracking-email-providers";

export const getTrackingEmailSettings = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { readTrackingSettings, trackingAvailability } = await import("./tracking-settings.server");
    return readTrackingSettings(context, trackingAvailability());
  });
export const selectTrackingEmailProvider = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator(z.object({ provider: z.enum(trackingEmailProviders) }))
  .handler(async ({ data, context }) => {
    const { activateTrackingPlatform, trackingAvailability } = await import("./tracking-settings.server");
    return activateTrackingPlatform(context, data.provider, trackingAvailability());
  });