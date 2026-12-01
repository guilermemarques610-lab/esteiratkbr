REVOKE ALL ON public.tracker_order_settings FROM anon, authenticated;
GRANT SELECT ON public.tracker_order_settings TO authenticated;
REVOKE ALL ON public.tracker_order_deliveries FROM anon, authenticated;
GRANT SELECT ON public.tracker_order_deliveries TO authenticated;
GRANT ALL ON public.tracker_order_settings, public.tracker_order_deliveries TO service_role;