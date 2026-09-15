CREATE TABLE public.email_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  position integer NOT NULL DEFAULT 1,
  name text NOT NULL,
  subject text NOT NULL,
  body text NOT NULL,
  delay_hours numeric NOT NULL DEFAULT 0,
  enabled boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.email_templates TO authenticated;
GRANT ALL ON public.email_templates TO service_role;
ALTER TABLE public.email_templates ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admins manage email templates" ON public.email_templates FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE TRIGGER email_templates_touch BEFORE UPDATE ON public.email_templates
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE TABLE public.email_queue (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid REFERENCES public.pix_orders(id) ON DELETE CASCADE,
  template_id uuid REFERENCES public.email_templates(id) ON DELETE SET NULL,
  to_email text NOT NULL,
  subject text NOT NULL,
  body text NOT NULL,
  send_at timestamptz NOT NULL DEFAULT now(),
  status text NOT NULL DEFAULT 'pendente',
  error text,
  sent_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX email_queue_pending_idx ON public.email_queue (status, send_at);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.email_queue TO authenticated;
GRANT ALL ON public.email_queue TO service_role;
ALTER TABLE public.email_queue ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admins manage email queue" ON public.email_queue FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

ALTER TABLE public.pix_orders
  ADD COLUMN email text,
  ADD COLUMN tracking_code text,
  ADD COLUMN tracking_url text;

ALTER TABLE public.tracking_settings
  ADD COLUMN tiktok_access_token text,
  ADD COLUMN tiktok_events_api_enabled boolean NOT NULL DEFAULT false;

REVOKE SELECT ON public.tracking_settings FROM anon;
GRANT SELECT (id, tiktok_pixel_id, tiktok_enabled, tiktok_test_event_code, updated_at) ON public.tracking_settings TO anon;

INSERT INTO public.email_templates (position, name, subject, body, delay_hours, enabled) VALUES
 (1, 'Compra aprovada', 'Parabéns, {{nome}}! Sua compra na Creamy foi aprovada 💖',
  E'Olá {{nome}},\n\nSua compra na loja Creamy foi aprovada com sucesso!\n\nPedido: {{pedido}}\nValor: {{valor}}\nItens: {{itens}}\n\nJá começamos a preparar seu pacote. Em breve enviamos o código de rastreio.\n\nEquipe Creamy Skincare', 0, true),
 (2, 'Pedido em preparação', 'Seu pedido {{pedido}} já está sendo embalado 📦',
  E'Olá {{nome}},\n\nBoas notícias: seu pedido {{pedido}} já está sendo embalado no nosso centro de distribuição.\n\nAssim que ele for postado, você recebe o código de rastreio por aqui.\n\nEquipe Creamy Skincare', 2, true),
 (3, 'Pedido enviado com rastreio', 'Seu pedido foi enviado! Código de rastreio: {{rastreio}}',
  E'Olá {{nome}},\n\nSeu pedido {{pedido}} foi enviado!\n\nCódigo de rastreio: {{rastreio}}\nAcompanhe aqui: {{link_rastreio}}\n\nQualquer dúvida, responda este e-mail.\n\nEquipe Creamy Skincare', 24, true);

CREATE OR REPLACE FUNCTION public.enqueue_order_emails(_order_id uuid)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  o public.pix_orders;
  t public.email_templates;
  dest text;
  nome text;
  itens text;
  inserted integer := 0;
BEGIN
  SELECT * INTO o FROM public.pix_orders WHERE id = _order_id;
  IF o.id IS NULL THEN RETURN 0; END IF;

  dest := coalesce(nullif(o.email, ''), nullif(o.customer->>'email', ''));
  IF dest IS NULL THEN RETURN 0; END IF;
  IF EXISTS (SELECT 1 FROM public.email_queue WHERE order_id = _order_id) THEN RETURN 0; END IF;

  nome := coalesce(nullif(o.customer->>'nome', ''), 'cliente');
  SELECT string_agg(coalesce(i->>'title','item') || ' x' || coalesce(i->>'quantity','1'), ', ')
    INTO itens FROM jsonb_array_elements(coalesce(o.items, '[]'::jsonb)) i;

  FOR t IN SELECT * FROM public.email_templates WHERE enabled ORDER BY position LOOP
    INSERT INTO public.email_queue (order_id, template_id, to_email, subject, body, send_at)
    VALUES (
      o.id, t.id, dest,
      replace(replace(replace(t.subject, '{{nome}}', nome), '{{pedido}}', left(o.id::text, 8)), '{{rastreio}}', coalesce(o.tracking_code, 'em processamento')),
      replace(replace(replace(replace(replace(t.body,
        '{{nome}}', nome),
        '{{pedido}}', left(o.id::text, 8)),
        '{{valor}}', 'R$ ' || to_char(o.amount, 'FM999999990.00')),
        '{{itens}}', coalesce(itens, '')),
        '{{rastreio}}', coalesce(o.tracking_code, 'em processamento')),
      coalesce(o.paid_at, now()) + (t.delay_hours || ' hours')::interval
    );
    inserted := inserted + 1;
  END LOOP;

  RETURN inserted;
END;
$$;
GRANT EXECUTE ON FUNCTION public.enqueue_order_emails(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.mark_pix_paid(_order_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE updated integer;
BEGIN
  UPDATE public.pix_orders
  SET status = 'pago', paid_at = now()
  WHERE id = _order_id AND status = 'gerado';
  GET DIAGNOSTICS updated = ROW_COUNT;
  IF updated > 0 THEN
    PERFORM public.enqueue_order_emails(_order_id);
  END IF;
END;
$$;