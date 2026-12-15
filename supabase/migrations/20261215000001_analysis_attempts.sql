-- Every analysis request is recorded as an attempt before the model is called, so limits cannot be bypassed
-- by parallel requests or by failing calls. Counted toward the monthly limit and the cooldown: outcome 'ok' and
-- 'not_chart' (the model call costs money either way). Failures on our side ('error') are not counted but capped per hour.

create table public.analysis_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  created_at timestamptz not null default now(),
  outcome text not null default 'pending' check (outcome in ('pending', 'ok', 'not_chart', 'error')),
  analysis_id uuid,
  input_tokens integer,
  output_tokens integer,
  cost_usd numeric(12, 6)
);
create index analysis_attempts_user_created on public.analysis_attempts (user_id, created_at desc);

alter table public.analysis_attempts enable row level security;
create policy "attempts: select own" on public.analysis_attempts for select to authenticated using (user_id = auth.uid());
grant select on public.analysis_attempts to authenticated;
grant all on public.analysis_attempts to service_role;

-- Existing analyses count as attempts.
insert into public.analysis_attempts (user_id, created_at, outcome, analysis_id, input_tokens, output_tokens, cost_usd)
select user_id, created_at, 'ok', id, input_tokens, output_tokens, cost_usd from public.analyses;

-- Usage meter: counted attempts (successful analyses and rejected non-charts).
create or replace function public.usage_counts(period_start timestamptz)
returns table (month integer, today integer)
language sql
stable
as $$
  select
    (count(*) filter (where created_at >= period_start))::integer,
    (count(*) filter (where created_at >= date_trunc('day', now() at time zone 'utc') at time zone 'utc'))::integer
  from public.analysis_attempts
  where user_id = auth.uid() and outcome in ('ok', 'not_chart');
$$;

-- Atomic check and reservation. One call per user at a time (advisory lock), so parallel requests cannot all pass.
-- Returns status 'ok' with the attempt id, or 'monthly_limit' / 'rate_limited' without reserving.
create or replace function public.reserve_analysis(
  p_user uuid,
  p_period_start timestamptz,
  p_monthly integer,
  p_cooldown_seconds integer,
  p_max_errors_per_hour integer
)
returns table (status text, attempt_id uuid)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
begin
  perform pg_advisory_xact_lock(hashtext(p_user::text));

  -- A request that never finished (function timeout, crash) stops blocking after three minutes.
  update analysis_attempts set outcome = 'error'
   where user_id = p_user and outcome = 'pending' and created_at < now() - interval '3 minutes';

  if exists (select 1 from analysis_attempts where user_id = p_user and outcome = 'pending') then
    return query select 'rate_limited'::text, null::uuid; return;
  end if;

  if (select count(*) from analysis_attempts
       where user_id = p_user and outcome in ('ok', 'not_chart') and created_at >= p_period_start) >= p_monthly then
    return query select 'monthly_limit'::text, null::uuid; return;
  end if;

  if exists (select 1 from analysis_attempts
              where user_id = p_user and outcome in ('ok', 'not_chart')
                and created_at > now() - make_interval(secs => p_cooldown_seconds)) then
    return query select 'rate_limited'::text, null::uuid; return;
  end if;

  if (select count(*) from analysis_attempts
       where user_id = p_user and outcome = 'error' and created_at > now() - interval '1 hour') >= p_max_errors_per_hour then
    return query select 'rate_limited'::text, null::uuid; return;
  end if;

  insert into analysis_attempts (user_id) values (p_user) returning id into v_id;
  return query select 'ok'::text, v_id;
end;
$$;

revoke all on function public.reserve_analysis(uuid, timestamptz, integer, integer, integer) from public, anon, authenticated;
grant execute on function public.reserve_analysis(uuid, timestamptz, integer, integer, integer) to service_role;
