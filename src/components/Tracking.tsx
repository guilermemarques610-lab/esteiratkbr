import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useRouterState } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { captureClickIds, loadTikTokPixel, setEventScope, trackPageView } from "@/lib/tiktok";

type Settings = {
  tiktok_pixel_id: string | null;
  tiktok_enabled: boolean;
  tiktok_test_event_code: string | null;
  tiktok_event_scope: string | null;
};

export function useTrackingSettings() {
  return useQuery({
    queryKey: ["tracking-settings"],
    staleTime: 5 * 60 * 1000,
    queryFn: async (): Promise<Settings | null> => {
      const { data, error } = await supabase
        .from("tracking_settings")
        .select("tiktok_pixel_id, tiktok_enabled, tiktok_test_event_code, tiktok_event_scope")
        .eq("id", "default")
        .maybeSingle();
      if (error) return null;
      return (data as Settings) ?? null;
    },
  });
}

/** Carrega o pixel do TikTok e dispara PageView em cada troca de página. */
export function Tracking() {
  const settings = useTrackingSettings();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  useEffect(() => {
    captureClickIds();
  }, []);

  const pixelId = settings.data?.tiktok_enabled ? settings.data.tiktok_pixel_id : null;
  const scope = settings.data?.tiktok_event_scope === "purchases" ? "purchases" : "all";

  useEffect(() => {
    setEventScope(scope);
  }, [scope]);

  useEffect(() => {
    if (!pixelId) return;
    loadTikTokPixel(pixelId, { testEventCode: settings.data?.tiktok_test_event_code ?? null });
  }, [pixelId, settings.data?.tiktok_test_event_code]);

  useEffect(() => {
    if (!pixelId) return;
    captureClickIds();
    trackPageView();
  }, [pathname, pixelId]);

  return null;
}
