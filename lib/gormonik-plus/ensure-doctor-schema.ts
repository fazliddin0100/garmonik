import { getPool } from '@/lib/db/pool';
import { getActiveDatabaseUrl } from '@/lib/db/request-context';

const ensuredUrls = new Set<string>();

const DOCTOR_SCHEMA_SQL = `
create table if not exists public.doctor_gormonik_drugs (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics (id) on delete cascade,
  inn text not null,
  trade text not null default '',
  dose text not null default '',
  group_name text not null default '',
  note text not null default '',
  pharmacy boolean not null default false,
  max_months numeric(8, 2),
  max_daily_dose numeric(12, 3),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists doctor_gormonik_drugs_clinic_inn_uq
  on public.doctor_gormonik_drugs (clinic_id, lower(inn));

create table if not exists public.doctor_gormonik_visits (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics (id) on delete cascade,
  doctor_user_id text not null,
  doctor_name text not null default '',
  patient_name text not null,
  patient_key text not null,
  patient_byear text not null default '',
  category text not null default 'Ташриф',
  pending boolean not null default false,
  clinical_data jsonb not null default '{}'::jsonb,
  diagnosis_data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists doctor_gormonik_visits_clinic_created_idx
  on public.doctor_gormonik_visits (clinic_id, created_at desc);

create index if not exists doctor_gormonik_visits_patient_idx
  on public.doctor_gormonik_visits (clinic_id, patient_key, created_at desc);

create table if not exists public.doctor_gormonik_settings (
  clinic_id uuid not null references public.clinics (id) on delete cascade,
  setting_key text not null,
  payload jsonb not null default '{}'::jsonb,
  updated_by text not null default '',
  updated_at timestamptz not null default now(),
  primary key (clinic_id, setting_key)
);

create table if not exists public.doctor_gormonik_blank_reviews (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics (id) on delete cascade,
  visit_id uuid references public.doctor_gormonik_visits (id) on delete set null,
  doctor_user_id text not null,
  doctor_name text not null default '',
  patient_name text not null default '',
  reviewed boolean not null default false,
  note text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists doctor_gormonik_blank_reviews_clinic_created_idx
  on public.doctor_gormonik_blank_reviews (clinic_id, created_at desc);
`;

/** VPS da faqat git pull bo‘lsa ham shablon/sozlama jadvallarini yaratadi. */
export async function ensureDoctorGormonikSchema(): Promise<void> {
  const url = getActiveDatabaseUrl();
  if (ensuredUrls.has(url)) return;

  const client = await getPool().connect();
  try {
    const clinics = await client.query(`select to_regclass('public.clinics') as exists`);
    if (!clinics.rows[0]?.exists) {
      ensuredUrls.add(url);
      return;
    }

    const check = await client.query(`select to_regclass('public.doctor_gormonik_settings') as exists`);
    if (check.rows[0]?.exists) {
      ensuredUrls.add(url);
      return;
    }

    await client.query('begin');
    try {
      await client.query(
        `select pg_advisory_xact_lock(hashtext('ensure-doctor-gormonik'), hashtext($1))`,
        [url],
      );
      const again = await client.query(`select to_regclass('public.doctor_gormonik_settings') as exists`);
      if (!again.rows[0]?.exists) {
        await client.query(DOCTOR_SCHEMA_SQL);
        await client.query(`
          create table if not exists public._schema_migrations (
            filename text primary key,
            applied_at timestamptz not null default now()
          );
        `);
        await client.query(
          `insert into public._schema_migrations (filename) values ($1)
           on conflict (filename) do nothing`,
          ['20261102001000_create_gormonik_plus_doctor_module.sql'],
        );
      }
      await client.query('commit');
    } catch (error) {
      await client.query('rollback');
      throw error;
    }
    ensuredUrls.add(url);
  } finally {
    client.release();
  }
}
