import 'server-only';
import { getPool } from '@/lib/db/pool';
import { getActiveDatabaseUrl } from '@/lib/db/request-context';

/**
 * Kunlik ish hisobotlari — barcha rollar (xodim, administrator, kassir) kun oxirida yuboradi.
 * Jadval doim ASOSIY bazada turadi (filial xodimlari ham shu yerga yozadi) — bosh shifokor bir joydan ko'radi.
 */
const MIGRATION_FILE = '20261208120000_create_daily_work_reports.sql';

export const DAILY_REPORTS_SQL = `
create table if not exists public.daily_work_reports (
  id uuid primary key default gen_random_uuid(),
  report_date date not null,
  account_kind text not null check (account_kind in ('staff', 'admin', 'kassa')),
  user_id text not null,
  user_name text not null default '',
  role text not null default '',
  role_label text not null default '',
  category text not null default 'general' check (category in ('doctor', 'cashier', 'general')),
  clinic_id text,
  branch_db text not null default '',
  payload jsonb not null default '{}'::jsonb,
  submitted_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint daily_work_reports_one_per_day unique (account_kind, branch_db, user_id, report_date)
);
create index if not exists daily_work_reports_date_idx on public.daily_work_reports (report_date desc);
alter table public.daily_work_reports enable row level security;
`;

const ensured = new Set<string>();

export async function ensureDailyReportsSchema(): Promise<void> {
  const url = getActiveDatabaseUrl();
  if (ensured.has(url)) return;
  const client = await getPool().connect();
  try {
    const check = await client.query(`select to_regclass('public.daily_work_reports') as t`);
    if (check.rows[0]?.t) {
      ensured.add(url);
      return;
    }
    await client.query('begin');
    try {
      await client.query(`select pg_advisory_xact_lock(hashtext('ensure-daily-work-reports'), hashtext($1))`, [url]);
      await client.query(DAILY_REPORTS_SQL);
      await client.query(`
        create table if not exists public._schema_migrations (
          filename text primary key,
          applied_at timestamptz not null default now()
        );
      `);
      await client.query(
        `insert into public._schema_migrations (filename) values ($1) on conflict (filename) do nothing`,
        [MIGRATION_FILE],
      );
      await client.query('commit');
    } catch (error) {
      await client.query('rollback');
      throw error;
    }
    ensured.add(url);
  } finally {
    client.release();
  }
}
