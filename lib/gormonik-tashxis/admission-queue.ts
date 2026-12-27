import 'server-only';
import { readClinicResourcePayload } from '@/lib/db/clinic-json-resources';
import { query } from '@/lib/db/query';
import { normalizeInpatientAdmission } from '@/lib/inpatient/types';
import { getActiveInpatientPatientIds } from '@/lib/queue/inpatient-exclusion';
import { normalizePatientRow } from '@/lib/patients/normalize-patient-row';
import { resolvePatientBirthIso } from '@/lib/patients/birth-display';
import { savedAdmissionSheets } from './stationary-repository';

/** Стационарга ётқизиш навбатидаги бемор — «Қабул листи» (qabul.js) майдонлари шу ердан тўлади. */
export type AdmissionQueueItem = {
  id: string;
  name: string;
  birthYear: string;
  sex: '' | 'эркак' | 'аёл';
  address: string;
  phone: string;
  passport: string;
  cardNumber: string;
  note: string;
  requestedAt: string;
  requestedBy: string;
  /** Хона тўлови кассада қилинган */
  paid: boolean;
  /** Шу сўров бўйича қабул листи аллақачон сақланган */
  saved: boolean;
};

const text = (...values: unknown[]) => {
  for (const v of values) if (typeof v === 'string' && v.trim()) return v.trim();
  return '';
};

export function sexOf(gender: string): AdmissionQueueItem['sex'] {
  if (/^\s*(a|f|w|а|ж)/i.test(gender)) return 'аёл';
  if (/^\s*(e|m|э|м)/i.test(gender)) return 'эркак';
  return '';
}

/** Тасдиқланган тартиб: аввал варағи сақланмаганлар, улар ичида — энг олдин сўралгани. */
export function sortQueue(items: AdmissionQueueItem[]): AdmissionQueueItem[] {
  return [...items].sort((a, b) => Number(a.saved) - Number(b.saved) || a.requestedAt.localeCompare(b.requestedAt));
}

/**
 * Шифокор «клиникага ётқизиш» сўровини юборган, лекин ҳали ётқизилмаган беморлар.
 * Бош ҳамшира рўйхатидан фарқи: хона тўлови кутилаётганлар ҳам кўринади (`paid: false`).
 */
export async function listAdmissionQueue(clinicId: string): Promise<AdmissionQueueItem[]> {
  const [patientsRaw, admissionsRaw] = await Promise.all([
    readClinicResourcePayload(clinicId, 'patients'),
    readClinicResourcePayload(clinicId, 'inpatient-admissions'),
  ]);
  const admitted = getActiveInpatientPatientIds(
    (Array.isArray(admissionsRaw) ? admissionsRaw : [])
      .map(normalizeInpatientAdmission)
      .filter((x) => x !== null),
  );
  const waiting = (Array.isArray(patientsRaw) ? patientsRaw : [])
    .map(normalizePatientRow)
    .filter((p) => p !== null)
    .filter((p) => p.inpatientAdmissionRequest && !admitted.has(p.id));
  if (!waiting.length) return [];

  const [{ rows }, saved] = await Promise.all([
    query<{ j: Record<string, unknown> }>(
      `select to_jsonb(p) as j from public.patients p where p.clinic_id = $1 and p.id::text = any($2::text[])`,
      [clinicId, waiting.map((p) => p.id)],
    ),
    savedAdmissionSheets(clinicId),
  ]);
  const registry = new Map(rows.map((r) => [String(r.j.id), r.j]));

  return sortQueue(waiting.map((p) => {
    const reg = registry.get(p.id) ?? {};
    const req = p.inpatientAdmissionRequest!;
    const age = p.age ?? (typeof reg.age === 'number' ? reg.age : undefined);
    const birth = resolvePatientBirthIso(text(reg.birth_date, p.birthDate), age);
    const savedAt = saved.get(p.id);
    return {
      id: p.id,
      name: text(reg.full_name, p.fullName),
      birthYear: /^\d{4}/.exec(birth)?.[0] ?? '',
      sex: sexOf(text(reg.gender, p.gender)),
      address: text(reg.address, p.address) || [p.region, p.district].filter(Boolean).join(', '),
      phone: text(reg.phone, p.contact),
      passport: p.documentNumber.trim(),
      cardNumber: text(reg.card_number, p.cardNumber),
      note: req.note ?? '',
      requestedAt: req.requestedAt,
      requestedBy: req.requestedByName ?? '',
      paid: Boolean(req.roomPaymentAt),
      saved: Boolean(savedAt && savedAt >= new Date(req.requestedAt).getTime()),
    };
  }));
}
