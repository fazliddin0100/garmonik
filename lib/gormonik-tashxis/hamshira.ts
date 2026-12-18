import 'server-only';
import { NextResponse, type NextRequest } from 'next/server';
import { getVerifiedSessionFromRequest } from '@/lib/auth/request-session';
import { getPool } from '@/lib/db/pool';
import { query, queryOne } from '@/lib/db/query';
import { getActiveDatabaseUrl } from '@/lib/db/request-context';
import { blindToken, CardKeyError, decryptJson, digitsOnly, encryptJson, nameTokens } from './crypto';
import { ensureEpisodesSchema } from './episodes-schema';
import { findMatches, getPatient, searchPatients } from './episodes-repository';
import { HttpError } from './repository';

/* =====================================================================
 *  «Ҳамшира — анамнез» (Tezkor 5.12 · hamshira_anamnez.html 4.1) — сервер қисми
 *
 *  Асл дастур (public/gormonik-tashxis/hamshira/hamshira_anamnez.html) ўзгармайди. У маълумотни
 *  планшетдаги localStorage га ёзарди; сайтда эса ҳаммаси шу ерда — базада, шифрланган ҳолда:
 *   - bemorlar  — бемор базаси {pid, p, baseline, visits} (такрорий кўрик / чиқиш учун, клиника бўйича умумий);
 *   - qabullar  — ҳар бир тўлдирилган анамнезнинг тўлиқ ҳолати;
 *   - qoralama  — ҳар бир хизматчининг тугалланмаган анамнези;
 *   - yuborish  — «Шифокорга юбориш» (HAMSHIRA_YUBOR): шифокор картасида кўрсатилади.
 *  Йўриқнома: Tezkor_dasturchi/10_HAMSHIRA_ANAMNEZ.txt
 * ===================================================================== */

const MIGRATION_FILE = '20261201120000_create_gormonik_hamshira.sql';
const ensuredUrls = new Set<string>();

/** supabase/migrations/20261201120000_create_gormonik_hamshira.sql bilan bir xil (standalone build uchun). */
const MIGRATION_SQL = `
create table if not exists public.gormonik_hamshira_bemorlar (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics (id) on delete cascade,
  pid_token text not null,
  data_enc text not null,
  search_tokens text[] not null default '{}',
  patient_id uuid references public.gormonik_tashxis_patients (id) on delete set null,
  visit_count int not null default 0,
  updated_by text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint gormonik_hamshira_bemorlar_pid_unique unique (clinic_id, pid_token)
);
create index if not exists gormonik_hamshira_bemorlar_recent_idx
  on public.gormonik_hamshira_bemorlar (clinic_id, updated_at desc);
create index if not exists gormonik_hamshira_bemorlar_tokens_idx
  on public.gormonik_hamshira_bemorlar using gin (search_tokens);
create table if not exists public.gormonik_hamshira_qabullar (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics (id) on delete cascade,
  rec_id text not null,
  data_enc text not null,
  created_by text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint gormonik_hamshira_qabullar_rec_unique unique (clinic_id, rec_id)
);
create table if not exists public.gormonik_hamshira_qoralama (
  clinic_id uuid not null references public.clinics (id) on delete cascade,
  user_id text not null,
  data_enc text not null,
  updated_at timestamptz not null default now(),
  primary key (clinic_id, user_id)
);
create table if not exists public.gormonik_hamshira_yuborish (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics (id) on delete cascade,
  tur text not null check (tur in ('hamshira_qabul', 'hamshira_kuzatuv')),
  rec_id text not null default '',
  pid_token text not null default '',
  patient_id uuid references public.gormonik_tashxis_patients (id) on delete set null,
  payload_enc text not null,
  search_tokens text[] not null default '{}',
  qizil_soni int not null default 0,
  created_by text not null default '',
  created_by_name text not null default '',
  linked_by text not null default '',
  linked_at timestamptz,
  applied_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists gormonik_hamshira_yuborish_patient_idx
  on public.gormonik_hamshira_yuborish (clinic_id, patient_id, created_at desc);
create index if not exists gormonik_hamshira_yuborish_recent_idx
  on public.gormonik_hamshira_yuborish (clinic_id, created_at desc);
create index if not exists gormonik_hamshira_yuborish_tokens_idx
  on public.gormonik_hamshira_yuborish using gin (search_tokens);
alter table public.gormonik_hamshira_bemorlar enable row level security;
alter table public.gormonik_hamshira_qabullar enable row level security;
alter table public.gormonik_hamshira_qoralama enable row level security;
alter table public.gormonik_hamshira_yuborish enable row level security;
`;

