import 'server-only';
import { getPool } from '@/lib/db/pool';
import { query } from '@/lib/db/query';
import { getActiveDatabaseUrl } from '@/lib/db/request-context';
import { decryptJson, encryptJson } from './crypto';
import type { TashxisEpisode } from './episode-types';
import { ensureEpisodesSchema } from './episodes-schema';

/* =====================================================================
 *  Қалқонсимон без УЗИ кўриги (Тезкор 5.14 · tiroid_usi.js · 11_TIROID_UZI_XULOSA_NEXTJS.txt)
 *
 *  Шифокор киритган ўлчамлар (TiroidUSI.state) қабул снапшотида (X.usi) ва тайёр натижа
 *  (ХУЛОСА / Тавсия / рус нусхаси, ҳажм, TI-RADS …) X.usiR да келади. Қабул сақланганда
 *  (episodes API) шу ерда алоҳида жадвалга ёзилади — беморнинг олдинги УЗИлари ва ҳажм
 *  динамикасини кўрсатиш учун. Хулоса матни серверда қайта ҳисобланмайди: мантиқ фақат
 *  tiroid_usi.js да (дастурчи уни ўзгартирмайди).
 * ===================================================================== */

const MIGRATION_FILE = '20261202120000_create_gormonik_tiroid_uzi.sql';
const ensuredUrls = new Set<string>();

/** supabase/migrations/20261202120000_create_gormonik_tiroid_uzi.sql bilan bir xil (standalone build uchun). */
const MIGRATION_SQL = `
create table if not exists public.gormonik_tiroid_uzi (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics (id) on delete cascade,
  patient_id uuid not null references public.gormonik_tashxis_patients (id) on delete cascade,
  episode_id uuid not null references public.gormonik_tashxis_episodes (id) on delete cascade,
  hajm numeric(6, 1),
  tirads smallint check (tirads between 1 and 5),
  tugun_mm smallint,
  tugun_soni smallint not null default 0,
  ait boolean not null default false,
  tab boolean not null default false,
  otkir boolean not null default false,
  limfa text not null default '' check (limfa in ('', 'norma', 'katta', 'shubha')),
  data_enc text not null,
  created_by text not null default '',
  updated_by text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint gormonik_tiroid_uzi_episode_unique unique (episode_id)
);
create index if not exists gormonik_tiroid_uzi_patient_idx
  on public.gormonik_tiroid_uzi (clinic_id, patient_id, created_at desc);
alter table public.gormonik_tiroid_uzi enable row level security;
`;

