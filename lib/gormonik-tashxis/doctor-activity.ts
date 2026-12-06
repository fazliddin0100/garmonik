import 'server-only';
import { query } from '@/lib/db/query';
import { CardKeyError, decryptJson } from './crypto';
import { cardLabel, type EpisodePayload } from './episode-types';
import type { PlanDx, PlanResult } from './bridge';

/**
 * «Шифокорлар фаолияти» — бош шифокор ҳисоботи.
 * Ҳар бир шифокор ва филиал (Тошкент / Бухоро — қабулдаги «Филиал» танлови) бўйича:
 * қабуллар сони, қўйилган ташхислар, камчиликлар (огоҳлантиришлар, протоколдан четга чиқиш,
 * тугалланмаган қабуллар, кечиккан назорат) ва ютуқлар (таҳлил динамикаси, якунланган назорат).
 * Маълумот фақат ўқилади — базадаги ҳеч нарса ўзгармайди.
 */

export const ACTIVITY_BRANCHES: Record<string, string> = { tash: 'Тошкент филиали', bux: 'Бухоро филиали' };

export type ActivityVisit = {
  episodeId: string;
  patientId: string;
  cardNo: string;
  patient: string;
  at: string;
  kind: 'first' | 'revisit';
  status: string;
  dx: string;
  red: number;
  yellow: number;
  guard: number;
  added: number;
  removed: number;
  improved: number;
  worsened: number;
};

export type DoctorActivity = {
  doctorId: string;
  doctorName: string;
  branch: string;
  branchName: string;
  visits: number;
  first: number;
  revisit: number;
  approved: number;
  open: number;
  patients: number;
  topDx: { dx: string; n: number }[];
  red: number;
  yellow: number;
  guard: number;
  added: number;
  removed: number;
  dynTarget: number;
  dynImproved: number;
  dynWorsened: number;
  monCompleted: number;
  monOverdue: number;
  monCancelled: number;
  monActive: number;
  list: ActivityVisit[];
};

type Row = {
  id: string; patient_id: string; kind: string; status: string; doctor_user_id: string; doctor_name: string;
  payload_enc: string; created_at: Date; card_no: string; identity_enc: string;
};

const MAX_ROWS = 5000;
const LIST_PER_DOCTOR = 300;

const dxLine = (d: PlanDx | undefined): string => {
  if (!d) return '';
  const t = String(d.t ?? '').trim();
  const icd = String(d.icd ?? '').trim();
  return (icd ? `${icd} ` : '') + t;
};

const initials = (name: string) =>
  name.split(/\s+/).filter(Boolean).map((w) => `${w[0]}.`).join('') || '—';

function readPayload(enc: string): EpisodePayload | null {
  try {
    return decryptJson<EpisodePayload>(enc);
  } catch (error) {
    if (error instanceof CardKeyError) throw error;
    return null;
  }
}

function readName(enc: string): string {
  try {
    const v = decryptJson<Record<string, unknown>>(enc);
    return String(v?.fullName ?? '');
  } catch {
    return '';
  }
}

/** Режадан камчилик/ютуқ белгиларини ҳисоблайди (Тезкор ва AI режимлари учун). */
function planSignals(R: PlanResult | null | undefined, guard: unknown) {
  const r = (R ?? {}) as PlanResult & {
    tezkor?: boolean;
    tezkor_meta?: { qizil?: number; sariq?: number; qoshilgan?: unknown[]; olingan?: unknown[] };
    tz_qizil?: number;
    tz_sariq?: number;
  };
  const m = r.tezkor_meta;
  const ogoh = Array.isArray(r.ogoh) ? r.ogoh.map(String) : [];
  const red = m ? Number(m.qizil) || 0 : r.tz_qizil != null ? Number(r.tz_qizil) || 0 : ogoh.filter((x) => /^⛔/.test(x)).length;
  const yellow = m ? Number(m.sariq) || 0 : r.tz_sariq != null ? Number(r.tz_sariq) || 0 : ogoh.filter((x) => !/^⛔/.test(x)).length;
  const added = Array.isArray(m?.qoshilgan) ? m!.qoshilgan!.length : 0;
  const removed = Array.isArray(m?.olingan) ? m!.olingan!.length : 0;
  let target = 0, improved = 0, worsened = 0;
  for (const d of Array.isArray(r.dinamika) ? r.dinamika : []) {
    const b = String(d?.baho ?? '').toLowerCase();
    if (/мақсадда|✓/.test(b)) target++;
    else if (/яхшилан/.test(b)) improved++;
    else if (/ёмонлаш/.test(b)) worsened++;
  }
  const g = Array.isArray(guard) ? guard.length : 0;
  return { red, yellow, added, removed, target, improved, worsened, guard: g };
}

const dayStart = (s: string | null) => (s && /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : null);

