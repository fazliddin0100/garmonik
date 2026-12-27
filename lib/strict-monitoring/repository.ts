import 'server-only';
import type { PoolClient } from 'pg';
import { query, queryOne, withTransaction } from '@/lib/db/query';
import { getActiveDatabaseUrl } from '@/lib/db/request-context';
import { CardKeyError, decryptJson, encryptJson } from '@/lib/gormonik-tashxis/crypto';
import { cardLabel } from '@/lib/gormonik-tashxis/episode-types';
import { HttpError } from '@/lib/gormonik-tashxis/repository';
import { RECEPTION_RECIPIENT, type MonitoringContext } from './access';
import {
  addDays, ALL_STATUSES, BRANCH_CAPS, CONTACT_LABEL, CONTACT_RESULTS, dateUz, isYmd, notificationText, RISK_LEVELS, tashkentAt, tashkentDate,
  type ContactResult, type MonitoringCounts, type MonitoringEvent, type MonitoringItem, type MonitoringNotification,
  type MonitoringStatus, type RemindBeforeDays, type RiskLevel,
} from './types';

type Db = Pick<PoolClient, 'query'>;
const str = (v: unknown, max = 2000) => (typeof v === 'string' ? v : v == null ? '' : String(v)).trim().slice(0, max);
const iso = (v: unknown) => (v instanceof Date ? v.toISOString() : v ? String(v) : null);
const TODAY_SQL = `(now() at time zone 'Asia/Tashkent')::date`;
const FDATE_SQL = `(m.follow_up_at at time zone 'Asia/Tashkent')::date`;
/** Қўнғироқ вақти келган, лекин ўша кундан бери боғланилмаган (types.ts callDue билан бир хил). */
const CALL_DUE_SQL = `(m.call_date is not null and m.call_date <= ${TODAY_SQL} and m.status not in ('completed', 'cancelled')
  and (m.contacted_at is null or (m.contacted_at at time zone 'Asia/Tashkent')::date < m.call_date))`;
const SYSTEM = 'Тизим (автоматик)';

function dec(enc: string | null | undefined): string {
  if (!enc) return '';
  try {
    const v = decryptJson<unknown>(enc);
    return typeof v === 'string' ? v : '';
  } catch (error) {
    if (error instanceof CardKeyError) throw new HttpError(500, error.message);
    return '';
  }
}
const enc = (s: string) => encryptJson(s);

type Row = {
  id: string; patient_id: string; source_visit_id: string | null; responsible_doctor_id: string;
  responsible_doctor_name: string; branch_id: string; reason_enc: string; diagnosis_enc: string; note_enc: string | null;
  risk_level: string; follow_up_at: Date; remind_before_hours: number; reminder_at: Date; status: string;
  contact_result: string | null; contacted_at: Date | null; contacted_by_name: string | null;
  started_visit_id: string | null; completed_visit_id: string | null; result_enc: string | null;
  created_by: string; created_by_name: string; completed_by_name: string | null;
  created_at: Date; updated_at: Date; completed_at: Date | null;
  card_no: string; identity_enc: string; last_visit_at: Date | null;
  assistant_task_enc: string | null; call_ymd?: string | null;
};

const SELECT = `
  select m.*, to_char(m.call_date, 'YYYY-MM-DD') as call_ymd, p.card_no, p.identity_enc,
         (select max(e.created_at) from public.gormonik_tashxis_episodes e where e.patient_id = m.patient_id) as last_visit_at
  from public.strict_monitoring m
  join public.gormonik_tashxis_patients p on p.id = m.patient_id`;

function identity(encStr: string): { fullName: string; phone: string; byear: string } {
  try {
    const v = decryptJson<Record<string, unknown>>(encStr) ?? {};
    return { fullName: str(v.fullName, 300), phone: str(v.phone, 40), byear: str(v.byear, 8) };
  } catch (error) {
    if (error instanceof CardKeyError) throw new HttpError(500, error.message);
    return { fullName: '—', phone: '', byear: '' };
  }
}

