import 'server-only';
import { getPool } from '@/lib/db/pool';
import { query, queryOne } from '@/lib/db/query';
import { getActiveDatabaseUrl } from '@/lib/db/request-context';
import { ensureTashxisSchema } from './schema';
import { HttpError } from './repository';
import protocols from './tezkor/protocols.json';
import drugs from './tezkor/drugs.json';

/* =====================================================================
 *  «Тезкор» — Гормоник протокол (TZ_Tezkor_bolimi)
 *  - протокол ва дорилар базаси (JSON — Бобир ака тасдиқлаган, қўлда таҳрирланмайди);
 *  - журнал (7-бўлим): ҳар бир бланка — бир қатор, исмсиз.
 * ===================================================================== */

/** Протокол версияси (protocols.json → versiya). */
export const TEZKOR_VERSION: string = String((protocols as { versiya?: unknown }).versiya ?? '');

export function tezkorConfig() {
  return { versiya: TEZKOR_VERSION, protocols, drugs };
}

const MIGRATION_FILE = '20261117120000_create_gormonik_tezkor_journal.sql';
const ensuredUrls = new Set<string>();

/** supabase/migrations/20261117120000_create_gormonik_tezkor_journal.sql bilan bir xil (standalone build uchun). */
const MIGRATION_SQL = `
create table if not exists public.gormonik_tezkor_journal (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics (id) on delete cascade,
  rejim text not null check (rejim in ('tezkor', 'ai')),
  protokollar text[] not null default '{}',
  mkb text[] not null default '{}',
  qoshilgan_dorilar text[] not null default '{}',
  olingan_dorilar text[] not null default '{}',
  qizil_soni int not null default 0 check (qizil_soni >= 0),
  sariq_soni int not null default 0 check (sariq_soni >= 0),
  versiya text not null default '',
  created_by text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists gormonik_tezkor_journal_clinic_idx
  on public.gormonik_tezkor_journal (clinic_id, created_at desc);
alter table public.gormonik_tezkor_journal enable row level security;
`;

/** Jadvalni yaratadi (`npm run db:migrate` ishlatilmagan bo‘lsa ham). */
export async function ensureTezkorSchema(): Promise<void> {
  const url = getActiveDatabaseUrl();
  if (ensuredUrls.has(url)) return;
  await ensureTashxisSchema(); // clinics
  const client = await getPool().connect();
  try {
    const check = await client.query(`select to_regclass('public.gormonik_tezkor_journal') as t`);
    if (check.rows[0]?.t) {
      ensuredUrls.add(url);
      return;
    }
    await client.query('begin');
    try {
      await client.query(`select pg_advisory_xact_lock(hashtext('ensure-gormonik-tezkor-journal'), hashtext($1))`, [url]);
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

/* ------------------------------ Журнал ------------------------------ */

export type TezkorJournalRow = {
  id: string;
  sana: string;
  rejim: 'tezkor' | 'ai';
  protokollar: string[];
  mkb: string[];
  qoshilgan_dorilar: string[];
  olingan_dorilar: string[];
  qizil_soni: number;
  sariq_soni: number;
  versiya: string;
};

const str = (v: unknown, max = 200) => (typeof v === 'string' ? v : v == null ? '' : String(v)).trim().slice(0, max);
const list = (v: unknown, maxItems = 40) =>
  (Array.isArray(v) ? v : []).map((x) => str(x, 200)).filter(Boolean).slice(0, maxItems);
const count = (v: unknown) => {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? Math.min(Math.round(n), 1000) : 0;
};

/** Бир қатор ёзади. Бемор исми ва шахсий маълумоти қабул қилинмайди — фақат шу майдонлар. */
export async function addTezkorJournal(clinicId: string, userId: string, input: Record<string, unknown>) {
  const rejim = input.rejim === 'tezkor' ? 'tezkor' : input.rejim === 'ai' ? 'ai' : null;
  if (!rejim) throw new HttpError(400, 'Режим нотўғри');
  const row = await queryOne<{ id: string }>(
    `insert into public.gormonik_tezkor_journal
       (clinic_id, rejim, protokollar, mkb, qoshilgan_dorilar, olingan_dorilar, qizil_soni, sariq_soni, versiya, created_by)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) returning id`,
    [
      clinicId, rejim, list(input.protokollar), list(input.mkb), list(input.qoshilgan_dorilar), list(input.olingan_dorilar),
      count(input.qizil_soni), count(input.sariq_soni), str(input.versiya, 40) || (rejim === 'tezkor' ? TEZKOR_VERSION : ''), userId,
    ],
  );
  return { id: row!.id };
}

/** Давр бўйича рўйхат (Excel учун). `from`/`to` — YYYY-MM-DD, `to` киритилмаса — бугун. */
export async function listTezkorJournal(clinicId: string, from?: string | null, to?: string | null): Promise<TezkorJournalRow[]> {
  const iso = (s?: string | null) => (s && /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : null);
  const r = await query<{
    id: string; created_at: Date | string; rejim: 'tezkor' | 'ai'; protokollar: string[]; mkb: string[];
    qoshilgan_dorilar: string[]; olingan_dorilar: string[]; qizil_soni: number; sariq_soni: number; versiya: string;
  }>(
    `select id, created_at, rejim, protokollar, mkb, qoshilgan_dorilar, olingan_dorilar, qizil_soni, sariq_soni, versiya
       from public.gormonik_tezkor_journal
      where clinic_id = $1
        and ($2::date is null or created_at >= $2::date)
        and ($3::date is null or created_at < ($3::date + 1))
      order by created_at desc
      limit 20000`,
    [clinicId, iso(from), iso(to)],
  );
  return r.rows.map((x) => ({
    id: x.id, sana: new Date(x.created_at).toISOString(), rejim: x.rejim, protokollar: x.protokollar ?? [], mkb: x.mkb ?? [],
    qoshilgan_dorilar: x.qoshilgan_dorilar ?? [], olingan_dorilar: x.olingan_dorilar ?? [],
    qizil_soni: x.qizil_soni, sariq_soni: x.sariq_soni, versiya: x.versiya,
  }));
}
