import 'server-only';
import { query, queryOne, withTransaction } from '@/lib/db/query';
import {
  blindToken, CardKeyError, decryptBytes, decryptJson, digitsOnly, encryptBytes, encryptJson, nameTokens,
} from './crypto';
import {
  cardLabel, DOCUMENT_KINDS, EPISODE_STATUSES,
  type DocumentKind, type EpisodeKind, type EpisodePayload, type EpisodeStatus, type OpenEpisodeRow,
  type PatientIdentity, type PaymentStatus, type TashxisDocument, type TashxisEpisode, type TashxisPatient,
} from './episode-types';
import { HttpError } from './repository';

const str = (v: unknown, max = 300) => (typeof v === 'string' ? v : v == null ? '' : String(v)).trim().slice(0, max);
const iso = (v: unknown) => (v instanceof Date ? v.toISOString() : v ? String(v) : null);

export function normalizeIdentity(raw: Record<string, unknown>): PatientIdentity {
  return {
    fullName: str(raw.fullName).replace(/\s+/g, ' '),
    byear: digitsOnly(str(raw.byear, 8)).slice(0, 4),
    sex: str(raw.sex, 10),
    phone: str(raw.phone, 40),
    jshshir: digitsOnly(str(raw.jshshir, 20)).slice(0, 14),
    address: str(raw.address, 400),
  };
}

function tokensFor(clinicId: string, p: PatientIdentity): string[] {
  const out = new Set<string>();
  const names = nameTokens(p.fullName);
  names.forEach((t) => out.add(blindToken(clinicId, 'n', t)));
  if (names.length) {
    const full = [...names].sort().join(' ');
    out.add(blindToken(clinicId, 'nf', full));
    if (p.byear) out.add(blindToken(clinicId, 'nfb', `${full}|${p.byear}`));
  }
  const ph = digitsOnly(p.phone);
  if (ph.length >= 7) out.add(blindToken(clinicId, 'p', ph.slice(-9)));
  if (p.jshshir.length === 14) out.add(blindToken(clinicId, 'j', p.jshshir));
  return [...out];
}

type PatientDbRow = {
  id: string; card_no: string; identity_enc: string; created_at: Date; updated_at: Date;
  episode_count?: string | number; last_visit_at?: Date | null; open_episode_id?: string | null; open_status?: string | null;
};

function readIdentity(enc: string): PatientIdentity {
  try {
    return normalizeIdentity(decryptJson<Record<string, unknown>>(enc) ?? {});
  } catch (error) {
    if (error instanceof CardKeyError) throw new HttpError(500, error.message);
    throw new HttpError(500, 'Карточкани ўқиб бўлмади (шифрлаш калити)');
  }
}

function mapPatient(r: PatientDbRow): TashxisPatient {
  return {
    id: r.id,
    cardNo: cardLabel(r.card_no),
    ...readIdentity(r.identity_enc),
    createdAt: iso(r.created_at)!,
    updatedAt: iso(r.updated_at)!,
    episodeCount: Number(r.episode_count ?? 0),
    lastVisitAt: iso(r.last_visit_at),
    openEpisodeId: r.open_episode_id ?? null,
    openEpisodeStatus: (r.open_status as EpisodeStatus) ?? null,
  };
}

const PATIENT_SELECT = `
  select p.id, p.card_no, p.identity_enc, p.created_at, p.updated_at,
         (select count(*) from public.gormonik_tashxis_episodes e where e.patient_id = p.id) as episode_count,
         (select max(e.created_at) from public.gormonik_tashxis_episodes e where e.patient_id = p.id) as last_visit_at,
         (select e.id from public.gormonik_tashxis_episodes e where e.patient_id = p.id and e.status <> 'approved'
           order by e.seq desc limit 1) as open_episode_id,
         (select e.status from public.gormonik_tashxis_episodes e where e.patient_id = p.id and e.status <> 'approved'
           order by e.seq desc limit 1) as open_status
  from public.gormonik_tashxis_patients p`;