/** Jadvalni yaratadi (`npm run db:migrate` ishlatilmagan bo‘lsa ham). */
export async function ensureTiroidUziSchema(): Promise<void> {
  const url = getActiveDatabaseUrl();
  if (ensuredUrls.has(url)) return;
  await ensureEpisodesSchema(); // clinics, patients, episodes
  const client = await getPool().connect();
  try {
    const check = await client.query(`select to_regclass('public.gormonik_tiroid_uzi') as t`);
    if (check.rows[0]?.t) {
      ensuredUrls.add(url);
      return;
    }
    await client.query('begin');
    try {
      await client.query(`select pg_advisory_xact_lock(hashtext('ensure-gormonik-tiroid-uzi'), hashtext($1))`, [url]);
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

/* ------------------------------ Маълумот ------------------------------ */

/** TiroidUSI.state — шифокор киритган ҳолат (tiroid_usi.js даги S). */
export type UziNode = { o: string; bolak: 'ўнг' | 'чап' | 'бўйинча'; tar: number; exo: number; sh: number[]; avval: '' | 'ha' | 'yoq' };
export type UziPar = { str: '' | 'bir' | 'notekis'; exo: '' | 'norma' | 'past' | 'yuqori'; kont: '' | 'tekis' | 'notekis'; qon: '' | 'norma' | 'kuchli'; soxta: number };
export type UziState = {
  on: boolean;
  o: [string, string, string];
  c: [string, string, string];
  b: string;
  ait: { exo: number; soxta: number; qon: number };
  /** Тезкор 5.16.0: паренхима — тузилиш, эхогенлик, контур, ЦДК, сохта тугунлар */
  par?: UziPar;
  otkir: number;
  limfa: '' | 'norma' | 'katta' | 'shubha';
  tug: UziNode[];
  /** 5.15: Word бланкада УЗИ блоки рус тилида */
  ru: boolean;
};
/** TiroidUSI.calc() натижаси (сақланадиган қисми). */
export type UziResult = {
  xulosa: string; xulosa_ru: string; tavsiya: string; tavsiya_ru: string; qisqa: string; qisqa_ru: string;
  hajm: number | null; tirads: number | null; tugun_mm: number | null;
  kop_tugun: boolean; ait: boolean; tab: boolean; otkir: boolean;
  /** 5.16.0: паренхимада диффуз ўзгариш бор */
  diffuz?: boolean;
  par?: UziPar | null;
};

export type UziRecord = UziResult & {
  episodeId: string;
  seq: number;
  visitAt: string;
  limfa: UziState['limfa'];
  tugunSoni: number;
  state: UziState;
};

const str = (v: unknown, max: number) => (typeof v === 'string' ? v : v == null ? '' : String(v)).trim().slice(0, max);
const int = (v: unknown, lo: number, hi: number, d = lo) => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) && n >= lo && n <= hi ? n : d;
};
const numOrNull = (v: unknown, hi: number) => {
  const n = Number(v);
  return v != null && v !== '' && Number.isFinite(n) && n >= 0 && n <= hi ? Math.round(n * 10) / 10 : null;
};
const obj = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
const three = (v: unknown): [string, string, string] => {
  const a = Array.isArray(v) ? v : [];
  return [str(a[0], 20), str(a[1], 20), str(a[2], 20)];
};
const BOLAK = new Set(['ўнг', 'чап', 'бўйинча']);
const LIMFA = new Set(['', 'norma', 'katta', 'shubha']);
const pick = <T extends string>(v: unknown, ok: readonly T[]): T | '' => (ok as readonly string[]).includes(String(v ?? '')) ? (String(v) as T) : '';
/** 5.16.0: паренхима (D.par) — фақат маълум қийматлар. */
function cleanPar(v: unknown): UziPar | null {
  if (!v || typeof v !== 'object') return null;
  const p = obj(v);
  return {
    str: pick(p.str, ['bir', 'notekis'] as const),
    exo: pick(p.exo, ['norma', 'past', 'yuqori'] as const),
    kont: pick(p.kont, ['tekis', 'notekis'] as const),
    qon: pick(p.qon, ['norma', 'kuchli'] as const),
    soxta: p.soxta ? 1 : 0,
  };
}

/** Клиентдан келган ҳолатни текширади (ортиқча майдон ва узун матн базага тушмайди). */
export function cleanState(v: unknown): UziState | null {
  const s = obj(v);
  if (!s.on) return null;
  const a = obj(s.ait);
  const limfa = str(s.limfa, 10);
  return {
    on: true,
    o: three(s.o),
    c: three(s.c),
    b: str(s.b, 20),
    ait: { exo: a.exo ? 1 : 0, soxta: a.soxta ? 1 : 0, qon: a.qon ? 1 : 0 },
    ...(cleanPar(s.par) ? { par: cleanPar(s.par)! } : {}),
    otkir: s.otkir ? 1 : 0,
    limfa: (LIMFA.has(limfa) ? limfa : '') as UziState['limfa'],
    ru: !!s.ru,
    tug: (Array.isArray(s.tug) ? s.tug : []).slice(0, 20).map((t) => {
      const n = obj(t);
      const bolak = str(n.bolak, 10);
      const avval = str(n.avval, 4);
      return {
        o: str(n.o, 40),
        bolak: (BOLAK.has(bolak) ? bolak : 'ўнг') as UziNode['bolak'],
        tar: int(n.tar, 0, 3, 2), // 5.17.0: 3 — губкасимон
        exo: int(n.exo, 0, 2, 0),
        sh: [...new Set((Array.isArray(n.sh) ? n.sh : []).map((x) => int(x, 0, 5, -1)) /* 5.17.0: 4 — периферик кальцинат, 5 — без ташқарисига чиқади */.filter((x) => x >= 0))],
        avval: (avval === 'ha' || avval === 'yoq' ? avval : '') as UziNode['avval'],
      };
    }),
  };
}

export function cleanResult(v: unknown): UziResult | null {
  const r = obj(v);
  const xulosa = str(r.xulosa, 2000);
  const qisqa = str(r.qisqa, 3000);
  if (!xulosa && !qisqa) return null;
  const tir = int(r.tirads, 1, 5, 0);
  return {
    xulosa,
    xulosa_ru: str(r.xulosa_ru, 2000),
    tavsiya: str(r.tavsiya, 1500),
    tavsiya_ru: str(r.tavsiya_ru, 1500),
    qisqa,
    qisqa_ru: str(r.qisqa_ru, 3000),
    hajm: numOrNull(r.hajm, 9999),
    tirads: tir || null,
    tugun_mm: numOrNull(r.tugun_mm, 999) == null ? null : Math.round(Number(r.tugun_mm)),
    kop_tugun: !!r.kop_tugun,
    ait: !!r.ait,
    diffuz: !!r.diffuz,
    par: cleanPar(r.par),
    tab: !!r.tab,
    otkir: !!r.otkir,
  };
}

/**
 * Қабул сақланганда чақирилади: снапшотда УЗИ бор бўлса — ёзади/янгилайди, йўқ бўлса — шу қабулнинг
 * УЗИ қаторини ўчиради (шифокор «Олиб ташлаш» ни босган). Хато қабулни сақлашга халақит бермайди.
 */
export async function syncTiroidUzi(clinicId: string, userId: string, episode: TashxisEpisode): Promise<void> {
  try {
    await ensureTiroidUziSchema();
    const x = obj(episode.payload?.snapshot?.X);
    const state = cleanState(x.usi);
    const result = state ? cleanResult(x.usiR) : null;
    if (!state || !result) {
      await query(`delete from public.gormonik_tiroid_uzi where clinic_id = $1 and episode_id = $2`, [clinicId, episode.id]);
      return;
    }
    const tugunSoni = state.tug.filter((t) => /\d/.test(t.o)).length;
    await query(
      `insert into public.gormonik_tiroid_uzi
         (clinic_id, patient_id, episode_id, hajm, tirads, tugun_mm, tugun_soni, ait, tab, otkir, limfa, data_enc, created_by, updated_by)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$13)
       on conflict (episode_id) do update set
         hajm = excluded.hajm, tirads = excluded.tirads, tugun_mm = excluded.tugun_mm, tugun_soni = excluded.tugun_soni,
         ait = excluded.ait, tab = excluded.tab, otkir = excluded.otkir, limfa = excluded.limfa,
         data_enc = excluded.data_enc, updated_by = excluded.updated_by, updated_at = now()
       where public.gormonik_tiroid_uzi.clinic_id = excluded.clinic_id`,
      [
        clinicId, episode.patientId, episode.id, result.hajm, result.tirads, result.tugun_mm, tugunSoni,
        result.ait, result.tab, result.otkir, state.limfa, encryptJson({ state, result }), userId,
      ],
    );
  } catch (error) {
    console.error('tiroid-uzi sync:', error instanceof Error ? error.message : error);
  }
}

/** Беморнинг ҳамма қабулларидаги УЗИ (янгиси олдин). */
export async function listTiroidUzi(clinicId: string, patientId: string, limit = 30): Promise<UziRecord[]> {
  const r = await query<{
    episode_id: string; seq: number; visit_at: Date | string; limfa: string; tugun_soni: number; data_enc: string;
  }>(
    `select u.episode_id, e.seq, e.created_at as visit_at, u.limfa, u.tugun_soni, u.data_enc
       from public.gormonik_tiroid_uzi u
       join public.gormonik_tashxis_episodes e on e.id = u.episode_id
      where u.clinic_id = $1 and u.patient_id = $2
      order by e.created_at desc
      limit $3`,
    [clinicId, patientId, Math.min(Math.max(limit, 1), 100)],
  );
  const out: UziRecord[] = [];
  for (const row of r.rows) {
    try {
      const d = decryptJson<{ state: UziState; result: UziResult }>(row.data_enc);
      if (!d?.result || !d.state) continue;
      out.push({
        ...d.result,
        episodeId: row.episode_id,
        seq: row.seq,
        visitAt: new Date(row.visit_at).toISOString(),
        limfa: (row.limfa || '') as UziState['limfa'],
        tugunSoni: row.tugun_soni,
        state: d.state,
      });
    } catch (error) {
      console.error('tiroid-uzi decrypt:', error instanceof Error ? error.message : error);
    }
  }
  return out;
}
