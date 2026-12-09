-- Kassa: storno (teskari yozuv) tuzatishlari va buxgalteriya oyini yopish.
-- To'lov yozuvlari endi o'zgartirilmaydi: xato summa CORRECTION yozuvi bilan tuzatiladi.
-- Runtime'da ham qo'llanadi: lib/kassa/ensure-ledger-schema.ts (filial bazalari uchun).

do $$
begin
  create type kassa."PaymentKind" as enum ('PAYMENT', 'REFUND', 'CORRECTION');
exception when duplicate_object then null;
end $$;

-- Kirim to'lovlari
alter table kassa.invoice_payments
  add column if not exists kind kassa."PaymentKind" not null default 'PAYMENT',
  add column if not exists corrects_payment_id text,
  add column if not exists reason text,
  add column if not exists recorded_at timestamptz,
  add column if not exists created_by_id text;

-- Eski qaytarishlar manfiy summa bilan yozilgan edi
update kassa.invoice_payments set kind = 'REFUND' where amount < 0 and kind = 'PAYMENT';
update kassa.invoice_payments set recorded_at = created_at where recorded_at is null;
alter table kassa.invoice_payments
  alter column recorded_at set default now(),
  alter column recorded_at set not null;

do $$
begin
  alter table kassa.invoice_payments
    add constraint invoice_payments_corrects_payment_id_fkey
    foreign key (corrects_payment_id) references kassa.invoice_payments(id) on delete cascade;
exception when duplicate_object then null;
end $$;
do $$
begin
  alter table kassa.invoice_payments
    add constraint invoice_payments_created_by_id_fkey
    foreign key (created_by_id) references kassa.users(id);
exception when duplicate_object then null;
end $$;
create index if not exists invoice_payments_corrects_payment_id_idx
  on kassa.invoice_payments (corrects_payment_id);

-- Xarajat to'lovlari
alter table kassa.expense_payments
  add column if not exists kind kassa."PaymentKind" not null default 'PAYMENT',
  add column if not exists corrects_payment_id text,
  add column if not exists reason text,
  add column if not exists recorded_at timestamptz,
  add column if not exists corrected_by_id text;

update kassa.expense_payments set recorded_at = created_at where recorded_at is null;
alter table kassa.expense_payments
  alter column recorded_at set default now(),
  alter column recorded_at set not null;

do $$
begin
  alter table kassa.expense_payments
    add constraint expense_payments_corrects_payment_id_fkey
    foreign key (corrects_payment_id) references kassa.expense_payments(id) on delete cascade;
exception when duplicate_object then null;
end $$;
do $$
begin
  alter table kassa.expense_payments
    add constraint expense_payments_corrected_by_id_fkey
    foreign key (corrected_by_id) references kassa.users(id);
exception when duplicate_object then null;
end $$;
create index if not exists expense_payments_corrects_payment_id_idx
  on kassa.expense_payments (corrects_payment_id);

-- Yopilgan oylar
create table if not exists kassa.period_closes (
  month text primary key check (month ~ '^\d{4}-\d{2}$'),
  closed_by_id text not null references kassa.users(id),
  closed_at timestamptz not null default now(),
  note text
);