/** Qidiruv: Ф.И.Ш. (bir yoki bir nechta so‘z), telefon, JSHSHIR yoki karta raqami (ГП-000012). */
/** «Архив»: клиниканинг барча беморлари — охирги ташриф бўйича (янгиси олдин), саҳифалаб. */
export async function listRecentPatients(
  clinicId: string,
  offset = 0,
  limit = 50,
): Promise<{ patients: TashxisPatient[]; total: number }> {
  const lim = Math.min(Math.max(Math.trunc(limit) || 50, 1), 100);
  const off = Math.max(Math.trunc(offset) || 0, 0);
  const [rows, total] = await Promise.all([
    query<PatientDbRow>(
      `${PATIENT_SELECT} where p.clinic_id = $1 order by coalesce(
         (select max(e.updated_at) from public.gormonik_tashxis_episodes e where e.patient_id = p.id), p.updated_at
       ) desc, p.card_no desc limit $2 offset $3`,
      [clinicId, lim, off],
    ),
    queryOne<{ n: string }>(`select count(*) as n from public.gormonik_tashxis_patients where clinic_id = $1`, [clinicId]),
  ]);
  return { patients: rows.rows.map(mapPatient), total: Number(total?.n ?? 0) };
}

export async function searchPatients(clinicId: string, raw: string, limit = 20): Promise<TashxisPatient[]> {
  const q = raw.trim();
  if (q.length < 2) return [];
  const card = q.match(/^(?:ГП|GP|gp|гп)?[-\s]?0*(\d{1,6})$/);
  const digits = digitsOnly(q);
  let rows: PatientDbRow[] = [];
  if (card && digits.length <= 6) {
    rows = (await query<PatientDbRow>(`${PATIENT_SELECT} where p.clinic_id = $1 and p.card_no = $2 limit 1`, [clinicId, Number(card[1])])).rows;
  } else if (digits.length >= 7 && digits.length === q.replace(/[\s+()-]/g, '').length) {
    const tokens = digits.length === 14 ? [blindToken(clinicId, 'j', digits)] : [blindToken(clinicId, 'p', digits.slice(-9))];
    rows = (await query<PatientDbRow>(
      `${PATIENT_SELECT} where p.clinic_id = $1 and p.search_tokens && $2::text[] order by p.updated_at desc limit $3`,
      [clinicId, tokens, limit],
    )).rows;
  } else {
    const names = nameTokens(q);
    if (!names.length) return [];
    const tokens = names.map((t) => blindToken(clinicId, 'n', t));
    rows = (await query<PatientDbRow>(
      `${PATIENT_SELECT} where p.clinic_id = $1 and p.search_tokens @> $2::text[] order by p.updated_at desc limit $3`,
      [clinicId, tokens, limit],
    )).rows;
  }
  return rows.map(mapPatient);
}

/** Yangi bemor ochishdan oldin: shu shaxs avval kelganmi (JSHSHIR, telefon+ism yoki ism+tug‘ilgan yil). */
export async function findMatches(clinicId: string, p: PatientIdentity): Promise<TashxisPatient[]> {
  const names = nameTokens(p.fullName);
  const strong: string[] = [];
  if (p.jshshir.length === 14) strong.push(blindToken(clinicId, 'j', p.jshshir));
  if (names.length && p.byear) strong.push(blindToken(clinicId, 'nfb', `${[...names].sort().join(' ')}|${p.byear}`));
  const ph = digitsOnly(p.phone);
  const conds: string[] = [];
  const params: unknown[] = [clinicId];
  if (strong.length) {
    params.push(strong);
    conds.push(`p.search_tokens && $${params.length}::text[]`);
  }
  if (ph.length >= 7 && names.length) {
    params.push([blindToken(clinicId, 'p', ph.slice(-9)), blindToken(clinicId, 'n', names[0])]);
    conds.push(`p.search_tokens @> $${params.length}::text[]`);
  }
  if (!conds.length) return [];
  const rows = (await query<PatientDbRow>(
    `${PATIENT_SELECT} where p.clinic_id = $1 and (${conds.join(' or ')}) order by p.updated_at desc limit 10`,
    params,
  )).rows;
  return rows.map(mapPatient);
}

