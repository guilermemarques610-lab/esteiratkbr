CREATE TABLE public.tracker_order_settings (id text PRIMARY KEY DEFAULT 'default' CHECK (id='default'), enabled boolean NOT NULL DEFAULT false, replace_legacy boolean NOT NULL DEFAULT false);
GRANT SELECT ON public.tracker_order_settings TO authenticated;
GRANT ALL ON public.tracker_order_settings TO service_role;
ALTER TABLE public.tracker_order_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY tracker_settings_admin_read ON public.tracker_order_settings FOR SELECT TO authenticated USING ((select public.has_role((select auth.uid()), 'admin'::public.app_role)));
INSERT INTO public.tracker_order_settings(id) VALUES ('default');
CREATE TABLE public.tracker_order_deliveries (order_id uuid PRIMARY KEY REFERENCES public.pix_orders(id), external_order_id text NOT NULL UNIQUE, state text NOT NULL DEFAULT 'pending' CHECK (state IN ('pending','retry','pending_credits','delivered','failed')), tracking_code text, attempts integer NOT NULL DEFAULT 0, last_error text, next_attempt_at timestamptz NOT NULL DEFAULT now(), locked_until timestamptz, delivered_at timestamptz, created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.tracker_order_deliveries TO authenticated;
GRANT ALL ON public.tracker_order_deliveries TO service_role;
ALTER TABLE public.tracker_order_deliveries ENABLE ROW LEVEL SECURITY;
CREATE POLICY tracker_deliveries_admin_read ON public.tracker_order_deliveries FOR SELECT TO authenticated USING ((select public.has_role((select auth.uid()), 'admin'::public.app_role)));
CREATE INDEX tracker_due ON public.tracker_order_deliveries(next_attempt_at) WHERE state IN ('pending','retry','pending_credits');
CREATE FUNCTION public.enqueue_tracker_order() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF NEW.status='pago' AND NEW.payment_verified_at IS NOT NULL AND NEW.charge_id IS NOT NULL AND NEW.provider IS NOT NULL AND (OLD.status IS DISTINCT FROM 'pago' OR OLD.payment_verified_at IS NULL) AND EXISTS(SELECT 1 FROM public.tracker_order_settings WHERE enabled) THEN
  INSERT INTO public.tracker_order_deliveries(order_id,external_order_id) VALUES(NEW.id,'pix-'||NEW.provider||'-'||NEW.charge_id) ON CONFLICT DO NOTHING;
 END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.enqueue_tracker_order() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER tracker_paid_transition AFTER UPDATE ON public.pix_orders FOR EACH ROW EXECUTE FUNCTION public.enqueue_tracker_order();
CREATE FUNCTION public.claim_tracker_orders(_order_id uuid DEFAULT NULL) RETURNS SETOF public.tracker_order_deliveries LANGUAGE sql SECURITY DEFINER SET search_path=public AS $$
 UPDATE public.tracker_order_deliveries SET locked_until=now()+interval '2 minutes', attempts=attempts+1 WHERE order_id IN (
 SELECT d.order_id FROM public.tracker_order_deliveries d WHERE state IN ('pending','retry','pending_credits') AND next_attempt_at<=now() AND (locked_until IS NULL OR locked_until<now()) AND (_order_id IS NULL OR order_id=_order_id) AND EXISTS(SELECT 1 FROM public.tracker_order_settings WHERE enabled) ORDER BY next_attempt_at LIMIT 5 FOR UPDATE SKIP LOCKED
 ) RETURNING *;
$$;
REVOKE ALL ON FUNCTION public.claim_tracker_orders(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_tracker_orders(uuid) TO service_role;