export async function doctorActivity(
  clinicId: string,
  opts: { from?: string | null; to?: string | null; branch?: string | null },
): Promise<{ doctors: DoctorActivity[]; truncated: boolean; from: string | null; to: string | null }> {
  const from = dayStart(opts.from ?? null);
  const to = dayStart(opts.to ?? null);
  const branch = opts.branch && ACTIVITY_BRANCHES[opts.branch] ? opts.branch : '';

  const params: unknown[] = [clinicId];
  let where = 'e.clinic_id = $1';
  if (from) { params.push(from); where += ` and e.created_at >= $${params.length}::date`; }
  if (to) { params.push(to); where += ` and e.created_at < ($${params.length}::date + interval '1 day')`; }
  params.push(MAX_ROWS + 1);
  const r = await query<Row>(
    `select e.id, e.patient_id, e.kind, e.status, e.doctor_user_id, e.doctor_name, e.payload_enc, e.created_at,
            p.card_no, p.identity_enc
       from public.gormonik_tashxis_episodes e
       join public.gormonik_tashxis_patients p on p.id = e.patient_id
      where ${where}
      order by e.created_at desc
      limit $${params.length}`,
    params,
  );
  const truncated = r.rows.length > MAX_ROWS;
  const rows = truncated ? r.rows.slice(0, MAX_ROWS) : r.rows;

  type Acc = DoctorActivity & { _pat: Set<string>; _dx: Map<string, number> };
  const acc = new Map<string, Acc>();
  const keyOf = (doctorId: string, br: string) => `${doctorId}\u0000${br}`;
  const get = (doctorId: string, name: string, br: string): Acc => {
    const k = keyOf(doctorId, br);
    let a = acc.get(k);
    if (!a) {
      a = {
        doctorId, doctorName: name || '—', branch: br, branchName: ACTIVITY_BRANCHES[br] ?? 'Филиал кўрсатилмаган',
        visits: 0, first: 0, revisit: 0, approved: 0, open: 0, patients: 0, topDx: [],
        red: 0, yellow: 0, guard: 0, added: 0, removed: 0, dynTarget: 0, dynImproved: 0, dynWorsened: 0,
        monCompleted: 0, monOverdue: 0, monCancelled: 0, monActive: 0, list: [],
        _pat: new Set(), _dx: new Map(),
      };
      acc.set(k, a);
    }
    if (name && a.doctorName === '—') a.doctorName = name;
    return a;
  };

  for (const row of rows) {
    const payload = readPayload(row.payload_enc);
    const snap = payload?.snapshot ?? null;
    const br = typeof snap?.branch === 'string' ? snap.branch : '';
    if (branch && br !== branch) continue;
    const plan = (payload?.approvedPlan ?? snap?.R ?? null) as PlanResult | null;
    const sig = planSignals(plan, snap?.X?.memoGuard);
    const doctorName = row.doctor_name || String(snap?.form?.doctor ?? '');
    const a = get(row.doctor_user_id || doctorName, doctorName, br);
    a.visits++;
    if (row.kind === 'revisit') a.revisit++; else a.first++;
    if (row.status === 'approved') a.approved++; else a.open++;
    a._pat.add(row.patient_id);
    const dx = dxLine(plan?.asosiy);
    if (dx) a._dx.set(dx, (a._dx.get(dx) ?? 0) + 1);
    a.red += sig.red; a.yellow += sig.yellow; a.guard += sig.guard;
    a.added += sig.added; a.removed += sig.removed;
    a.dynTarget += sig.target; a.dynImproved += sig.improved; a.dynWorsened += sig.worsened;
    if (a.list.length < LIST_PER_DOCTOR) {
      a.list.push({
        episodeId: row.id, patientId: row.patient_id, cardNo: cardLabel(row.card_no),
        patient: initials(readName(row.identity_enc)), at: row.created_at.toISOString(),
        kind: row.kind === 'revisit' ? 'revisit' : 'first', status: row.status, dx,
        red: sig.red, yellow: sig.yellow, guard: sig.guard, added: sig.added, removed: sig.removed,
        improved: sig.improved + sig.target, worsened: sig.worsened,
      });
    }
  }

  // «Қатъий назорат»: масъул шифокор ва филиал бўйича
  try {
    const mp: unknown[] = [clinicId];
    let mw = 'clinic_id = $1';
    if (branch) { mp.push(branch); mw += ` and branch_id = $${mp.length}`; }
    const range = (col: string) => {
      let s = '';
      if (from) { mp.push(from); s += ` and ${col} >= $${mp.length}::date`; }
      if (to) { mp.push(to); s += ` and ${col} < ($${mp.length}::date + interval '1 day')`; }
      return s;
    };
    const completedRange = range('completed_at');
    const cancelledRange = range('updated_at');
    const m = await query<{
      responsible_doctor_id: string; responsible_doctor_name: string; branch_id: string;
      completed: string; cancelled: string; overdue: string; active: string;
    }>(
      `select responsible_doctor_id, max(responsible_doctor_name) as responsible_doctor_name, branch_id,
              count(*) filter (where status = 'completed'${completedRange}) as completed,
              count(*) filter (where status = 'cancelled'${cancelledRange}) as cancelled,
              count(*) filter (where status not in ('completed','cancelled') and follow_up_at < date_trunc('day', now())) as overdue,
              count(*) filter (where status not in ('completed','cancelled')) as active
         from public.strict_monitoring
        where ${mw}
        group by responsible_doctor_id, branch_id`,
      mp,
    );
    for (const x of m.rows) {
      const n = (v: string) => Number(v) || 0;
      if (!n(x.completed) && !n(x.cancelled) && !n(x.active)) continue;
      const a = get(x.responsible_doctor_id || x.responsible_doctor_name, x.responsible_doctor_name, x.branch_id || '');
      a.monCompleted += n(x.completed);
      a.monCancelled += n(x.cancelled);
      a.monOverdue += n(x.overdue);
      a.monActive += n(x.active);
    }
  } catch (error) {
    // Назорат жадвали ҳали яратилмаган бўлиши мумкин — ҳисоботнинг қолган қисми ишлайверади
    console.error('doctor-activity monitoring:', error instanceof Error ? error.message : error);
  }

  const doctors = [...acc.values()]
    .map(({ _pat, _dx, ...a }) => ({
      ...a,
      patients: _pat.size,
      topDx: [..._dx.entries()].sort((x, y) => y[1] - x[1]).slice(0, 10).map(([dx, n]) => ({ dx, n })),
    }))
    .sort((x, y) => y.visits - x.visits || x.doctorName.localeCompare(y.doctorName));
  return { doctors, truncated, from, to };
}
