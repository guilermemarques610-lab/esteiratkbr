ALTER TABLE public.pix_orders ADD COLUMN vantra_items jsonb;
CREATE OR REPLACE FUNCTION public.vantra_consolidated_payload() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE parts jsonb;
BEGIN
 SELECT vantra_items INTO parts FROM public.pix_orders WHERE id=NEW.order_id;
 IF parts IS NOT NULL THEN NEW.payload := NEW.payload || jsonb_build_object('items',parts); END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.vantra_consolidated_payload() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER vantra_consolidated_items BEFORE INSERT ON public.vantra_deliveries FOR EACH ROW EXECUTE FUNCTION public.vantra_consolidated_payload();