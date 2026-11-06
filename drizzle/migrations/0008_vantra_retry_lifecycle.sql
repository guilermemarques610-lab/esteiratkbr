CREATE OR REPLACE FUNCTION public.vantra_retry_lifecycle() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
 PERFORM cron.alter_job(1, active := EXISTS(SELECT 1 FROM public.vantra_deliveries WHERE delivered_at IS NULL));
 RETURN NULL;
END $$;
REVOKE ALL ON FUNCTION public.vantra_retry_lifecycle() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER vantra_retry_pending_lifecycle AFTER INSERT OR UPDATE OF delivered_at ON public.vantra_deliveries FOR EACH STATEMENT EXECUTE FUNCTION public.vantra_retry_lifecycle();