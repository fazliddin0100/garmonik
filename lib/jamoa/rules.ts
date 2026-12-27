/**
 * Gormonik Жамоа — бизнес қоидалар (ТЗ, 5-бўлим). ТОЗА функциялар: база ва Telegram'га мурожаат қилмайди.
 * Экран, бот ва worker фақат шу файлни чақиради. Қоидани бошқа жойда қайта ёзманг.
 * Тест: scripts/jamoa/rules-test.ts  (npm run jamoa:test)
 */

export type TaskStatus = 'PENDING' | 'DONE' | 'PARTIAL' | 'NOT_DONE';
export type LiveStatus = 'ahead' | 'now' | 'late' | 'done' | 'partial' | 'not_done';
export type DayColor = 'green' | 'yellow' | 'red' | 'wait' | 'off';
export type BranchLevel = 'g' | 'y' | 'r';

export interface TaskLite {
  id: string;
  employeeId: string;
  planItemId: string | null;
  kind: 'PLAN' | 'ADHOC';
  date: string;
  dueDate: string;
  dueTime: string;
  title: string;
  critical: boolean;
  status: TaskStatus;
  value?: string | null;
  comment?: string | null;
}

export interface ReportLite {
  submittedAtHM: string;
}

export interface PlanLite {
  freq: 'DAILY' | 'WEEKLY' | 'MONTHLY';
  weekday: number | null;
  monthday: number | null;
}

export const SETTINGS_DEFAULT = {
  workdays: [0, 1, 2, 3, 4, 5],
  reportDeadline: '19:00',
  leaderReportDeadline: '18:30',
  lateAfterMin: 60,
  quietFrom: '21:00',
  quietTo: '07:00',
  slaSeriousHours: 2,
  slaNormalHours: 24,
  focusSchedule: { 0: 'BUX', 1: 'BUX', 2: 'BUX', 3: 'TAS', 4: 'TAS', 5: 'TAS' } as Record<number, string>,
};
export type Settings = typeof SETTINGS_DEFAULT;

const TZ = 'Asia/Tashkent';

/** Ҳозирги Тошкент куни ва вақти */
export function tashkentNow(now: Date = new Date()): { date: string; hm: string } {
  const f = new Intl.DateTimeFormat('en-CA', {
    timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false,
  });
  const p = Object.fromEntries(f.formatToParts(now).map((x) => [x.type, x.value]));
  const hour = p.hour === '24' ? '00' : p.hour;
  return { date: `${p.year}-${p.month}-${p.day}`, hm: `${hour}:${p.minute}` };
}

/** Тошкент вақтидаги кун+соатни UTC Date га айлантиради */
export function tashkentToDate(date: string, hm: string): Date {
  const guess = new Date(`${date}T${hm}:00Z`);
  const local = tashkentNow(guess);
  const diff = new Date(`${local.date}T${local.hm}:00Z`).getTime() - guess.getTime();
  return new Date(guess.getTime() - diff);
}

export const minutes = (hm: string): number => Number(hm.slice(0, 2)) * 60 + Number(hm.slice(3, 5));
export const isHM = (s: string): boolean => /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
export const isIsoDate = (s: string): boolean => /^\d{4}-\d{2}-\d{2}$/.test(s);

