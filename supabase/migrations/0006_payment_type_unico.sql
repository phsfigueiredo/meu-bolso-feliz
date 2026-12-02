alter table public.expenses drop constraint if exists expenses_payment_type_check;
alter table public.expenses
  add constraint expenses_payment_type_check
  check (payment_type in ('recorrente', 'parcelado', 'unico'));
