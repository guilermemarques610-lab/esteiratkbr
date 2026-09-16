import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useRouterState } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { getPublicTrackingSettings } from "@/lib/tracking-public.functions";
import type { PublicTrackingSettings } from "@/lib/tracking-public.functions";
import { captureClickIds, loadTikTokPixel, setEventScope, trackPageView } from "@/lib/tiktok";

type Settings = PublicTrackingSettings;

export function useTrackingSettings() {
  const fetchSettings = useServerFn(getPublicTrackingSettings);
  return useQuery({
    queryKey: ["tracking-settings"],
    staleTime: 5 * 60 * 1000,
    queryFn: async (): Promise<Settings | null> => {
      try {
        return await fetchSettings();
      } catch {
        return null;
      }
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
