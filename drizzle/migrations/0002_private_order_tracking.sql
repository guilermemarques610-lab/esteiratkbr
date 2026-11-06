ALTER TABLE public.pix_orders ADD COLUMN tracking_access_hash text, ADD COLUMN payment_verified_at timestamptz, ADD COLUMN tracking_carrier text, ADD COLUMN tracking_estimated_at date;
CREATE TABLE public.order_tracking_events (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 order_id uuid NOT NULL REFERENCES public.pix_orders(id) ON DELETE CASCADE,
 status text NOT NULL,
 description text NOT NULL,
 occurred_at timestamptz NOT NULL,
 city text,
 region text,
 proof_url text,
 created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.order_tracking_events TO authenticated;
GRANT ALL ON public.order_tracking_events TO service_role;
ALTER TABLE public.order_tracking_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY admin_tracking_events ON public.order_tracking_events FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE INDEX order_tracking_events_order_time ON public.order_tracking_events(order_id, occurred_at DESC);
COMMENT ON COLUMN public.pix_orders.tracking_access_hash IS 'SHA-256 of customer-only tracking capability; never use provider webhook tokens for customer access.';
COMMENT ON COLUMN public.pix_orders.payment_verified_at IS 'Set exclusively after payment-provider status and amount verification, not by manual admin marking.';