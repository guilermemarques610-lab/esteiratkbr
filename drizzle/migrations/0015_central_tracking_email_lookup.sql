CREATE TABLE public.tracking_lookup_limits (
  key text PRIMARY KEY,
  window_start timestamptz NOT NULL,
  attempts integer NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.tracking_lookup_limits TO service_role;
ALTER TABLE public.tracking_lookup_limits ENABLE ROW LEVEL SECURITY;
COMMENT ON TABLE public.tracking_lookup_limits IS 'HMAC-only hourly counters for public order recovery; never stores raw email addresses or IP addresses.';

CREATE OR REPLACE FUNCTION public.consume_tracking_lookup(_email_hash text, _ip_hash text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  current_window timestamptz := date_trunc('hour', now());
  allowed boolean;
BEGIN
  IF _email_hash !~ '^[a-f0-9]{64}$' OR _ip_hash !~ '^[a-f0-9]{64}$' THEN
    RETURN false;
  END IF;

  WITH consumed AS (
    INSERT INTO public.tracking_lookup_limits AS limits (key, window_start, attempts, updated_at)
    VALUES
      ('email:' || _email_hash, current_window, 1, now()),
      ('ip:' || _ip_hash, current_window, 1, now())
    ON CONFLICT (key) DO UPDATE
      SET window_start = EXCLUDED.window_start,
          attempts = CASE
            WHEN limits.window_start = EXCLUDED.window_start THEN limits.attempts + 1
            ELSE 1
          END,
          updated_at = now()
    RETURNING key, attempts
  )
  SELECT bool_and(
    (key = 'email:' || _email_hash AND attempts <= 5) OR
    (key = 'ip:' || _ip_hash AND attempts <= 40)
  ) INTO allowed FROM consumed;

  RETURN COALESCE(allowed, false);
END;
$$;
REVOKE ALL ON FUNCTION public.consume_tracking_lookup(text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_tracking_lookup(text, text) TO service_role;

CREATE OR REPLACE FUNCTION public.find_paid_tracking_orders(_email text)
RETURNS TABLE(id uuid, created_at timestamptz, items jsonb, amount numeric, tracking_access_hash text)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT p.id, p.created_at, p.items, p.amount, p.tracking_access_hash
  FROM public.pix_orders p
  WHERE _email IS NOT NULL
    AND length(_email) <= 254
    AND p.status = 'pago'
    AND p.payment_verified_at IS NOT NULL
    AND p.tracking_access_hash ~ '^[a-f0-9]{64}$'
    AND lower(trim(coalesce(nullif(p.email, ''), p.customer->>'email', ''))) = lower(trim(_email))
  ORDER BY p.created_at DESC
  LIMIT 20;
$$;
REVOKE ALL ON FUNCTION public.find_paid_tracking_orders(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.find_paid_tracking_orders(text) TO service_role;
COMMENT ON FUNCTION public.find_paid_tracking_orders(text) IS 'Service-only verified-payment lookup by normalized checkout email; excludes customer identity, address and provider data.';