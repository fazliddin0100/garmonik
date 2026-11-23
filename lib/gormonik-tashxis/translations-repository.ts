import { createHash } from 'node:crypto';
import { getPool } from '@/lib/db/pool';
import { getActiveDatabaseUrl } from '@/lib/db/request-context';
import { query } from '@/lib/db/query';

/**
 * «Word — русча» (Тезкор 4.2, ru_word.js) таржималари — PostgreSQL да, клиника бўйича.
 * Илгари браузерда (localStorage) сақланарди; энди ҳамма шифокорлар учун битта, серверда.
 * Бир марта ўгирилган жумла кейинги сафар AI сиз, тез ва бир хил қайтарилади.
 */

const MIGRATION_SQL = `
create table if not exists public.gormonik_tashxis_translations (
  clinic_id uuid not null references public.clinics (id) on delete cascade,
  src_hash text not null,
  src text not null,
  ru text not null,
  created_by text not null default '',
  updated_at timestamptz not null default now(),
  primary key (clinic_id, src_hash)
);
create index if not exists gormonik_tashxis_translations_updated_idx
  on public.gormonik_tashxis_translations (clinic_id, updated_at desc);
`;

const ensured = new Set<string>();

export async function ensureTranslationsSchema(): Promise<void> {
  const url = getActiveDatabaseUrl();
  if (ensured.has(url)) return;
  const client = await getPool().connect();
  try {
    const r = await client.query(`select to_regclass('public.gormonik_tashxis_translations') as t`);
    if (!r.rows[0]?.t) {
      await client.query('begin');
      try {
        await client.query(`select pg_advisory_xact_lock(hashtext('ensure-tashxis-translations'), hashtext($1))`, [url]);
        await client.query(MIGRATION_SQL);
        await client.query('commit');
      } catch (error) {
        await client.query('rollback');
        throw error;
      }
    }
    ensured.add(url);
  } finally {
    client.release();
  }
}

const hashOf = (src: string) => createHash('sha256').update(src).digest('hex');

/** Охирги ишлатилган таржималар (энг кўпи `limit` та): { ўзбекча матн: русча матн }. */
export async function listTranslations(clinicId: string, limit = 6000): Promise<Record<string, string>> {
  const rows = await query<{ src: string; ru: string }>(
    `select src, ru from public.gormonik_tashxis_translations
     where clinic_id = $1 order by updated_at desc limit $2`,
    [clinicId, limit],
  );
  const out: Record<string, string> = {};
  for (const r of rows.rows) out[r.src] = r.ru;
  return out;
}

/** Таржималарни қўшади ёки янгилайди. Қайтаради: ёзилган жумлалар сони. */
export async function upsertTranslations(
  clinicId: string,
  userId: string,
  items: Record<string, string>,
): Promise<number> {
  const entries = Object.entries(items);
  if (!entries.length) return 0;
  const src: string[] = [];
  const ru: string[] = [];
  const hashes: string[] = [];
  for (const [k, v] of entries) {
    src.push(k);
    ru.push(v);
    hashes.push(hashOf(k));
  }
  await query(
    `insert into public.gormonik_tashxis_translations (clinic_id, src_hash, src, ru, created_by)
     select $1, h, s, r, $5 from unnest($2::text[], $3::text[], $4::text[]) as t(h, s, r)
     on conflict (clinic_id, src_hash) do update set ru = excluded.ru, updated_at = now()`,
    [clinicId, hashes, src, ru, userId],
  );
  return entries.length;
}
