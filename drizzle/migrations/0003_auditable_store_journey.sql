ALTER TABLE public.analytics_sessions ADD COLUMN IF NOT EXISTS visitor_id text, ADD COLUMN IF NOT EXISTS browser text, ADD COLUMN IF NOT EXISTS attribution jsonb NOT NULL DEFAULT '{}'::jsonb, ADD COLUMN IF NOT EXISTS is_test boolean NOT NULL DEFAULT false;
ALTER TABLE public.analytics_events ADD COLUMN IF NOT EXISTS event_key text, ADD COLUMN IF NOT EXISTS order_id uuid, ADD COLUMN IF NOT EXISTS source text NOT NULL DEFAULT 'browser';
CREATE UNIQUE INDEX IF NOT EXISTS analytics_events_event_key_idx ON public.analytics_events(event_key) WHERE event_key IS NOT NULL;
CREATE INDEX IF NOT EXISTS analytics_events_session_time_idx ON public.analytics_events(session_id,created_at);
CREATE INDEX IF NOT EXISTS analytics_sessions_created_idx ON public.analytics_sessions(created_at);
CREATE INDEX IF NOT EXISTS analytics_sessions_active_idx ON public.analytics_sessions(last_seen) WHERE NOT is_bot AND NOT is_test;
CREATE INDEX IF NOT EXISTS pix_orders_paid_time_idx ON public.pix_orders(paid_at) WHERE status='pago' AND payment_verified_at IS NOT NULL;
CREATE TABLE public.payment_observations (id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, order_id uuid NOT NULL REFERENCES public.pix_orders(id), provider text NOT NULL, source text NOT NULL, outcome text NOT NULL, observed_at timestamptz NOT NULL DEFAULT now(), event_key text NOT NULL UNIQUE);
GRANT SELECT ON public.payment_observations TO authenticated;
GRANT ALL ON public.payment_observations TO service_role;
ALTER TABLE public.payment_observations ENABLE ROW LEVEL SECURITY;
CREATE POLICY admin_payment_observations ON public.payment_observations FOR SELECT TO authenticated USING(public.has_role(auth.uid(),'admin'));
CREATE OR REPLACE FUNCTION public.audit_pix_transition() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE event_name text; event_time timestamptz := now();
BEGIN
 IF TG_OP='INSERT' THEN event_name := 'PixRequested';
 ELSIF NEW.status='pago' AND NEW.payment_verified_at IS NOT NULL AND (OLD.status IS DISTINCT FROM 'pago' OR OLD.payment_verified_at IS NULL) THEN event_name := 'CompletePayment'; event_time := NEW.payment_verified_at;
 ELSIF NEW.payment_creation_state='ready' AND OLD.payment_creation_state IS DISTINCT FROM 'ready' AND length(coalesce(NEW.pix_qrcode,''))>0 THEN event_name := 'PlaceAnOrder';
 ELSIF NEW.payment_creation_state='rejected' AND OLD.payment_creation_state IS DISTINCT FROM 'rejected' THEN event_name := 'PaymentRejected';
 ELSIF NEW.status IN ('expirado','recusado','cancelado') AND OLD.status IS DISTINCT FROM NEW.status THEN event_name := CASE NEW.status WHEN 'expirado' THEN 'PaymentExpired' WHEN 'recusado' THEN 'PaymentRejected' ELSE 'PaymentCancelled' END;
 END IF;
 IF event_name IS NOT NULL THEN
 INSERT INTO public.analytics_events(session_id,name,value,order_id,source,event_key,created_at) VALUES(coalesce(NEW.session_id,'unattributed'),event_name,NEW.amount,NEW.id,'provider','order:'||NEW.id||':'||event_name,event_time) ON CONFLICT(event_key) WHERE event_key IS NOT NULL DO NOTHING;
 INSERT INTO public.payment_observations(order_id,provider,source,outcome,event_key) VALUES(NEW.id,coalesce(NEW.provider,'unknown'),'order_transition',event_name,'order:'||NEW.id||':'||event_name) ON CONFLICT(event_key) DO NOTHING;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER audit_pix_transition AFTER INSERT OR UPDATE ON public.pix_orders FOR EACH ROW EXECUTE FUNCTION public.audit_pix_transition();
COMMENT ON COLUMN public.analytics_sessions.visitor_id IS 'Daily pseudonymous visitor; session_id is a separate inactivity-bounded visit. Legacy rows retain null visitor_id.';
REVOKE EXECUTE ON FUNCTION public.track_visit(text,text,text,text,integer,integer,text,jsonb) FROM anon,authenticated;
REVOKE EXECUTE ON FUNCTION public.touch_presence(text,text,text,text) FROM anon,authenticated;
REVOKE EXECUTE ON FUNCTION public.track_event(text,text,text,numeric) FROM anon,authenticated;
REVOKE EXECUTE ON FUNCTION public.mark_pix_paid(uuid) FROM anon,authenticated;
REVOKE EXECUTE ON FUNCTION public.mark_pix_paid_by_charge(text) FROM anon,authenticated;
GRANT EXECUTE ON FUNCTION public.track_visit(text,text,text,text,integer,integer,text,jsonb) TO service_role;