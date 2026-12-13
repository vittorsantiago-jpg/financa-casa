-- Divisão personalizada (%): split_type passa a aceitar 'percent' e ganha a coluna split_pct.
-- split_pct = % de quem está em split_member; o outro paga o resto.
-- Seguro para rodar mais de uma vez.

-- 1) Remove a regra antiga de split_type (qualquer que seja o nome dela)
do $$
declare r record;
begin
  for r in
    select c.conrelid::regclass as tbl, c.conname
    from pg_constraint c
    join pg_attribute a on a.attrelid = c.conrelid and a.attnum = any(c.conkey)
    where c.contype = 'c'
      and a.attname = 'split_type'
      and c.conrelid in (
        'public.fixed_bills'::regclass, 'public.expenses'::regclass,
        'public.card_transactions'::regclass, 'public.card_installment_plans'::regclass,
        'public.debts'::regclass)
  loop
    execute format('alter table %s drop constraint %I', r.tbl, r.conname);
  end loop;
end $$;

-- 2) Colunas novas
alter table public.fixed_bills            add column if not exists split_pct numeric;
alter table public.expenses               add column if not exists split_pct numeric;
alter table public.card_transactions      add column if not exists split_pct numeric;
alter table public.card_installment_plans add column if not exists split_pct numeric;
alter table public.debts                  add column if not exists split_pct numeric;
alter table public.debts                  add column if not exists split_member text;

-- 3) Novas regras
alter table public.fixed_bills            drop constraint if exists fixed_bills_split_chk;
alter table public.fixed_bills            add  constraint fixed_bills_split_chk check (split_type in ('half','specific','percent') and (split_pct is null or (split_pct >= 0 and split_pct <= 100)));
alter table public.expenses               drop constraint if exists expenses_split_chk;
alter table public.expenses               add  constraint expenses_split_chk check (split_type in ('half','specific','percent') and (split_pct is null or (split_pct >= 0 and split_pct <= 100)));
alter table public.card_transactions      drop constraint if exists card_transactions_split_chk;
alter table public.card_transactions      add  constraint card_transactions_split_chk check (split_type in ('half','specific','percent') and (split_pct is null or (split_pct >= 0 and split_pct <= 100)));
alter table public.card_installment_plans drop constraint if exists card_installment_plans_split_chk;
alter table public.card_installment_plans add  constraint card_installment_plans_split_chk check (split_type in ('half','specific','percent') and (split_pct is null or (split_pct >= 0 and split_pct <= 100)));
alter table public.debts                  drop constraint if exists debts_split_chk;
alter table public.debts                  add  constraint debts_split_chk check (split_type in ('half','specific','percent') and (split_pct is null or (split_pct >= 0 and split_pct <= 100)));
