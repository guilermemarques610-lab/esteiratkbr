import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

async function assertAdmin(context: { supabase: any; userId: string }) {
  const { data, error } = await context.supabase.rpc("has_role", {
    _user_id: context.userId,
    _role: "admin",
  });
  if (error) throw error;
  if (data !== true) throw new Error("Acesso restrito ao administrador.");
}

/** Informa apenas se o token da API de eventos já está salvo — nunca devolve o valor. */
export const getTikTokTokenStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin
      .from("tracking_settings")
      .select("tiktok_access_token, tiktok_events_api_enabled")
      .eq("id", "default")
      .maybeSingle();
    if (error) throw error;
    return {
      hasToken: Boolean(data?.tiktok_access_token),
      eventsApiEnabled: Boolean(data?.tiktok_events_api_enabled),
    };
  });

/** Salva/limpa o token da API de eventos e a opção de envio pelo servidor. */
export const saveTikTokServerSettings = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { accessToken?: string | null; eventsApiEnabled: boolean }) => ({
    accessToken: typeof input.accessToken === "string" ? input.accessToken.trim() : null,
    eventsApiEnabled: Boolean(input.eventsApiEnabled),
  }))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const patch: Record<string, unknown> = {
      tiktok_events_api_enabled: data.eventsApiEnabled,
      updated_at: new Date().toISOString(),
    };
    // Campo vazio significa "não mudar"; use "remover" para apagar.
    if (data.accessToken === "remover") patch['tiktok_access_token'] = null;
    else if (data.accessToken) patch['tiktok_access_token'] = data.accessToken;

    const { error } = await supabaseAdmin
      .from("tracking_settings")
      .upsert({ id: "default", ...patch });
    if (error) throw error;
    return { ok: true };
  });
