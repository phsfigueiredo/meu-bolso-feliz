alter table public.incomes
  add column if not exists payment_day integer not null default 30
  check (payment_day in (15, 20, 30));
