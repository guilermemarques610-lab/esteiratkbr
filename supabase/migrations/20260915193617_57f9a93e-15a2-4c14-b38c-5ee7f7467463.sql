CREATE TABLE public.tracking_settings (
  id text PRIMARY KEY DEFAULT 'default',
  tiktok_pixel_id text,
  tiktok_enabled boolean NOT NULL DEFAULT true,
  tiktok_test_event_code text,
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.tracking_settings TO anon;
GRANT SELECT, INSERT, UPDATE ON public.tracking_settings TO authenticated;
GRANT ALL ON public.tracking_settings TO service_role;

ALTER TABLE public.tracking_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "tracking_settings_public_read" ON public.tracking_settings FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "tracking_settings_admin_insert" ON public.tracking_settings FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "tracking_settings_admin_update" ON public.tracking_settings FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

INSERT INTO public.tracking_settings (id, tiktok_pixel_id, tiktok_enabled) VALUES ('default', NULL, true);