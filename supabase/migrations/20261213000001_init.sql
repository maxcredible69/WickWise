-- Wickwise initial schema: profiles, subscriptions, analyses, journal entries, chart storage.
-- Security model: Row-Level-Security on every table. The browser (role `authenticated`) may only read and write its own rows,
-- and only the columns granted below. Analyses and subscriptions are written by the server with the service role.
-- Automatic API grants are switched off in the project, so every grant here is explicit.

-- ---------------------------------------------------------------- profiles

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null default '',
  is_admin boolean not null default false,
  suspended boolean not null default false,
  settings jsonb not null default jsonb_build_object(
    'accountSize', 25000,
    'defaultRiskPct', 1,
    'timezone', 'UTC',
    'currency', 'USD',
    'language', 'en',
    'theme', 'system',
    'timeFormat', '24h',
    'numberFormat', 'en',
    'defaultInstrument', 'EURUSD'
  ),
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;

-- Needs the profiles table, so it is created here (SQL functions are checked when created).
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select is_admin from public.profiles where id = auth.uid()), false);
$$;


create policy "profiles: read own or admin" on public.profiles
  for select to authenticated using (id = auth.uid() or public.is_admin());
create policy "profiles: update own" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- A profile row is created for every new auth user.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'name', ''));
  insert into public.subscriptions (user_id) values (new.id);
  return new;
end;
$$;

-- ---------------------------------------------------------------- subscriptions (written by the server only)

create table public.subscriptions (
  user_id uuid primary key references auth.users (id) on delete cascade,
  plan text check (plan in ('pro', 'ultra')),
  status text not null default 'none' check (status in ('active', 'past_due', 'canceled', 'none')),
  stripe_customer_id text unique,
  stripe_subscription_id text unique,
  period_start timestamptz,
  period_end timestamptz,
  pending_plan text check (pending_plan in ('pro', 'ultra')),
  updated_at timestamptz not null default now()
);
alter table public.subscriptions enable row level security;

create policy "subscriptions: read own or admin" on public.subscriptions
  for select to authenticated using (user_id = auth.uid() or public.is_admin());

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------- analyses (written by the analysis route only)

create table public.analyses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  image_path text,
  context text not null default '',
  pair text not null,
  timeframe text not null default '',
  verdict text not null check (verdict in ('buy', 'sell', 'none')),
  confidence integer not null check (confidence between 0 and 100),
  entry numeric,
  stop_loss numeric,
  tp1 numeric,
  tp2 numeric,
  zones jsonb not null default '[]',
  reasons jsonb not null default '[]',
  invalidation text not null default '',
  mode text not null default 'standard' check (mode in ('standard', 'deep')),
  model text,
  input_tokens integer,
  output_tokens integer,
  cost_usd numeric(10, 6)
);
create index analyses_user_created_idx on public.analyses (user_id, created_at desc);
alter table public.analyses enable row level security;

create policy "analyses: read own or admin" on public.analyses
  for select to authenticated using (user_id = auth.uid() or public.is_admin());
create policy "analyses: delete own" on public.analyses
  for delete to authenticated using (user_id = auth.uid());

-- ---------------------------------------------------------------- journal entries

create table public.journal_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  date timestamptz not null default now(),
  pair text not null,
  direction text not null check (direction in ('buy', 'sell')),
  entry numeric not null,
  stop_loss numeric not null,
  take_profit numeric not null,
  result text not null default 'open' check (result in ('win', 'loss', 'breakeven', 'open')),
  pnl numeric,
  notes text not null default '',
  analysis_id uuid references public.analyses (id) on delete set null,
  created_at timestamptz not null default now()
);
create index journal_user_date_idx on public.journal_entries (user_id, date desc);
-- One journal entry per analysis.
create unique index journal_analysis_unique on public.journal_entries (analysis_id) where analysis_id is not null;
alter table public.journal_entries enable row level security;

create policy "journal: read own" on public.journal_entries
  for select to authenticated using (user_id = auth.uid());
create policy "journal: insert own" on public.journal_entries
  for insert to authenticated with check (user_id = auth.uid());
create policy "journal: update own" on public.journal_entries
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "journal: delete own" on public.journal_entries
  for delete to authenticated using (user_id = auth.uid());

-- ---------------------------------------------------------------- usage and admin helpers

-- Analyses this billing period and today (UTC), for the signed-in user.
create or replace function public.usage_counts(period_start timestamptz)
returns table (month integer, today integer)
language sql
stable
as $$
  select
    (count(*) filter (where created_at >= period_start))::integer,
    (count(*) filter (where created_at >= date_trunc('day', now() at time zone 'utc') at time zone 'utc'))::integer
  from public.analyses
  where user_id = auth.uid();
$$;

-- Admin overview. Returns nothing for non-admins.
create or replace function public.admin_users()
returns table (
  id uuid,
  name text,
  email text,
  plan text,
  status text,
  created_at timestamptz,
  analyses_this_month integer,
  ai_cost_this_month numeric,
  suspended boolean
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
    (select count(*)::integer from public.analyses a where a.user_id = p.id and a.created_at >= date_trunc('month', now())),
    (select coalesce(sum(a.cost_usd), 0) from public.analyses a where a.user_id = p.id and a.created_at >= date_trunc('month', now())),
    p.suspended
  from public.profiles p
  join auth.users u on u.id = p.id
  left join public.subscriptions s on s.user_id = p.id
  where public.is_admin();
$$;

-- ---------------------------------------------------------------- grants (explicit, nothing is exposed by default)

grant usage on schema public to authenticated, service_role;

grant select on public.profiles to authenticated;
grant update (name, settings) on public.profiles to authenticated;

grant select on public.subscriptions to authenticated;
grant select, delete on public.analyses to authenticated;
grant select, insert, update, delete on public.journal_entries to authenticated;

grant execute on function public.is_admin() to authenticated;
grant execute on function public.usage_counts(timestamptz) to authenticated;
grant execute on function public.admin_users() to authenticated;

-- The server (service role) does everything else: writing analyses and subscriptions, deleting accounts.
grant all on public.profiles, public.subscriptions, public.analyses, public.journal_entries to service_role;
grant execute on all functions in schema public to service_role;

-- ---------------------------------------------------------------- storage: private bucket for chart screenshots

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('charts', 'charts', false, 10485760, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do nothing;

-- Files live under {user_id}/... . Owners can read and delete their own; uploads happen through the server.
create policy "charts: read own" on storage.objects
  for select to authenticated using (bucket_id = 'charts' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "charts: delete own" on storage.objects
  for delete to authenticated using (bucket_id = 'charts' and (storage.foldername(name))[1] = auth.uid()::text);