function mapRow(r: Row): MonitoringItem {
  const p = identity(r.identity_enc);
  return {
    id: r.id,
    patientId: r.patient_id,
    cardNo: cardLabel(r.card_no),
    patientName: p.fullName,
    phone: p.phone,
    byear: p.byear,
    sourceVisitId: r.source_visit_id,
    responsibleDoctorId: r.responsible_doctor_id,
    responsibleDoctorName: r.responsible_doctor_name,
    branchId: r.branch_id,
    reason: dec(r.reason_enc),
    diagnosis: dec(r.diagnosis_enc),
    note: dec(r.note_enc),
    assistantTask: dec(r.assistant_task_enc),
    callDate: r.call_ymd ?? null,
    riskLevel: r.risk_level as RiskLevel,
    followUpAt: iso(r.follow_up_at)!,
    remindBeforeDays: (Math.round(r.remind_before_hours / 24) || 1) as RemindBeforeDays,
    reminderAt: iso(r.reminder_at)!,
    status: r.status as MonitoringStatus,
    contactResult: (r.contact_result as ContactResult) ?? null,
    contactedAt: iso(r.contacted_at),
    contactedByName: r.contacted_by_name,
    startedVisitId: r.started_visit_id,
    completedVisitId: r.completed_visit_id,
    result: dec(r.result_enc),
    lastVisitAt: iso(r.last_visit_at),
    createdByName: r.created_by_name,
    createdAt: iso(r.created_at)!,
    updatedAt: iso(r.updated_at)!,
    completedAt: iso(r.completed_at),
    completedByName: r.completed_by_name,
  };
}

/** Шифокор фақат ўзи масъул бўлган ёки ўзи назоратга олган беморларни кўради. */
function scopeSql(ctx: MonitoringContext, params: unknown[]): string {
  if (ctx.scope !== 'doctor') return '';
  params.push(ctx.userId);
  return ` and (m.responsible_doctor_id = $${params.length} or m.created_by = $${params.length})`;
}

