ALTER TABLE public.tracker_order_settings ADD COLUMN active_provider text NOT NULL DEFAULT 'trackr' CHECK (active_provider IN ('trackr','trackerorders'));
UPDATE public.tracker_order_settings SET active_provider=CASE WHEN enabled AND replace_legacy THEN 'trackerorders' ELSE 'trackr' END;
ALTER TABLE public.pix_orders ADD COLUMN tracking_email_provider text CHECK (tracking_email_provider IN ('trackr','trackerorders'));
UPDATE public.pix_orders p SET tracking_email_provider='trackerorders' FROM public.tracker_order_deliveries d WHERE d.order_id=p.id AND p.tracking_email_provider IS NULL;
CREATE FUNCTION public.select_tracking_email_provider(_provider text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF NOT coalesce(public.has_role(auth.uid(),'admin'::public.app_role),false) THEN RAISE EXCEPTION 'Acesso restrito ao administrador.'; END IF;
 IF _provider IS NULL OR _provider NOT IN ('trackr','trackerorders') THEN RAISE EXCEPTION 'Plataforma inválida.'; END IF;
 PERFORM pg_advisory_xact_lock(77220456);
 UPDATE public.tracker_order_settings SET active_provider=_provider, enabled=(_provider='trackerorders'), replace_legacy=(_provider='trackerorders') WHERE id='default';
 IF NOT FOUND THEN RAISE EXCEPTION 'Configuração ausente.'; END IF;
END $$;
REVOKE ALL ON FUNCTION public.select_tracking_email_provider(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.select_tracking_email_provider(text) TO authenticated;
CREATE FUNCTION public.pin_tracking_email_provider() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF OLD.tracking_email_provider IS NOT NULL THEN NEW.tracking_email_provider:=OLD.tracking_email_provider;
 ELSIF NEW.status='pago' AND NEW.payment_verified_at IS NOT NULL THEN
  SELECT active_provider INTO NEW.tracking_email_provider FROM public.tracker_order_settings WHERE id='default' FOR SHARE;
  IF NEW.tracking_email_provider IS NULL THEN RAISE EXCEPTION 'Plataforma de rastreio indisponível.'; END IF;
 END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.pin_tracking_email_provider() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER pin_tracking_email_provider BEFORE UPDATE ON public.pix_orders FOR EACH ROW EXECUTE FUNCTION public.pin_tracking_email_provider();
CREATE OR REPLACE FUNCTION public.enqueue_tracker_order() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF NEW.status='pago' AND NEW.payment_verified_at IS NOT NULL AND NEW.charge_id IS NOT NULL AND NEW.provider IS NOT NULL AND NEW.tracking_email_provider='trackerorders' AND (OLD.status IS DISTINCT FROM 'pago' OR OLD.payment_verified_at IS NULL) THEN
  INSERT INTO public.tracker_order_deliveries(order_id,external_order_id) VALUES(NEW.id,'pix-'||NEW.provider||'-'||NEW.charge_id) ON CONFLICT DO NOTHING;
 END IF;
 RETURN NEW;
END $$;
CREATE OR REPLACE FUNCTION public.claim_tracker_orders(_order_id uuid DEFAULT NULL) RETURNS SETOF public.tracker_order_deliveries LANGUAGE sql SECURITY DEFINER SET search_path=public AS $$
 UPDATE public.tracker_order_deliveries SET locked_until=now()+interval '2 minutes', attempts=attempts+1 WHERE order_id IN (
 SELECT d.order_id FROM public.tracker_order_deliveries d WHERE state IN ('pending','retry','pending_credits') AND next_attempt_at<=now() AND (locked_until IS NULL OR locked_until<now()) AND (_order_id IS NULL OR order_id=_order_id) ORDER BY next_attempt_at LIMIT 5 FOR UPDATE SKIP LOCKED
 ) RETURNING *;
$$;
CREATE OR REPLACE FUNCTION public.tracker_retry_lifecycle() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 PERFORM cron.alter_job(3, active := EXISTS(SELECT 1 FROM public.tracker_order_deliveries WHERE state IN ('pending','retry','pending_credits')));
 RETURN NULL;
END $$;
COMMENT ON COLUMN public.tracker_order_settings.enabled IS 'Compatibility mirror: true only when active_provider=trackerorders.';
COMMENT ON COLUMN public.tracker_order_settings.replace_legacy IS 'Compatibility mirror: true only when active_provider=trackerorders.';