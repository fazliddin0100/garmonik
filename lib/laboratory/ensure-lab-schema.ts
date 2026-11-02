import { getPool } from '@/lib/db/pool';
import { getActiveDatabaseUrl } from '@/lib/db/request-context';

const ensuredUrls = new Set<string>();

const LAB_SCHEMA_SQL = `
create table if not exists public.lab_price_items (
  id          uuid primary key default gen_random_uuid(),
  clinic_id   uuid not null references public.clinics (id) on delete cascade,
  name        text not null,
  price       numeric(12, 2) not null default 0,
  group_name  text not null default 'Boshqa',
  prep        text not null default '',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists lab_price_items_clinic_id
  on public.lab_price_items (clinic_id);

create index if not exists lab_price_items_clinic_name
  on public.lab_price_items (clinic_id, lower(name));

create table if not exists public.lab_orders (
  id              uuid primary key default gen_random_uuid(),
  clinic_id       uuid not null references public.clinics (id) on delete cascade,
  patient_id      uuid references public.patients (id) on delete set null,
  doctor_user_id  uuid,
  patient_name    text not null default '',
  patient_byear   text not null default '',
  complaint       text not null default '',
  objective       text not null default '',
  items           jsonb not null default '[]',
  total_price     numeric(12, 2) not null default 0,
  preparation     text not null default '',
  initial_thought text not null default '',
  note            text not null default '',
  status          text not null default 'pending'
    check (status in ('pending', 'done', 'cancelled')),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create index if not exists lab_orders_clinic_id
  on public.lab_orders (clinic_id, created_at desc);

create index if not exists lab_orders_patient_id
  on public.lab_orders (patient_id);

create index if not exists lab_orders_doctor_user_id
  on public.lab_orders (doctor_user_id);

alter table public.lab_price_items enable row level security;
alter table public.lab_orders enable row level security;
`;

/** Filial bazalarida lab migratsiyasi yo‘q bo‘lsa — bir marta yaratadi. */
export async function ensureLabModuleSchema(): Promise<void> {
  const url = getActiveDatabaseUrl();
  if (ensuredUrls.has(url)) return;

  const client = await getPool().connect();
  try {
    const clinics = await client.query(`select to_regclass('public.clinics') as exists`);
    if (!clinics.rows[0]?.exists) {
      ensuredUrls.add(url);
      return;
    }

    const check = await client.query(`select to_regclass('public.lab_price_items') as exists`);
    if (check.rows[0]?.exists) {
      ensuredUrls.add(url);
      return;
    }

    await client.query('begin');
    try {
      await client.query(`select pg_advisory_xact_lock(hashtext('ensure-lab-module'), hashtext($1))`, [url]);
      const again = await client.query(`select to_regclass('public.lab_price_items') as exists`);
      if (!again.rows[0]?.exists) {
        await client.query(LAB_SCHEMA_SQL);
        await client.query(`
          create table if not exists public._schema_migrations (
            filename text primary key,
            applied_at timestamptz not null default now()
          );
        `);
        await client.query(
          `insert into public._schema_migrations (filename) values ($1)
           on conflict (filename) do nothing`,
          ['20261102000000_create_lab_module.sql'],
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
