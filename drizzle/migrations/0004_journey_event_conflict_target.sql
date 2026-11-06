CREATE UNIQUE INDEX IF NOT EXISTS analytics_events_event_key_full_idx ON public.analytics_events(event_key);
REVOKE EXECUTE ON FUNCTION public.track_visit(text,text,text,text,integer,integer,text,jsonb) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.touch_presence(text,text,text,text) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.track_event(text,text,text,numeric) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.mark_pix_paid(uuid) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.mark_pix_paid_by_charge(text) FROM PUBLIC;