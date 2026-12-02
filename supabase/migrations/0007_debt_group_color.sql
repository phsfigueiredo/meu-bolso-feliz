alter table public.debt_groups
  add column if not exists color text not null default '#3b82f6';
