import 'server-only';
import { NextResponse, type NextRequest } from 'next/server';
import { getVerifiedSessionFromRequest } from '@/lib/auth/request-session';
import { getPool } from '@/lib/db/pool';
import { query, queryOne } from '@/lib/db/query';
import { getActiveDatabaseUrl } from '@/lib/db/request-context';
import { ensureTashxisSchema } from './schema';
import { getSetting, HttpError, setSetting } from './repository';

/* =====================================================================
 *  «Стационар дорилари» базаси (ТЗ 2А)
 *  Стационар режаси фақат шу базадаги дорилардан тузилади.
 *  Ўқиш — шифокорлар; ёзиш — муҳаррир (бош шифокор) ёки катта ҳамшира.
 * ===================================================================== */

const MIGRATION_FILE = '20261108120000_create_gormonik_stationary_drugs.sql';
const ensuredUrls = new Set<string>();

/** supabase/migrations/20261108120000_create_gormonik_stationary_drugs.sql bilan bir xil (standalone build uchun). */
const MIGRATION_SQL = `
create table if not exists public.gormonik_stationary_drugs (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics (id) on delete cascade,
  inn text not null,
  savdo text not null default '',
  shakl text not null default 'ампула',
  kuch text not null default '',
  yol text[] not null default '{}',
  guruh text not null default '',
  dalil text not null default 'B' check (dalil in ('A', 'B', 'C')),
  qarshi text not null default '',
  eritma_mos text not null default '',
  narx numeric(14, 2) not null default 0 check (narx >= 0),
  qoldiq int check (qoldiq is null or qoldiq >= 0),
  faol boolean not null default true,
  created_by text not null default '',
  updated_by text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists gormonik_stationary_drugs_clinic_idx
  on public.gormonik_stationary_drugs (clinic_id, lower(inn));
alter table public.gormonik_stationary_drugs enable row level security;
`;

