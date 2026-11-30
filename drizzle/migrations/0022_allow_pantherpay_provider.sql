CREATE OR REPLACE FUNCTION public.select_payment_provider(_provider text)
 RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
BEGIN
  PERFORM pg_advisory_xact_lock(77220455);
  IF _provider IS NOT NULL AND _provider NOT IN ('speedpag', 'ironpay', 'kirvus', 'freepay', 'hidefy', 'lulapay', 'paradise', 'korvex', 'pantherpay') THEN RAISE EXCEPTION 'Unsupported provider'; END IF;
  IF _provider IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.payment_apis WHERE provider = _provider AND secret_key IS NOT NULL AND secret_key <> '') THEN RAISE EXCEPTION 'Provider not configured'; END IF;
  IF _provider IN ('speedpag', 'kirvus', 'freepay', 'korvex', 'pantherpay') AND NOT EXISTS (SELECT 1 FROM public.payment_apis WHERE provider = _provider AND public_key IS NOT NULL AND public_key <> '') THEN RAISE EXCEPTION 'Provider not configured'; END IF;
  IF _provider = 'hidefy' AND NOT EXISTS (SELECT 1 FROM public.payment_apis WHERE provider = 'hidefy' AND coalesce(provider_config->>'webhook_secret','') <> '') THEN RAISE EXCEPTION 'Provider not configured'; END IF;
  UPDATE public.payment_apis SET enabled = false, updated_at = now() WHERE enabled = true;
  IF _provider IS NOT NULL THEN
    UPDATE public.payment_apis SET enabled = true, updated_at = now() WHERE id = (SELECT id FROM public.payment_apis WHERE provider = _provider ORDER BY created_at DESC LIMIT 1);
  END IF;
END;
$function$;
REVOKE ALL ON FUNCTION public.select_payment_provider(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.select_payment_provider(text) TO service_role;