REVOKE ALL ON public.email_templates FROM anon;
REVOKE ALL ON public.email_queue FROM anon;
REVOKE TRUNCATE, REFERENCES, TRIGGER ON public.email_templates FROM authenticated;
REVOKE TRUNCATE, REFERENCES, TRIGGER ON public.email_queue FROM authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.email_templates TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.email_queue TO authenticated;
GRANT ALL ON public.email_templates TO service_role;
GRANT ALL ON public.email_queue TO service_role;