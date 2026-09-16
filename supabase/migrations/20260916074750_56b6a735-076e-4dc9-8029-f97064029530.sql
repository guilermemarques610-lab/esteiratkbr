-- 1) tracking_settings: no public read (contains tiktok_access_token)
DROP POLICY IF EXISTS tracking_settings_public_read ON public.tracking_settings;
CREATE POLICY tracking_settings_admin_read ON public.tracking_settings
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'::app_role));
REVOKE SELECT ON public.tracking_settings FROM anon;
GRANT SELECT, INSERT, UPDATE ON public.tracking_settings TO authenticated;
GRANT ALL ON public.tracking_settings TO service_role;

-- 2) presence: remove permissive direct writes; only the validating RPC may write
DROP POLICY IF EXISTS "anyone can announce presence" ON public.presence;
DROP POLICY IF EXISTS "anyone can refresh presence" ON public.presence;
REVOKE INSERT, UPDATE, DELETE ON public.presence FROM anon, authenticated;
GRANT ALL ON public.presence TO service_role;

-- 3) pix_orders: keep creation/confirmation server-side only
REVOKE INSERT, UPDATE, DELETE ON public.pix_orders FROM anon, authenticated;
GRANT ALL ON public.pix_orders TO service_role;
REVOKE EXECUTE ON FUNCTION public.create_pix_order(text, numeric, jsonb, jsonb, text) FROM anon, authenticated, public;
REVOKE EXECUTE ON FUNCTION public.mark_pix_paid(uuid) FROM anon, authenticated, public;
REVOKE EXECUTE ON FUNCTION public.mark_pix_paid_by_charge(text) FROM anon, authenticated, public;

-- 4) other SECURITY DEFINER functions: least privilege
REVOKE EXECUTE ON FUNCTION public.enqueue_order_emails(uuid) FROM anon, authenticated, public;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, app_role) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.claim_admin() FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.touch_presence(text, text, text, text) FROM public;
GRANT EXECUTE ON FUNCTION public.touch_presence(text, text, text, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, app_role) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.claim_admin() TO authenticated;