export async function getPatient(clinicId: string, id: string): Promise<TashxisPatient | null> {
  const row = await queryOne<PatientDbRow>(`${PATIENT_SELECT} where p.clinic_id = $1 and p.id = $2`, [clinicId, id]);
  return row ? mapPatient(row) : null;
}

export async function updatePatientIdentity(clinicId: string, id: string, identity: PatientIdentity): Promise<boolean> {
  if (!identity.fullName) throw new HttpError(400, 'Бемор Ф.И.Ш. ни киритинг');
  const r = await query(
    `update public.gormonik_tashxis_patients set identity_enc = $3, search_tokens = $4, updated_at = now()
     where clinic_id = $1 and id = $2`,
    [clinicId, id, encryptJson(identity), tokensFor(clinicId, identity)],
  );
  return (r.rowCount ?? 0) > 0;
}

type EpisodeDbRow = {
  id: string; patient_id: string; seq: number; kind: string; status: string; payment_status: string;
  doctor_user_id: string; doctor_name: string; payload_enc: string; approved_at: Date | null;
  created_at: Date; updated_at: Date;
};

function mapEpisode(r: EpisodeDbRow): TashxisEpisode {
  let payload: EpisodePayload = { snapshot: null };
  try {
    payload = decryptJson<EpisodePayload>(r.payload_enc) ?? { snapshot: null };
  } catch (error) {
    throw new HttpError(500, error instanceof CardKeyError ? error.message : 'Қабул маълумотини ўқиб бўлмади');
  }
  return {
    id: r.id,
    patientId: r.patient_id,
    seq: r.seq,
    kind: r.kind as EpisodeKind,
    status: r.status as EpisodeStatus,
    paymentStatus: r.payment_status as PaymentStatus,
    doctorUserId: r.doctor_user_id,
    doctorName: r.doctor_name,
    payload,
    approvedAt: iso(r.approved_at),
    createdAt: iso(r.created_at)!,
    updatedAt: iso(r.updated_at)!,
  };
}

export async function listEpisodes(clinicId: string, patientId: string): Promise<TashxisEpisode[]> {
  const r = await query<EpisodeDbRow>(
    `select * from public.gormonik_tashxis_episodes where clinic_id = $1 and patient_id = $2 order by seq asc`,
    [clinicId, patientId],
  );
  return r.rows.map(mapEpisode);
}

export async function getEpisode(clinicId: string, id: string): Promise<TashxisEpisode | null> {
  const r = await queryOne<EpisodeDbRow>(
    `select * from public.gormonik_tashxis_episodes where clinic_id = $1 and id = $2`,
    [clinicId, id],
  );
  return r ? mapEpisode(r) : null;
}

type Doctor = { userId: string; name: string };

async function insertEpisode(
  client: { query: typeof query },
  clinicId: string,
  patientId: string,
  kind: EpisodeKind,
  doctor: Doctor,
  payload: EpisodePayload,
): Promise<EpisodeDbRow> {
  await client.query(`select pg_advisory_xact_lock(hashtext('gt-episode-seq'), hashtext($1))`, [patientId]);
  const next = await client.query<{ n: number }>(
    `select coalesce(max(seq), 0) + 1 as n from public.gormonik_tashxis_episodes where patient_id = $1`,
    [patientId],
  );
  const r = await client.query<EpisodeDbRow>(
    `insert into public.gormonik_tashxis_episodes
       (clinic_id, patient_id, seq, kind, doctor_user_id, doctor_name, payload_enc)
     values ($1, $2, $3, $4, $5, $6, $7) returning *`,
    [clinicId, patientId, next.rows[0].n, kind, doctor.userId, doctor.name, encryptJson(payload)],
  );
  return r.rows[0];
}

