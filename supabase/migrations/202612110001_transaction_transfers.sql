-- Allow transfer as a first-class transaction and category type.
-- Existing income/expense rows remain unchanged.
do $$
declare
  item record;
begin
  for item in
    select conrelid::regclass as table_name, conname
    from pg_constraint
    where contype = 'c'
      and conrelid in ('public.transactions'::regclass, 'public.categories'::regclass)
      and pg_get_constraintdef(oid) ilike '%type%'
  loop
    execute format('alter table %s drop constraint %I', item.table_name, item.conname);
  end loop;
end $$;

alter table public.transactions
  add constraint transactions_type_check
  check (type in ('income', 'expense', 'transfer'));

alter table public.categories
  add constraint categories_type_check
  check (type in ('income', 'expense', 'transfer'));
