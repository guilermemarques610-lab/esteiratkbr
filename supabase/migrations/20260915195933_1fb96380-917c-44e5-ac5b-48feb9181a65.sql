REVOKE ALL ON FUNCTION public.mark_pix_paid(uuid) FROM anon, authenticated;
REVOKE ALL ON FUNCTION public.enqueue_order_emails(uuid) FROM anon, authenticated;
REVOKE ALL ON FUNCTION public.grant_first_admin() FROM anon, authenticated;
REVOKE ALL ON FUNCTION public.touch_updated_at() FROM anon, authenticated;
REVOKE ALL ON FUNCTION public.touch_presence(text, text, text, text) FROM authenticated;
REVOKE ALL ON FUNCTION public.claim_admin() FROM anon;
REVOKE ALL ON FUNCTION public.has_role(uuid, app_role) FROM anon;