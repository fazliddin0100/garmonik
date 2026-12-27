import 'server-only';
import { query, queryOne } from '@/lib/db/query';
import { CardKeyError, decryptJson, encryptJson } from './crypto';
import { HttpError } from './repository';

/**
 * «Стационар» варақалари:
 *  - kind = 'course'    — кунлар бўйича даволаш режаси (касалликлар, AI режа, назорат);
 *  - kind = 'emergency' — эндокрин шошилинч протокол бўйича тайинлаш варақаси (қатъий формулалар).
 * Бемор Ф.И.Ш., кўрсаткичлар ва режа шифрланади; очиқ устунлар — фақат тур, протокол, кунлар, ҳолат.
 */
/** course — кунлик даволаш режаси; emergency — шошилинч протокол; qabul — «Қандли диабет — қабул листи» (qabul.js, Word + JSON архив). */
export type StationaryKind = 'course' | 'emergency' | 'qabul';
export type StationaryStatus = 'draft' | 'issued';

export type StationaryPayload = {
  title: string;
  patientName: string;
  /** Форма қийматлари (st_*, ku_*), танланган касалликлар ва режа — дастур ўзи тиклайди. */
  data: Record<string, unknown>;
};

export type StationarySheetSummary = {
  id: string;
  patientId: string | null;
  kind: StationaryKind;
  protocolKey: string;
  days: number | null;
  status: StationaryStatus;
  title: string;
  patientName: string;
  doctorUserId: string;
  doctorName: string;
  issuedAt: string | null;
  createdAt: string;
  updatedAt: string;
  /** Шифрлаш калити ўзгарган бўлса — варақани ўқиб бўлмайди. */
  unreadable?: boolean;
  /** Фақат kind = 'qabul': «АРХИВ» жадвали учун қисқа маълумот. */
  brief?: Record<string, string>;
};

export type StationarySheet = StationarySheetSummary & { data: Record<string, unknown> };

type Row = {
  id: string; patient_id: string | null; kind: StationaryKind; protocol_key: string; course_days: number | null;
  status: StationaryStatus; payload_enc: string; doctor_user_id: string; doctor_name: string;
  issued_at: Date | null; created_at: Date; updated_at: Date;
};

const COLS = `id, patient_id, kind, protocol_key, course_days, status, payload_enc, doctor_user_id, doctor_name,
  issued_at, created_at, updated_at`;
const MAX_PAYLOAD = 400_000;
const iso = (v: Date | string | null) => (v instanceof Date ? v.toISOString() : v ? String(v) : null);
const str = (v: unknown, max = 300) => (typeof v === 'string' ? v : v == null ? '' : String(v)).trim().slice(0, max);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const isUuid = (v: unknown): v is string => typeof v === 'string' && UUID.test(v);

const BRIEF_KEYS = ['byear', 'sex', 'tel', 'tur', 'muammo', 'bp', 'glu', 'hba1c', 'weight'];

function qabulOf(data: Record<string, unknown> | undefined): Record<string, unknown> {
  const q = data?.qabul;
  return q && typeof q === 'object' ? (q as Record<string, unknown>) : {};
}

function qabulBrief(data: Record<string, unknown> | undefined): Record<string, string> {
  const v = qabulOf(data).v;
  const src = v && typeof v === 'object' ? (v as Record<string, unknown>) : {};
  return Object.fromEntries(BRIEF_KEYS.map((k) => [k, str(src[k], 200)]).filter(([, x]) => x));
}

function decode(row: Row, withData: boolean): StationarySheet | StationarySheetSummary {
  const base: StationarySheetSummary = {
    id: row.id,
    patientId: row.patient_id,
    kind: row.kind,
    protocolKey: row.protocol_key,
    days: row.course_days,
    status: row.status,
    title: '',
    patientName: '',
    doctorUserId: row.doctor_user_id,
    doctorName: row.doctor_name,
    issuedAt: iso(row.issued_at),
    createdAt: iso(row.created_at) ?? '',
    updatedAt: iso(row.updated_at) ?? '',
  };
  try {
    const p = decryptJson<StationaryPayload>(row.payload_enc);
    base.title = p.title ?? '';
    base.patientName = p.patientName ?? '';
    if (row.kind === 'qabul') base.brief = qabulBrief(p.data);
    return withData ? { ...base, data: p.data ?? {} } : base;
  } catch (error) {
    if (!(error instanceof CardKeyError)) console.error('stationary decrypt:', error instanceof Error ? error.message : error);
    base.unreadable = true;
    return withData ? { ...base, data: {} } : base;
  }
}

export type StationaryInput = {
  patientId?: string | null;
  kind?: unknown;
  protocolKey?: unknown;
  days?: unknown;
  status?: unknown;
  title?: unknown;
  patientName?: unknown;
  data?: unknown;
};

function normalize(input: StationaryInput) {
  const kind: StationaryKind = input.kind === 'emergency' ? 'emergency' : input.kind === 'qabul' ? 'qabul' : 'course';
  const daysNum = Number(input.days);
  const days = kind === 'course' && Number.isInteger(daysNum) && daysNum >= 1 && daysNum <= 60 ? daysNum : null;
  const status: StationaryStatus = input.status === 'issued' ? 'issued' : 'draft';
  const data = input.data && typeof input.data === 'object' && !Array.isArray(input.data)
    ? (input.data as Record<string, unknown>) : {};
  const payload: StationaryPayload = {
    title: str(input.title, 300),
    patientName: str(input.patientName, 200).replace(/\s+/g, ' '),
    data,
  };
  const enc = encryptJson(payload);
  if (enc.length > MAX_PAYLOAD) throw new HttpError(413, 'Варақа ҳажми жуда катта');
  return { kind, protocolKey: str(input.protocolKey, 40), days, status, enc };
}

