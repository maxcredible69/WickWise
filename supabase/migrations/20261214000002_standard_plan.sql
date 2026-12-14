-- Third plan: Standard (15 analyses per month).
alter table public.subscriptions drop constraint if exists subscriptions_plan_check;
alter table public.subscriptions add constraint subscriptions_plan_check check (plan in ('standard', 'pro', 'ultra'));
alter table public.subscriptions drop constraint if exists subscriptions_pending_plan_check;
alter table public.subscriptions add constraint subscriptions_pending_plan_check check (pending_plan in ('standard', 'pro', 'ultra'));
