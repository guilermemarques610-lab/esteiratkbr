create or replace function public.claim_admin()
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  has_any boolean;
begin
  if uid is null then
    return false;
  end if;

  select exists (select 1 from public.user_roles where role = 'admin') into has_any;

  if not has_any then
    insert into public.user_roles (user_id, role)
    values (uid, 'admin')
    on conflict (user_id, role) do nothing;
    return true;
  end if;

  return public.has_role(uid, 'admin');
end;
$$;

revoke all on function public.claim_admin() from public;
grant execute on function public.claim_admin() to authenticated;