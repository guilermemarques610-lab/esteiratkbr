CREATE OR REPLACE FUNCTION public.create_pix_order(
  _session_id text,
  _amount numeric,
  _items jsonb,
  _customer jsonb DEFAULT '{}'::jsonb,
  _provider text DEFAULT NULL
) RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE new_id uuid;
BEGIN
  IF _amount IS NULL OR _amount < 0 OR _amount > 1000000 THEN
    RAISE EXCEPTION 'valor invalido';
  END IF;
  INSERT INTO public.pix_orders (session_id, status, amount, items, customer, provider)
  VALUES (left(coalesce(_session_id, 'anon'), 100), 'gerado', _amount,
          coalesce(_items, '[]'::jsonb), coalesce(_customer, '{}'::jsonb), _provider)
  RETURNING id INTO new_id;
  RETURN new_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.mark_pix_paid(_order_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.pix_orders
  SET status = 'pago', paid_at = now()
  WHERE id = _order_id AND status = 'gerado';
END;
$$;

GRANT EXECUTE ON FUNCTION public.create_pix_order(text, numeric, jsonb, jsonb, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.mark_pix_paid(uuid) TO anon, authenticated;

DROP POLICY IF EXISTS "anyone can update own pix order" ON public.pix_orders;
CREATE POLICY "admins update pix orders" ON public.pix_orders FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

DELETE FROM public.pix_orders WHERE session_id LIKE 'qa-test%';