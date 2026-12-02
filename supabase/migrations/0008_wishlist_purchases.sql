create table if not exists public.wishlist_purchases (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null,
  amount numeric not null check (amount >= 0),
  month int not null check (month between 1 and 12),
  year int not null,
  is_purchased boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists wishlist_purchases_user_period_idx
  on public.wishlist_purchases(user_id, year, month);
alter table public.wishlist_purchases enable row level security;
drop policy if exists wishlist_purchases_owner_all on public.wishlist_purchases;
create policy wishlist_purchases_owner_all on public.wishlist_purchases
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());
