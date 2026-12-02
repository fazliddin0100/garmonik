import { query, queryOne, withTransaction } from '@/lib/db/query';
import { DEFAULT_PROTOCOLS } from './seed/protocols';
import seedDrugs from './seed/drugs.json';
import seedLabs from './seed/labs.json';


/** Asl dasturdagi dori yozuvi: group, maxm (oy), maxd (mg/sut). */
export type TashxisDrug = {
  id: string;
  inn: string;
  trade: string;
  dose: string;
  group: string;
  note: string;
  pharmacy: boolean;
  maxm: number | null;
  maxd: number | null;
};

export type TashxisLab = {
  id: string;
  name: string;
  price_tash: number;
  price_bux: number;
  group: string;
  prep: string;
};

export const SETTING_KEYS = [
  'videos',
  'protocols',
  'branding',
  'stationary',
  /** Стационар дорилар базаси (ТЗ 2А) — фақат муҳаррир */
  'st_drugs',
  /** Стационар курс шаблонлари (ТЗ 3) — фақат муҳаррир */
  'kurs_shablon',
  /** Физиотерапия аппаратлари реестри (ТЗ 4) — фақат муҳаррир */
  'fizio_apparat',
  /** Аппарат банд вақтлари (ТЗ 5.5, 7) — ҳар бир шифокор ёзади */
  'fizio_band',
  /** Стационар базасида йўқ, таклиф қилинган дорилар статистикаси (ТЗ 2А.7) — ҳар бир шифокор ёзади */
  'st_taklif',
  /** Тезкор 5.15: клиника лабораторияси нормалари {alp:[пастки,юқори], …} — фақат муҳаррир */
  'lab_norms',
  /** Тезкор 5.16: умумий танловлар {dx_raqam: boolean} — ташхисда таҳлил рақамлари; фақат муҳаррир */
  'tezkor_opts',
] as const;
/** Муҳаррир бўлмаган шифокорлар ҳам ёза оладиган созламалар (умумий ҳисоб/жадвал). */
export const SHARED_WRITE_KEYS: readonly TashxisSettingKey[] = ['fizio_band', 'st_taklif'];
export type TashxisSettingKey = (typeof SETTING_KEYS)[number];
/** doctor_gormonik_settings jadvalida eski Gormonik Plus sozlamalari bilan aralashmasligi uchun prefiks. */
const settingKey = (key: TashxisSettingKey) => `tashxis:${key}`;

const str = (v: unknown, max = 2000) => (typeof v === 'string' ? v : v == null ? '' : String(v)).trim().slice(0, max);
const numOrNull = (v: unknown): number | null => {
  if (v === null || v === undefined || v === '') return null;
  const n = typeof v === 'number' ? v : Number(String(v).replace(',', '.'));
  return Number.isFinite(n) && n >= 0 ? n : null;
};
const numOrZero = (v: unknown) => numOrNull(v) ?? 0;
const bool = (v: unknown) => v === true || v === 'true' || v === 1;

/* ------------------------------- Dorilar ------------------------------- */

type DrugRow = {
  id: string; inn: string; trade: string; dose: string; group_name: string; note: string;
  pharmacy: boolean; max_months: number | null; max_daily_dose: number | null;
};
const DRUG_COLS = `id, inn, trade, dose, group_name, note, pharmacy,
  max_months::float as max_months, max_daily_dose::float as max_daily_dose`;
const toDrug = (r: DrugRow): TashxisDrug => ({
  id: r.id, inn: r.inn, trade: r.trade, dose: r.dose, group: r.group_name, note: r.note,
  pharmacy: r.pharmacy, maxm: r.max_months, maxd: r.max_daily_dose,
});

