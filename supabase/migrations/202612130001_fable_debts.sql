-- FABLE: separate receivables and payables ledger
create table if not exists public.fable_debts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  record_type text not null check (record_type in ('receivable','payable')),
  person_name text not null check (char_length(trim(person_name)) between 1 and 100),
  amount numeric(14,2) not null check (amount > 0),
  due_date date,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.fable_debt_payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  debt_id uuid not null references public.fable_debts(id) on delete cascade,
  amount numeric(14,2) not null check (amount > 0),
  payment_date date not null default current_date,
  note text,
  created_at timestamptz not null default now()
);

alter table public.fable_debts enable row level security;
alter table public.fable_debt_payments enable row level security;

drop policy if exists "Users manage own FABLE debts" on public.fable_debts;
create policy "Users manage own FABLE debts" on public.fable_debts
for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage own FABLE debt payments" on public.fable_debt_payments;
create policy "Users manage own FABLE debt payments" on public.fable_debt_payments
for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create index if not exists fable_debts_user_created_idx on public.fable_debts(user_id, created_at desc);
create index if not exists fable_debt_payments_debt_date_idx on public.fable_debt_payments(debt_id, payment_date desc);

create or replace function public.validate_fable_debt_payment()
returns trigger language plpgsql security definer set search_path = public
as $$
declare
  debt_owner uuid;
  debt_amount numeric(14,2);
  already_paid numeric(14,2);
begin
  select user_id, amount into debt_owner, debt_amount
  from public.fable_debts where id = new.debt_id for update;

  if debt_owner is null or debt_owner <> new.user_id then
    raise exception 'Debt record not found for this account';
  end if;

  select coalesce(sum(amount), 0) into already_paid
  from public.fable_debt_payments where debt_id = new.debt_id;

  if already_paid + new.amount > debt_amount then
    raise exception 'Payment exceeds the remaining balance';
  end if;

  return new;
end;
$$;

drop trigger if exists fable_debt_payment_validate on public.fable_debt_payments;
create trigger fable_debt_payment_validate
before insert on public.fable_debt_payments
for each row execute function public.validate_fable_debt_payment();