/** Yangi bemor + birinchi qabul (bitta tranzaksiyada). */
export async function createPatientWithEpisode(
  clinicId: string,
  doctor: Doctor,
  identity: PatientIdentity,
  payload: EpisodePayload,
): Promise<{ patient: TashxisPatient; episode: TashxisEpisode }> {
  if (!identity.fullName) throw new HttpError(400, 'Бемор Ф.И.Ш. ни киритинг');
  const { patientId, ep } = await withTransaction(async (client) => {
    const p = await client.query<{ id: string }>(
      `insert into public.gormonik_tashxis_patients (clinic_id, identity_enc, search_tokens, created_by)
       values ($1, $2, $3, $4) returning id`,
      [clinicId, encryptJson(identity), tokensFor(clinicId, identity), doctor.userId],
    );
    const ep = await insertEpisode(client as never, clinicId, p.rows[0].id, 'first', doctor, payload);
    return { patientId: p.rows[0].id, ep };
  });
  const patient = await getPatient(clinicId, patientId);
  return { patient: patient!, episode: mapEpisode(ep) };
}

/** Mavjud bemorga yangi qabul (birinchi yoki «Қайта кўрик»). Eski qabullar o‘zgarmaydi. */
export async function createEpisode(
  clinicId: string,
  patientId: string,
  kind: EpisodeKind,
  doctor: Doctor,
  payload: EpisodePayload,
): Promise<TashxisEpisode> {
  const exists = await queryOne(`select 1 from public.gormonik_tashxis_patients where clinic_id = $1 and id = $2`, [clinicId, patientId]);
  if (!exists) throw new HttpError(404, 'Бемор топилмади');
  const ep = await withTransaction((client) => insertEpisode(client as never, clinicId, patientId, kind, doctor, payload));
  await query(`update public.gormonik_tashxis_patients set updated_at = now() where id = $1`, [patientId]);
  return mapEpisode(ep);
}

export async function updateEpisode(
  clinicId: string,
  id: string,
  patch: { payload?: EpisodePayload; status?: string; paymentStatus?: string },
): Promise<TashxisEpisode | null> {
  const sets: string[] = ['updated_at = now()'];
  const params: unknown[] = [clinicId, id];
  if (patch.payload) {
    params.push(encryptJson(patch.payload));
    sets.push(`payload_enc = $${params.length}`);
  }
  if (patch.status) {
    if (!EPISODE_STATUSES.includes(patch.status as EpisodeStatus)) throw new HttpError(400, 'Ҳолат нотўғри');
    params.push(patch.status);
    sets.push(`status = $${params.length}`);
    sets.push(patch.status === 'approved' ? 'approved_at = coalesce(approved_at, now())' : 'approved_at = null');
  }
  if (patch.paymentStatus) {
    if (patch.paymentStatus !== 'paid' && patch.paymentStatus !== 'unpaid') throw new HttpError(400, 'Тўлов ҳолати нотўғри');
    params.push(patch.paymentStatus);
    sets.push(`payment_status = $${params.length}`);
  }
  const r = await queryOne<EpisodeDbRow>(
    `update public.gormonik_tashxis_episodes set ${sets.join(', ')} where clinic_id = $1 and id = $2 returning *`,
    params,
  );
  if (!r) return null;
  await query(`update public.gormonik_tashxis_patients set updated_at = now() where id = $1`, [r.patient_id]);
  return mapEpisode(r);
}