/** Mijozdan kelgan qisman o‘zgarishni ustun nomlariga o‘giradi. */
function drugPatchColumns(patch: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  if ('inn' in patch) out.inn = str(patch.inn, 300);
  if ('trade' in patch) out.trade = str(patch.trade, 1000);
  if ('dose' in patch) out.dose = str(patch.dose, 500);
  if ('group' in patch) out.group_name = str(patch.group, 200);
  if ('note' in patch) out.note = str(patch.note, 2000);
  if ('pharmacy' in patch) out.pharmacy = bool(patch.pharmacy);
  if ('maxm' in patch) out.max_months = numOrNull(patch.maxm);
  if ('maxd' in patch) out.max_daily_dose = numOrNull(patch.maxd);
  return out;
}

async function seedDrugsIfEmpty(clinicId: string): Promise<void> {
  const has = await queryOne<{ n: number }>(
    `select count(*)::int as n from public.gormonik_tashxis_drugs where clinic_id = $1`, [clinicId],
  );
  if ((has?.n ?? 0) > 0) return;
  await withTransaction(async (client) => {
    await client.query(`select pg_advisory_xact_lock(hashtext('gormonik-tashxis-drugs-seed'), hashtext($1))`, [clinicId]);
    const again = await client.query(`select 1 from public.gormonik_tashxis_drugs where clinic_id = $1 limit 1`, [clinicId]);
    if (again.rowCount) return;
    const insert = `insert into public.gormonik_tashxis_drugs
        (clinic_id, inn, trade, dose, group_name, note, pharmacy, max_months, max_daily_dose)
      values ($1,$2,$3,$4,$5,$6,$7,$8,$9)`;
    const seen = new Set<string>();
    for (const d of seedDrugs as Record<string, unknown>[]) {
      const inn = str(d.inn, 300);
      if (!inn) continue;
      seen.add(inn.toLowerCase());
      await client.query(insert, [clinicId, inn, str(d.trade, 1000), str(d.dose, 500), str(d.group, 200), str(d.note),
        bool(d.pharmacy), numOrNull(d.maxm), numOrNull(d.maxd)]);
    }
    // Eski Gormonik Plus panelida saqlangan dorilar ham ko‘chiriladi (agar jadval mavjud bo‘lsa).
    const legacy = await client.query(`select to_regclass('public.doctor_gormonik_drugs') as t`);
    if (legacy.rows[0]?.t) {
      const old = await client.query<DrugRow>(
        `select ${DRUG_COLS.replace('id,', 'id::text as id,')} from public.doctor_gormonik_drugs where clinic_id = $1`, [clinicId],
      );
      for (const r of old.rows) {
        if (seen.has(r.inn.trim().toLowerCase())) {
          // bir xil nomli dori bo‘lsa — apteka belgisi va chegaralarni eski yozuvdan olamiz
          await client.query(
            `update public.gormonik_tashxis_drugs set pharmacy = pharmacy or $3,
               max_months = coalesce($4, max_months), max_daily_dose = coalesce($5, max_daily_dose),
               note = case when note = '' then $6 else note end
             where clinic_id = $1 and lower(inn) = lower($2)`,
            [clinicId, r.inn, r.pharmacy, r.max_months, r.max_daily_dose, r.note],
          );
          continue;
        }
        await client.query(insert, [clinicId, r.inn, r.trade, r.dose, r.group_name, r.note, r.pharmacy, r.max_months, r.max_daily_dose]);
      }
    }
  });
}

export async function listDrugs(clinicId: string): Promise<TashxisDrug[]> {
  await seedDrugsIfEmpty(clinicId);
  const r = await query<DrugRow>(
    `select ${DRUG_COLS} from public.gormonik_tashxis_drugs where clinic_id = $1 order by group_name, inn`,
    [clinicId],
  );
  return r.rows.map(toDrug);
}

export async function addDrug(clinicId: string, data: Record<string, unknown>): Promise<TashxisDrug> {
  const c = drugPatchColumns(data);
  if (!c.inn) throw new HttpError(400, 'Халқаро номи керак');
  const row = await queryOne<DrugRow>(
    `insert into public.gormonik_tashxis_drugs
       (clinic_id, inn, trade, dose, group_name, note, pharmacy, max_months, max_daily_dose)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9)
     returning ${DRUG_COLS}`,
    [clinicId, c.inn, c.trade ?? '', c.dose ?? '', c.group_name ?? '', c.note ?? '',
      c.pharmacy ?? false, c.max_months ?? null, c.max_daily_dose ?? null],
  );
  return toDrug(row!);
}

