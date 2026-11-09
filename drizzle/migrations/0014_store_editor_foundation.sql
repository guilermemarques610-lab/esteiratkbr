CREATE TABLE public.store_config (
  id text PRIMARY KEY CHECK (id IN ('draft','published')),
  content jsonb NOT NULL DEFAULT '{}'::jsonb,
  version integer NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid
);
GRANT SELECT, INSERT, UPDATE ON public.store_config TO authenticated;
GRANT ALL ON public.store_config TO service_role;
ALTER TABLE public.store_config ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admins manage store config" ON public.store_config FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

CREATE TABLE public.store_config_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  version integer NOT NULL,
  content jsonb NOT NULL,
  note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid
);
GRANT SELECT, INSERT ON public.store_config_versions TO authenticated;
GRANT ALL ON public.store_config_versions TO service_role;
ALTER TABLE public.store_config_versions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admins read store versions" ON public.store_config_versions FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(),'admin'));
CREATE POLICY "admins add store versions" ON public.store_config_versions FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(),'admin'));

INSERT INTO public.store_config (id) VALUES ('draft'),('published');