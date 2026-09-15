ALTER TABLE public.pix_orders
  ADD COLUMN IF NOT EXISTS charge_id text,
  ADD COLUMN IF NOT EXISTS pix_qrcode text,
  ADD COLUMN IF NOT EXISTS pix_expires_at timestamptz;

CREATE INDEX IF NOT EXISTS pix_orders_charge_id_idx ON public.pix_orders (charge_id);

CREATE OR REPLACE FUNCTION public.mark_pix_paid_by_charge(_charge_id text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE oid uuid;
BEGIN
  SELECT id INTO oid FROM public.pix_orders WHERE charge_id = _charge_id LIMIT 1;
  IF oid IS NULL THEN RETURN NULL; END IF;
  PERFORM public.mark_pix_paid(oid);
  RETURN oid;
END;
$function$;

REVOKE ALL ON FUNCTION public.mark_pix_paid_by_charge(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.mark_pix_paid_by_charge(text) TO service_role;