REVOKE ALL ON FUNCTION public.track_event(text, text, text, numeric) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.track_event(text, text, text, numeric) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.track_event(text, text, text, numeric) TO service_role;