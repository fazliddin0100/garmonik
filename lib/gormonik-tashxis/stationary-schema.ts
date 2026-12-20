import 'server-only';
import { getPool } from '@/lib/db/pool';
import { getActiveDatabaseUrl } from '@/lib/db/request-context';
import { ensureEpisodesSchema } from './episodes-schema';

const MIGRATION_FILE = '20261106120000_create_gormonik_stationary.sql';
const ensuredUrls = new Set<string>();

/** supabase/migrations/20261106120000_create_gormonik_stationary.sql bilan bir xil (standalone build uchun ichiga joylangan). */
const MIGRATION_SQL = `
-- Gormonik Plus — «Стационар» bo'limi: kurs bo'yicha davolash rejalari va endokrin shoshilinch tayinlash varaqalari.
-- Bemor F.I.Sh., ko'rsatkichlar, tashxislar va reja AES-256-GCM bilan shifrlanadi (lib/gormonik-tashxis/crypto.ts);
-- ochiq ustunlarda faqat tur, protokol kaliti, kunlar soni, holat va shifokor.
-- Protokollar tasdig'i: doctor_gormonik_settings jadvalida «tashxis:stationary» kaliti bilan.
-- Bog'liqlik: 20261104180000_create_gormonik_tashxis_episodes.sql (gormonik_tashxis_patients).

create table if not exists public.gormonik_stationary_sheets (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics (id) on delete cascade,
  patient_id uuid references public.gormonik_tashxis_patients (id) on delete set null,
  kind text not null check (kind in ('course', 'emergency')),
  protocol_key text not null default '',
  course_days int check (course_days is null or course_days between 1 and 60),
  status text not null default 'draft' check (status in ('draft', 'issued')),
  payload_enc text not null,
  doctor_user_id text not null default '',
  doctor_name text not null default '',
  issued_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists gormonik_stationary_sheets_clinic_idx
  on public.gormonik_stationary_sheets (clinic_id, updated_at desc);
create index if not exists gormonik_stationary_sheets_patient_idx
  on public.gormonik_stationary_sheets (patient_id, updated_at desc);

alter table public.gormonik_stationary_sheets enable row level security;
`;

const QABUL_MIGRATION_FILE = '20261220120000_gormonik_stationary_qabul_kind.sql';

/** supabase/migrations/20261220120000_gormonik_stationary_qabul_kind.sql bilan bir xil: kind ga 'qabul' (Тезкор 5.22 қабул листи) қўшилади. */
const QABUL_MIGRATION_SQL = `
alter table public.gormonik_stationary_sheets drop constraint if exists gormonik_stationary_sheets_kind_check;
alter table public.gormonik_stationary_sheets
  add constraint gormonik_stationary_sheets_kind_check check (kind in ('course', 'emergency', 'qabul'));
`;

async function ensureQabulKind(client: { query: (sql: string, params?: unknown[]) => Promise<{ rows: Array<Record<string, unknown>> }> }): Promise<void> {
  const done = await client.query(
    `select 1 from public._schema_migrations where filename = $1`, [QABUL_MIGRATION_FILE],
  ).catch(() => ({ rows: [] as Array<Record<string, unknown>> }));
  if (done.rows.length) return;
  await client.query('begin');
  try {
    await client.query(`select pg_advisory_xact_lock(hashtext('ensure-gormonik-stationary-qabul'))`);
    await client.query(QABUL_MIGRATION_SQL);
    await client.query(`
      create table if not exists public._schema_migrations (
        filename text primary key,
        applied_at timestamptz not null default now()
      );
    `);
    await client.query(
      `insert into public._schema_migrations (filename) values ($1) on conflict (filename) do nothing`,
      [QABUL_MIGRATION_FILE],
    );
    await client.query('commit');
  } catch (error) {
    await client.query('rollback');
    throw error;
  }
}

/** «Стационар» jadvalini yaratadi (`npm run db:migrate` ishlatilmagan bo‘lsa ham). */
export async function ensureStationarySchema(): Promise<void> {
  const url = getActiveDatabaseUrl();
  if (ensuredUrls.has(url)) return;
  await ensureEpisodesSchema(); // patient_id → gormonik_tashxis_patients
  const client = await getPool().connect();
  try {
    const check = await client.query(`select to_regclass('public.gormonik_stationary_sheets') as s`);
    if (check.rows[0]?.s) {
      await ensureQabulKind(client);
      ensuredUrls.add(url);
      return;
    }
    await client.query('begin');
    try {
      await client.query(`select pg_advisory_xact_lock(hashtext('ensure-gormonik-stationary'), hashtext($1))`, [url]);
      await client.query(MIGRATION_SQL);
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
      await ensureQabulKind(client);
    } catch (error) {
      await client.query('rollback');
      throw error;
    }
    ensuredUrls.add(url);
  } finally {
    client.release();
  }
}