export function addDays(date: string, n: number): string {
  const d = new Date(date + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** 0 = душанба ... 6 = якшанба */
export const weekday = (date: string): number => (new Date(date + 'T12:00:00Z').getUTCDay() + 6) % 7;
export const mondayOf = (date: string): string => addDays(date, -weekday(date));
export const isWorkday = (date: string, s: Settings = SETTINGS_DEFAULT): boolean => s.workdays.includes(weekday(date));

const lastDayOfMonth = (y: number, m: number): number => new Date(Date.UTC(y, m, 0)).getUTCDate();

export function planApplies(p: PlanLite, date: string, s: Settings = SETTINGS_DEFAULT): boolean {
  if (!isWorkday(date, s)) return false;
  if (p.freq === 'DAILY') return true;
  if (p.freq === 'WEEKLY') return p.weekday === weekday(date);
  const y = Number(date.slice(0, 4));
  const m = Number(date.slice(5, 7));
  const md = Math.min(p.monthday ?? 1, lastDayOfMonth(y, m));
  let target = `${date.slice(0, 7)}-${String(md).padStart(2, '0')}`;
  for (let i = 0; i < 7 && !isWorkday(target, s); i++) target = addDays(target, 1);
  return target === date;
}

// ---------- 5.1 Вазифанинг ҳозирги ҳолати ----------
export function liveStatus(t: TaskLite, today: string, nowHM: string, s: Settings = SETTINGS_DEFAULT): LiveStatus {
  if (t.status === 'DONE') return 'done';
  if (t.status === 'PARTIAL') return 'partial';
  if (t.status === 'NOT_DONE') return 'not_done';
  if (t.dueDate > today) return 'ahead';
  if (t.dueDate < today) return 'late';
  const diff = minutes(nowHM) - minutes(t.dueTime);
  if (diff < 0) return 'ahead';
  return diff >= s.lateAfterMin ? 'late' : 'now';
}

const SCORE: Record<LiveStatus, number> = { done: 1, partial: 0.5, not_done: 0, late: 0, now: 0, ahead: 0 };

// ---------- 5.2 Кун ранги ----------
export interface DayEval {
  color: DayColor;
  pct: number | null;
  submitted: boolean;
  late: boolean;
  critFail: boolean;
  counted: number;
}

export function evaluateDay(
  tasks: TaskLite[], report: ReportLite | null, date: string, today: string, nowHM: string,
  isLeader = false, s: Settings = SETTINGS_DEFAULT,
): DayEval {
  if (!tasks.length && !report) return { color: 'off', pct: null, submitted: false, late: false, critFail: false, counted: 0 };
  const deadline = isLeader ? s.leaderReportDeadline : s.reportDeadline;
  const isToday = date === today;
  const st = tasks.map((t) => (isToday ? liveStatus(t, today, nowHM, s) : liveStatus(t, today, '23:59', s)));
  const countedIdx = st.map((x, i) => (x === 'ahead' || (isToday && x === 'now') ? -1 : i)).filter((i) => i >= 0);
  const pct = countedIdx.length ? countedIdx.reduce((a, i) => a + SCORE[st[i]], 0) / countedIdx.length : isToday ? null : 1;
  const critFail = countedIdx.some((i) => tasks[i].critical && (st[i] === 'not_done' || st[i] === 'late'));
  const submitted = !!report;
  const late = !!report && minutes(report.submittedAtHM) > minutes(deadline);
  const beforeDeadline = isToday && minutes(nowHM) < minutes(deadline);

  let color: DayColor;
  if (pct === null) color = 'wait';
  else if (!submitted && !beforeDeadline) color = 'red';
  else if (pct < 0.7 || critFail) color = 'red';
  else if (pct < 0.9 || late) color = 'yellow';
  else color = 'green';
  return { color, pct, submitted, late, critFail, counted: countedIdx.length };
}

// ---------- 5.7 Ҳафта ----------
export interface WeekEval {
  avg: number | null; green: number; yellow: number; red: number; missing: number; late: number;
  control: boolean;
  bonus: boolean;
}
export function evaluateWeek(days: DayEval[]): WeekEval {
  const c = days.filter((d) => d.color !== 'off' && d.color !== 'wait' && d.pct !== null);
  const n = (k: DayColor) => c.filter((d) => d.color === k).length;
  const avg = c.length ? c.reduce((a, d) => a + (d.pct ?? 0), 0) / c.length : null;
  const missing = c.filter((d) => !d.submitted).length;
  const late = c.filter((d) => d.late).length;
  return {
    avg, green: n('green'), yellow: n('yellow'), red: n('red'), missing, late,
    control: n('red') >= 2,
    bonus: avg !== null && avg >= 0.95 && n('red') === 0 && missing === 0 && late <= 1,
  };
}

/** Ходим ҳақида хулоса чиқаришга маълумот етарлими. answered — камида битта вазифа белгиланган ёки ҳисобот берилган. */
export interface TrackRecord { avg: number | null; days: number; level: 'none' | 'normal' | 'reliable' }
export const RELIABLE_MIN_DAYS = 5;
export function trackRecord(days: DayEval[], answered: boolean): TrackRecord {
  const c = days.filter((d) => d.pct !== null && d.color !== 'off' && d.color !== 'wait');
  if (!answered || !c.length) return { avg: null, days: 0, level: 'none' };
  const avg = c.reduce((a, d) => a + (d.pct ?? 0), 0) / c.length;
  return { avg, days: c.length, level: avg >= 0.9 && c.length >= RELIABLE_MIN_DAYS ? 'reliable' : 'normal' };
}

export type Recommendation = 'NONE' | 'BONUS' | 'TALK' | 'PLAN' | 'REPLACE';
/** Раҳбарлар зинапояси. weeks — эскидан янгига (охиргиси жорий ҳафта). */
export function leaderLadder(
  weeks: { eval: WeekEval; issueClosedOnTime?: number | null }[], planFailed = false,
): Recommendation {
  if (planFailed) return 'REPLACE';
  const flag = (w: (typeof weeks)[number]) => {
    const yellowByIssues = w.issueClosedOnTime != null && w.issueClosedOnTime < 0.7;
    if (w.eval.control) return 'red';
    if (w.eval.yellow > 0 || yellowByIssues || (w.eval.avg ?? 1) < 0.9) return 'yellow';
    return 'green';
  };
  const last = weeks.slice(-3).map(flag);
  if (last.length === 3 && last.every((f) => f === 'red')) return 'PLAN';
  const last2 = weeks.slice(-2).map(flag);
  if (last2.length === 2 && last2.every((f) => f !== 'green')) return 'TALK';
  const cur = weeks.at(-1);
  if (cur && cur.eval.bonus) return 'BONUS';
  return 'NONE';
}

// ---------- 5.3 Масала оғирлиги ----------
const EXTERNAL = /свет|электр|уста|жиҳоз|носоз|бузил|реактив|интернет|дори туга|кислород|генератор|сув йўқ/i;
export const isExternalCause = (comment?: string | null): boolean => !!comment && EXTERNAL.test(comment);

export function severity(t: TaskLite, live: LiveStatus, recentFails: number): number {
  if (t.kind === 'ADHOC' && live === 'late') return 2 + (t.critical ? 1 : 0);
  let s = 0;
  if (t.critical) s += 2;
  if (live === 'not_done' || live === 'late') s += 1;
  if (recentFails >= 2) s += 1;
  return s;
}
export const SERIOUS = 3;
export const isProblem = (live: LiveStatus): boolean => live === 'not_done' || live === 'partial' || live === 'late';

// ---------- 5.4 Филиал баҳоси ----------
export function branchVerdict(open: { severity: number }[], handledCount: number): { level: BranchLevel; word: string } {
  if (!open.length) return handledCount ? { level: 'y', word: 'Назоратда' } : { level: 'g', word: 'Ҳаммаси жойида' };
  if (open.some((p) => p.severity >= SERIOUS) || open.length >= 5) return { level: 'r', word: 'Аралашинг' };
  return { level: 'y', word: `${open.length} та масала` };
}

// ---------- 5.5 Эскалация ----------
export function issueOwner(
  emp: { id: string; managerId: string | null; isLeader: boolean },
  director: { id: string }, financeId: string | null, comment?: string | null,
): string {
  if (financeId && isExternalCause(comment)) return financeId;
  if (emp.isLeader) return emp.id;
  return emp.managerId ?? director.id;
}
export const slaHours = (sev: number, s: Settings = SETTINGS_DEFAULT): number => (sev >= SERIOUS ? s.slaSeriousHours : s.slaNormalHours);

export function goesToDirector(opts: {
  severity: number; escalated: boolean; snoozedUntilPassed: boolean; branchId: string | null; focusBranch: string;
}): boolean {
  if (!opts.snoozedUntilPassed) return false;
  const inFocus = opts.branchId === null || opts.branchId === opts.focusBranch;
  if (inFocus) return opts.escalated || opts.severity >= SERIOUS;
  return opts.severity >= SERIOUS && opts.escalated;
}

// ---------- 5.6 Фокус ва 5.9 тинч соатлар ----------
export const focusBranch = (date: string, s: Settings = SETTINGS_DEFAULT): string => s.focusSchedule[weekday(date)] ?? 'TAS';

export function inQuietHours(nowHM: string, s: Settings = SETTINGS_DEFAULT): boolean {
  const n = minutes(nowHM);
  const a = minutes(s.quietFrom);
  const b = minutes(s.quietTo);
  return a > b ? n >= a || n < b : n >= a && n < b;
}
export const canNotifyNow = (nowHM: string, sev = 0, s: Settings = SETTINGS_DEFAULT): boolean => sev >= 4 || !inQuietHours(nowHM, s);

// ---------- Fallback матнлар (AI ишламаса) ----------
export const shortTitle = (s: string) => s.toLowerCase().replace(/ ?—.*$/, '');
export function phrase(name: string, t: TaskLite, live: LiveStatus, recentFails: number): string {
  const tt = shortTitle(t.title);
  let s: string;
  if (t.kind === 'ADHOC' && live === 'late') s = `${name}: «${t.title}» муддати ${t.dueDate.slice(8)}.${t.dueDate.slice(5, 7)} да ўтган`;
  else if (live === 'late') s = `${name}: «${tt}» ${t.dueTime} да бўлиши керак эди — ҳали жавоб йўқ`;
  else if (live === 'not_done') s = `${name}: «${tt}» бажарилмади${t.comment ? ` — «${t.comment}»` : ''}`;
  else s = `${name}: «${tt}» қисман${t.value ? ` (${t.value})` : ''}${t.comment ? ` — «${t.comment}»` : ''}`;
  if (recentFails >= 2) s += `. Бу ҳафта ${recentFails + 1}-марта`;
  return s + '.';
}
export function advice(name: string, managerName: string | null, managerIsDirector: boolean, t: TaskLite, recentFails: number): string {
  if (isExternalCause(t.comment)) return `${name}нинг айби эмас — сабаб ташқи. Самандарга ҳал қилишни топширинг.`;
  if (recentFails >= 2) return `${name} билан 5 дақиқа гаплашинг: бир хил иш такрор кечикяпти, сабабини аниқлаш керак.`;
  if (managerName && !managerIsDirector) return `${managerName}га назорат қилишни топширинг.`;
  return `${name}га эслатма юбораман.`;
}

export type DecisionAction = 'DELEGATE_MANAGER' | 'DELEGATE_FINANCE' | 'REMIND' | 'CALL_TALK' | 'SELF';
export function fallbackAction(
  t: TaskLite, recentFails: number, manager: { name: string; isDirector: boolean } | null, financeName: string | null,
): { action: DecisionAction; label: string } {
  if (financeName && isExternalCause(t.comment)) return { action: 'DELEGATE_FINANCE', label: `${financeName}га топшир` };
  if (recentFails >= 2) return { action: 'CALL_TALK', label: 'Суҳбатга чақир' };
  if (manager && !manager.isDirector) return { action: 'DELEGATE_MANAGER', label: `${manager.name}га топшир` };
  return { action: 'REMIND', label: 'Эслатма юбор' };
}

export function colorOfPct(pct: number | null): BranchLevel | null {
  if (pct === null) return null;
  return pct >= 0.9 ? 'g' : pct >= 0.7 ? 'y' : 'r';
}

/** Ваъда матни: «эртага 10:00 да», «16:00 гача» — муддатни ажратади (AI бўлмаганда) */
export function promiseFromText(text: string, today: string): { dueDate: string; dueTime: string | null } | null {
  const t = text.toLowerCase();
  const time = /(\d{1,2})[:.](\d{2})/.exec(t);
  const hm = time ? `${time[1].padStart(2, '0')}:${time[2]}` : null;
  if (/эртага|ertaga/.test(t)) return { dueDate: addDays(today, 1), dueTime: hm };
  if (/индинга|indinga/.test(t)) return { dueDate: addDays(today, 2), dueTime: hm };
  if (hm && /гача|да\b|da\b|gacha/.test(t)) return { dueDate: today, dueTime: hm };
  return null;
}

/** «Исм Фамилия» эмас, «Фамилия Исм» ёзилган — исмни оламиз */
export const firstName = (full: string): string => full.trim().split(/\s+/)[1] ?? full;
/** Хабар сарлавҳаси учун: «Фамилия Исм Отаси исми» → «Исм Отаси исми» (масалан, Бобир Умарович) */
export const senderName = (full: string): string => full.trim().split(/\s+/).slice(1, 3).join(' ') || full;
export const initials = (full: string): string =>
  full.trim().split(/\s+/).slice(0, 2).map((w) => w[0] ?? '').join('').toUpperCase() || '?';

const MONTHS = ['январь', 'февраль', 'март', 'апрель', 'май', 'июнь', 'июль', 'август', 'сентябрь', 'октябрь', 'ноябрь', 'декабрь'];
const WD = ['душанба', 'сешанба', 'чоршанба', 'пайшанба', 'жума', 'шанба', 'якшанба'];
export const WEEKDAY_NAMES = WD;
export const humanDate = (d: string): string => {
  const x = new Date(d + 'T12:00:00Z');
  return `${x.getUTCDate()} ${MONTHS[x.getUTCMonth()]}, ${WD[(x.getUTCDay() + 6) % 7]}`;
};
export const shortDate = (d: string): string => `${d.slice(8)}.${d.slice(5, 7)}`;