async function assertPatient(clinicId: string, patientId: string | null | undefined): Promise<string | null> {
  if (!patientId) return null;
  if (!isUuid(patientId)) throw new HttpError(400, 'Бемор идентификатори нотўғри');
  const row = await queryOne<{ id: string }>(
    `select id from public.gormonik_tashxis_patients where clinic_id = $1 and id = $2`, [clinicId, patientId],
  );
  if (!row) throw new HttpError(404, 'Бемор топилмади');
  return row.id;
}

export async function listStationary(
  clinicId: string,
  opts: { patientId?: string | null; kind?: StationaryKind | null; limit?: number } = {},
): Promise<StationarySheetSummary[]> {
  const params: unknown[] = [clinicId];
  const where = ['clinic_id = $1'];
  if (opts.patientId) {
    if (!isUuid(opts.patientId)) return [];
    params.push(opts.patientId);
    where.push(`patient_id = $${params.length}`);
  }
  if (opts.kind) {
    params.push(opts.kind);
    where.push(`kind = $${params.length}`);
  }
  params.push(Math.min(Math.max(opts.limit ?? 50, 1), 200));
  const { rows } = await query<Row>(
    `select ${COLS} from public.gormonik_stationary_sheets where ${where.join(' and ')}
     order by updated_at desc limit $${params.length}`,
    params,
  );
  return rows.map((r) => decode(r, false));
}

/** Навбатдаги бемор id → шу бемор учун охирги сақланган қабул листи вақти (ms). */
export async function savedAdmissionSheets(clinicId: string): Promise<Map<string, number>> {
  const { rows } = await query<{ payload_enc: string; created_at: Date }>(
    `select payload_enc, created_at from public.gormonik_stationary_sheets
     where clinic_id = $1 and kind = 'qabul' order by created_at desc limit 500`, [clinicId],
  );
  const out = new Map<string, number>();
  for (const row of rows) {
    try {
      const id = qabulOf(decryptJson<StationaryPayload>(row.payload_enc).data).navbatId;
      if (typeof id === 'string' && !out.has(id)) out.set(id, new Date(row.created_at).getTime());
    } catch {
      /* калити ўзгарган ёзув — навбатга таъсир қилмайди */
    }
  }
  return out;
}

export async function getStationary(clinicId: string, id: string): Promise<StationarySheet | null> {
  if (!isUuid(id)) return null;
  const row = await queryOne<Row>(
    `select ${COLS} from public.gormonik_stationary_sheets where clinic_id = $1 and id = $2`, [clinicId, id],
  );
  return row ? (decode(row, true) as StationarySheet) : null;
}

export async function createStationary(
  clinicId: string,
  doctor: { userId: string; name: string },
  input: StationaryInput,
): Promise<StationarySheet> {
  const patientId = await assertPatient(clinicId, input.patientId);
  const n = normalize(input);
  const row = await queryOne<Row>(
    `insert into public.gormonik_stationary_sheets
       (clinic_id, patient_id, kind, protocol_key, course_days, status, payload_enc, doctor_user_id, doctor_name, issued_at)
     values ($1, $2, $3, $4, $5, $6, $7, $8, $9, case when $6 = 'issued' then now() end)
     returning ${COLS}`,
    [clinicId, patientId, n.kind, n.protocolKey, n.days, n.status, n.enc, doctor.userId, str(doctor.name, 200)],
  );
  return decode(row!, true) as StationarySheet;
}

/** Тўлиқ янгилаш (форма + режа). Чиқарилган (issued) варақа қайтиб draft бўлмайди. */
export async function updateStationary(
  clinicId: string,
  id: string,
  input: StationaryInput,
): Promise<StationarySheet | null> {
  if (!isUuid(id)) return null;
  const patientId = input.patientId === undefined ? undefined : await assertPatient(clinicId, input.patientId);
  const n = normalize(input);
  const row = await queryOne<Row>(
    `update public.gormonik_stationary_sheets set
       patient_id = case when $3::boolean then $4::uuid else patient_id end,
       kind = $5, protocol_key = $6, course_days = $7,
       status = case when status = 'issued' or $8 = 'issued' then 'issued' else 'draft' end,
       issued_at = case when issued_at is null and $8 = 'issued' then now() else issued_at end,
       payload_enc = $9, updated_at = now()
     where clinic_id = $1 and id = $2
     returning ${COLS}`,
    [clinicId, id, patientId !== undefined, patientId ?? null, n.kind, n.protocolKey, n.days, n.status, n.enc],
  );
  return row ? (decode(row, true) as StationarySheet) : null;
}

export async function deleteStationary(clinicId: string, id: string): Promise<boolean> {
  if (!isUuid(id)) return false;
  const r = await query(`delete from public.gormonik_stationary_sheets where clinic_id = $1 and id = $2`, [clinicId, id]);
  return (r.rowCount ?? 0) > 0;
}
