CREATE FUNCTION public.tracker_retry_lifecycle() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 PERFORM cron.alter_job(3, active := EXISTS(SELECT 1 FROM public.tracker_order_settings WHERE enabled) AND EXISTS(SELECT 1 FROM public.tracker_order_deliveries WHERE state IN ('pending','retry','pending_credits')));
 RETURN NULL;
END $$;
REVOKE ALL ON FUNCTION public.tracker_retry_lifecycle() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER tracker_retry_queue_lifecycle AFTER INSERT OR UPDATE ON public.tracker_order_deliveries FOR EACH STATEMENT EXECUTE FUNCTION public.tracker_retry_lifecycle();
CREATE TRIGGER tracker_retry_settings_lifecycle AFTER UPDATE ON public.tracker_order_settings FOR EACH STATEMENT EXECUTE FUNCTION public.tracker_retry_lifecycle();
SELECT cron.alter_job(3, active := false);