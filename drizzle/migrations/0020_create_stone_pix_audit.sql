CREATE TABLE public.stone_pix_audits (
  order_id uuid PRIMARY KEY REFERENCES public.pix_orders(id) ON DELETE CASCADE,
  provider text NOT NULL,
  order_status text NOT NULL,
  order_amount_cents integer NOT NULL CHECK (order_amount_cents >= 0),
  stone_status text,
  stone_amount_cents integer CHECK (stone_amount_cents IS NULL OR stone_amount_cents >= 0),
  outcome text NOT NULL CHECK (outcome IN ('matched_paid', 'matched_unpaid', 'paid_missing_locally', 'paid_missing_stone', 'amount_mismatch', 'check_failed')),
  error_category text,
  checked_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.stone_pix_audits TO authenticated;
GRANT ALL ON public.stone_pix_audits TO service_role;

ALTER TABLE public.stone_pix_audits ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can read Stone Pix audits"
ON public.stone_pix_audits
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE INDEX stone_pix_audits_outcome_checked_idx
ON public.stone_pix_audits (outcome, checked_at DESC);

CREATE OR REPLACE FUNCTION public.get_stone_pix_audit_batch(_limit integer)
RETURNS TABLE (
  id uuid,
  provider text,
  status text,
  amount numeric,
  charge_id text,
  pix_qrcode text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT p.id, p.provider, p.status, p.amount, p.charge_id, p.pix_qrcode
  FROM public.pix_orders AS p
  LEFT JOIN public.stone_pix_audits AS a ON a.order_id = p.id
  WHERE p.pix_qrcode ILIKE '%pix.stone.com.br/pix/v2/%'
  ORDER BY
    CASE WHEN a.order_id IS NULL THEN 0 ELSE 1 END,
    CASE WHEN p.status <> 'pago' AND p.created_at >= now() - interval '7 days' THEN 0 ELSE 1 END,
    a.checked_at ASC NULLS FIRST,
    p.created_at DESC
  LIMIT GREATEST(1, LEAST(COALESCE(_limit, 12), 50));
$$;

REVOKE ALL ON FUNCTION public.get_stone_pix_audit_batch(integer) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_stone_pix_audit_batch(integer) FROM anon;
REVOKE ALL ON FUNCTION public.get_stone_pix_audit_batch(integer) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.get_stone_pix_audit_batch(integer) TO service_role;