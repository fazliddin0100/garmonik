import type { LegacySnapshot, PlanResult } from './bridge';

export type EpisodeKind = 'first' | 'revisit';
export type EpisodeStatus = 'draft' | 'awaiting_labs' | 'plan_ready' | 'approved';
export type PaymentStatus = 'unpaid' | 'paid';
export type DocumentKind =
  | 'plan' | 'plan_edited' | 'lab_referral' | 'treatment_sheet' | 'exam' | 'lab_result' | 'epicrisis' | 'other';

export const EPISODE_STATUSES: EpisodeStatus[] = ['draft', 'awaiting_labs', 'plan_ready', 'approved'];
export const DOCUMENT_KINDS: DocumentKind[] = [
  'plan', 'plan_edited', 'lab_referral', 'treatment_sheet', 'exam', 'lab_result', 'epicrisis', 'other',
];

export const STATUS_LABEL: Record<EpisodeStatus, string> = {
  draft: 'Тугалланмаган қабул',
  awaiting_labs: 'Таҳлил натижаси кутилмоқда',
  plan_ready: 'Режа тайёр — тасдиқланмаган',
  approved: 'Тасдиқланган',
};
export const KIND_LABEL: Record<EpisodeKind, string> = { first: 'Биринчи қабул', revisit: 'Қайта кўрик' };
export const DOC_LABEL: Record<DocumentKind, string> = {
  plan: 'Даволаш режаси (Word)',
  plan_edited: 'Таҳрирланган охирги нусха',
  lab_referral: 'Таҳлилларга йўлланма',
  treatment_sheet: 'Муолажа варақаси',
  exam: 'Текширув хулосаси',
  lab_result: 'Таҳлил натижаси (файл)',
  epicrisis: 'Тўлиқ эпикриз',
  other: 'Бошқа ҳужжат',
};

export type PatientIdentity = {
  fullName: string;
  byear: string;
  sex: string;
  phone: string;
  jshshir: string;
  address: string;
};

export type TashxisPatient = PatientIdentity & {
  id: string;
  cardNo: string;
  createdAt: string;
  updatedAt: string;
  episodeCount: number;
  lastVisitAt: string | null;
  openEpisodeId: string | null;
  openEpisodeStatus: EpisodeStatus | null;
};

/** Qabul ichidagi ma'lumot (shifrlangan holda saqlanadi). */
export type EpisodePayload = {
  snapshot: LegacySnapshot | null;
  /** Shifokor tasdiqlagan reja (tasdiqlash paytidagi nusxa). */
  approvedPlan?: PlanResult | null;
  /** Mijoz tomonidan oxirgi saqlangan vaqt (ISO) — mahalliy zaxira bilan solishtirish uchun. */
  savedAt?: string;
};

export type TashxisEpisode = {
  id: string;
  patientId: string;
  seq: number;
  kind: EpisodeKind;
  status: EpisodeStatus;
  paymentStatus: PaymentStatus;
  doctorUserId: string;
  doctorName: string;
  payload: EpisodePayload;
  approvedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type TashxisDocument = {
  id: string;
  patientId: string;
  episodeId: string | null;
  kind: DocumentKind;
  fileName: string;
  mime: string;
  size: number;
  createdAt: string;
  createdByName: string;
};

export type OpenEpisodeRow = {
  episodeId: string;
  patientId: string;
  cardNo: string;
  fullName: string;
  byear: string;
  seq: number;
  kind: EpisodeKind;
  status: EpisodeStatus;
  paymentStatus: PaymentStatus;
  doctorName: string;
  updatedAt: string;
};

export const cardLabel = (n: number | string) => `ГП-${String(n).padStart(6, '0')}`;
