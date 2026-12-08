-- FINORA: recoverable trash for transactions, budgets, and savings goals
alter table public.transactions
  add column if not exists deleted_at timestamptz;

alter table public.budgets
  add column if not exists deleted_at timestamptz;

alter table public.savings_goals
  add column if not exists deleted_at timestamptz;

create index if not exists transactions_user_deleted_date_idx
  on public.transactions (user_id, deleted_at, transaction_date desc);

create index if not exists budgets_user_deleted_month_idx
  on public.budgets (user_id, deleted_at, budget_month desc);

create index if not exists savings_goals_user_deleted_idx
  on public.savings_goals (user_id, deleted_at, created_at desc);
