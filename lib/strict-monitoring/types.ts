/**
 * «Қатъий назорат» — мижоз ва сервер учун умумий турлар, ёрлиқлар ва сана ҳисоблари.
 * Барча саналар Тошкент вақтида (UTC+5, ёзги вақт йўқ).
 */

export type RiskLevel = 'high' | 'medium' | 'planned';
export type MonitoringStatus =
  | 'scheduled' | 'approaching' | 'today' | 'overdue' | 'contacted' | 'rescheduled' | 'completed' | 'cancelled';
export type ContactResult = 'called' | 'will_come' | 'no_answer';
export type RemindBeforeDays = 1 | 3 | 7;
export type FollowUpPreset = '7d' | '15d' | '1m' | '2m' | '3m' | 'date';
export type MonitoringScope = 'doctor' | 'chief' | 'reception';

export const RISK_LEVELS: RiskLevel[] = ['high', 'medium', 'planned'];
export const ACTIVE_STATUSES: MonitoringStatus[] = ['scheduled', 'approaching', 'today', 'overdue', 'contacted', 'rescheduled'];
export const ALL_STATUSES: MonitoringStatus[] = [...ACTIVE_STATUSES, 'completed', 'cancelled'];
export const CONTACT_RESULTS: ContactResult[] = ['called', 'will_come', 'no_answer'];

export const RISK_LABEL: Record<RiskLevel, string> = { high: 'Юқори хавф', medium: 'Ўрта хавф', planned: 'Режали назорат' };
export const RISK_ICON: Record<RiskLevel, string> = { high: '🔴', medium: '🟡', planned: '🟢' };

export const STATUS_LABEL: Record<MonitoringStatus, string> = {
  scheduled: 'Режалаштирилган',
  approaching: 'Яқинлашмоқда',
  today: 'Бугун қабул',
  overdue: 'Кечиккан',
  contacted: 'Боғланилди',
  rescheduled: 'Қайта белгиланди',
  completed: 'Якунланган',
  cancelled: 'Бекор қилинган',
};

/** Ранглар: қизил — кечиккан ёки юқори хавф; сариқ — яқинлашган; яшил — якунланган; кулранг — бекор қилинган. */
export type Tone = 'red' | 'amber' | 'green' | 'gray' | 'blue';
export function statusTone(status: MonitoringStatus, risk: RiskLevel): Tone {
  if (status === 'cancelled') return 'gray';
  if (status === 'completed') return 'green';
  if (status === 'overdue') return 'red';
  if (status === 'approaching' || status === 'today') return 'amber';
  if (risk === 'high') return 'red';
  return 'blue';
}

export const CONTACT_LABEL: Record<ContactResult, string> = {
  called: 'Қўнғироқ қилинди',
  will_come: 'Бемор келади',
  no_answer: 'Жавоб бермади',
};

export const PRESETS: { id: FollowUpPreset; label: string }[] = [
  { id: '7d', label: '7 кундан кейин' },
  { id: '15d', label: '15 кундан кейин' },
  { id: '1m', label: '1 ойдан кейин' },
  { id: '2m', label: '2 ойдан кейин' },
  { id: '3m', label: '3 ойдан кейин' },
  { id: 'date', label: 'Аниқ сана' },
];

export const REMIND_OPTIONS: { days: RemindBeforeDays; label: string }[] = [
  { days: 1, label: '1 кун олдин' },
  { days: 3, label: '3 кун олдин' },
  { days: 7, label: '7 кун олдин' },
];

export const BRANCH_LABEL: Record<string, string> = { tash: 'Тошкент филиали', bux: 'Бухоро филиали' };
/** Ассистент топшириғи сарлавҳасида филиал катта ҳарфда. */
export const BRANCH_CAPS: Record<string, string> = { tash: 'ТОШКЕНТ', bux: 'БУХОРО' };

/* ------------------------------- саналар ------------------------------- */

export const TZ = 'Asia/Tashkent';
/** Қайта кўрик ва эслатма вақти — шу кун соат 09:00 (Тошкент). */
export const VISIT_HOUR = 9;

