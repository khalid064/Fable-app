-- FINORA: recoverable transaction trash
alter table public.transactions
  add column if not exists deleted_at timestamptz;

create index if not exists transactions_user_deleted_date_idx
  on public.transactions (user_id, deleted_at, transaction_date desc);
