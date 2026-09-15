create or replace function public.touch_presence(_session_id text, _stage text, _path text, _referrer text default null)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if _session_id is null or length(_session_id) = 0 or length(_session_id) > 100 then
    raise exception 'invalid session';
  end if;
  if _stage not in ('produto','carrinho','checkout','pagamento') then
    raise exception 'invalid stage';
  end if;

  insert into public.presence (session_id, stage, path, referrer, last_seen)
  values (_session_id, _stage, left(coalesce(_path,''), 300), left(coalesce(_referrer,''), 300), now())
  on conflict (session_id) do update
    set stage = excluded.stage,
        path = excluded.path,
        last_seen = now();
end;
$$;

revoke all on function public.touch_presence(text, text, text, text) from public;
grant execute on function public.touch_presence(text, text, text, text) to anon, authenticated;