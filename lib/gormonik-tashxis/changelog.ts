import 'server-only';
import { getPool } from '@/lib/db/pool';
import { query, queryOne } from '@/lib/db/query';
import { getActiveDatabaseUrl } from '@/lib/db/request-context';
import { HttpError } from './repository';

/* =====================================================================
 *  Ўзгаришлар журнали (Xavfsiz_joriy_qilish_qollanmasi, 7-бўлим)
 *  Ҳар бир чиқаришдан кейин бир қатор + 4-бўлимдаги текширув натижаси.
 * ===================================================================== */

const MIGRATION_FILE = '20261108130000_create_gormonik_tashxis_changelog.sql';
const ensuredUrls = new Set<string>();

/** supabase/migrations/20261108130000_create_gormonik_tashxis_changelog.sql bilan bir xil. */
const MIGRATION_SQL = `
create table if not exists public.gormonik_tashxis_changelog (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics (id) on delete cascade,
  released_on date not null default current_date,
  version text not null default '',
  summary text not null,
  doctor_note text not null default '',
  checks jsonb not null default '{}'::jsonb,
  patients_ok int not null default 0 check (patients_ok between 0 and 5),
  released_by text not null default '',
  created_by text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists gormonik_tashxis_changelog_clinic_idx
  on public.gormonik_tashxis_changelog (clinic_id, released_on desc, created_at desc);
alter table public.gormonik_tashxis_changelog enable row level security;
`;

export async function ensureChangelogSchema(): Promise<void> {
  const url = getActiveDatabaseUrl();
  if (ensuredUrls.has(url)) return;
  const client = await getPool().connect();
  try {
    const check = await client.query(`select to_regclass('public.gormonik_tashxis_changelog') as t`);
    if (check.rows[0]?.t) {
      ensuredUrls.add(url);
      return;
    }
    await client.query('begin');
    try {
      await client.query(`select pg_advisory_xact_lock(hashtext('ensure-gormonik-changelog'), hashtext($1))`, [url]);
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
    } catch (error) {
      await client.query('rollback');
      throw error;
    }
    ensuredUrls.add(url);
  } finally {
    client.release();
  }
}

/** 4-бўлим: ҳар қадамдан кейин текшириш (калит → матн). */
export const CHANGELOG_CHECKS = {
  pages: 'Саҳифа очилади, барча бўлимлар ишлайди',
  console: 'Консолда қизил хато йўқ',
  generate: '5 та синов беморида «Ташхис ва давони тузиш» ишлайди',
  rule: 'Янги қоида ишлади',
  word: 'Word бланка юклаб олинади ва очилади',
  archive: 'Архивдан эски бемор очилади ва унинг Word и чиқади',
  files: 'Таҳлил файли (расм ва Word) ўқилади',
  stationary: 'Стационар курси ва муолажа варақаси чиқади',
} as const;
type CheckKey = keyof typeof CHANGELOG_CHECKS;

export type ChangelogEntry = {
  id: string; releasedOn: string; version: string; summary: string; doctorNote: string;
  checks: Record<CheckKey, boolean>; checksOk: number; checksTotal: number; patientsOk: number;
  releasedBy: string; createdAt: string;
};
type Row = {
  id: string; released_on: string | Date; version: string; summary: string; doctor_note: string;
  checks: Record<string, unknown> | null; patients_ok: number; released_by: string; created_at: string | Date;
};

const str = (v: unknown, max: number) => (typeof v === 'string' ? v : v == null ? '' : String(v)).trim().slice(0, max);
const isoDate = (v: unknown): string | null => {
  const s = str(v, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s)) ? s : null;
};
const cleanChecks = (v: unknown): Record<CheckKey, boolean> => {
  const src = v && typeof v === 'object' ? (v as Record<string, unknown>) : {};
  const out = {} as Record<CheckKey, boolean>;
  for (const k of Object.keys(CHANGELOG_CHECKS) as CheckKey[]) out[k] = src[k] === true;
  return out;
};
const dateStr = (d: string | Date) => (d instanceof Date ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` : String(d).slice(0, 10));

const toEntry = (r: Row): ChangelogEntry => {
  const checks = cleanChecks(r.checks);
  return {
    id: r.id, releasedOn: dateStr(r.released_on), version: r.version, summary: r.summary, doctorNote: r.doctor_note,
    checks, checksOk: Object.values(checks).filter(Boolean).length, checksTotal: Object.keys(CHANGELOG_CHECKS).length,
    patientsOk: r.patients_ok, releasedBy: r.released_by, createdAt: new Date(r.created_at).toISOString(),
  };
};
const COLS = 'id, released_on, version, summary, doctor_note, checks, patients_ok, released_by, created_at';

export async function listChangelog(clinicId: string, limit = 100): Promise<ChangelogEntry[]> {
  const r = await query<Row>(
    `select ${COLS} from public.gormonik_tashxis_changelog where clinic_id = $1
     order by released_on desc, created_at desc limit $2`,
    [clinicId, Math.min(Math.max(1, limit), 500)],
  );
  return r.rows.map(toEntry);
}

export async function addChangelog(clinicId: string, userId: string, userName: string, input: Record<string, unknown>): Promise<ChangelogEntry> {
  const summary = str(input.summary, 4000);
  if (!summary) throw new HttpError(400, 'Нима ўзгарганини ёзинг');
  const patients = Math.min(5, Math.max(0, Math.round(Number(input.patientsOk) || 0)));
  const row = await queryOne<Row>(
    `insert into public.gormonik_tashxis_changelog
       (clinic_id, released_on, version, summary, doctor_note, checks, patients_ok, released_by, created_by)
     values ($1, coalesce($2::date, current_date), $3, $4, $5, $6::jsonb, $7, $8, $9) returning ${COLS}`,
    [clinicId, isoDate(input.releasedOn), str(input.version, 40), summary, str(input.doctorNote, 2000),
      JSON.stringify(cleanChecks(input.checks)), patients, str(input.releasedBy, 120) || userName, userId],
  );
  return toEntry(row!);
}

export async function deleteChangelog(clinicId: string, id: string): Promise<boolean> {
  const r = await query(`delete from public.gormonik_tashxis_changelog where clinic_id = $1 and id = $2`, [clinicId, id]);
  return (r.rowCount ?? 0) > 0;
}
