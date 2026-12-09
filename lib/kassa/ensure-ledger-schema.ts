import pg from "pg";
import { getSslConfigForDatabaseUrl } from "@/lib/db/connection";

/**
 * Storno va oy yopish ustunlari — har bir (filial) bazada birinchi kassa so'rovidan oldin
 * avtomatik qo'llanadi. Matn supabase/migrations/20261210120000_kassa_storno_period_close.sql va
 * 20261211120000_kassa_period_report.sql bilan bir xil.
 */
const MIGRATION_FILES = [
  "20261210120000_kassa_storno_period_close.sql",
  "20261211120000_kassa_period_report.sql",
];

export const KASSA_LEDGER_SQL = `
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
  month text primary key check (month ~ '^\\d{4}-\\d{2}$'),
  closed_by_id text not null references kassa.users(id),
  closed_at timestamptz not null default now(),
  note text
);

-- 20261211120000_kassa_period_report.sql
alter table kassa.period_closes
  add column if not exists report jsonb;
`;

const ready = new Map<string, Promise<void>>();

async function apply(url: string) {
  const client = new pg.Client({ connectionString: url, ssl: getSslConfigForDatabaseUrl(url) });
  await client.connect();
  try {
    const done = async () => {
      const { rows } = await client.query(
        `select
           exists(select 1 from information_schema.columns
                  where table_schema = 'kassa' and table_name = 'invoice_payments' and column_name = 'recorded_at') as cols,
           exists(select 1 from information_schema.columns
                  where table_schema = 'kassa' and table_name = 'period_closes' and column_name = 'report') as closes`
      );
      return Boolean(rows[0]?.cols && rows[0]?.closes);
    };
    if (await done()) return;

    // Kassa sxemasi umuman yo'q baza (masalan, bo'sh test bazasi) — tegmaymiz.
    const { rows } = await client.query(`select to_regclass('kassa.invoice_payments') is not null as t`);
    if (!rows[0]?.t) return;

    await client.query("begin");
    try {
      await client.query(`select pg_advisory_xact_lock(hashtext('kassa-ledger-schema'))`);
      if (!(await done())) {
        await client.query(KASSA_LEDGER_SQL);
      }
      await client.query(`
        create table if not exists public._schema_migrations (
          filename text primary key,
          applied_at timestamptz not null default now()
        );
      `);
      for (const file of MIGRATION_FILES) {
        await client.query(
          `insert into public._schema_migrations (filename) values ($1) on conflict (filename) do nothing`,
          [file]
        );
      }
      await client.query("commit");
    } catch (error) {
      await client.query("rollback");
      throw error;
    }
  } finally {
    await client.end();
  }
}

export function ensureKassaLedgerSchema(url: string): Promise<void> {
  let p = ready.get(url);
  if (!p) {
    p = apply(url).catch((error) => {
      ready.delete(url);
      throw error;
    });
    ready.set(url, p);
  }
  return p;
}