export async function updateDrug(clinicId: string, id: string, patch: Record<string, unknown>): Promise<boolean> {
  return updateRow('gormonik_tashxis_drugs', clinicId, id, drugPatchColumns(patch));
}

export async function deleteDrug(clinicId: string, id: string): Promise<boolean> {
  const r = await query(`delete from public.gormonik_tashxis_drugs where clinic_id = $1 and id = $2`, [clinicId, id]);
  return (r.rowCount ?? 0) > 0;
}

/* ---------------------------- Laboratoriya ---------------------------- */

type LabRow = { id: string; name: string; price_tash: number; price_bux: number; group_name: string; prep: string };
const LAB_COLS = `id, name, price_tash::float as price_tash, price_bux::float as price_bux, group_name, prep`;
const toLab = (r: LabRow): TashxisLab => ({
  id: r.id, name: r.name, price_tash: r.price_tash, price_bux: r.price_bux, group: r.group_name, prep: r.prep,
});

function labPatchColumns(patch: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  if ('name' in patch) out.name = str(patch.name, 300);
  if ('price_tash' in patch) out.price_tash = numOrZero(patch.price_tash);
  if ('price_bux' in patch) out.price_bux = numOrZero(patch.price_bux);
  // eski yagona narx maydoni — Toshkent narxi sifatida
  if ('price' in patch && !('price_tash' in patch)) out.price_tash = numOrZero(patch.price);
  if ('group' in patch) out.group_name = str(patch.group, 200);
  if ('prep' in patch) out.prep = str(patch.prep, 500);
  return out;
}

async function seedLabsIfEmpty(clinicId: string): Promise<void> {
  const has = await queryOne<{ n: number }>(
    `select count(*)::int as n from public.gormonik_tashxis_labs where clinic_id = $1`, [clinicId],
  );
  if ((has?.n ?? 0) > 0) return;
  await withTransaction(async (client) => {
    for (const l of seedLabs as Record<string, unknown>[]) {
      const name = str(l.name, 300);
      if (!name) continue;
      await client.query(
        `insert into public.gormonik_tashxis_labs (clinic_id, name, price_tash, price_bux, group_name, prep)
         values ($1,$2,$3,$4,$5,$6)`,
        [clinicId, name, numOrZero(l.price_tash), numOrZero(l.price_bux), str(l.group, 200), str(l.prep, 500)],
      );
    }
  });
}

export async function listLabs(clinicId: string): Promise<TashxisLab[]> {
  await seedLabsIfEmpty(clinicId);
  const r = await query<LabRow>(
    `select ${LAB_COLS} from public.gormonik_tashxis_labs where clinic_id = $1 order by group_name, name`,
    [clinicId],
  );
  return r.rows.map(toLab);
}

export async function addLab(clinicId: string, data: Record<string, unknown>): Promise<TashxisLab> {
  const c = labPatchColumns(data);
  if (!c.name) throw new HttpError(400, 'Таҳлил номи керак');
  const row = await queryOne<LabRow>(
    `insert into public.gormonik_tashxis_labs (clinic_id, name, price_tash, price_bux, group_name, prep)
     values ($1,$2,$3,$4,$5,$6) returning ${LAB_COLS}`,
    [clinicId, c.name, c.price_tash ?? 0, c.price_bux ?? 0, c.group_name ?? '', c.prep ?? ''],
  );
  return toLab(row!);
}

export async function updateLab(clinicId: string, id: string, patch: Record<string, unknown>): Promise<boolean> {
  return updateRow('gormonik_tashxis_labs', clinicId, id, labPatchColumns(patch));
}

export async function deleteLab(clinicId: string, id: string): Promise<boolean> {
  const r = await query(`delete from public.gormonik_tashxis_labs where clinic_id = $1 and id = $2`, [clinicId, id]);
  return (r.rowCount ?? 0) > 0;
}

