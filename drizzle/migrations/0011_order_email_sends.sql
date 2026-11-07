CREATE TABLE public.order_email_sends (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid UNIQUE REFERENCES public.pix_orders(id) ON DELETE CASCADE,
  template_id uuid,
  recipient text NOT NULL,
  is_test boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'enviando' CHECK (status IN ('enviando','enviado','bloqueado','erro','voltou','reclamou')),
  error text,
  open_token text NOT NULL UNIQUE DEFAULT (replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '')),
  tracking_enabled boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  sent_at timestamptz,
  open_count integer NOT NULL DEFAULT 0,
  first_opened_at timestamptz,
  last_opened_at timestamptz,
  click_count integer NOT NULL DEFAULT 0,
  first_clicked_at timestamptz
);
CREATE INDEX order_email_sends_created_idx ON public.order_email_sends (created_at DESC);
CREATE INDEX order_email_sends_recipient_idx ON public.order_email_sends (lower(recipient));

GRANT SELECT ON public.order_email_sends TO authenticated;
GRANT ALL ON public.order_email_sends TO service_role;

ALTER TABLE public.order_email_sends ENABLE ROW LEVEL SECURITY;

CREATE POLICY "admins read order email sends" ON public.order_email_sends
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'::app_role));

CREATE OR REPLACE FUNCTION public.record_order_email_engagement(_token text, _kind text)
RETURNS TABLE(out_order_id uuid, out_is_test boolean)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF _token IS NULL OR _token !~ '^[a-f0-9]{64}$' THEN
    RETURN;
  END IF;
  IF _kind = 'open' THEN
    RETURN QUERY
      UPDATE public.order_email_sends s
         SET open_count = LEAST(s.open_count + 1, 100000),
             first_opened_at = COALESCE(s.first_opened_at, now()),
             last_opened_at = now()
       WHERE s.open_token = _token
      RETURNING s.order_id, s.is_test;
  ELSIF _kind = 'click' THEN
    RETURN QUERY
      UPDATE public.order_email_sends s
         SET click_count = LEAST(s.click_count + 1, 100000),
             first_clicked_at = COALESCE(s.first_clicked_at, now())
       WHERE s.open_token = _token
      RETURNING s.order_id, s.is_test;
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.record_order_email_engagement(text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_order_email_engagement(text, text) TO service_role;