/** Jadvalni yaratadi (`npm run db:migrate` ishlatilmagan bo‘lsa ham). */
export async function ensureStationaryDrugsSchema(): Promise<void> {
  const url = getActiveDatabaseUrl();
  if (ensuredUrls.has(url)) return;
  await ensureTashxisSchema(); // clinics va doctor_gormonik_settings
  const client = await getPool().connect();
  try {
    const check = await client.query(`select to_regclass('public.gormonik_stationary_drugs') as t`);
    if (check.rows[0]?.t) {
      ensuredUrls.add(url);
      return;
    }
    await client.query('begin');
    try {
      await client.query(`select pg_advisory_xact_lock(hashtext('ensure-gormonik-stationary-drugs'), hashtext($1))`, [url]);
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

/* ------------------------------ Kirish huquqi ------------------------------ */

export type StDrugsContext = { clinicId: string; userId: string; canWrite: boolean };

function editorLogins(): string[] {
  return (process.env.GORMONIK_TASHXIS_EDITOR_LOGINS ?? '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
}

/**
 * O‘qish: shifokor, katta hamshira, klinika administratori (clinical).
 * Yozish: administrator, GORMONIK_TASHXIS_EDITOR_LOGINS dagi shifokor (bosh shifokor) yoki katta hamshira (head_nurse).
 */
export async function getStDrugsContext(request: NextRequest): Promise<StDrugsContext | null> {
  const s = await getVerifiedSessionFromRequest(request);
  if (!s || s.kind === 'kassa') return null;
  if (s.kind === 'admin') {
    if (s.routeGroup !== 'clinical' && s.routeGroup !== 'admin_only') return null;
    return { clinicId: s.clinicId, userId: s.id, canWrite: true };
  }
  if (s.kind !== 'staff') return null;
  const role = String(s.role);
  if (role === 'head_nurse') return { clinicId: s.clinicId, userId: s.id, canWrite: true };
  if (role === 'doctor' || role === 'shifokor') {
    return { clinicId: s.clinicId, userId: s.id, canWrite: editorLogins().includes(String(s.login).toLowerCase()) };
  }
  return null;
}

export async function withStDrugs(
  request: NextRequest,
  handler: (ctx: StDrugsContext) => Promise<Response>,
  opts: { write?: boolean } = {},
): Promise<Response> {
  const ctx = await getStDrugsContext(request);
  if (!ctx) return NextResponse.json({ error: 'Ruxsat yo‘q', code: 'not_granted' }, { status: 403 });
  if (opts.write && !ctx.canWrite) {
    return NextResponse.json({ error: 'Фақат муҳаррир (бош шифокор) ёки катта ҳамшира учун', code: 'permission_denied' }, { status: 403 });
  }
  try {
    await ensureStationaryDrugsSchema();
    return await handler(ctx);
  } catch (error) {
    if (error instanceof HttpError) return NextResponse.json({ error: error.message }, { status: error.status });
    console.error('[stationary-drugs]', error);
    return NextResponse.json({ error: 'Сервер хатоси' }, { status: 500 });
  }
}

/* ------------------------------ Ma'lumot ------------------------------ */

export type StDrug = {
  id: string; inn: string; savdo: string; shakl: string; kuch: string; yol: string[]; guruh: string;
  dalil: 'A' | 'B' | 'C'; qarshi: string; eritma_mos: string; narx: number; qoldiq: number | null; faol: boolean;
  updatedAt: string;
};
type Row = {
  id: string; inn: string; savdo: string; shakl: string; kuch: string; yol: string[]; guruh: string; dalil: string;
  qarshi: string; eritma_mos: string; narx: string | number; qoldiq: number | null; faol: boolean; updated_at: Date | string;
};

const SHAKL = ['ампула', 'флакон', 'шприц-ручка', 'эритма'];
const str = (v: unknown, max = 300) => (typeof v === 'string' ? v : v == null ? '' : String(v)).trim().slice(0, max);
const yolOf = (v: unknown): string[] =>
  (Array.isArray(v) ? v : str(v, 400).split(/[,;]/)).map((x) => str(x, 40)).filter(Boolean).slice(0, 8);
const numOrNull = (v: unknown): number | null => {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(String(v).replace(',', '.'));
  return Number.isFinite(n) && n >= 0 ? Math.round(n) : null;
};

/** Kirish ma'lumotini tozalaydi; `partial` — PATCH uchun faqat berilgan maydonlar. */
function clean(input: unknown, partial = false): Partial<Omit<StDrug, 'id' | 'updatedAt'>> {
  const b = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>;
  const has = (k: string) => !partial || k in b;
  const out: Partial<Omit<StDrug, 'id' | 'updatedAt'>> = {};
  if (has('inn')) out.inn = str(b.inn, 200);
  if (has('savdo')) out.savdo = str(b.savdo, 200);
  if (has('shakl')) { const s = str(b.shakl, 40); out.shakl = SHAKL.includes(s) ? s : s || 'ампула'; }
  if (has('kuch')) out.kuch = str(b.kuch, 120);
  if (has('yol')) out.yol = yolOf(b.yol);
  if (has('guruh')) out.guruh = str(b.guruh, 120);
  if (has('dalil')) { const d = str(b.dalil, 1).toUpperCase(); out.dalil = (['A', 'B', 'C'].includes(d) ? d : 'B') as StDrug['dalil']; }
  if (has('qarshi')) out.qarshi = str(b.qarshi, 500);
  if (has('eritma_mos')) out.eritma_mos = str(b.eritma_mos, 300);
  if (has('narx')) out.narx = numOrNull(b.narx) ?? 0;
  if (has('qoldiq')) out.qoldiq = numOrNull(b.qoldiq);
  if (has('faol')) out.faol = b.faol !== false;
  return out;
}

const toDoc = (r: Row): StDrug => ({
  id: r.id, inn: r.inn, savdo: r.savdo, shakl: r.shakl, kuch: r.kuch, yol: r.yol ?? [], guruh: r.guruh,
  dalil: (r.dalil as StDrug['dalil']) || 'B', qarshi: r.qarshi, eritma_mos: r.eritma_mos, narx: Number(r.narx) || 0,
  qoldiq: r.qoldiq, faol: r.faol, updatedAt: new Date(r.updated_at).toISOString(),
});
const COLS = 'id, inn, savdo, shakl, kuch, yol, guruh, dalil, qarshi, eritma_mos, narx, qoldiq, faol, updated_at';

/** Eski JSON (settings «st_drugs») dagi dorilarni bir marta jadvalga ko‘chiradi. */
async function migrateFromSettings(clinicId: string, userId: string): Promise<void> {
  const has = await queryOne<{ n: number }>(`select count(*)::int as n from public.gormonik_stationary_drugs where clinic_id = $1`, [clinicId]);
  if ((has?.n ?? 0) > 0) return;
  const old = await getSetting(clinicId, 'st_drugs');
  const items = Array.isArray(old?.items) ? (old!.items as unknown[]) : [];
  if (!items.length) return;
  await insertMany(clinicId, userId, items);
  await setSetting(clinicId, userId, 'st_drugs', { items: [], migrated: true });
}

export async function listStDrugs(clinicId: string, userId: string): Promise<StDrug[]> {
  await migrateFromSettings(clinicId, userId);
  const r = await query<Row>(
    `select ${COLS} from public.gormonik_stationary_drugs where clinic_id = $1 order by lower(guruh), lower(inn)`, [clinicId],
  );
  return r.rows.map(toDoc);
}

async function insertMany(clinicId: string, userId: string, items: unknown[]): Promise<number> {
  let n = 0;
  for (const raw of items.slice(0, 2000)) {
    const d = clean(raw);
    if (!d.inn) continue;
    await query(
      `insert into public.gormonik_stationary_drugs
         (clinic_id, inn, savdo, shakl, kuch, yol, guruh, dalil, qarshi, eritma_mos, narx, qoldiq, faol, created_by, updated_by)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$14)`,
      [clinicId, d.inn, d.savdo, d.shakl, d.kuch, d.yol, d.guruh, d.dalil, d.qarshi, d.eritma_mos, d.narx, d.qoldiq, d.faol, userId],
    );
    n++;
  }
  return n;
}

export async function addStDrug(clinicId: string, userId: string, input: unknown): Promise<StDrug> {
  const d = clean(input);
  if (!d.inn) throw new HttpError(400, 'Халқаро номи киритилмаган');
  const row = await queryOne<Row>(
    `insert into public.gormonik_stationary_drugs
       (clinic_id, inn, savdo, shakl, kuch, yol, guruh, dalil, qarshi, eritma_mos, narx, qoldiq, faol, created_by, updated_by)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$14) returning ${COLS}`,
    [clinicId, d.inn, d.savdo, d.shakl, d.kuch, d.yol, d.guruh, d.dalil, d.qarshi, d.eritma_mos, d.narx, d.qoldiq, d.faol, userId],
  );
  return toDoc(row!);
}

export async function updateStDrug(clinicId: string, userId: string, id: string, input: unknown): Promise<StDrug | null> {
  const d = clean(input, true);
  if ('inn' in d && !d.inn) throw new HttpError(400, 'Халқаро номи бўш бўлмасин');
  const keys = Object.keys(d) as (keyof typeof d)[];
  if (!keys.length) throw new HttpError(400, 'Ўзгариш йўқ');
  const sets = keys.map((k, i) => `${k} = $${i + 3}`);
  const row = await queryOne<Row>(
    `update public.gormonik_stationary_drugs set ${sets.join(', ')}, updated_by = $${keys.length + 3}, updated_at = now()
     where clinic_id = $1 and id = $2 returning ${COLS}`,
    [clinicId, id, ...keys.map((k) => d[k]), userId],
  );
  return row ? toDoc(row) : null;
}

export async function deleteStDrug(clinicId: string, id: string): Promise<boolean> {
  const r = await query(`delete from public.gormonik_stationary_drugs where clinic_id = $1 and id = $2`, [clinicId, id]);
  return (r.rowCount ?? 0) > 0;
}

/**
 * Fayldan yuklangan ro‘yxatni saqlaydi.
 * replace=true — eski ro‘yxat o‘chiriladi; aks holda bir xil halqaro nomli dori yangilanadi, yangisi qo‘shiladi.
 */
export async function importStDrugs(clinicId: string, userId: string, items: unknown, replace: boolean) {
  const list = Array.isArray(items) ? items : [];
  if (replace) await query(`delete from public.gormonik_stationary_drugs where clinic_id = $1`, [clinicId]);
  let added = 0, updated = 0;
  for (const raw of list.slice(0, 2000)) {
    const d = clean(raw);
    if (!d.inn) continue;
    if (!replace) {
      const ex = await queryOne<{ id: string }>(
        `select id from public.gormonik_stationary_drugs where clinic_id = $1 and lower(inn) = lower($2) limit 1`, [clinicId, d.inn],
      );
      if (ex) {
        await query(
          `update public.gormonik_stationary_drugs set
             savdo = coalesce(nullif($3,''), savdo), kuch = coalesce(nullif($4,''), kuch),
             yol = case when cardinality($5::text[]) > 0 then $5::text[] else yol end,
             qoldiq = coalesce($6, qoldiq), updated_by = $7, updated_at = now()
           where id = $1 and clinic_id = $2`,
          [ex.id, clinicId, d.savdo, d.kuch, d.yol, d.qoldiq, userId],
        );
        updated++;
        continue;
      }
    }
    added += await insertMany(clinicId, userId, [raw]);
  }
  return { added, updated };
}
