drop policy if exists "admins read analytics events" on public.analytics_events;
create policy "admins read analytics events" on public.analytics_events for select to authenticated using ((select public.has_role((select auth.uid()), 'admin'::app_role)));
drop policy if exists "admins read analytics sessions" on public.analytics_sessions;
create policy "admins read analytics sessions" on public.analytics_sessions for select to authenticated using ((select public.has_role((select auth.uid()), 'admin'::app_role)));

create or replace function public.admin_analytics_rows(_since timestamptz, _until timestamptz)
returns json language plpgsql stable security definer set search_path = public set statement_timeout = '25s' as $$
declare s json; e json;
begin
  if not public.has_role(auth.uid(), 'admin'::app_role) then raise exception 'Acesso restrito.'; end if;
  select coalesce(json_agg(t order by t.created_at desc), '[]'::json) into s from (
    select session_id,visitor_id,browser,attribution,created_at,last_seen,entry_path,referrer,utm_source,utm_campaign,utm_content,ttclid,device,max_stage,stage_rank,max_scroll,seconds,country,region,city,is_bot
    from analytics_sessions where created_at >= _since and created_at < _until and not is_bot and not is_test) t;
  select coalesce(json_agg(t), '[]'::json) into e from (
    select ev.name, ev.session_id, ev.created_at, ev.path, ev.order_id, ev.source
    from analytics_events ev join analytics_sessions ss on ss.session_id = ev.session_id
    where ev.created_at >= _since and ev.created_at < _until
      and ss.created_at >= _since and ss.created_at < _until and not ss.is_bot and not ss.is_test
    order by ev.created_at desc) t;
  return json_build_object('sessions', s, 'events', e);
end $$;
revoke all on function public.admin_analytics_rows(timestamptz, timestamptz) from public, anon;
grant execute on function public.admin_analytics_rows(timestamptz, timestamptz) to authenticated;