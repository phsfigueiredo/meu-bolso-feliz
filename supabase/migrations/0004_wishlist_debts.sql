-- =====================================================================
-- Migração: lista de "dívidas antigas que quero quitar um dia"
-- Não interfere no cálculo de saúde/renda; é uma wishlist paralela.
--
-- Como aplicar:
--   Supabase Dashboard → SQL Editor → New query → cole tudo → Run
-- =====================================================================

create table if not exists public.wishlist_debts (
  id           text        primary key,
  user_id      uuid        not null default auth.uid() references auth.users(id) on delete cascade,
  name         text        not null,
  amount       numeric     not null check (amount >= 0),
  notes        text,
  priority     int         not null default 3 check (priority between 1 and 5),
  is_paid      boolean     not null default false,
  target_date  text,        -- 'YYYY-MM' opcional
  created_at   timestamptz not null default now()
);
create index if not exists wishlist_debts_user_idx on public.wishlist_debts(user_id, is_paid);

alter table public.wishlist_debts enable row level security;
drop policy if exists wishlist_debts_owner_all on public.wishlist_debts;
create policy wishlist_debts_owner_all on public.wishlist_debts
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
