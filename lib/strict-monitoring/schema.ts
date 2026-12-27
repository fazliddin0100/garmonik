import 'server-only';
import { getPool } from '@/lib/db/pool';
import { getActiveDatabaseUrl } from '@/lib/db/request-context';
import { ensureEpisodesSchema } from '@/lib/gormonik-tashxis/episodes-schema';

const MIGRATION_FILE = '20261105120000_create_strict_monitoring.sql';
const TASK_MIGRATION_FILE = '20261227120000_monitoring_assistant_task.sql';
/** supabase/migrations/20261227120000_monitoring_assistant_task.sql bilan bir xil. */
const TASK_MIGRATION_SQL = `
alter table public.strict_monitoring add column if not exists assistant_task_enc text;
alter table public.strict_monitoring add column if not exists call_date date;
create index if not exists strict_monitoring_call_idx
  on public.strict_monitoring (clinic_id, call_date) where status not in ('completed', 'cancelled');
`;
const ensuredUrls = new Set<string>();

/** supabase/migrations/20261105120000_create_strict_monitoring.sql bilan bir xil (standalone build uchun ichiga joylangan). */
const MIGRATION_SQL = `
-- «Қатъий назорат» ва қайта кўрик эслатмалари (Gormonik Plus — «Ташхис ва даво»).
-- Бемор учун янги карточка яратилмайди: назорат вазифаси асосий карточкага (gormonik_tashxis_patients) боғланади.
-- Клиник матнлар (сабаб, ташхис, изоҳ, натижа) карточка каби AES-256-GCM билан шифрланган (lib/gormonik-tashxis/crypto.ts).

create table if not exists public.strict_monitoring (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics (id) on delete cascade,
  patient_id uuid not null references public.gormonik_tashxis_patients (id) on delete cascade,
  source_visit_id uuid references public.gormonik_tashxis_episodes (id) on delete set null,
  responsible_doctor_id text not null default '',
  responsible_doctor_name text not null default '',
  branch_id text not null default '',
  reason_enc text not null,
  diagnosis_enc text not null,
  note_enc text,
  risk_level text not null default 'medium' check (risk_level in ('high', 'medium', 'planned')),
  follow_up_at timestamptz not null,
  remind_before_hours int not null default 24 check (remind_before_hours in (24, 72, 168)),
  reminder_at timestamptz not null,
  status text not null default 'scheduled'
    check (status in ('scheduled', 'approaching', 'today', 'overdue', 'contacted', 'rescheduled', 'completed', 'cancelled')),
  contact_result text check (contact_result in ('called', 'will_come', 'no_answer')),
  contacted_at timestamptz,
  contacted_by_name text,
  started_visit_id uuid references public.gormonik_tashxis_episodes (id) on delete set null,
  completed_visit_id uuid references public.gormonik_tashxis_episodes (id) on delete set null,
  result_enc text,
  created_by text not null default '',
  created_by_name text not null default '',
  completed_by text,
  completed_by_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  completed_at timestamptz
);

-- Бир беморда бир вақтда фақат битта фаол назорат.
create unique index if not exists strict_monitoring_one_active_idx
  on public.strict_monitoring (patient_id) where status not in ('completed', 'cancelled');
create index if not exists strict_monitoring_clinic_status_idx
  on public.strict_monitoring (clinic_id, status, follow_up_at);
create index if not exists strict_monitoring_doctor_idx
  on public.strict_monitoring (clinic_id, responsible_doctor_id, follow_up_at);
create index if not exists strict_monitoring_reminder_idx
  on public.strict_monitoring (clinic_id, reminder_at) where status not in ('completed', 'cancelled');

-- Ўзгаришлар тарихи: ким, қачон, нимани ўзгартирди (эски сана ўчирилмайди).
create table if not exists public.strict_monitoring_events (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics (id) on delete cascade,
  monitoring_id uuid not null references public.strict_monitoring (id) on delete cascade,
  action text not null,
  from_status text,
  to_status text,
  from_follow_up_at timestamptz,
  to_follow_up_at timestamptz,
  note_enc text,
  actor_id text not null default '',
  actor_name text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists strict_monitoring_events_idx
  on public.strict_monitoring_events (monitoring_id, created_at);

-- Эслатмалар. recipient_user_id — шифокор id си ёки 'role:reception' (регистратура).
-- unique_key бир хил эслатманинг бир неча марта яратилишига йўл қўймайди.
create table if not exists public.monitoring_notifications (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics (id) on delete cascade,
  monitoring_id uuid not null references public.strict_monitoring (id) on delete cascade,
  recipient_user_id text not null,
  kind text not null default 'reminder' check (kind in ('reminder', 'overdue')),
  channel text not null default 'in_app' check (channel in ('in_app', 'sms', 'telegram')),
  scheduled_at timestamptz not null,
  sent_at timestamptz,
  read_at timestamptz,
  status text not null default 'pending' check (status in ('pending', 'sent', 'read', 'cancelled')),
  unique_key text not null unique,
  created_at timestamptz not null default now()
);
create index if not exists monitoring_notifications_recipient_idx
  on public.monitoring_notifications (clinic_id, recipient_user_id, status, scheduled_at desc);

alter table public.strict_monitoring enable row level security;
alter table public.strict_monitoring_events enable row level security;
alter table public.monitoring_notifications enable row level security;
`;

/** «Қатъий назорат» jadvallarini yaratadi (`npm run db:migrate` ishlatilmagan bo‘lsa ham). Har bir baza (filial) uchun bir marta. */
export async function ensureMonitoringSchema(): Promise<void> {
  const url = getActiveDatabaseUrl();
  if (ensuredUrls.has(url)) return;
  await ensureEpisodesSchema();
  const client = await getPool().connect();
  try {
    const check = await client.query(
      `select to_regclass('public.strict_monitoring') as m,
              to_regclass('public.strict_monitoring_events') as e,
              to_regclass('public.monitoring_notifications') as n,
              (select count(*)::int from information_schema.columns
               where table_schema = 'public' and table_name = 'strict_monitoring'
                 and column_name in ('assistant_task_enc', 'call_date')) as task_cols`,
    );
    const row = check.rows[0] ?? {};
    const base = !!(row.m && row.e && row.n);
    if (base && row.task_cols === 2) {
      ensuredUrls.add(url);
      return;
    }
    await client.query('begin');
    try {
      await client.query(`select pg_advisory_xact_lock(hashtext('ensure-strict-monitoring'), hashtext($1))`, [url]);
      if (!base) await client.query(MIGRATION_SQL);
      await client.query(TASK_MIGRATION_SQL);
      await client.query(`
        create table if not exists public._schema_migrations (
          filename text primary key,
          applied_at timestamptz not null default now()
        );
      `);
      await client.query(
        `insert into public._schema_migrations (filename) values ($1), ($2) on conflict (filename) do nothing`,
        [MIGRATION_FILE, TASK_MIGRATION_FILE],
      );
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
