CREATE TABLE public.products (
  id text PRIMARY KEY,
  title text NOT NULL,
  short_name text,
  images jsonb NOT NULL DEFAULT '[]'::jsonb,
  price numeric(10,2) NOT NULL,
  original_price numeric(10,2),
  discount_percent integer NOT NULL DEFAULT 0,
  rating numeric(2,1) NOT NULL DEFAULT 5.0,
  rating_count integer NOT NULL DEFAULT 0,
  sold_count integer NOT NULL DEFAULT 0,
  delivery_date text NOT NULL DEFAULT 'em até 7 dias úteis',
  shipping_fee numeric(10,2) NOT NULL DEFAULT 0,
  free_shipping boolean NOT NULL DEFAULT true,
  variations jsonb NOT NULL DEFAULT '[]'::jsonb,
  offers jsonb NOT NULL DEFAULT '[]'::jsonb,
  reviews jsonb NOT NULL DEFAULT '[]'::jsonb,
  source_url text,
  category text NOT NULL DEFAULT 'Geral',
  description text,
  specs jsonb NOT NULL DEFAULT '[]'::jsonb,
  store_name text,
  differentials jsonb NOT NULL DEFAULT '[]'::jsonb,
  warranty jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.products TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.products TO authenticated;
GRANT ALL ON public.products TO service_role;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
CREATE POLICY "products public read" ON public.products FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "products admin write" ON public.products FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));