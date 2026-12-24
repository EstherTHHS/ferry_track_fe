-- Ferry rates: the price of one ferry day, one row per month per user.
-- A month without a row uses the most recent earlier month's rate, so rows
-- exist only for the months where the price was set.

create table public.ferry_rates (
  id          bigint generated always as identity primary key,
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  -- Always the 1st of the month the rate starts at.
  month       date not null check (extract(day from month) = 1),
  day_rate    numeric(12, 2) not null check (day_rate >= 0),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),

  -- One rate per month, per user. Also the upsert conflict target and the
  -- index behind the "latest rate up to this month" query.
  constraint ferry_rates_user_month_key unique (user_id, month)
);

create function public.ferry_rates_set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger ferry_rates_set_updated_at
before update on public.ferry_rates
for each row execute function public.ferry_rates_set_updated_at();

-- Data API access: signed-in users only, never anon.
revoke all on public.ferry_rates from anon;
grant select, insert, update, delete on public.ferry_rates to authenticated;

-- Row access: a user only ever sees and writes their own rates.
alter table public.ferry_rates enable row level security;

create policy "ferry_rates_select_own" on public.ferry_rates
for select to authenticated
using ((select auth.uid()) = user_id);

create policy "ferry_rates_insert_own" on public.ferry_rates
for insert to authenticated
with check ((select auth.uid()) = user_id);

create policy "ferry_rates_update_own" on public.ferry_rates
for update to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy "ferry_rates_delete_own" on public.ferry_rates
for delete to authenticated
using ((select auth.uid()) = user_id);