/* --------------------------- Tashxis yozuvlari ------------------------ */

export async function addDiagnosisRecord(
  clinicId: string,
  userId: string,
  payload: Record<string, unknown>,
): Promise<{ id: string; created_at: string }> {
  const serialized = JSON.stringify(payload);
  if (Buffer.byteLength(serialized, 'utf8') > 1_000_000) throw new HttpError(413, 'Ташхис маълумоти жуда катта');
  const row = await queryOne<{ id: string; created_at: Date }>(
    `insert into public.gormonik_tashxis_records (clinic_id, created_by, payload)
     values ($1,$2,$3::jsonb) returning id, created_at`,
    [clinicId, userId, serialized],
  );
  return { id: row!.id, created_at: row!.created_at.toISOString() };
}

/* ------------------------- Blankalar nazorati ------------------------- */

export type BlankRecord = {
  at: string;
  doctor: string;
  patient: string;
  byear: string;
  address: string;
  dx: string;
  cx: string;
  rx: string;
  tests: string[];
  labs: { name: string; value: string }[];
  exams: { name: string; detail: string }[];
};

function cleanRecords(value: unknown): BlankRecord[] {
  if (!Array.isArray(value)) return [];
  return value.slice(-200).flatMap((v) => {
    if (!v || typeof v !== 'object') return [];
    const o = v as Record<string, unknown>;
    const at = str(o.at, 40);
    if (!at) return [];
    const storedPatient = str(o.patient, 300);
    const legacyYear = storedPatient.match(/,\s*((?:18|19|20)\d{2})\s*$/)?.[1] ?? '';
    const patient = legacyYear ? storedPatient.replace(/,\s*(?:18|19|20)\d{2}\s*$/, '').trim() : storedPatient;
    const safeRows = (value: unknown, maxItems: number, maxName: number, maxValue: number) =>
      Array.isArray(value) ? value.slice(0, maxItems).flatMap((item) => {
        if (!item || typeof item !== 'object') return [];
        const row = item as Record<string, unknown>;
        const name = str(row.name, maxName);
        return name ? [{ name, value: str(row.value, maxValue), detail: str(row.detail, maxValue) }] : [];
      }) : [];
    return [{
      at,
      doctor: str(o.doctor, 200),
      patient,
      byear: str(o.byear, 4) || legacyYear,
      address: str(o.address, 500),
      dx: str(o.dx, 600),
      cx: str(o.cx, 1500),
      rx: str(o.rx, 2000),
      tests: Array.isArray(o.tests) ? o.tests.slice(0, 100).map((x) => str(x, 300)).filter(Boolean) : [],
      labs: safeRows(o.labs, 100, 200, 300),
      exams: safeRows(o.exams, 100, 200, 1200).map(({ name, detail }) => ({ name, detail })),
    }];
  });
}

export async function getBlanks(clinicId: string, userId: string): Promise<BlankRecord[] | null> {
  const row = await queryOne<{ records: unknown }>(
    `select records from public.gormonik_tashxis_blanks where clinic_id = $1 and user_id = $2`, [clinicId, userId],
  );
  return row ? cleanRecords(row.records) : null;
}

export async function setBlanks(clinicId: string, userId: string, records: unknown): Promise<void> {
  await query(
    `insert into public.gormonik_tashxis_blanks (clinic_id, user_id, records) values ($1,$2,$3::jsonb)
     on conflict (clinic_id, user_id) do update set records = excluded.records, updated_at = now()`,
    [clinicId, userId, JSON.stringify(cleanRecords(records))],
  );
}

export async function listAllBlanks(clinicId: string): Promise<{ id: string; records: BlankRecord[] }[]> {
  const r = await query<{ user_id: string; records: unknown }>(
    `select user_id, records from public.gormonik_tashxis_blanks where clinic_id = $1`, [clinicId],
  );
  return r.rows.map((x) => ({ id: x.user_id, records: cleanRecords(x.records) }));
}

