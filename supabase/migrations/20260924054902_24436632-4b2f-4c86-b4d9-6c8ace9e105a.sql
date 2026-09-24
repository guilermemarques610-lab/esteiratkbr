alter table public.analytics_sessions add column if not exists country text;
alter table public.analytics_sessions add column if not exists region text;
alter table public.analytics_sessions add column if not exists city text;
alter table public.analytics_sessions add column if not exists is_bot boolean not null default false;