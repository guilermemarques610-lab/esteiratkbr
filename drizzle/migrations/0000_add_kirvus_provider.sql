ALTER TABLE public.pix_orders ADD COLUMN IF NOT EXISTS provider_webhook_token text;
ALTER TABLE public.pix_orders ADD COLUMN IF NOT EXISTS provider_checked_at timestamptz;
COMMENT ON COLUMN public.pix_orders.provider_webhook_token IS 'Per-charge notification token returned by the payment provider; server-only.';
COMMENT ON COLUMN public.pix_orders.provider_checked_at IS 'Last direct status lookup at the provider, used to throttle reconciliation.';

CREATE OR REPLACE FUNCTION public.select_payment_provider(_provider text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  PERFORM pg_advisory_xact_lock(77220455);
  IF _provider IS NOT NULL AND _provider NOT IN ('speedpag', 'ironpay', 'kirvus') THEN RAISE EXCEPTION 'Unsupported provider'; END IF;
  IF _provider IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.payment_apis WHERE provider = _provider AND secret_key IS NOT NULL AND secret_key <> '') THEN RAISE EXCEPTION 'Provider not configured'; END IF;
  IF _provider IN ('speedpag', 'kirvus') AND NOT EXISTS (SELECT 1 FROM public.payment_apis WHERE provider = _provider AND public_key IS NOT NULL AND public_key <> '') THEN RAISE EXCEPTION 'Provider not configured'; END IF;
  UPDATE public.payment_apis SET enabled = false, updated_at = now() WHERE enabled = true;
  IF _provider IS NOT NULL THEN
    UPDATE public.payment_apis SET enabled = true, updated_at = now() WHERE id = (SELECT id FROM public.payment_apis WHERE provider = _provider ORDER BY created_at DESC LIMIT 1);
  END IF;
END;
$function$;
REVOKE ALL ON FUNCTION public.select_payment_provider(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.select_payment_provider(text) TO service_role;