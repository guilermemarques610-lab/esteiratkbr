CREATE TYPE public.app_role AS ENUM ('admin', 'user');

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own roles readable" ON public.user_roles FOR SELECT TO authenticated USING (user_id = auth.uid());

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;

CREATE OR REPLACE FUNCTION public.grant_first_admin()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.user_roles WHERE role = 'admin') THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'admin');
  ELSE
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'user');
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER on_auth_user_created_role
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.grant_first_admin();

CREATE TABLE public.presence (
  session_id text PRIMARY KEY,
  stage text NOT NULL DEFAULT 'produto',
  path text,
  referrer text,
  last_seen timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT INSERT, UPDATE ON public.presence TO anon, authenticated;
GRANT SELECT ON public.presence TO authenticated;
GRANT ALL ON public.presence TO service_role;
ALTER TABLE public.presence ENABLE ROW LEVEL SECURITY;
CREATE POLICY "anyone can announce presence" ON public.presence FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "anyone can refresh presence" ON public.presence FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "admins read presence" ON public.presence FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.pix_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id text,
  status text NOT NULL DEFAULT 'gerado',
  amount numeric(12,2) NOT NULL DEFAULT 0,
  items jsonb NOT NULL DEFAULT '[]'::jsonb,
  customer jsonb NOT NULL DEFAULT '{}'::jsonb,
  provider text,
  created_at timestamptz NOT NULL DEFAULT now(),
  paid_at timestamptz
);
GRANT INSERT, UPDATE ON public.pix_orders TO anon, authenticated;
GRANT SELECT ON public.pix_orders TO authenticated;
GRANT ALL ON public.pix_orders TO service_role;
ALTER TABLE public.pix_orders ENABLE ROW LEVEL SECURITY;
CREATE POLICY "anyone can create pix order" ON public.pix_orders FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "anyone can update own pix order" ON public.pix_orders FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "admins read pix orders" ON public.pix_orders FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.pix_providers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  kind text NOT NULL DEFAULT 'custom',
  enabled boolean NOT NULL DEFAULT false,
  api_url text,
  api_key text,
  webhook_url text,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.pix_providers TO authenticated;
GRANT ALL ON public.pix_providers TO service_role;
ALTER TABLE public.pix_providers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admins manage pix providers" ON public.pix_providers FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END;
$$;
CREATE TRIGGER pix_providers_touch BEFORE UPDATE ON public.pix_providers
FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE INDEX presence_last_seen_idx ON public.presence (last_seen DESC);
CREATE INDEX pix_orders_created_idx ON public.pix_orders (created_at DESC);