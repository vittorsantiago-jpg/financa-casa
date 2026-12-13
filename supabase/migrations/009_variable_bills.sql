-- Contas de valor variável (energia, água...) e Previsto × Realizado
alter table fixed_bills   add column if not exists is_variable boolean not null default false;
alter table bill_payments add column if not exists expected_amount numeric;