/** Jadvallarni yaratadi (`npm run db:migrate` ishlatilmagan bo‘lsa ham). */
export async function ensureHamshiraSchema(): Promise<void> {
  const url = getActiveDatabaseUrl();
  if (ensuredUrls.has(url)) return;
  await ensureEpisodesSchema(); // clinics va gormonik_tashxis_patients
  const client = await getPool().connect();
  try {
    const check = await client.query(`select to_regclass('public.gormonik_hamshira_yuborish') as t`);
    if (check.rows[0]?.t) {
      ensuredUrls.add(url);
      return;
    }
    await client.query('begin');
    try {
      await client.query(`select pg_advisory_xact_lock(hashtext('ensure-gormonik-hamshira'), hashtext($1))`, [url]);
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

/* ------------------------------ Кириш ҳуқуқи ------------------------------ */

export type HamshiraContext = { clinicId: string; userId: string; name: string; isDoctor: boolean };

/**
 * Ҳамшира анамнези: ҳамшира, катта ҳамшира, шифокор; клиника администратори (ҳамширалар ёки клиник бўлим).
 * Шифокор ҳам кира олади — ҳамшира бўлмаган кунлари анамнезни ўзи тўлдириши мумкин.
 */
export async function getHamshiraContext(request: NextRequest): Promise<HamshiraContext | null> {
  const s = await getVerifiedSessionFromRequest(request);
  if (!s || s.kind === 'kassa') return null;
  if (s.kind === 'admin') {
    if (!['nursing', 'head_nursing', 'clinical', 'admin_only'].includes(String(s.routeGroup))) return null;
    return { clinicId: s.clinicId, userId: s.id, name: s.displayName, isDoctor: s.routeGroup === 'clinical' };
  }
  if (s.kind !== 'staff') return null;
  const role = String(s.role);
  if (role === 'nurse' || role === 'head_nurse') return { clinicId: s.clinicId, userId: s.id, name: s.fullName, isDoctor: false };
  if (role === 'doctor' || role === 'shifokor') return { clinicId: s.clinicId, userId: s.id, name: s.fullName, isDoctor: true };
  return null;
}

export async function withHamshira(
  request: NextRequest,
  handler: (ctx: HamshiraContext) => Promise<Response>,
): Promise<Response> {
  const ctx = await getHamshiraContext(request);
  if (!ctx) return NextResponse.json({ error: 'Ruxsat yo‘q', code: 'not_granted' }, { status: 403 });
  try {
    await ensureHamshiraSchema();
    return await handler(ctx);
  } catch (error) {
    if (error instanceof HttpError) return NextResponse.json({ error: error.message }, { status: error.status });
    const ref = Math.random().toString(36).slice(2, 8);
    console.error(`hamshira API [${ref}] ${request.method} ${request.nextUrl.pathname}:`, error instanceof Error ? error.stack : error);
    return NextResponse.json({ error: `Сервер хатоси (код: ${ref})`, code: 'server_error', ref }, { status: 500 });
  }
}

/* ------------------------------ Ёрдамчилар ------------------------------ */

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => !!v && typeof v === 'object' && !Array.isArray(v);
const str = (v: unknown, max = 300) => (typeof v === 'string' ? v : v == null ? '' : String(v)).trim().slice(0, max);
const iso = (v: unknown) => (v instanceof Date ? v.toISOString() : v ? String(v) : null);

/** Битта ёзувнинг юқори чегараси (тўлиқ анамнез одатда 5–30 KB). */
export const HAMSHIRA_MAX_BYTES = 1024 * 1024;

function dec<T>(enc: string): T | null {
  try {
    return decryptJson<T>(enc);
  } catch (error) {
    if (error instanceof CardKeyError) throw new HttpError(500, error.message);
    return null;
  }
}

function sizeGuard(value: unknown, what: string) {
  const n = Buffer.byteLength(JSON.stringify(value ?? null), 'utf8');
  if (n > HAMSHIRA_MAX_BYTES) throw new HttpError(413, `${what}: маълумот ҳажми жуда катта`);
}

/** Асл дастурдаги бемор калити: «k:<карта №>» ёки «f:<ф.и.ш. кичик ҳарфда>|<туғилган йил>». */
function pidOf(p: Obj): string {
  const karta = str(p.karta, 40);
  if (karta) return 'k:' + karta;
  return 'f:' + str(p.fio, 200).toLowerCase().replace(/\s+/g, ' ') + '|' + str(p.byil, 8);
}
const pidToken = (clinicId: string, pid: string) => blindToken(clinicId, 'hp', pid.slice(0, 260));

function nameSearchTokens(clinicId: string, fio: string, tel = ''): string[] {
  const out = new Set<string>();
  nameTokens(fio).forEach((t) => out.add(blindToken(clinicId, 'n', t)));
  const ph = digitsOnly(tel);
  if (ph.length >= 7) out.add(blindToken(clinicId, 'p', ph.slice(-9)));
  return [...out];
}

/* ------------------------------ Бемор базаси ------------------------------ */

export type HamshiraBemor = { pid: string; p: Obj; baseline: Obj; visits: Obj[] };

function cleanBemor(raw: unknown): HamshiraBemor | null {
  if (!isObj(raw) || !isObj(raw.p) || !isObj(raw.baseline)) return null;
  const pid = str(raw.pid, 260) || pidOf(raw.p);
  if (pid.length < 3) return null;
  const visits = Array.isArray(raw.visits) ? raw.visits.filter(isObj).slice(-60) : [];
  return { pid, p: raw.p, baseline: raw.baseline, visits };
}

/** Бемор ёзувини яратади ёки янгилайди (pid бўйича). */
export async function upsertBemor(ctx: HamshiraContext, raw: unknown, patientId?: string | null): Promise<boolean> {
  const b = cleanBemor(raw);
  if (!b) return false;
  sizeGuard(b, 'Бемор');
  await query(
    `insert into public.gormonik_hamshira_bemorlar
       (clinic_id, pid_token, data_enc, search_tokens, patient_id, visit_count, updated_by)
     values ($1, $2, $3, $4, $5, $6, $7)
     on conflict (clinic_id, pid_token) do update set
       data_enc = excluded.data_enc, search_tokens = excluded.search_tokens,
       patient_id = coalesce(excluded.patient_id, public.gormonik_hamshira_bemorlar.patient_id),
       visit_count = excluded.visit_count, updated_by = excluded.updated_by, updated_at = now()`,
    [
      ctx.clinicId, pidToken(ctx.clinicId, b.pid), encryptJson(b),
      nameSearchTokens(ctx.clinicId, str(b.p.fio, 200), str(b.p.tel, 40)),
      patientId ?? null, b.visits.length, ctx.userId,
    ],
  );
  return true;
}

async function getBemorByPid(clinicId: string, pid: string): Promise<{ rec: HamshiraBemor | null; patientId: string | null } | null> {
  const row = await queryOne<{ data_enc: string; patient_id: string | null }>(
    `select data_enc, patient_id from public.gormonik_hamshira_bemorlar where clinic_id = $1 and pid_token = $2`,
    [clinicId, pidToken(clinicId, pid)],
  );
  return row ? { rec: cleanBemor(dec(row.data_enc)), patientId: row.patient_id } : null;
}

/** «Такрорий кўрик» учун рўйхат: q бўлса — исм/телефон бўйича, бўлмаса — охирги янгиланганлар. */
export async function listBemorlar(clinicId: string, q = '', limit = 300): Promise<HamshiraBemor[]> {
  const lim = Math.min(Math.max(Math.trunc(limit) || 300, 1), 500);
  const params: unknown[] = [clinicId, lim];
  let where = '';
  const t = q.trim();
  if (t.length >= 2) {
    const digits = digitsOnly(t);
    const tokens = digits.length >= 7 && digits.length === t.replace(/[\s+()-]/g, '').length
      ? [blindToken(clinicId, 'p', digits.slice(-9))]
      : nameTokens(t).map((x) => blindToken(clinicId, 'n', x));
    if (!tokens.length) return [];
    params.push(tokens);
    where = `and search_tokens @> $3::text[]`;
  }
  const r = await query<{ data_enc: string }>(
    `select data_enc from public.gormonik_hamshira_bemorlar where clinic_id = $1 ${where} order by updated_at desc limit $2`,
    params,
  );
  return r.rows.map((x) => cleanBemor(dec(x.data_enc))).filter((x): x is HamshiraBemor => !!x);
}

/* ------------------------------ Қабул ёзувлари ва қоралама ------------------------------ */

/** Тўлдирилган анамнезнинг тўлиқ ҳолати (асл дастурдаги «hamshira_anamnez_v1» рўйхатининг бир элементи). */
export async function saveQabul(ctx: HamshiraContext, raw: unknown): Promise<boolean> {
  if (!isObj(raw) || !isObj(raw.p)) return false;
  const recId = str(raw.id, 60);
  if (!recId || !str(raw.p.fio, 200)) return false;
  sizeGuard(raw, 'Анамнез');
  await query(
    `insert into public.gormonik_hamshira_qabullar (clinic_id, rec_id, data_enc, created_by)
     values ($1, $2, $3, $4)
     on conflict (clinic_id, rec_id) do update set data_enc = excluded.data_enc, updated_at = now()`,
    [ctx.clinicId, recId, encryptJson(raw), ctx.userId],
  );
  return true;
}

export async function getDraft(ctx: HamshiraContext): Promise<Obj | null> {
  const r = await queryOne<{ data_enc: string }>(
    `select data_enc from public.gormonik_hamshira_qoralama where clinic_id = $1 and user_id = $2`,
    [ctx.clinicId, ctx.userId],
  );
  const d = r ? dec<unknown>(r.data_enc) : null;
  return isObj(d) ? d : null;
}

/** Қоралама: бўш (бемор исми йўқ) ҳолат келса — ўчирилади. */
export async function setDraft(ctx: HamshiraContext, raw: unknown): Promise<void> {
  const empty = !isObj(raw) || !isObj(raw.p) || !Object.values(raw.p).some((v) => str(v));
  if (empty) {
    await query(`delete from public.gormonik_hamshira_qoralama where clinic_id = $1 and user_id = $2`, [ctx.clinicId, ctx.userId]);
    return;
  }
  sizeGuard(raw, 'Қоралама');
  await query(
    `insert into public.gormonik_hamshira_qoralama (clinic_id, user_id, data_enc) values ($1, $2, $3)
     on conflict (clinic_id, user_id) do update set data_enc = excluded.data_enc, updated_at = now()`,
    [ctx.clinicId, ctx.userId, encryptJson(raw)],
  );
}

/* ------------------------------ Шифокорга юбориш ------------------------------ */

export type HamshiraTur = 'hamshira_qabul' | 'hamshira_kuzatuv';

export type HamshiraYuborish = {
  id: string;
  tur: HamshiraTur;
  patientId: string | null;
  createdAt: string;
  createdByName: string;
  linkedAt: string | null;
  appliedAt: string | null;
  qizilSoni: number;
  payload: Obj;
};

/** Ташхис картасидаги беморни топади: карта рақами (ГП-000012) ёки Ф.И.Ш.+туғилган йил / телефон бўйича битта мос. */
async function findTashxisPatient(clinicId: string, bemor: Obj, p: Obj): Promise<string | null> {
  const karta = str(bemor.karta ?? p.karta, 40);
  if (karta && /^(?:ГП|GP|гп|gp)?[-\s]?\d{1,6}$/.test(karta)) {
    const hit = await searchPatients(clinicId, karta, 1);
    if (hit.length === 1) return hit[0].id;
  }
  const fullName = str(bemor.fio ?? p.fio, 200);
  if (!fullName) return null;
  const m = await findMatches(clinicId, {
    fullName, byear: digitsOnly(str(p.byil, 8)).slice(0, 4), sex: '', phone: str(bemor.tel ?? p.tel, 40), jshshir: '', address: '',
  });
  return m.length === 1 ? m[0].id : null;
}

/**
 * HAMSHIRA_YUBOR: тўлиқ payload сақланади, бемор базаси янгиланади ва (топилса) ташхис картасига боғланади.
 * «hamshira_qabul» — pid ёзувининг baseline и; «hamshira_kuzatuv» — pid ёзувининг visits ига қўшилади.
 */
export async function submit(ctx: HamshiraContext, body: Obj): Promise<{ id: string; patientId: string | null }> {
  const tur = str(body.tur, 30) as HamshiraTur;
  if (tur !== 'hamshira_qabul' && tur !== 'hamshira_kuzatuv') throw new HttpError(400, 'Номаълум юбориш тури');
  const bemor = isObj(body.bemor) ? body.bemor : {};
  const xom = isObj(body.xom) ? body.xom : {};
  sizeGuard(body, 'Юбориш');

  let pid = '';
  let patientId: string | null = null;
  if (tur === 'hamshira_qabul') {
    const p = isObj(xom.p) ? xom.p : {};
    if (!str(p.fio ?? bemor.fio, 200)) throw new HttpError(400, 'Бемор Ф.И.Ш. киритилмаган');
    pid = pidOf(p);
    const old = await getBemorByPid(ctx.clinicId, pid);
    patientId = old?.patientId ?? (await findTashxisPatient(ctx.clinicId, bemor, p));
    await upsertBemor(ctx, { pid, p, baseline: xom, visits: old?.rec?.visits ?? [] }, patientId);
    await saveQabul(ctx, xom);
  } else {
    pid = str(body.pid, 260);
    if (!pid) throw new HttpError(400, 'Бемор танланмаган');
    const old = await getBemorByPid(ctx.clinicId, pid);
    const rec = old?.rec ?? null;
    // 5.19.2: бемор базада йўқ бўлса — жимгина йўқотмаймиз, ҳамширага аниқ хато қайтарамиз
    if (!rec) throw new HttpError(404, 'Бемор базада топилмади — аввал «Биринчи қабул» юборинг, кейин такрорий кўрик');
    const vid = str(xom.id, 60);
    rec.visits = rec.visits.filter((v) => !vid || str(v.id, 60) !== vid).concat([xom]);
    patientId = old?.patientId ?? (await findTashxisPatient(ctx.clinicId, bemor, rec.p));
    await upsertBemor(ctx, rec, patientId);
  }

  const qizil = Array.isArray(body.qizil) ? body.qizil.length : 0;
  const ins = await queryOne<{ id: string }>(
    `insert into public.gormonik_hamshira_yuborish
       (clinic_id, tur, rec_id, pid_token, patient_id, payload_enc, search_tokens, qizil_soni, created_by, created_by_name, linked_at, linked_by)
     values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, case when $5::uuid is null then null else now() end, case when $5::uuid is null then '' else 'auto' end)
     returning id`,
    [
      ctx.clinicId, tur, str(body.id, 60), pidToken(ctx.clinicId, pid), patientId, encryptJson(body),
      nameSearchTokens(ctx.clinicId, str(bemor.fio, 200), str(bemor.tel, 40)), qizil, ctx.userId, ctx.name.slice(0, 200),
    ],
  );
  return { id: ins!.id, patientId };
}

type YRow = {
  id: string; tur: HamshiraTur; patient_id: string | null; payload_enc: string; qizil_soni: number;
  created_by_name: string; linked_at: Date | null; applied_at: Date | null; created_at: Date;
};
const Y_COLS = 'id, tur, patient_id, payload_enc, qizil_soni, created_by_name, linked_at, applied_at, created_at';

function mapY(r: YRow): HamshiraYuborish {
  const payload = dec<unknown>(r.payload_enc);
  return {
    id: r.id, tur: r.tur, patientId: r.patient_id, createdAt: iso(r.created_at)!, createdByName: r.created_by_name,
    linkedAt: iso(r.linked_at), appliedAt: iso(r.applied_at), qizilSoni: Number(r.qizil_soni) || 0,
    payload: isObj(payload) ? payload : {},
  };
}

/** Шифокор: шу беморга ҳамшира юборган анамнезлар (янгиси олдин). */
export async function listForPatient(clinicId: string, patientId: string, limit = 10): Promise<HamshiraYuborish[]> {
  const r = await query<YRow>(
    `select ${Y_COLS} from public.gormonik_hamshira_yuborish where clinic_id = $1 and patient_id = $2
     order by created_at desc limit $3`,
    [clinicId, patientId, Math.min(Math.max(limit, 1), 50)],
  );
  return r.rows.map(mapY);
}

/** Охирги кунларда юборилганлар: ҳамма (unlinked=false) ёки ҳали картага боғланмаганлар; mine — фақат шу хизматчиники. */
export async function listRecent(
  clinicId: string,
  opts: { days?: number; unlinked?: boolean; mine?: string; q?: string; limit?: number } = {},
): Promise<HamshiraYuborish[]> {
  const days = Math.min(Math.max(Math.trunc(opts.days ?? 7) || 7, 1), 90);
  const params: unknown[] = [clinicId, days, Math.min(Math.max(opts.limit ?? 50, 1), 200)];
  const conds = [`clinic_id = $1`, `created_at > now() - ($2 || ' days')::interval`];
  if (opts.unlinked) conds.push('patient_id is null');
  if (opts.mine) {
    params.push(opts.mine);
    conds.push(`created_by = $${params.length}`);
  }
  const q = (opts.q ?? '').trim();
  if (q.length >= 2) {
    const tokens = nameTokens(q).map((x) => blindToken(clinicId, 'n', x));
    if (!tokens.length) return [];
    params.push(tokens);
    conds.push(`search_tokens @> $${params.length}::text[]`);
  }
  const r = await query<YRow>(
    `select ${Y_COLS} from public.gormonik_hamshira_yuborish where ${conds.join(' and ')} order by created_at desc limit $3`,
    params,
  );
  return r.rows.map(mapY);
}

/** Шифокор: юборилган анамнезни бемор картасига боғлаш ва/ёки «формага қўшилди» деб белгилаш. */
export async function updateYuborish(
  clinicId: string,
  id: string,
  userId: string,
  patch: { patientId?: string | null; applied?: boolean },
): Promise<HamshiraYuborish> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) throw new HttpError(400, 'Нотўғри идентификатор');
  const sets: string[] = [];
  const params: unknown[] = [clinicId, id];
  if (patch.patientId !== undefined) {
    if (patch.patientId) {
      if (!/^[0-9a-f-]{36}$/i.test(patch.patientId) || !(await getPatient(clinicId, patch.patientId))) {
        throw new HttpError(404, 'Бемор картаси топилмади');
      }
      params.push(patch.patientId, userId);
      sets.push(`patient_id = $${params.length - 1}`, `linked_by = $${params.length}`, 'linked_at = now()');
    } else {
      sets.push('patient_id = null', `linked_by = ''`, 'linked_at = null');
    }
  }
  if (patch.applied) sets.push('applied_at = now()');
  if (!sets.length) throw new HttpError(400, 'Ўзгариш йўқ');
  const r = await queryOne<YRow>(
    `update public.gormonik_hamshira_yuborish set ${sets.join(', ')} where clinic_id = $1 and id = $2 returning ${Y_COLS}`,
    params,
  );
  if (!r) throw new HttpError(404, 'Юборилган анамнез топилмади');
  // бемор базасидаги ёзув ҳам шу картага боғланади (кейинги кўриклар ўзи боғланиши учун)
  if (patch.patientId) {
    await query(
      `update public.gormonik_hamshira_bemorlar b set patient_id = $3
         from public.gormonik_hamshira_yuborish y
        where y.clinic_id = $1 and y.id = $2 and b.clinic_id = y.clinic_id and b.pid_token = y.pid_token and b.patient_id is null`,
      [clinicId, id, patch.patientId],
    );
  }
  return mapY(r);
}

/* ------------------------------ Планшет «localStorage» кўприги ------------------------------ */

/** Асл дастурдаги localStorage калитлари. */
export const HM_KEYS = {
  draft: 'hamshira_qoralama_v4',
  bemorlar: 'hamshira_bemorlar_v1',
  anamnez: 'hamshira_anamnez_v1',
} as const;

/** Ўзгарган элементларни сақлайди: {key, value} (қоралама) ёки {key, items} (рўйхатлар). */
export async function saveStore(ctx: HamshiraContext, body: Obj): Promise<{ saved: number }> {
  const key = str(body.key, 60);
  if (key === HM_KEYS.draft) {
    await setDraft(ctx, body.value);
    return { saved: 1 };
  }
  const items = Array.isArray(body.items) ? body.items.slice(0, 25) : [];
  let saved = 0;
  if (key === HM_KEYS.bemorlar) {
    for (const it of items) if (await upsertBemor(ctx, it)) saved++;
  } else if (key === HM_KEYS.anamnez) {
    for (const it of items) if (await saveQabul(ctx, it)) saved++;
  } else {
    throw new HttpError(400, 'Номаълум калит');
  }
  return { saved };
}

/** Дастур очилганда керак бўладиган ҳолат: шу хизматчининг қораламаси ва клиника бемор базаси. */
export async function bootState(ctx: HamshiraContext): Promise<Record<string, unknown>> {
  const [draft, bemorlar] = await Promise.all([getDraft(ctx), listBemorlar(ctx.clinicId, '', 300)]);
  return { [HM_KEYS.draft]: draft, [HM_KEYS.bemorlar]: bemorlar, [HM_KEYS.anamnez]: [] };
}
