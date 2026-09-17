CREATE TABLE IF NOT EXISTS public.analytics_sessions (
  session_id text PRIMARY KEY,
  created_at timestamptz NOT NULL DEFAULT now(),
  last_seen timestamptz NOT NULL DEFAULT now(),
  entry_path text,
  referrer text,
  utm_source text,
  utm_campaign text,
  utm_content text,
  ttclid text,
  device text,
  max_stage text NOT NULL DEFAULT 'produto',
  stage_rank int NOT NULL DEFAULT 1,
  max_scroll int NOT NULL DEFAULT 0,
  seconds int NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS public.analytics_events (
  id bigserial PRIMARY KEY,
  session_id text NOT NULL,
  name text NOT NULL,
  path text,
  value numeric,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS analytics_sessions_created_at_idx ON public.analytics_sessions (created_at DESC);
CREATE INDEX IF NOT EXISTS analytics_events_created_at_idx ON public.analytics_events (created_at DESC);
CREATE INDEX IF NOT EXISTS analytics_events_name_idx ON public.analytics_events (name);

GRANT SELECT ON public.analytics_sessions TO authenticated;
GRANT SELECT ON public.analytics_events TO authenticated;
GRANT ALL ON public.analytics_sessions TO service_role;
GRANT ALL ON public.analytics_events TO service_role;
GRANT USAGE, SELECT ON SEQUENCE public.analytics_events_id_seq TO service_role;

ALTER TABLE public.analytics_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.analytics_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "admins read analytics sessions" ON public.analytics_sessions;
CREATE POLICY "admins read analytics sessions" ON public.analytics_sessions
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "admins read analytics events" ON public.analytics_events;
CREATE POLICY "admins read analytics events" ON public.analytics_events
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

CREATE OR REPLACE FUNCTION public.track_visit(
  _session_id text,
  _stage text,
  _path text,
  _referrer text DEFAULT NULL,
  _scroll int DEFAULT 0,
  _seconds int DEFAULT 0,
  _device text DEFAULT NULL,
  _utm jsonb DEFAULT '{}'::jsonb
) RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  rank int;
BEGIN
  IF _session_id IS NULL OR length(_session_id) = 0 OR length(_session_id) > 100 THEN
    RAISE EXCEPTION 'invalid session';
  END IF;
  IF _stage NOT IN ('produto','carrinho','checkout','pagamento') THEN
    RAISE EXCEPTION 'invalid stage';
  END IF;
  rank := CASE _stage WHEN 'produto' THEN 1 WHEN 'carrinho' THEN 2 WHEN 'checkout' THEN 3 ELSE 4 END;

  INSERT INTO public.presence (session_id, stage, path, referrer, last_seen)
  VALUES (_session_id, _stage, left(coalesce(_path,''), 300), left(coalesce(_referrer,''), 300), now())
  ON CONFLICT (session_id) DO UPDATE
    SET stage = excluded.stage, path = excluded.path, last_seen = now();

  INSERT INTO public.analytics_sessions AS s (
    session_id, entry_path, referrer, utm_source, utm_campaign, utm_content, ttclid,
    device, max_stage, stage_rank, max_scroll, seconds
  ) VALUES (
    _session_id,
    left(coalesce(_path,''), 300),
    left(coalesce(_referrer,''), 300),
    left(coalesce(_utm->>'utm_source',''), 120),
    left(coalesce(_utm->>'utm_campaign',''), 160),
    left(coalesce(_utm->>'utm_content',''), 160),
    left(coalesce(_utm->>'ttclid',''), 200),
    left(coalesce(_device,''), 40),
    _stage, rank,
    greatest(0, least(100, coalesce(_scroll, 0))),
    greatest(0, least(86400, coalesce(_seconds, 0)))
  )
  ON CONFLICT (session_id) DO UPDATE SET
    last_seen = now(),
    max_stage = CASE WHEN rank > s.stage_rank THEN _stage ELSE s.max_stage END,
    stage_rank = greatest(s.stage_rank, rank),
    max_scroll = greatest(s.max_scroll, greatest(0, least(100, coalesce(_scroll, 0)))),
    seconds = greatest(s.seconds, greatest(0, least(86400, coalesce(_seconds, 0))));
END;
$$;

CREATE OR REPLACE FUNCTION public.track_event(
  _session_id text,
  _name text,
  _path text DEFAULT NULL,
  _value numeric DEFAULT NULL
) RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF _session_id IS NULL OR length(_session_id) = 0 OR length(_session_id) > 100 THEN
    RAISE EXCEPTION 'invalid session';
  END IF;
  IF _name IS NULL OR length(_name) = 0 OR length(_name) > 60 THEN
    RAISE EXCEPTION 'invalid event';
  END IF;
  INSERT INTO public.analytics_events (session_id, name, path, value)
  VALUES (_session_id, _name, left(coalesce(_path,''), 300), _value);
END;
$$;

REVOKE EXECUTE ON FUNCTION public.track_visit(text, text, text, text, int, int, text, jsonb) FROM public;
GRANT EXECUTE ON FUNCTION public.track_visit(text, text, text, text, int, int, text, jsonb) TO anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.track_event(text, text, text, numeric) FROM public;
GRANT EXECUTE ON FUNCTION public.track_event(text, text, text, numeric) TO anon, authenticated;