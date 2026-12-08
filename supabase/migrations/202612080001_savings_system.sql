-- FINORA Savings Goals and Ledger
create table if not exists public.savings_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 100),
  target_amount numeric(14,2) not null check (target_amount > 0),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.savings_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  goal_id uuid not null references public.savings_goals(id) on delete cascade,
  entry_type text not null check (entry_type in ('deposit','withdrawal')),
  amount numeric(14,2) not null check (amount > 0),
  note text,
  entry_date date not null default current_date,
  created_at timestamptz not null default now()
);

alter table public.savings_goals enable row level security;
alter table public.savings_entries enable row level security;

drop policy if exists "Users manage own savings goals" on public.savings_goals;
create policy "Users manage own savings goals" on public.savings_goals
for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage own savings entries" on public.savings_entries;
create policy "Users manage own savings entries" on public.savings_entries
for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create index if not exists savings_goals_user_idx on public.savings_goals(user_id);
create index if not exists savings_entries_user_goal_date_idx on public.savings_entries(user_id, goal_id, entry_date desc);

-- Keep each ledger entry attached to a goal owned by the same user.
create or replace function public.validate_savings_entry_owner()
returns trigger language plpgsql security definer set search_path = public
as $$
declare
  goal_owner uuid;
  current_saved numeric(14,2);
begin
  select user_id into goal_owner from public.savings_goals where id = new.goal_id for update;
  if goal_owner is null or goal_owner <> new.user_id then
    raise exception 'Savings goal not found for this account';
  end if;

  if new.entry_type = 'withdrawal' then
    select coalesce(sum(case when entry_type = 'deposit' then amount else -amount end), 0)
      into current_saved
      from public.savings_entries
      where goal_id = new.goal_id;
    if current_saved < new.amount then
      raise exception 'Withdrawal exceeds the available saved amount';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists savings_entry_owner_check on public.savings_entries;
create trigger savings_entry_owner_check
before insert on public.savings_entries
for each row execute function public.validate_savings_entry_owner();