async function logEvent(
  db: Db, clinicId: string, monitoringId: string, action: string,
  e: { from?: string | null; to?: string | null; fromAt?: Date | string | null; toAt?: Date | string | null; note?: string; actorId?: string; actorName?: string },
) {
  await db.query(
    `insert into public.strict_monitoring_events
       (clinic_id, monitoring_id, action, from_status, to_status, from_follow_up_at, to_follow_up_at, note_enc, actor_id, actor_name)
     values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
    [clinicId, monitoringId, action, e.from ?? null, e.to ?? null, e.fromAt ?? null, e.toAt ?? null,
      e.note ? enc(e.note) : null, e.actorId ?? '', e.actorName ?? SYSTEM],
  );
}

/* ------------------------------ автоматик хизмат ------------------------------ */

const lastSweep = new Map<string, number>();

/**
 * Ҳолатлар ва эслатмаларни янгилайди (эслатма текширувчи хизмат):
 *  1) қайта кўрик санаси ўтган → «Кечиккан»; бугун → «Бугун қабул»; эслатма вақти келган → «Яқинлашмоқда»;
 *  2) эслатма вақти келган вазифалар учун масъул шифокор ва регистратурага биттадан эслатма (unique_key);
 *  3) кечикканлар учун биттадан «келмади» хабари.
 * Ҳар бир сўровда чақирилади, лекин бир клиника учун 60 сонияда бир мартадан кўп ишламайди.
 */
export async function sweep(clinicId: string, force = false): Promise<void> {
  const key = `${getActiveDatabaseUrl()}|${clinicId}`;
  const now = Date.now();
  if (!force && now - (lastSweep.get(key) ?? 0) < 60_000) return;
  lastSweep.set(key, now);
  await withTransaction(async (db) => {
    await db.query(`select pg_advisory_xact_lock(hashtext('strict-monitoring-sweep'), hashtext($1))`, [clinicId]);
    await db.query(
      `with cur as (
         select m.id, m.status, m.follow_up_at,
           case
             when ${FDATE_SQL} < ${TODAY_SQL} then 'overdue'
             when ${FDATE_SQL} = ${TODAY_SQL} then 'today'
             when m.status in ('scheduled', 'rescheduled') and m.reminder_at <= now() then 'approaching'
             else m.status
           end as next
         from public.strict_monitoring m
         where m.clinic_id = $1 and m.status not in ('completed', 'cancelled')
       ), upd as (
         update public.strict_monitoring m set status = cur.next, updated_at = now()
         from cur where m.id = cur.id and cur.next <> cur.status
         returning m.id, cur.status as from_status, m.status as to_status, m.follow_up_at
       )
       insert into public.strict_monitoring_events (clinic_id, monitoring_id, action, from_status, to_status, to_follow_up_at, actor_name)
       select $1, id, 'status', from_status, to_status, follow_up_at, $2 from upd`,
      [clinicId, SYSTEM],
    );
    for (const kind of ['reminder', 'overdue'] as const) {
      const cond = kind === 'reminder' ?
        `m.reminder_at <= now() and ${FDATE_SQL} >= ${TODAY_SQL}`
      : `m.status = 'overdue'`;
      const r = await db.query<{ monitoring_id: string }>(
        `insert into public.monitoring_notifications
           (clinic_id, monitoring_id, recipient_user_id, kind, channel, scheduled_at, sent_at, status, unique_key)
         select m.clinic_id, m.id, r.rcpt, $2::text, 'in_app', ${kind === 'reminder' ? 'm.reminder_at' : 'now()'}, now(), 'sent',
                m.id::text || ':' || $2::text || ':' || to_char(m.follow_up_at at time zone 'Asia/Tashkent', 'YYYY-MM-DD') || ':' || r.rcpt
         from public.strict_monitoring m
         cross join lateral (values (m.responsible_doctor_id), ($3::text)) as r(rcpt)
         where m.clinic_id = $1 and m.status not in ('completed', 'cancelled') and r.rcpt <> '' and ${cond}
         on conflict (unique_key) do nothing
         returning monitoring_id`,
        [clinicId, kind, RECEPTION_RECIPIENT],
      );
      const ids = [...new Set(r.rows.map((x) => x.monitoring_id))];
      for (const id of ids) {
        await logEvent(db, clinicId, id, kind === 'reminder' ? 'reminder' : 'overdue_notice', {
          note: 'Масъул шифокор ва регистратурага хабар чиқди',
        });
      }
    }
  });
}

/* ------------------------------ ўқиш ------------------------------ */

export type ListFilter = {
  status?: string; risk?: string; doctorId?: string; branch?: string; from?: string; to?: string; q?: string;
  patientId?: string; sort?: string;
};

export async function listMonitoring(ctx: MonitoringContext, f: ListFilter): Promise<{ items: MonitoringItem[]; counts: MonitoringCounts }> {
  await sweep(ctx.clinicId);
  const params: unknown[] = [ctx.clinicId];
  let where = ` where m.clinic_id = $1` + scopeSql(ctx, params);
  // Регистратура одатда ўз филиали беморларини кўради (филиали ёзилмаган эски ёзувлар ҳам — йўқолиб қолмасин).
  // Бошқа филиал ёки «барчаси» фақат аниқ танланганда.
  if (ctx.scope === 'reception' && !f.branch) {
    params.push(ctx.branchId);
    where += ` and m.branch_id in ('', $${params.length})`;
  }
  const scopeWhere = where;
  const scopeParams = [...params];
  const st = f.status || 'active';
  if (st === 'active') where += ` and m.status not in ('completed', 'cancelled')`;
  else if (st === 'closed') where += ` and m.status in ('completed', 'cancelled')`;
  else if (st === 'calls') where += ` and ${CALL_DUE_SQL}`;
  else if (st !== 'all') {
    if (!ALL_STATUSES.includes(st as MonitoringStatus)) throw new HttpError(400, 'Ҳолат нотўғри');
    params.push(st);
    where += ` and m.status = $${params.length}`;
  }
  if (f.risk && RISK_LEVELS.includes(f.risk as RiskLevel)) {
    params.push(f.risk);
    where += ` and m.risk_level = $${params.length}`;
  }
  if (f.doctorId) {
    params.push(f.doctorId);
    where += ` and m.responsible_doctor_id = $${params.length}`;
  }
  if (f.branch && f.branch !== 'all') {
    params.push(f.branch);
    where += ` and m.branch_id = $${params.length}`;
  }
  if (isYmd(f.from)) {
    params.push(f.from);
    where += ` and ${FDATE_SQL} >= $${params.length}::date`;
  }
  if (isYmd(f.to)) {
    params.push(f.to);
    where += ` and ${FDATE_SQL} <= $${params.length}::date`;
  }
  if (f.patientId) {
    params.push(f.patientId);
    where += ` and m.patient_id = $${params.length}::uuid`;
  }
  const order = f.sort === 'risk' ?
    `case m.risk_level when 'high' then 0 when 'medium' then 1 else 2 end, m.follow_up_at`
  : f.sort === 'recent' ? `m.updated_at desc`
  : st === 'closed' ? `coalesce(m.completed_at, m.updated_at) desc`
  : st === 'calls' ? `m.call_date, m.follow_up_at`
  : `case when m.status = 'overdue' then 0 else 1 end, m.follow_up_at`;
  const rows = (await query<Row>(`${SELECT}${where} order by ${order} limit 500`, params)).rows;
  let items = rows.map(mapRow);
  const q = str(f.q, 100).toLowerCase();
  if (q) {
    const digits = q.replace(/\D/g, '');
    items = items.filter((i) =>
      i.patientName.toLowerCase().includes(q) || i.cardNo.toLowerCase().includes(q) ||
      i.diagnosis.toLowerCase().includes(q) || i.reason.toLowerCase().includes(q) ||
      (digits.length >= 4 && i.phone.replace(/\D/g, '').includes(digits)));
  }
  const c = await queryOne<Record<string, string>>(
    `select count(*) filter (where m.status not in ('completed', 'cancelled')) as active,
            count(*) filter (where m.status = 'overdue') as overdue,
            count(*) filter (where m.status = 'today') as today,
            count(*) filter (where m.status = 'approaching') as approaching,
            count(*) filter (where m.status not in ('completed', 'cancelled') and m.risk_level = 'high') as high,
            count(*) filter (where ${CALL_DUE_SQL}) as calls,
            count(*) as total
     from public.strict_monitoring m${scopeWhere}`,
    scopeParams,
  );
  const n = (k: string) => Number(c?.[k] ?? 0);
  return { items, counts: { all: n('total'), active: n('active'), overdue: n('overdue'), today: n('today'), approaching: n('approaching'), high: n('high'), calls: n('calls') } };
}

async function loadRow(ctx: MonitoringContext, id: string, db: Db = { query } as unknown as Db): Promise<Row> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) throw new HttpError(404, 'Назорат топилмади');
  const params: unknown[] = [ctx.clinicId, id];
  const r = await db.query<Row>(`${SELECT} where m.clinic_id = $1 and m.id = $2${scopeSql(ctx, params)}`, params);
  if (!r.rows[0]) throw new HttpError(404, 'Назорат топилмади');
  return r.rows[0];
}

export async function getMonitoring(ctx: MonitoringContext, id: string): Promise<{ item: MonitoringItem; events: MonitoringEvent[] }> {
  await sweep(ctx.clinicId);
  const row = await loadRow(ctx, id);
  const ev = await query<{
    id: string; action: string; from_status: string | null; to_status: string | null; from_follow_up_at: Date | null;
    to_follow_up_at: Date | null; note_enc: string | null; actor_name: string; created_at: Date;
  }>(`select * from public.strict_monitoring_events where monitoring_id = $1 order by created_at asc, id`, [id]);
  return {
    item: mapRow(row),
    events: ev.rows.map((e) => ({
      id: e.id,
      action: e.action,
      fromStatus: e.from_status as MonitoringStatus | null,
      toStatus: e.to_status as MonitoringStatus | null,
      fromFollowUpAt: iso(e.from_follow_up_at),
      toFollowUpAt: iso(e.to_follow_up_at),
      note: dec(e.note_enc),
      actorName: e.actor_name,
      createdAt: iso(e.created_at)!,
    })),
  };
}

/** branchId — шифокор ишлайдиган филиал: ҳар бир филиал ўз базасида, шунинг учун рўйхатдагилар сессия филиалидан. */
export type DoctorOption = { id: string; name: string; branchId?: string };

export async function listDoctors(ctx: MonitoringContext): Promise<DoctorOption[]> {
  let list: DoctorOption[] = [];
  try {
    list = (await query<DoctorOption>(
      `select user_id::text as id, display_name as name from public.portal_user_profiles
       where clinic_id = $1 and is_active and lower(coalesce(staff_role, '')) in ('doctor', 'shifokor') and display_name <> ''
       order by display_name`,
      [ctx.clinicId],
    )).rows;
  } catch {
    /* филиал базасида профиллар бўлмаслиги мумкин */
  }
  // назоратдаги беморлари бор шифокорлар (рўйхатда йўқ бўлса ҳам)
  const used = await query<DoctorOption>(
    `select distinct responsible_doctor_id as id, responsible_doctor_name as name from public.strict_monitoring
     where clinic_id = $1 and responsible_doctor_id <> ''`,
    [ctx.clinicId],
  );
  const map = new Map(list.map((d) => [d.id, d]));
  for (const d of used.rows) if (!map.has(d.id)) map.set(d.id, d);
  if (ctx.scope !== 'reception' && !map.has(ctx.userId)) map.set(ctx.userId, { id: ctx.userId, name: ctx.name });
  return [...map.values()].map((d) => ({ ...d, branchId: ctx.branchId })).sort((a, b) => a.name.localeCompare(b.name, 'ru'));
}

/* ------------------------------ ёзиш ------------------------------ */

function followUpFromInput(raw: unknown): { ymd: string; at: string } {
  if (!isYmd(raw)) throw new HttpError(400, 'Қайта кўрик санасини танланг');
  const today = tashkentDate();
  if (raw < today) throw new HttpError(400, 'Қайта кўрик санаси ўтиб кетган бўлмасин');
  if (raw > addDays(today, 730)) throw new HttpError(400, 'Қайта кўрик санаси 2 йилдан узоқ бўлмасин');
  return { ymd: raw, at: tashkentAt(raw) };
}
function remindDays(raw: unknown): RemindBeforeDays {
  const n = Number(raw ?? 1);
  if (n !== 1 && n !== 3 && n !== 7) throw new HttpError(400, 'Эслатма вақти нотўғри');
  return n;
}
const reminderAt = (followUpAt: string, days: number) => new Date(new Date(followUpAt).getTime() - days * 86_400_000).toISOString();

function branchInput(raw: unknown): string {
  const v = str(raw, 10);
  if (v !== 'tash' && v !== 'bux') throw new HttpError(400, 'Филиални танланг');
  return v;
}
/** Қўнғироқ санаси: бўш бўлиши мумкин; keep — ўзгармаган эски сана (ўтган бўлса ҳам қолади). */
function callInput(raw: unknown, keep: string | null = null): string | null {
  const v = str(raw, 10);
  if (!v) return null;
  if (!isYmd(v)) throw new HttpError(400, 'Қўнғироқ санаси нотўғри');
  if (v === keep) return v;
  const today = tashkentDate();
  if (v < today) throw new HttpError(400, 'Қўнғироқ санаси ўтиб кетган бўлмасин');
  if (v > addDays(today, 730)) throw new HttpError(400, 'Қўнғироқ санаси 2 йилдан узоқ бўлмасин');
  return v;
}

async function resolveDoctor(ctx: MonitoringContext, raw: unknown): Promise<DoctorOption> {
  const id = str(raw, 80);
  if (!id || id === ctx.userId) return { id: ctx.userId, name: ctx.name };
  const found = (await listDoctors(ctx)).find((d) => d.id === id);
  if (!found) throw new HttpError(400, 'Масъул шифокор топилмади');
  return found;
}

export type CreateInput = Record<string, unknown>;

export async function createMonitoring(ctx: MonitoringContext, b: CreateInput): Promise<MonitoringItem> {
  const patientId = str(b.patientId, 40);
  const patient = await queryOne(`select 1 from public.gormonik_tashxis_patients where clinic_id = $1 and id::text = $2`, [ctx.clinicId, patientId]);
  if (!patient) throw new HttpError(404, 'Бемор карточкаси топилмади');
  const sourceVisitId = str(b.sourceVisitId, 40) || null;
  if (sourceVisitId) {
    const ep = await queryOne(`select 1 from public.gormonik_tashxis_episodes where clinic_id = $1 and id::text = $2 and patient_id::text = $3`,
      [ctx.clinicId, sourceVisitId, patientId]);
    if (!ep) throw new HttpError(404, 'Қабул топилмади');
  }
  const reason = str(b.reason, 1000);
  const diagnosis = str(b.diagnosis, 1000);
  if (!reason) throw new HttpError(400, 'Назоратга олиш сабабини ёзинг');
  if (!diagnosis) throw new HttpError(400, 'Асосий ташхисни ёзинг');
  const risk = str(b.riskLevel, 10) as RiskLevel;
  if (!RISK_LEVELS.includes(risk)) throw new HttpError(400, 'Хавф даражасини танланг');
  const fu = followUpFromInput(b.followUpDate);
  const days = remindDays(b.remindBeforeDays);
  const doctor = await resolveDoctor(ctx, b.responsibleDoctorId);
  const branch = branchInput(b.branchId);
  const task = str(b.assistantTask, 4000);
  const callDate = callInput(b.callDate);
  const note = str(b.note, 2000);
  const preset = str(b.preset, 10);

  const id = await withTransaction(async (db) => {
    const active = await db.query(`select id from public.strict_monitoring where patient_id::text = $1 and status not in ('completed', 'cancelled') for update`, [patientId]);
    if (active.rows[0]) throw new HttpError(409, 'Бемор аллақачон «Қатъий назорат» да — мавжуд назоратни ўзгартиринг');
    const r = await db.query<{ id: string }>(
      `insert into public.strict_monitoring
         (clinic_id, patient_id, source_visit_id, responsible_doctor_id, responsible_doctor_name, branch_id,
          reason_enc, diagnosis_enc, note_enc, risk_level, follow_up_at, remind_before_hours, reminder_at,
          created_by, created_by_name, assistant_task_enc, call_date)
       values ($1, $2::uuid, $3::uuid, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17::date) returning id`,
      [ctx.clinicId, patientId, sourceVisitId, doctor.id, doctor.name, branch, enc(reason), enc(diagnosis),
        note ? enc(note) : null, risk, fu.at, days * 24, reminderAt(fu.at, days), ctx.userId, ctx.name,
        task ? enc(task) : null, callDate],
    );
    await logEvent(db, ctx.clinicId, r.rows[0].id, 'created', {
      to: 'scheduled', toAt: fu.at, actorId: ctx.userId, actorName: ctx.name,
      note: [`Масъул: ${doctor.name}`, preset && preset !== 'date' ? `муддат: ${preset}` : '', `эслатма: ${days} кун олдин`, callDate ? `қўнғироқ: ${dateUz(callDate)}` : ''].filter(Boolean).join('; '),
    });
    return r.rows[0].id;
  });
  await sweep(ctx.clinicId, true);
  return mapRow(await loadRow({ ...ctx, scope: 'chief' }, id));
}

const isClosed = (s: string) => s === 'completed' || s === 'cancelled';

/** Барча амаллар: contact, reschedule, cancel, complete, update. */
export async function actOnMonitoring(ctx: MonitoringContext, id: string, b: Record<string, unknown>): Promise<MonitoringItem> {
  const action = str(b.action, 20);
  const doctorOnly = ['cancel', 'complete', 'update'];
  if (ctx.scope === 'reception' && doctorOnly.includes(action)) throw new HttpError(403, 'Бу амал фақат шифокор учун');
  await withTransaction(async (db) => {
    const row = await loadRow(ctx, id, db);
    await db.query(`select 1 from public.strict_monitoring where id = $1 for update`, [id]);
    if (isClosed(row.status) && action !== 'update') throw new HttpError(409, 'Назорат ёпилган');
    const actor = { actorId: ctx.userId, actorName: ctx.name };
    const fdate = tashkentDate(row.follow_up_at);

    if (action === 'contact') {
      const result = str(b.result, 20) as ContactResult;
      if (!CONTACT_RESULTS.includes(result)) throw new HttpError(400, 'Алоқа натижасини танланг');
      const keep = row.status === 'overdue' || row.status === 'today';
      const next = keep ? row.status : 'contacted';
      await db.query(
        `update public.strict_monitoring set contact_result = $2, contacted_at = now(), contacted_by_name = $3,
           status = $4, updated_at = now() where id = $1`,
        [id, result, ctx.name, next],
      );
      await logEvent(db, ctx.clinicId, id, 'contact', { from: row.status, to: next, note: [CONTACT_LABEL[result], str(b.note, 1000)].filter(Boolean).join(': '), ...actor });
      // шу назорат бўйича эслатмаларни ўқилган деб белгилаш
      await db.query(
        `update public.monitoring_notifications set read_at = coalesce(read_at, now()), status = 'read'
         where monitoring_id = $1 and status = 'sent'`,
        [id],
      );
    } else if (action === 'reschedule') {
      const fu = followUpFromInput(b.followUpDate);
      if (fu.ymd === fdate) throw new HttpError(400, 'Янги сана эскисидан фарқ қилсин');
      const reason = str(b.note, 1000);
      if (!reason) throw new HttpError(400, 'Санани ўзгартириш сабабини ёзинг');
      const days = b.remindBeforeDays != null ? remindDays(b.remindBeforeDays) : Math.round(row.remind_before_hours / 24) || 1;
      await db.query(
        `update public.strict_monitoring set follow_up_at = $2, reminder_at = $3, remind_before_hours = $4,
           status = 'rescheduled', updated_at = now() where id = $1`,
        [id, fu.at, reminderAt(fu.at, days), days * 24],
      );
      // эски эслатмалар бекор қилинади (янгилари янги сана бўйича яратилади)
      await db.query(
        `update public.monitoring_notifications set status = 'cancelled' where monitoring_id = $1 and status in ('pending', 'sent')`,
        [id],
      );
      await logEvent(db, ctx.clinicId, id, 'reschedule', { from: row.status, to: 'rescheduled', fromAt: row.follow_up_at, toAt: fu.at, note: reason, ...actor });
    } else if (action === 'cancel') {
      const reason = str(b.note, 1000);
      if (!reason) throw new HttpError(400, 'Бекор қилиш сабабини ёзинг');
      await db.query(`update public.strict_monitoring set status = 'cancelled', completed_at = now(), completed_by = $2, completed_by_name = $3, updated_at = now() where id = $1`, [id, ctx.userId, ctx.name]);
      await db.query(`update public.monitoring_notifications set status = 'cancelled' where monitoring_id = $1 and status in ('pending', 'sent')`, [id]);
      await logEvent(db, ctx.clinicId, id, 'cancelled', { from: row.status, to: 'cancelled', note: reason, ...actor });
    } else if (action === 'complete') {
      const visitId = str(b.visitId, 40) || row.started_visit_id;
      await completeRow(db, ctx.clinicId, row, { visitId, result: str(b.result, 2000), actorId: ctx.userId, actorName: ctx.name });
    } else if (action === 'update') {
      const sets: string[] = ['updated_at = now()'];
      const params: unknown[] = [id];
      const changed: string[] = [];
      const set = (col: string, v: unknown, label: string) => { params.push(v); sets.push(`${col} = $${params.length}`); changed.push(label); };
      if (b.reason !== undefined) { const v = str(b.reason, 1000); if (!v) throw new HttpError(400, 'Сабаб бўш бўлмасин'); set('reason_enc', enc(v), 'сабаб'); }
      if (b.diagnosis !== undefined) { const v = str(b.diagnosis, 1000); if (!v) throw new HttpError(400, 'Ташхис бўш бўлмасин'); set('diagnosis_enc', enc(v), 'ташхис'); }
      if (b.note !== undefined) { const v = str(b.note, 2000); set('note_enc', v ? enc(v) : null, 'изоҳ'); }
      if (b.riskLevel !== undefined) {
        const v = str(b.riskLevel, 10) as RiskLevel;
        if (!RISK_LEVELS.includes(v)) throw new HttpError(400, 'Хавф даражаси нотўғри');
        if (v !== row.risk_level) set('risk_level', v, `хавф: ${v}`);
      }
      if (b.responsibleDoctorId !== undefined && str(b.responsibleDoctorId, 80) !== row.responsible_doctor_id) {
        const d = await resolveDoctor(ctx, b.responsibleDoctorId);
        set('responsible_doctor_id', d.id, `масъул: ${d.name}`);
        params.push(d.name); sets.push(`responsible_doctor_name = $${params.length}`);
      }
      if (b.branchId !== undefined) {
        const v = branchInput(b.branchId);
        if (v !== row.branch_id) set('branch_id', v, `филиал: ${BRANCH_CAPS[v]}`);
      }
      if (b.assistantTask !== undefined) {
        const v = str(b.assistantTask, 4000);
        if (v !== dec(row.assistant_task_enc)) set('assistant_task_enc', v ? enc(v) : null, 'ассистентга топшириқ');
      }
      if (b.callDate !== undefined) {
        const v = callInput(b.callDate, row.call_ymd ?? null);
        if (v !== (row.call_ymd ?? null)) set('call_date', v, v ? `қўнғироқ: ${dateUz(v)}` : 'қўнғироқ санаси олиб ташланди');
      }
      if (b.remindBeforeDays !== undefined) {
        const d = remindDays(b.remindBeforeDays);
        if (d * 24 !== row.remind_before_hours) {
          set('remind_before_hours', d * 24, `эслатма: ${d} кун олдин`);
          params.push(reminderAt(iso(row.follow_up_at)!, d)); sets.push(`reminder_at = $${params.length}`);
        }
      }
      if (!changed.length) return;
      await db.query(`update public.strict_monitoring set ${sets.join(', ')} where id = $1`, params);
      await logEvent(db, ctx.clinicId, id, 'updated', { note: changed.join(', '), ...actor });
    } else {
      throw new HttpError(400, 'Номаълум амал');
    }
  });
  await sweep(ctx.clinicId, true);
  return mapRow(await loadRow({ ...ctx, scope: 'chief' }, id));
}

async function completeRow(
  db: Db, clinicId: string, row: Pick<Row, 'id' | 'status' | 'started_visit_id'>,
  o: { visitId: string | null; result: string; actorId: string; actorName: string },
) {
  await db.query(
    `update public.strict_monitoring set status = 'completed', completed_at = now(), completed_by = $2, completed_by_name = $3,
       completed_visit_id = $4::uuid, result_enc = $5, updated_at = now() where id = $1`,
    [row.id, o.actorId, o.actorName, o.visitId || null, o.result ? enc(o.result) : null],
  );
  await db.query(`update public.monitoring_notifications set status = 'cancelled' where monitoring_id = $1 and status = 'pending'`, [row.id]);
  await logEvent(db, clinicId, row.id, 'completed', { from: row.status, to: 'completed', note: o.result, actorId: o.actorId, actorName: o.actorName });
}

/* ------------------------------ қабул билан боғлаш ------------------------------ */

/** «Қайта кўрик» очилганда: янги қабул беморнинг фаол назорат вазифасига боғланади. */
export async function linkVisitStarted(clinicId: string, patientId: string, episodeId: string, actor: { id: string; name: string }) {
  const r = await query<{ id: string; status: string }>(
    `update public.strict_monitoring set started_visit_id = $3::uuid, updated_at = now()
     where clinic_id = $1 and patient_id = $2::uuid and status not in ('completed', 'cancelled') and started_visit_id is null
     returning id, status`,
    [clinicId, patientId, episodeId],
  );
  for (const m of r.rows) {
    await logEvent({ query } as unknown as Db, clinicId, m.id, 'visit_started', { note: 'Қайта кўрик қабули очилди', actorId: actor.id, actorName: actor.name });
  }
}

/**
 * Қабул тасдиқланганда: шу қабулга боғланган (ёки назоратдан кейин очилган қайта кўрик) фаол назорат
 * автоматик «Якунланган» бўлади. Якунланган назорат қайтарилади — мижоз кейинги муддатни таклиф қилади.
 */
export async function completeByApprovedVisit(
  clinicId: string,
  ep: { id: string; patientId: string; kind: string; createdAt: string; seq: number },
  result: string,
  actor: { id: string; name: string },
): Promise<{ id: string; diagnosis: string; riskLevel: RiskLevel; reason: string; responsibleDoctorId: string } | null> {
  return withTransaction(async (db) => {
    const r = await db.query<Row>(
      `select m.* from public.strict_monitoring m
       where m.clinic_id = $1 and m.patient_id = $2::uuid and m.status not in ('completed', 'cancelled')
         and (m.started_visit_id = $3::uuid or (m.started_visit_id is null and $4::text = 'revisit' and m.created_at <= $5::timestamptz))
       for update`,
      [clinicId, ep.patientId, ep.id, ep.kind, ep.createdAt],
    );
    const row = r.rows[0];
    if (!row) return null;
    await completeRow(db, clinicId, row, { visitId: ep.id, result: result || `${ep.seq}-қабул тасдиқланди`, actorId: actor.id, actorName: actor.name });
    return { id: row.id, diagnosis: dec(row.diagnosis_enc), riskLevel: row.risk_level as RiskLevel, reason: dec(row.reason_enc), responsibleDoctorId: row.responsible_doctor_id };
  });
}

/* ------------------------------ эслатмалар ------------------------------ */

function recipients(ctx: MonitoringContext): string[] {
  return ctx.scope === 'reception' ? [RECEPTION_RECIPIENT] : [ctx.userId];
}

export async function listNotifications(ctx: MonitoringContext, includeRead = false): Promise<{ items: MonitoringNotification[]; unread: number }> {
  await sweep(ctx.clinicId);
  const r = await query<Row & { n_id: string; n_kind: 'reminder' | 'overdue'; n_scheduled_at: Date; n_read_at: Date | null }>(
    `select n.id as n_id, n.kind as n_kind, n.scheduled_at as n_scheduled_at, n.read_at as n_read_at, m.*, p.card_no, p.identity_enc,
            null::timestamptz as last_visit_at
     from public.monitoring_notifications n
     join public.strict_monitoring m on m.id = n.monitoring_id
     join public.gormonik_tashxis_patients p on p.id = m.patient_id
     where n.clinic_id = $1 and n.recipient_user_id = any($2::text[]) and n.status <> 'cancelled'
       ${includeRead ? `and n.created_at > now() - interval '14 days'` : `and n.read_at is null`}
     order by n.read_at nulls first, n.scheduled_at desc limit 60`,
    [ctx.clinicId, recipients(ctx)],
  );
  const items = r.rows.map((x) => {
    const m = mapRow(x);
    const base = {
      id: x.n_id, monitoringId: m.id, kind: x.n_kind, scheduledAt: iso(x.n_scheduled_at)!, readAt: iso(x.n_read_at),
      patientId: m.patientId, patientName: m.patientName, phone: m.phone, reason: m.reason, diagnosis: m.diagnosis, branchId: m.branchId,
      responsibleDoctorName: m.responsibleDoctorName, followUpAt: m.followUpAt, status: m.status, riskLevel: m.riskLevel,
    };
    return { ...base, text: notificationText(base) };
  });
  const unread = await queryOne<{ n: string }>(
    `select count(*) as n from public.monitoring_notifications
     where clinic_id = $1 and recipient_user_id = any($2::text[]) and status <> 'cancelled' and read_at is null`,
    [ctx.clinicId, recipients(ctx)],
  );
  return { items, unread: Number(unread?.n ?? 0) };
}

export async function markNotificationsRead(ctx: MonitoringContext, ids: string[] | 'all'): Promise<void> {
  const params: unknown[] = [ctx.clinicId, recipients(ctx)];
  let extra = '';
  if (ids !== 'all') {
    const clean = ids.filter((x) => /^[0-9a-f-]{36}$/i.test(x)).slice(0, 200);
    if (!clean.length) return;
    params.push(clean);
    extra = ` and id = any($3::uuid[])`;
  }
  await query(
    `update public.monitoring_notifications set read_at = now(), status = 'read'
     where clinic_id = $1 and recipient_user_id = any($2::text[]) and read_at is null${extra}`,
    params,
  );
}

/** Cron учун: шу базадаги барча клиникалар. */
export async function sweepAll(): Promise<number> {
  const r = await query<{ clinic_id: string }>(
    `select distinct clinic_id from public.strict_monitoring where status not in ('completed', 'cancelled')`,
  );
  for (const c of r.rows) await sweep(c.clinic_id, true);
  return r.rows.length;
}
