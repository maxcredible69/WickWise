-- One take profit per analysis (was two) and a break even level.
alter table public.analyses rename column tp1 to take_profit;
alter table public.analyses drop column tp2;
alter table public.analyses add column break_even numeric;
