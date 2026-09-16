REVOKE INSERT, UPDATE ON public.pix_orders FROM anon, authenticated;
DROP POLICY IF EXISTS "anyone can create pix order" ON public.pix_orders;
DROP POLICY IF EXISTS "anyone can update own pix order" ON public.pix_orders;
GRANT ALL ON public.pix_orders TO service_role;