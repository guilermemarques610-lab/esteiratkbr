ALTER TABLE public.pix_orders ADD COLUMN IF NOT EXISTS payment_attempt_key text;
ALTER TABLE public.pix_orders ADD COLUMN IF NOT EXISTS payment_creation_state text NOT NULL DEFAULT 'legacy';
CREATE UNIQUE INDEX IF NOT EXISTS pix_orders_payment_attempt_unique ON public.pix_orders (payment_attempt_key) WHERE payment_attempt_key IS NOT NULL;
COMMENT ON COLUMN public.pix_orders.payment_attempt_key IS 'Server-enforced checkout attempt key to prevent duplicate charges on retry.';
COMMENT ON COLUMN public.pix_orders.payment_creation_state IS 'legacy, creating, ready, failed or unknown; unknown charges require reconciliation before another POST.';