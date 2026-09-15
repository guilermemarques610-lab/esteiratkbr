ALTER TABLE public.tracking_settings
  ADD COLUMN IF NOT EXISTS tiktok_event_scope text NOT NULL DEFAULT 'all';

ALTER TABLE public.tracking_settings
  ADD CONSTRAINT tracking_settings_event_scope_check CHECK (tiktok_event_scope IN ('all','purchases'));

REVOKE SELECT ON public.tracking_settings FROM anon;
REVOKE SELECT ON public.tracking_settings FROM authenticated;
GRANT SELECT (id, tiktok_pixel_id, tiktok_enabled, tiktok_test_event_code, tiktok_events_api_enabled, tiktok_event_scope, updated_at) ON public.tracking_settings TO anon;
GRANT SELECT (id, tiktok_pixel_id, tiktok_enabled, tiktok_test_event_code, tiktok_events_api_enabled, tiktok_event_scope, updated_at) ON public.tracking_settings TO authenticated;
GRANT ALL ON public.tracking_settings TO service_role;

CREATE TABLE IF NOT EXISTS public.payment_apis (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  provider text NOT NULL DEFAULT 'custom',
  environment text NOT NULL DEFAULT 'producao',
  api_url text,
  public_key text,
  secret_key text,
  webhook_url text,
  notes text,
  enabled boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT ALL ON public.payment_apis TO service_role;
ALTER TABLE public.payment_apis ENABLE ROW LEVEL SECURITY;