/** YYYY-MM-DD — Тошкент бўйича бугун (ёки берилган пайт). */
export function tashkentDate(at: Date | string = new Date()): string {
  const d = typeof at === 'string' ? new Date(at) : at;
  return new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
}

const pad = (n: number) => String(n).padStart(2, '0');
function parseYmd(ymd: string): { y: number; m: number; d: number } | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd);
  if (!m) return null;
  const y = +m[1], mo = +m[2], d = +m[3];
  const dt = new Date(Date.UTC(y, mo - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return null;
  return { y, m: mo, d };
}
export const isYmd = (s: unknown): s is string => typeof s === 'string' && parseYmd(s) !== null;

export function addDays(ymd: string, days: number): string {
  const p = parseYmd(ymd)!;
  const dt = new Date(Date.UTC(p.y, p.m - 1, p.d + days));
  return `${dt.getUTCFullYear()}-${pad(dt.getUTCMonth() + 1)}-${pad(dt.getUTCDate())}`;
}

/** Ой қўшиш: 31.01 + 1 ой = 28/29.02 (ой охиридан ошмайди). */
export function addMonths(ymd: string, months: number): string {
  const p = parseYmd(ymd)!;
  const first = new Date(Date.UTC(p.y, p.m - 1 + months, 1));
  const last = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  return `${first.getUTCFullYear()}-${pad(first.getUTCMonth() + 1)}-${pad(Math.min(p.d, last))}`;
}

export function presetDate(base: string, preset: FollowUpPreset): string | null {
  switch (preset) {
    case '7d': return addDays(base, 7);
    case '15d': return addDays(base, 15);
    case '1m': return addMonths(base, 1);
    case '2m': return addMonths(base, 2);
    case '3m': return addMonths(base, 3);
    default: return null;
  }
}

/** Режадаги «Қайта кўрик: 1 ойдан кейин / 2 ой / 14 кун» матнидан тайёр вариантни топади. */
export function presetFromText(text: string | undefined | null): FollowUpPreset | null {
  const t = String(text ?? '').toLowerCase();
  const m = /(\d+)\s*(ой|oy|мес|ҳафта|hafta|нед|кун|kun|дн|день)/.exec(t);
  if (!m) return null;
  const n = Number(m[1]);
  const unit = m[2];
  const days = /ой|oy|мес/.test(unit) ? n * 30 : /ҳафта|hafta|нед/.test(unit) ? n * 7 : n;
  if (days <= 10) return '7d';
  if (days <= 22) return '15d';
  if (days <= 45) return '1m';
  if (days <= 75) return '2m';
  return '3m';
}

/** Тошкент санаси + соат → ISO (UTC). */
export function tashkentAt(ymd: string, hour = VISIT_HOUR): string {
  const p = parseYmd(ymd)!;
  return new Date(Date.UTC(p.y, p.m - 1, p.d, hour - 5, 0, 0)).toISOString();
}

export const dateUz = (v: string | null | undefined) => {
  if (!v) return '—';
  const ymd = /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : tashkentDate(v);
  const [y, m, d] = ymd.split('-');
  return `${d}.${m}.${y}`;
};
export const dateTimeUz = (v: string | null | undefined) =>
  v ? new Date(v).toLocaleString('ru-RU', { timeZone: TZ, dateStyle: 'short', timeStyle: 'short' }) : '—';

/** «3 кун қолди», «бугун», «эртага», «2 кун кечикди». */
export function daysLeftText(followUpAt: string, now: Date = new Date()): { days: number; text: string } {
  const a = parseYmd(tashkentDate(followUpAt))!, b = parseYmd(tashkentDate(now))!;
  const days = Math.round((Date.UTC(a.y, a.m - 1, a.d) - Date.UTC(b.y, b.m - 1, b.d)) / 86_400_000);
  const text = days === 0 ? 'бугун' : days === 1 ? 'эртага' : days > 1 ? `${days} кун қолди` : `${-days} кун кечикди`;
  return { days, text };
}

/* ------------------------------- маълумот ------------------------------- */

export type MonitoringItem = {
  id: string;
  patientId: string;
  cardNo: string;
  patientName: string;
  phone: string;
  byear: string;
  sourceVisitId: string | null;
  responsibleDoctorId: string;
  responsibleDoctorName: string;
  branchId: string;
  reason: string;
  diagnosis: string;
  note: string;
  /** «Ассистентга топшириқ» матни (эски ёзувларда бўш). */
  assistantTask: string;
  /** Қўнғироқ санаси YYYY-MM-DD (эски ёзувларда null). */
  callDate: string | null;
  riskLevel: RiskLevel;
  followUpAt: string;
  remindBeforeDays: RemindBeforeDays;
  reminderAt: string;
  status: MonitoringStatus;
  contactResult: ContactResult | null;
  contactedAt: string | null;
  contactedByName: string | null;
  startedVisitId: string | null;
  completedVisitId: string | null;
  result: string;
  lastVisitAt: string | null;
  createdByName: string;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
  completedByName: string | null;
};

export type MonitoringEvent = {
  id: string;
  action: string;
  fromStatus: MonitoringStatus | null;
  toStatus: MonitoringStatus | null;
  fromFollowUpAt: string | null;
  toFollowUpAt: string | null;
  note: string;
  actorName: string;
  createdAt: string;
};

export const EVENT_LABEL: Record<string, string> = {
  created: 'Назоратга олинди',
  updated: 'Маълумот ўзгартирилди',
  status: 'Ҳолат ўзгарди (автоматик)',
  reminder: 'Эслатма чиқарилди',
  overdue_notice: 'Кечиккани ҳақида хабар чиқарилди',
  contact: 'Бемор билан алоқа',
  reschedule: 'Сана ўзгартирилди',
  visit_started: 'Қайта кўрик бошланди',
  completed: 'Қайта кўрик якунланди',
  cancelled: 'Назорат бекор қилинди',
};

export type MonitoringCounts = Record<'all' | 'overdue' | 'today' | 'approaching' | 'high' | 'active' | 'calls', number>;

/** Қўнғироқ вақти келган ва ўша кундан бери ҳали боғланилмаган. */
export function callDue(m: Pick<MonitoringItem, 'callDate' | 'contactedAt' | 'status'>, today: string = tashkentDate()): boolean {
  if (!m.callDate || m.callDate > today || m.status === 'completed' || m.status === 'cancelled') return false;
  return !m.contactedAt || tashkentDate(m.contactedAt) < m.callDate;
}

export type MonitoringNotification = {
  id: string;
  monitoringId: string;
  kind: 'reminder' | 'overdue';
  scheduledAt: string;
  readAt: string | null;
  patientId: string;
  patientName: string;
  phone: string;
  reason: string;
  diagnosis: string;
  branchId: string;
  responsibleDoctorName: string;
  followUpAt: string;
  status: MonitoringStatus;
  riskLevel: RiskLevel;
  text: string;
};

/** Эслатма матни (спецификациядаги намуна бўйича). */
export function notificationText(n: {
  kind: 'reminder' | 'overdue'; patientName: string; reason: string; responsibleDoctorName: string; phone: string; followUpAt: string; branchId?: string;
}): string {
  const when = daysLeftText(n.followUpAt);
  const head = n.kind === 'overdue' ?
    `${n.patientName} белгиланган санада (${dateUz(n.followUpAt)}) қайта кўрикка келмади.`
  : when.days <= 0 ? `Бугун ${n.patientName} қайта кўрикка келиши керак.`
  : when.days === 1 ? `Эртага ${n.patientName} қайта кўрикка келиши керак.`
  : `${dateUz(n.followUpAt)} да (${when.text}) ${n.patientName} қайта кўрикка келиши керак.`;
  return [
    n.branchId && BRANCH_CAPS[n.branchId] ? `${BRANCH_CAPS[n.branchId]}: ${head}` : head,
    n.reason && `Сабаб: ${n.reason}.`,
    n.responsibleDoctorName && `Масъул шифокор: ${n.responsibleDoctorName}.`,
    n.phone && `Телефон: ${n.phone}.`,
  ].filter(Boolean).join('\n');
}