/**
 * «Тугалланмаган қабуллар» дан кераксиз қабулни ўчириш (фақат тасдиқланмаган).
 *  - Қабулга бириктирилган ҳужжатлар ўчирилмайди — бемор карточкасида қолади (қабулсиз).
 *  - «Қатъий назорат» даги ҳавола ўзи бўшатилади (on delete set null).
 *  - Беморда бошқа қабул ҳам, ҳужжат ҳам қолмаса — бўш карточка ҳам ўчирилади.
 */
export async function deleteOpenEpisode(
  clinicId: string,
  id: string,
): Promise<{ deleted: boolean; patientDeleted: boolean; patientId: string | null }> {
  return withTransaction(async (client) => {
    const ep = await client.query<{ patient_id: string; status: string }>(
      `select patient_id, status from public.gormonik_tashxis_episodes where clinic_id = $1 and id = $2 for update`,
      [clinicId, id],
    );
    const row = ep.rows[0];
    if (!row) return { deleted: false, patientDeleted: false, patientId: null };
    if (row.status === 'approved') throw new HttpError(409, 'Тасдиқланган қабулни ўчириб бўлмайди');
    await client.query(
      `update public.gormonik_tashxis_documents set episode_id = null where clinic_id = $1 and episode_id = $2`,
      [clinicId, id],
    );
    await client.query(`delete from public.gormonik_tashxis_episodes where clinic_id = $1 and id = $2`, [clinicId, id]);
    const left = await client.query<{ n: number }>(
      `select (select count(*) from public.gormonik_tashxis_episodes where clinic_id = $1 and patient_id = $2)
            + (select count(*) from public.gormonik_tashxis_documents where clinic_id = $1 and patient_id = $2) as n`,
      [clinicId, row.patient_id],
    );
    let patientDeleted = false;
    if (Number(left.rows[0]?.n ?? 0) === 0) {
      await client.query(`delete from public.gormonik_tashxis_patients where clinic_id = $1 and id = $2`, [clinicId, row.patient_id]);
      patientDeleted = true;
    }
    return { deleted: true, patientDeleted, patientId: row.patient_id };
  });
}

/** «Тугалланмаган қабуллар»: тасдиқланмаган барча қабуллар (энг янгиси биринчи). */
export async function listOpenEpisodes(
  clinicId: string,
  opts: { doctorUserId?: string; limit?: number; offset?: number } = {},
): Promise<{ open: OpenEpisodeRow[]; total: number }> {
  const { doctorUserId } = opts;
  const int = (v: number | undefined, min: number, max: number, def: number) =>
    (Number.isInteger(v) ? Math.min(Math.max(v!, min), max) : def);
  const limit = int(opts.limit, 1, 5000, 100);
  const offset = int(opts.offset, 0, 1_000_000, 0);
  const params: unknown[] = [clinicId];
  let extra = '';
  if (doctorUserId) {
    params.push(doctorUserId);
    extra = ` and e.doctor_user_id = $2`;
  }
  const r = await query<EpisodeDbRow & { card_no: string; identity_enc: string }>(
    `select e.id, e.patient_id, e.seq, e.kind, e.status, e.payment_status, e.doctor_name, e.updated_at,
            p.card_no, p.identity_enc
       from public.gormonik_tashxis_episodes e
       join public.gormonik_tashxis_patients p on p.id = e.patient_id
     where e.clinic_id = $1 and e.status <> 'approved'${extra}
     order by e.updated_at desc, e.id limit ${limit} offset ${offset}`,
    params,
  );
  const count = await query<{ n: number }>(
    `select count(*)::int as n from public.gormonik_tashxis_episodes e
     where e.clinic_id = $1 and e.status <> 'approved'${extra}`,
    params,
  );
  const open = r.rows.map((row) => {
    const id = readIdentity(row.identity_enc);
    return {
      episodeId: row.id,
      patientId: row.patient_id,
      cardNo: cardLabel(row.card_no),
      fullName: id.fullName,
      byear: id.byear,
      seq: row.seq,
      kind: row.kind as EpisodeKind,
      status: row.status as EpisodeStatus,
      paymentStatus: row.payment_status as PaymentStatus,
      doctorName: row.doctor_name,
      updatedAt: iso(row.updated_at)!,
    };
  });
  return { open, total: count.rows[0]?.n ?? open.length };
}

