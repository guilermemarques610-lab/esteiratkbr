ALTER TABLE public.pix_orders ADD COLUMN IF NOT EXISTS tracking_released_at timestamptz;
CREATE OR REPLACE FUNCTION public.find_paid_tracking_orders(_email text)
 RETURNS TABLE(id uuid, created_at timestamp with time zone, items jsonb, amount numeric, tracking_access_hash text)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT p.id, p.created_at, p.items, p.amount, p.tracking_access_hash
  FROM public.pix_orders p
  WHERE _email IS NOT NULL AND length(_email) <= 254
    AND ((p.status = 'pago' AND p.payment_verified_at IS NOT NULL) OR p.tracking_released_at IS NOT NULL)
    AND p.tracking_access_hash ~ '^[a-f0-9]{64}$'
    AND lower(trim(coalesce(nullif(p.email, ''), p.customer->>'email', ''))) = lower(trim(_email))
  ORDER BY p.created_at DESC LIMIT 20;
$function$;