/* -------------------- Matn shablonlari (har bir shifokorga alohida) -------------------- */
/* «Шикоятлар», «Мақсад» va boshqa qo'lda yoziladigan maydonlar shablonlari.
   doctor_gormonik_settings jadvalida `tashxis:text_tpl:<userId>` kaliti bilan — yangi jadval shart emas. */
export type TextTemplate = { id: string; name: string; text: string; at: number };
export type TextTemplates = Record<string, TextTemplate[]>;
const textTplKey = (userId: string) => `tashxis:text_tpl:${userId}`;

export function cleanTextTemplates(value: unknown): TextTemplates {
  const out: TextTemplates = {};
  const src = value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
  for (const [field, list] of Object.entries(src).slice(0, 60)) {
    if (!/^[a-z0-9_]{1,40}$/.test(field) || !Array.isArray(list)) continue;
    const items: TextTemplate[] = [];
    for (const raw of list.slice(0, 500)) {
      if (!raw || typeof raw !== 'object') continue;
      const t = raw as Record<string, unknown>;
      const text = str(t.text, 4000);
      if (!text) continue;
      items.push({
        id: str(t.id, 64) || `t${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
        name: str(t.name, 120) || text.split('\n')[0].slice(0, 60),
        text,
        at: Number.isFinite(Number(t.at)) ? Number(t.at) : Date.now(),
      });
    }
    out[field] = items;
  }
  return out;
}

export async function getTextTemplates(clinicId: string, userId: string): Promise<TextTemplates | null> {
  const row = await queryOne<{ payload: { fields?: unknown } }>(
    `select payload from public.doctor_gormonik_settings where clinic_id = $1 and setting_key = $2`,
    [clinicId, textTplKey(userId)],
  );
  return row ? cleanTextTemplates(row.payload?.fields) : null;
}

export async function setTextTemplates(clinicId: string, userId: string, fields: unknown): Promise<void> {
  await query(
    `insert into public.doctor_gormonik_settings (clinic_id, setting_key, payload, updated_by)
     values ($1,$2,$3::jsonb,$4)
     on conflict (clinic_id, setting_key) do update set payload = excluded.payload,
       updated_by = excluded.updated_by, updated_at = now()`,
    [clinicId, textTplKey(userId), JSON.stringify({ fields: cleanTextTemplates(fields) }), userId],
  );
}

/* ------------------------------ Sozlamalar ----------------------------- */

export async function getSetting(clinicId: string, key: TashxisSettingKey): Promise<Record<string, unknown> | null> {
  const row = await queryOne<{ payload: Record<string, unknown> }>(
    `select payload from public.doctor_gormonik_settings where clinic_id = $1 and setting_key = $2`,
    [clinicId, settingKey(key)],
  );
  if (row) return row.payload;
  if (key === 'protocols') return { text: DEFAULT_PROTOCOLS };
  return null;
}

export async function setSetting(clinicId: string, userId: string, key: TashxisSettingKey, payload: Record<string, unknown>): Promise<void> {
  await query(
    `insert into public.doctor_gormonik_settings (clinic_id, setting_key, payload, updated_by)
     values ($1,$2,$3::jsonb,$4)
     on conflict (clinic_id, setting_key) do update set payload = excluded.payload,
       updated_by = excluded.updated_by, updated_at = now()`,
    [clinicId, settingKey(key), JSON.stringify(payload), userId],
  );
}

/* -------------------------------- Umumiy ------------------------------- */

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

async function updateRow(
  table: 'gormonik_tashxis_drugs' | 'gormonik_tashxis_labs',
  clinicId: string,
  id: string,
  cols: Record<string, unknown>,
): Promise<boolean> {
  const entries = Object.entries(cols);
  if (!entries.length) return true;
  const sets = entries.map(([k], i) => `${k} = $${i + 3}`).join(', ');
  const r = await query(
    `update public.${table} set ${sets}, updated_at = now() where clinic_id = $1 and id = $2`,
    [clinicId, id, ...entries.map(([, v]) => v)],
  );
  return (r.rowCount ?? 0) > 0;
}
