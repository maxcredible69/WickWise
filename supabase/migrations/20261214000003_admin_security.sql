-- Admin security.
-- 1. Admin power lives only on the server (service role). Even a signed-in admin can no longer read other users' rows with the browser client.
-- 2. is_admin and suspended can only be changed by the server or the database owner, even if a grant is added by mistake later.
-- 3. The admin list is a server-only function.
-- 4. Every admin action is written to an append-only audit log.

-- ---------------------------------------------------------------- 1. read own rows only
drop policy if exists "profiles: read own or admin" on public.profiles;
create policy "profiles: read own" on public.profiles
  for select to authenticated using (id = auth.uid());

drop policy if exists "subscriptions: read own or admin" on public.subscriptions;
create policy "subscriptions: read own" on public.subscriptions
  for select to authenticated using (user_id = auth.uid());

drop policy if exists "analyses: read own or admin" on public.analyses;
create policy "analyses: read own" on public.analyses
  for select to authenticated using (user_id = auth.uid());

-- ---------------------------------------------------------------- 2. protect the flags
create or replace function public.protect_profile_flags()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if (new.is_admin is distinct from old.is_admin or new.suspended is distinct from old.suspended)
     and current_user not in ('postgres', 'supabase_admin', 'service_role') then
    raise exception 'is_admin and suspended can only be changed by the server';
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_protect_flags on public.profiles;
create trigger profiles_protect_flags
  before update on public.profiles
  for each row execute function public.protect_profile_flags();

-- ---------------------------------------------------------------- 3. server-only admin list
revoke execute on function public.admin_users() from public, anon, authenticated;
drop function if exists public.admin_users();

create or replace function public.admin_user_rows()
returns table (
  id uuid,
  name text,
  email text,
  plan text,
  status text,
  created_at timestamptz,
  last_sign_in_at timestamptz,
  analyses_this_month integer,
  ai_cost_this_month numeric,
  analyses_total integer,
  ai_cost_total numeric,
  last_analysis_at timestamptz,
  suspended boolean,
  is_admin boolean
)
language sql
stable
security definer
set search_path = public
as $$
  select
    p.id,
    p.name,
    u.email::text,
    s.plan,
    coalesce(s.status, 'none'),
    p.created_at,
    u.last_sign_in_at,
    (select count(*)::integer from public.analyses a where a.user_id = p.id and a.created_at >= date_trunc('month', now())),
    (select coalesce(sum(a.cost_usd), 0) from public.analyses a where a.user_id = p.id and a.created_at >= date_trunc('month', now())),
    (select count(*)::integer from public.analyses a where a.user_id = p.id),
    (select coalesce(sum(a.cost_usd), 0) from public.analyses a where a.user_id = p.id),
    (select max(a.created_at) from public.analyses a where a.user_id = p.id),
    p.suspended,
    p.is_admin
  from public.profiles p
  join auth.users u on u.id = p.id
  left join public.subscriptions s on s.user_id = p.id;
$$;

revoke all on function public.admin_user_rows() from public, anon, authenticated;
grant execute on function public.admin_user_rows() to service_role;

-- ---------------------------------------------------------------- 4. audit log (append only)
create table if not exists public.admin_audit_log (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  admin_id uuid,
  admin_email text not null,
  action text not null,
  target_user_id uuid,
  target_email text,
  detail jsonb not null default '{}'::jsonb
);
alter table public.admin_audit_log enable row level security;
revoke all on public.admin_audit_log from public, anon, authenticated;
grant select, insert on public.admin_audit_log to service_role;
grant usage, select on sequence public.admin_audit_log_id_seq to service_role;

create or replace function public.audit_log_append_only()
returns trigger
language plpgsql
as $$
begin
  raise exception 'admin_audit_log is append only';
end;
$$;

drop trigger if exists audit_log_no_change on public.admin_audit_log;
create trigger audit_log_no_change
  before update or delete on public.admin_audit_log
  for each row execute function public.audit_log_append_only();

drop trigger if exists audit_log_no_truncate on public.admin_audit_log;
create trigger audit_log_no_truncate
  before truncate on public.admin_audit_log
  for each statement execute function public.audit_log_append_only();
