ALTER TABLE public.pix_orders ADD COLUMN vantra_enabled boolean NOT NULL DEFAULT false, ADD COLUMN purchase_role text, ADD COLUMN offer_index integer, ADD COLUMN parent_transaction_id text, ADD COLUMN campaign_params jsonb NOT NULL DEFAULT '{}'::jsonb;
CREATE TABLE public.vantra_deliveries (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), order_id uuid NOT NULL REFERENCES public.pix_orders(id), transaction_id text NOT NULL, status text NOT NULL CHECK (status IN ('pending','paid','refunded','cancelled')), payload jsonb NOT NULL, attempts integer NOT NULL DEFAULT 0, next_attempt_at timestamptz NOT NULL DEFAULT now(), delivered_at timestamptz, locked_until timestamptz, created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(order_id,status)
);
GRANT ALL ON public.vantra_deliveries TO service_role;
ALTER TABLE public.vantra_deliveries ENABLE ROW LEVEL SECURITY;
CREATE INDEX vantra_due_delivery_idx ON public.vantra_deliveries(next_attempt_at) WHERE delivered_at IS NULL;
CREATE OR REPLACE FUNCTION public.enqueue_vantra_delivery() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE event_status text; body jsonb; product jsonb;
BEGIN
 IF NOT NEW.vantra_enabled OR NEW.charge_id IS NULL OR NEW.pix_qrcode IS NULL THEN RETURN NEW; END IF;
 IF NEW.status = 'pago' AND NEW.payment_verified_at IS NOT NULL THEN event_status := 'paid';
 ELSIF NEW.status IN ('cancelado','expirado','recusado') THEN event_status := 'cancelled';
 ELSE event_status := 'pending'; END IF;
 product := NEW.items->0;
 body := jsonb_build_object('schema','vantra.checkout.v1','event_id',NEW.id::text || ':' || event_status,'transaction_id',NEW.charge_id,'status',event_status,'amount',NEW.amount,'currency','BRL','purchase_role',COALESCE(NEW.purchase_role,'additional'),'product_id',product->>'id','product_name',product->>'title','customer',jsonb_build_object('email',COALESCE(NEW.email,NEW.customer->>'email'),'phone',NEW.customer->>'telefone'),'utm_source',COALESCE(NEW.campaign_params->>'utm_source',NEW.customer->>'utm_source',''),'utm_medium',COALESCE(NEW.campaign_params->>'utm_medium',NEW.customer->>'utm_medium',''),'utm_campaign',COALESCE(NEW.campaign_params->>'utm_campaign',NEW.customer->>'utm_campaign',''),'utm_content',COALESCE(NEW.campaign_params->>'utm_content',NEW.customer->>'utm_content',''),'utm_term',COALESCE(NEW.campaign_params->>'utm_term',NEW.customer->>'utm_term',''),'ttclid',COALESCE(NEW.campaign_params->>'ttclid',NEW.customer->>'ttclid',''));
 IF event_status = 'paid' THEN body := body || jsonb_build_object('paid_at',NEW.paid_at); END IF;
 IF NEW.offer_index IS NOT NULL THEN body := body || jsonb_build_object('offer_index',NEW.offer_index); END IF;
 IF NEW.parent_transaction_id IS NOT NULL THEN body := body || jsonb_build_object('parent_transaction_id',NEW.parent_transaction_id); END IF;
 INSERT INTO public.vantra_deliveries(order_id,transaction_id,status,payload) VALUES(NEW.id,NEW.charge_id,event_status,body) ON CONFLICT(order_id,status) DO NOTHING;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.enqueue_vantra_delivery() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER vantra_order_transition AFTER INSERT OR UPDATE OF charge_id,pix_qrcode,status,payment_verified_at ON public.pix_orders FOR EACH ROW EXECUTE FUNCTION public.enqueue_vantra_delivery();
CREATE OR REPLACE FUNCTION public.claim_vantra_deliveries(_order_id uuid DEFAULT NULL) RETURNS SETOF public.vantra_deliveries LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
 UPDATE public.vantra_deliveries SET locked_until = now() + interval '2 minutes', attempts = attempts + 1
 WHERE id IN (SELECT d.id FROM public.vantra_deliveries d WHERE d.delivered_at IS NULL AND d.next_attempt_at <= now() AND (d.locked_until IS NULL OR d.locked_until < now()) AND (_order_id IS NULL OR d.order_id = _order_id) AND NOT EXISTS (SELECT 1 FROM public.vantra_deliveries earlier WHERE earlier.order_id=d.order_id AND earlier.delivered_at IS NULL AND earlier.created_at < d.created_at) ORDER BY d.created_at LIMIT 20 FOR UPDATE SKIP LOCKED) RETURNING *;
$$;
REVOKE ALL ON FUNCTION public.claim_vantra_deliveries(uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.claim_vantra_deliveries(uuid) TO service_role;