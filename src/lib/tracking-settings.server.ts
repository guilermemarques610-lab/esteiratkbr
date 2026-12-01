import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { trackingEmailProviders, type TrackingEmailProvider } from "./tracking-email-providers";

type Context = { supabase: SupabaseClient<Database>; userId: string };
export type TrackingAvailability = Record<TrackingEmailProvider, boolean>;
/** Server-only presence flags: never return credentials or token-bearing URLs. */
export function trackingAvailability(): TrackingAvailability {
  const url = process.env["TRACKR_WEBHOOK_URL"];
  let trackr = false;
  try { trackr = Boolean(url && new URL(url).protocol === "https:"); } catch { /* Not configured. */ }
  return { trackr, trackerorders: Boolean(process.env["TRACKER_WEBHOOK_KEY"] && process.env["TRACKER_ANON_KEY"]) };
}
async function authorize(context: Context) {
  const { data, error } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
  if (error || data !== true) throw new Error("Acesso restrito ao administrador.");
}
export async function readTrackingSettings(context: Context, configured: TrackingAvailability) {
  await authorize(context);
  const { data, error } = await context.supabase.from("tracker_order_settings").select("active_provider").eq("id", "default").single();
  if (error || !trackingEmailProviders.some(p => p === data?.active_provider)) throw new Error("Não foi possível conferir a plataforma ativa.");
  return { activeProvider: data.active_provider as TrackingEmailProvider, configured };
}
export async function activateTrackingPlatform(context: Context, provider: TrackingEmailProvider, configured: TrackingAvailability) {
  await authorize(context);
  if (!configured[provider]) throw new Error("As credenciais desta plataforma ainda não foram configuradas.");
  const { error } = await context.supabase.rpc("select_tracking_email_provider", { _provider: provider });
  if (error) throw new Error("Não foi possível trocar a plataforma de rastreio.");
  return { ok: true as const };
}