/* ---------------------------- hujjatlar ---------------------------- */

const MAX_DOC_BYTES = 12 * 1024 * 1024;

type DocDbRow = {
  id: string; patient_id: string; episode_id: string | null; kind: string; name_enc: string; mime: string;
  size_bytes: number; created_at: Date; created_by_name: string; content_enc?: Buffer;
};

function mapDoc(r: DocDbRow): TashxisDocument {
  let fileName = 'hujjat';
  try {
    fileName = decryptJson<string>(r.name_enc) || fileName;
  } catch {
    /* nomsiz */
  }
  return {
    id: r.id,
    patientId: r.patient_id,
    episodeId: r.episode_id,
    kind: r.kind as DocumentKind,
    fileName,
    mime: r.mime,
    size: r.size_bytes,
    createdAt: iso(r.created_at)!,
    createdByName: r.created_by_name,
  };
}

export async function listDocuments(clinicId: string, patientId: string): Promise<TashxisDocument[]> {
  const r = await query<DocDbRow>(
    `select id, patient_id, episode_id, kind, name_enc, mime, size_bytes, created_at, created_by_name
     from public.gormonik_tashxis_documents where clinic_id = $1 and patient_id = $2 order by created_at desc`,
    [clinicId, patientId],
  );
  return r.rows.map(mapDoc);
}

export async function addDocument(
  clinicId: string,
  doctor: Doctor,
  input: { patientId: string; episodeId: string | null; kind: string; fileName: string; mime: string; data: Buffer },
): Promise<TashxisDocument> {
  if (!DOCUMENT_KINDS.includes(input.kind as DocumentKind)) throw new HttpError(400, 'Ҳужжат тури нотўғри');
  if (!input.data.length) throw new HttpError(400, 'Файл бўш');
  if (input.data.length > MAX_DOC_BYTES) throw new HttpError(413, 'Файл жуда катта (12 МБ гача)');
  const patient = await queryOne(`select 1 from public.gormonik_tashxis_patients where clinic_id = $1 and id = $2`, [clinicId, input.patientId]);
  if (!patient) throw new HttpError(404, 'Бемор топилмади');
  if (input.episodeId) {
    const ep = await queryOne(
      `select 1 from public.gormonik_tashxis_episodes where clinic_id = $1 and id = $2 and patient_id = $3`,
      [clinicId, input.episodeId, input.patientId],
    );
    if (!ep) throw new HttpError(404, 'Қабул топилмади');
  }
  const r = await queryOne<DocDbRow>(
    `insert into public.gormonik_tashxis_documents
       (clinic_id, patient_id, episode_id, kind, name_enc, mime, size_bytes, content_enc, created_by, created_by_name)
     values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
     returning id, patient_id, episode_id, kind, name_enc, mime, size_bytes, created_at, created_by_name`,
    [
      clinicId, input.patientId, input.episodeId, input.kind, encryptJson(str(input.fileName, 200) || 'hujjat'),
      str(input.mime, 120) || 'application/octet-stream', input.data.length, encryptBytes(input.data),
      doctor.userId, doctor.name,
    ],
  );
  return mapDoc(r!);
}

export async function getDocumentContent(
  clinicId: string,
  id: string,
): Promise<{ doc: TashxisDocument; data: Buffer } | null> {
  const r = await queryOne<DocDbRow>(
    `select * from public.gormonik_tashxis_documents where clinic_id = $1 and id = $2`,
    [clinicId, id],
  );
  if (!r || !r.content_enc) return null;
  return { doc: mapDoc(r), data: decryptBytes(Buffer.from(r.content_enc)) };
}
