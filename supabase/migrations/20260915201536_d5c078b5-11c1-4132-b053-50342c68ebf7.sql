REVOKE SELECT ON public.tracking_settings FROM anon;
GRANT SELECT (id, tiktok_pixel_id, tiktok_enabled, tiktok_test_event_code, tiktok_events_api_enabled, updated_at) ON public.tracking_settings TO anon;
REVOKE SELECT ON public.tracking_settings FROM authenticated;
GRANT SELECT (id, tiktok_pixel_id, tiktok_enabled, tiktok_test_event_code, tiktok_events_api_enabled, updated_at) ON public.tracking_settings TO authenticated;
GRANT ALL ON public.tracking_settings TO service_role;