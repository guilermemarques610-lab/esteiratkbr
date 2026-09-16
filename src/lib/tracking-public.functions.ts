import { createServerFn } from "@tanstack/react-start";

export type PublicTrackingSettings = {
  tiktok_pixel_id: string | null;
  tiktok_enabled: boolean;
  tiktok_test_event_code: string | null;
  tiktok_event_scope: string | null;
};

/**
 * Devolve APENAS os campos públicos do pixel (nunca o token da API de eventos).
 * A tabela tracking_settings é legível somente pelo administrador; a leitura
 * pública acontece aqui no servidor, com projeção explícita de colunas.
 */
export const getPublicTrackingSettings = createServerFn({ method: "GET" }).handler(
  async (): Promise<PublicTrackingSettings | null> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin
      .from("tracking_settings")
      .select("tiktok_pixel_id, tiktok_enabled, tiktok_test_event_code, tiktok_event_scope")
      .eq("id", "default")
      .maybeSingle();
    if (error) return null;
    if (!data) return null;
    return {
      tiktok_pixel_id: data.tiktok_pixel_id ?? null,
      tiktok_enabled: Boolean(data.tiktok_enabled),
      tiktok_test_event_code: data.tiktok_test_event_code ?? null,
      tiktok_event_scope: data.tiktok_event_scope ?? null,
    };
  },
);
