import 'server-only';
import { randomBytes } from 'node:crypto';
import { query, queryOne } from '@/lib/db/query';
import { onJamoaDb } from '@/lib/jamoa/schema';
import {
  SETTINGS_DEFAULT, addDays, isWorkday, planApplies, type Settings, type TaskLite, type TaskStatus,
} from '@/lib/jamoa/rules';
import type {
  Branch, DailyReport, Employee, Issue, Kpi, PlanItem, Question, RecurringQuestion, Task,
} from '@/lib/jamoa/types';

export { onJamoaDb };

/* ---------------- қаторларни турга айлантириш ---------------- */
type EmpRow = {
  id: string; key: string | null; full_name: string; role: string; branch_id: string | null; manager_id: string | null;
  is_director: boolean; is_leader: boolean; scope: Employee['scope']; personal_line: boolean; command_cats: string[];
  telegram_id: string | null; invite_code: string | null; active: boolean; sort: number;
};
export const toEmployee = (r: EmpRow): Employee => ({
  id: r.id, key: r.key, fullName: r.full_name, role: r.role, branchId: r.branch_id, managerId: r.manager_id,
  isDirector: r.is_director, isLeader: r.is_leader, scope: r.scope, personalLine: r.personal_line,
  commandCats: r.command_cats ?? [], telegramLinked: r.telegram_id != null, inviteCode: r.invite_code,
  active: r.active, sort: r.sort,
});

type TaskRow = {
  id: string; employee_id: string; kind: 'PLAN' | 'ADHOC'; plan_item_id: string | null; date: string; due_date: string;
  due_time: string; title: string; metric_label: string | null; critical: boolean; line: 'WORK' | 'PERSONAL';
  status: TaskStatus; value: string | null; comment: string | null; asked_at: Date | null; reminded_at: Date | null;
};
export type TaskRecord = Omit<Task, 'live'> & { askedAt: string | null; remindedAt: string | null };
export const toTask = (r: TaskRow): TaskRecord => ({
  id: r.id, employeeId: r.employee_id, kind: r.kind, planItemId: r.plan_item_id, date: r.date, dueDate: r.due_date,
  dueTime: r.due_time, title: r.title, metricLabel: r.metric_label, critical: r.critical, line: r.line, status: r.status,
  value: r.value, comment: r.comment, askedAt: r.asked_at ? r.asked_at.toISOString() : null,
  remindedAt: r.reminded_at ? r.reminded_at.toISOString() : null,
});
export const toLite = (t: Omit<Task, 'live'>): TaskLite => ({
  id: t.id, employeeId: t.employeeId, planItemId: t.planItemId, kind: t.kind, date: t.date, dueDate: t.dueDate,
  dueTime: t.dueTime, title: t.title, critical: t.critical, status: t.status, value: t.value, comment: t.comment,
});

type PlanRow = {
  id: string; employee_id: string; title: string; time: string; freq: PlanItem['freq']; weekday: number | null;
  monthday: number | null; metric_label: string | null; critical: boolean; active: boolean; sort: number;
};
const toPlan = (r: PlanRow): PlanItem => ({
  id: r.id, employeeId: r.employee_id, title: r.title, time: r.time, freq: r.freq, weekday: r.weekday,
  monthday: r.monthday, metricLabel: r.metric_label, critical: r.critical, active: r.active, sort: r.sort,
});

type ReportRow = {
  employee_id: string; date: string; submitted_at: Date | null; numbers: Record<string, string>; win: string | null;
  problem: string | null; note: string | null; morning_top3: string[];
};
const toReport = (r: ReportRow): DailyReport => ({
  employeeId: r.employee_id, date: r.date, submittedAt: r.submitted_at ? r.submitted_at.toISOString() : null,
  numbers: r.numbers ?? {}, win: r.win, problem: r.problem, note: r.note, morningTop3: r.morning_top3 ?? [],
});

type QRow = {
  id: string; to_id: string; from_id: string | null; kind: 'QUESTION' | 'TASK'; text: string; answer: string | null;
  answered_at: Date | null; created_at: Date; task_id: string | null; due_date?: string | null; due_time?: string | null;
};
const toQuestion = (r: QRow): Question => ({
  id: r.id, toId: r.to_id, fromId: r.from_id, kind: r.kind, text: r.text, answer: r.answer,
  answeredAt: r.answered_at ? r.answered_at.toISOString() : null, createdAt: r.created_at.toISOString(),
  taskId: r.task_id, dueDate: r.due_date ?? null, dueTime: r.due_time ?? null,
});

type IssueRow = {
  id: string; branch_id: string | null; raised_by_id: string | null; owner_id: string | null; task_id: string | null;
  title: string; severity: number; source: string; due_at: Date; status: Issue['status']; snoozed_until: Date | null;
  director_action: string | null; created_at: Date; escalated_at: Date | null;
};
export type IssueRecord = Issue & { escalatedAt: string | null };
const toIssue = (r: IssueRow): IssueRecord => ({
  id: r.id, branchId: r.branch_id, raisedById: r.raised_by_id, ownerId: r.owner_id, taskId: r.task_id, title: r.title,
  severity: r.severity, source: r.source, dueAt: r.due_at.toISOString(), status: r.status,
  snoozedUntil: r.snoozed_until ? r.snoozed_until.toISOString() : null, directorAction: r.director_action,
  createdAt: r.created_at.toISOString(), escalatedAt: r.escalated_at ? r.escalated_at.toISOString() : null,
});

type KpiRow = {
  id: string; employee_id: string; name: string; unit: string; target: string | null; higher_is_better: boolean;
  period: Kpi['period']; sort: number; last_date?: string | null; last_value?: string | null; last_raw?: string | null;
};
const toKpi = (r: KpiRow): Kpi => ({
  id: r.id, employeeId: r.employee_id, name: r.name, unit: r.unit, target: r.target == null ? null : Number(r.target),
  higherIsBetter: r.higher_is_better, period: r.period, sort: r.sort,
  last: r.last_date ? { date: r.last_date, value: r.last_value == null ? null : Number(r.last_value), raw: r.last_raw ?? null } : null,
});

/* ---------------- созламалар ---------------- */
export async function getSettings(): Promise<Settings> {
  const row = await queryOne<{ value: Partial<Settings> }>(`select value from public.jamoa_settings where key = 'settings'`);
  const v = row?.value ?? {};
  return {
    ...SETTINGS_DEFAULT,
    ...v,
    focusSchedule: { ...SETTINGS_DEFAULT.focusSchedule, ...(v.focusSchedule ?? {}) },
    workdays: Array.isArray(v.workdays) && v.workdays.length ? v.workdays : SETTINGS_DEFAULT.workdays,
  };
}
export async function saveSettings(patch: Partial<Settings>): Promise<Settings> {
  const cur = await getSettings();
  const next = { ...cur, ...patch, focusSchedule: { ...cur.focusSchedule, ...(patch.focusSchedule ?? {}) } };
  await setSetting('settings', next);
  return next;
}
export async function getSetting<T>(key: string): Promise<T | null> {
  const row = await queryOne<{ value: T }>(`select value from public.jamoa_settings where key = $1`, [key]);
  return row?.value ?? null;
}
export async function setSetting(key: string, value: unknown): Promise<void> {
  await query(
    `insert into public.jamoa_settings (key, value, updated_at) values ($1, $2::jsonb, now())
     on conflict (key) do update set value = excluded.value, updated_at = now()`,
    [key, JSON.stringify(value)],
  );
}

/* ---------------- филиаллар ---------------- */
export async function listBranches(): Promise<Branch[]> {
  const r = await query<{ id: string; name: string; beds: number; deputy_id: string | null }>(
    `select id, name, beds, deputy_id from public.jamoa_branches order by sort, id`,
  );
  return r.rows.map((b) => ({ id: b.id, name: b.name, beds: b.beds, deputyId: b.deputy_id }));
}
export async function upsertBranch(b: { id: string; name: string; beds: number; deputyId: string | null; sort?: number }): Promise<void> {
  await query(
    `insert into public.jamoa_branches (id, name, beds, deputy_id, sort) values ($1,$2,$3,$4,$5)
     on conflict (id) do update set name = excluded.name, beds = excluded.beds, deputy_id = excluded.deputy_id, sort = excluded.sort`,
    [b.id, b.name, b.beds, b.deputyId, b.sort ?? 0],
  );
}

/* ---------------- ходимлар ---------------- */
const EMP_COLS = `id, key, full_name, role, branch_id, manager_id, is_director, is_leader, scope, personal_line,
  command_cats, telegram_id::text as telegram_id, invite_code, active, sort`;

export async function listEmployees(opts: { includeInactive?: boolean } = {}): Promise<Employee[]> {
  const r = await query<EmpRow>(
    `select ${EMP_COLS} from public.jamoa_employees ${opts.includeInactive ? '' : 'where active'} order by sort, full_name`,
  );
  return r.rows.map(toEmployee);
}
export async function getEmployee(id: string): Promise<Employee | null> {
  const r = await queryOne<EmpRow>(`select ${EMP_COLS} from public.jamoa_employees where id = $1`, [id]);
  return r ? toEmployee(r) : null;
}
export async function getEmployeeByKey(key: string): Promise<Employee | null> {
  const r = await queryOne<EmpRow>(`select ${EMP_COLS} from public.jamoa_employees where key = $1`, [key]);
  return r ? toEmployee(r) : null;
}
export async function findEmployeeByTelegram(tgId: number): Promise<Employee | null> {
  const r = await queryOne<EmpRow>(`select ${EMP_COLS} from public.jamoa_employees where telegram_id = $1 and active`, [String(tgId)]);
  return r ? toEmployee(r) : null;
}
export async function employeeChatId(id: string): Promise<number | null> {
  const r = await queryOne<{ telegram_id: string | null }>(`select telegram_id::text as telegram_id from public.jamoa_employees where id = $1`, [id]);
  return r?.telegram_id ? Number(r.telegram_id) : null;
}
export async function director(): Promise<Employee | null> {
  const r = await queryOne<EmpRow>(`select ${EMP_COLS} from public.jamoa_employees where is_director and active order by sort limit 1`);
  return r ? toEmployee(r) : null;
}
/** Молия/таъминот масалалари эгаси — commandCats да «moliya» бор раҳбар */
export async function financeEmployee(): Promise<Employee | null> {
  const r = await queryOne<EmpRow>(
    `select ${EMP_COLS} from public.jamoa_employees where active and not is_director and 'moliya' = any(command_cats) order by is_leader desc, sort limit 1`,
  );
  return r ? toEmployee(r) : null;
}

export type EmployeeInput = {
  fullName: string; role?: string; branchId?: string | null; managerId?: string | null; isLeader?: boolean;
  scope?: Employee['scope']; personalLine?: boolean; commandCats?: string[]; sort?: number; active?: boolean; key?: string | null;
  isDirector?: boolean;
};
export async function createEmployee(e: EmployeeInput): Promise<Employee> {
  const r = await queryOne<EmpRow>(
    `insert into public.jamoa_employees (key, full_name, role, branch_id, manager_id, is_director, is_leader, scope, personal_line, command_cats, sort, active)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) returning ${EMP_COLS}`,
    [e.key ?? null, e.fullName, e.role ?? '', e.branchId ?? null, e.managerId ?? null, e.isDirector ?? false, e.isLeader ?? false,
      e.scope ?? 'SELF', e.personalLine ?? false, e.commandCats ?? [], e.sort ?? 0, e.active ?? true],
  );
  return toEmployee(r!);
}
export async function updateEmployee(id: string, e: Partial<EmployeeInput>): Promise<Employee | null> {
  const sets: string[] = [];
  const vals: unknown[] = [];
  const put = (col: string, v: unknown) => { vals.push(v); sets.push(`${col} = $${vals.length}`); };
  if (e.fullName !== undefined) put('full_name', e.fullName);
  if (e.role !== undefined) put('role', e.role);
  if (e.branchId !== undefined) put('branch_id', e.branchId);
  if (e.managerId !== undefined) put('manager_id', e.managerId);
  if (e.isLeader !== undefined) put('is_leader', e.isLeader);
  if (e.scope !== undefined) put('scope', e.scope);
  if (e.personalLine !== undefined) put('personal_line', e.personalLine);
  if (e.commandCats !== undefined) put('command_cats', e.commandCats);
  if (e.sort !== undefined) put('sort', e.sort);
  if (e.active !== undefined) put('active', e.active);
  if (!sets.length) return getEmployee(id);
  vals.push(id);
  const r = await queryOne<EmpRow>(
    `update public.jamoa_employees set ${sets.join(', ')}, updated_at = now() where id = $${vals.length} returning ${EMP_COLS}`, vals,
  );
  return r ? toEmployee(r) : null;
}
export async function newInviteCode(id: string): Promise<string> {
  const code = randomBytes(4).toString('hex').toUpperCase().slice(0, 8);
  await query(`update public.jamoa_employees set invite_code = $2, updated_at = now() where id = $1`, [id, code]);
  return code;
}
/** /start KOD — ходимни Telegram чатига боғлайди */
export async function linkTelegram(code: string, tgId: number): Promise<Employee | null> {
  const emp = await queryOne<EmpRow>(`select ${EMP_COLS} from public.jamoa_employees where invite_code = $1 and active`, [code.toUpperCase()]);
  if (!emp) return null;
  await query(`update public.jamoa_employees set telegram_id = null where telegram_id = $1`, [String(tgId)]);
  await query(`update public.jamoa_employees set telegram_id = $2, invite_code = null, updated_at = now() where id = $1`, [emp.id, String(tgId)]);
  return toEmployee({ ...emp, telegram_id: String(tgId), invite_code: null });
}
export async function unlinkTelegram(id: string): Promise<void> {
  await query(`update public.jamoa_employees set telegram_id = null, updated_at = now() where id = $1`, [id]);
}
export async function hasInviteCode(code: string): Promise<boolean> {
  const r = await queryOne<{ id: string }>(`select id from public.jamoa_employees where invite_code = $1 and active`, [code.toUpperCase()]);
  return !!r;
}

/* ---------------- доимий режа ---------------- */
const PLAN_COLS = `id, employee_id, title, time, freq, weekday, monthday, metric_label, critical, active, sort`;
export async function listPlanItems(employeeId: string): Promise<PlanItem[]> {
  const r = await query<PlanRow>(`select ${PLAN_COLS} from public.jamoa_plan_items where employee_id = $1 and active order by time, sort`, [employeeId]);
  return r.rows.map(toPlan);
}
export async function listAllPlanItems(): Promise<PlanItem[]> {
  const r = await query<PlanRow>(
    `select p.id, p.employee_id, p.title, p.time, p.freq, p.weekday, p.monthday, p.metric_label, p.critical, p.active, p.sort
     from public.jamoa_plan_items p join public.jamoa_employees e on e.id = p.employee_id
     where p.active and e.active and not e.is_director order by p.time, p.sort`,
  );
  return r.rows.map(toPlan);
}
export async function createPlanItem(p: Omit<PlanItem, 'id' | 'active'> & { active?: boolean }): Promise<PlanItem> {
  const r = await queryOne<PlanRow>(
    `insert into public.jamoa_plan_items (employee_id, title, time, freq, weekday, monthday, metric_label, critical, sort, active)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) returning ${PLAN_COLS}`,
    [p.employeeId, p.title, p.time, p.freq, p.weekday, p.monthday, p.metricLabel, p.critical, p.sort, p.active ?? true],
  );
  return toPlan(r!);
}
export async function getPlanItem(id: string): Promise<PlanItem | null> {
  const r = await queryOne<PlanRow>(`select ${PLAN_COLS} from public.jamoa_plan_items where id = $1`, [id]);
  return r ? toPlan(r) : null;
}
export async function updatePlanItem(id: string, p: Partial<Omit<PlanItem, 'id' | 'employeeId'>>): Promise<PlanItem | null> {
  const sets: string[] = [];
  const vals: unknown[] = [];
  const put = (col: string, v: unknown) => { vals.push(v); sets.push(`${col} = $${vals.length}`); };
  if (p.title !== undefined) put('title', p.title);
  if (p.time !== undefined) put('time', p.time);
  if (p.freq !== undefined) put('freq', p.freq);
  if (p.weekday !== undefined) put('weekday', p.weekday);
  if (p.monthday !== undefined) put('monthday', p.monthday);
  if (p.metricLabel !== undefined) put('metric_label', p.metricLabel);
  if (p.critical !== undefined) put('critical', p.critical);
  if (p.active !== undefined) put('active', p.active);
  if (p.sort !== undefined) put('sort', p.sort);
  if (!sets.length) return getPlanItem(id);
  vals.push(id);
  const r = await queryOne<PlanRow>(`update public.jamoa_plan_items set ${sets.join(', ')} where id = $${vals.length} returning ${PLAN_COLS}`, vals);
  return r ? toPlan(r) : null;
}

/* ---------------- вазифалар ---------------- */
const TASK_COLS = `id, employee_id, kind, plan_item_id, date, due_date, due_time, title, metric_label, critical, line, status, value, comment, asked_at, reminded_at`;
const T_COLS = TASK_COLS.split(', ').map((c) => `t.${c}`).join(', ');

/** Режадан бугунги вазифаларни яратади (такрор чақирилса зарарсиз) */
export async function generateDay(date: string, s?: Settings): Promise<number> {
  const settings = s ?? (await getSettings());
  if (!isWorkday(date, settings)) return 0;
  const plans = await listAllPlanItems();
  let created = 0;
  for (const p of plans) {
    if (!planApplies({ freq: p.freq, weekday: p.weekday, monthday: p.monthday }, date, settings)) continue;
    const r = await query(
      `insert into public.jamoa_tasks (employee_id, kind, plan_item_id, date, due_date, due_time, title, metric_label, critical)
       values ($1,'PLAN',$2,$3,$3,$4,$5,$6,$7) on conflict (plan_item_id, date) where plan_item_id is not null do nothing`,
      [p.employeeId, p.id, date, p.time, p.title, p.metricLabel, p.critical],
    );
    created += r.rowCount ?? 0;
  }
  return created;
}
/** Шу кун баҳоланадиган вазифалар (PLAN date=кун ёки ADHOC dueDate=кун) */
export async function dayTasks(employeeId: string, date: string): Promise<TaskRecord[]> {
  const r = await query<TaskRow>(
    `select ${TASK_COLS} from public.jamoa_tasks where employee_id = $1 and ((kind = 'PLAN' and date = $2) or (kind = 'ADHOC' and due_date = $2))
     order by due_time, created_at`, [employeeId, date],
  );
  return r.rows.map(toTask);
}
/** Барча ходимлар учун кунлар оралиғи — ходим → вазифалар */
export async function tasksRange(from: string, to: string): Promise<Map<string, TaskRecord[]>> {
  const r = await query<TaskRow>(
    `select ${TASK_COLS} from public.jamoa_tasks where (kind = 'PLAN' and date between $1 and $2) or (kind = 'ADHOC' and due_date between $1 and $2)
     order by due_time, created_at`, [from, to],
  );
  const m = new Map<string, TaskRecord[]>();
  for (const row of r.rows) {
    const t = toTask(row);
    const list = m.get(t.employeeId) ?? [];
    list.push(t);
    m.set(t.employeeId, list);
  }
  return m;
}
/** Эрталабки рўйхат: бугунги режа + очиқ топшириқлар */
export async function morningTasks(employeeId: string, date: string): Promise<TaskRecord[]> {
  const r = await query<TaskRow>(
    `select ${TASK_COLS} from public.jamoa_tasks where employee_id = $1 and ((kind = 'PLAN' and date = $2) or (kind = 'ADHOC' and date <= $2 and status in ('PENDING','PARTIAL')))
     order by due_date, due_time`, [employeeId, date],
  );
  return r.rows.map(toTask);
}
export async function openAdhoc(employeeId: string, today: string): Promise<TaskRecord[]> {
  const r = await query<TaskRow>(
    `select ${TASK_COLS} from public.jamoa_tasks where employee_id = $1 and kind = 'ADHOC' and status <> 'DONE' and due_date <> $2 order by due_date, due_time`,
    [employeeId, today],
  );
  return r.rows.map(toTask);
}
/** Муддати ўтган топшириқлар (ҳамма ходим) */
export async function overdueAdhoc(today: string): Promise<TaskRecord[]> {
  const r = await query<TaskRow>(
    `select ${TASK_COLS} from public.jamoa_tasks where kind = 'ADHOC' and status in ('PENDING','PARTIAL') and due_date < $1 order by due_date`, [today],
  );
  return r.rows.map(toTask);
}
export async function getTask(id: string): Promise<TaskRecord | null> {
  const r = await queryOne<TaskRow>(`select ${TASK_COLS} from public.jamoa_tasks where id = $1`, [id]);
  return r ? toTask(r) : null;
}
export async function setTaskStatus(id: string, status: TaskStatus, extra: { value?: string | null; comment?: string | null } = {}): Promise<TaskRecord | null> {
  const r = await queryOne<TaskRow>(
    `update public.jamoa_tasks set status = $2, done_at = case when $2 in ('DONE','PARTIAL','NOT_DONE') then now() else null end,
       value = coalesce($3, value), comment = coalesce($4, comment) where id = $1 returning ${TASK_COLS}`,
    [id, status, extra.value ?? null, extra.comment ?? null],
  );
  return r ? toTask(r) : null;
}
export async function setTaskField(id: string, field: 'value' | 'comment', text: string): Promise<void> {
  await query(`update public.jamoa_tasks set ${field} = $2 where id = $1`, [id, text]);
}
export async function markTaskAsked(id: string, field: 'asked_at' | 'reminded_at'): Promise<void> {
  await query(`update public.jamoa_tasks set ${field} = now() where id = $1`, [id]);
}
export async function createAdhocTask(t: {
  employeeId: string; title: string; date: string; dueDate: string; dueTime: string; critical?: boolean;
  line?: 'WORK' | 'PERSONAL'; assignedById?: string | null; metricLabel?: string | null;
}): Promise<TaskRecord> {
  const r = await queryOne<TaskRow>(
    `insert into public.jamoa_tasks (employee_id, kind, date, due_date, due_time, title, metric_label, critical, line, assigned_by_id)
     values ($1,'ADHOC',$2,$3,$4,$5,$6,$7,$8,$9) returning ${TASK_COLS}`,
    [t.employeeId, t.date, t.dueDate, t.dueTime, t.title, t.metricLabel ?? null, t.critical ?? false, t.line ?? 'WORK', t.assignedById ?? null],
  );
  return toTask(r!);
}
/** Вақти келган, ҳали сўралмаган ёки эслатилмаган вазифалар */
export async function dueTasks(date: string, hm: string): Promise<(TaskRecord & { chatId: number | null })[]> {
  const r = await query<TaskRow & { telegram_id: string | null }>(
    `select ${T_COLS}, e.telegram_id::text as telegram_id from public.jamoa_tasks t
     join public.jamoa_employees e on e.id = t.employee_id
     where t.due_date = $1 and t.status = 'PENDING' and t.due_time <= $2 and e.active and e.telegram_id is not null`,
    [date, hm],
  );
  return r.rows.map((row) => ({ ...toTask(row), chatId: row.telegram_id ? Number(row.telegram_id) : null }));
}
/** Шу режа вазифаси охирги 6 иш кунида неча марта чала қолган */
export async function recentFailsMap(before: string, s: Settings): Promise<Map<string, number>> {
  let from = before;
  for (let n = 0; n < 6; ) { from = addDays(from, -1); if (isWorkday(from, s)) n++; }
  const r = await query<{ employee_id: string; plan_item_id: string | null; title: string; n: string }>(
    `select employee_id, plan_item_id, title, count(*)::text as n from public.jamoa_tasks
     where date >= $1 and date < $2 and status <> 'DONE' group by employee_id, plan_item_id, title`, [from, before],
  );
  const m = new Map<string, number>();
  for (const row of r.rows) m.set(`${row.employee_id}|${row.plan_item_id ?? row.title}`, Number(row.n));
  return m;
}
export const failKey = (t: { employeeId: string; planItemId: string | null; title: string }) => `${t.employeeId}|${t.planItemId ?? t.title}`;

/* ---------------- кунлик ҳисоботлар ---------------- */
const REP_COLS = `employee_id, date, submitted_at, numbers, win, problem, note, morning_top3`;
export async function getReport(employeeId: string, date: string): Promise<DailyReport | null> {
  const r = await queryOne<ReportRow>(`select ${REP_COLS} from public.jamoa_daily_reports where employee_id = $1 and date = $2`, [employeeId, date]);
  return r ? toReport(r) : null;
}
export async function reportsRange(from: string, to: string): Promise<Map<string, DailyReport>> {
  const r = await query<ReportRow>(`select ${REP_COLS} from public.jamoa_daily_reports where date between $1 and $2`, [from, to]);
  const m = new Map<string, DailyReport>();
  for (const row of r.rows) m.set(`${row.employee_id}|${row.date}`, toReport(row));
  return m;
}
export async function upsertReport(employeeId: string, date: string, patch: {
  submittedAt?: Date | null; numbers?: Record<string, string>; win?: string | null; problem?: string | null; note?: string | null;
  morningTop3?: string[]; photoFileId?: string | null; aiParsed?: unknown;
}): Promise<DailyReport> {
  const r = await queryOne<ReportRow>(
    `insert into public.jamoa_daily_reports (employee_id, date, submitted_at, numbers, win, problem, note, morning_top3, photo_file_id, ai_parsed)
     values ($1,$2,$3,coalesce($4::jsonb,'{}'::jsonb),$5,$6,$7,coalesce($8::text[],'{}'),$9,$10::jsonb)
     on conflict (employee_id, date) do update set
       submitted_at = coalesce(excluded.submitted_at, public.jamoa_daily_reports.submitted_at),
       numbers = case when $4::jsonb is null then public.jamoa_daily_reports.numbers else excluded.numbers end,
       win = coalesce(excluded.win, public.jamoa_daily_reports.win),
       problem = coalesce(excluded.problem, public.jamoa_daily_reports.problem),
       note = coalesce(excluded.note, public.jamoa_daily_reports.note),
       morning_top3 = case when $8::text[] is null then public.jamoa_daily_reports.morning_top3 else excluded.morning_top3 end,
       photo_file_id = coalesce(excluded.photo_file_id, public.jamoa_daily_reports.photo_file_id),
       ai_parsed = coalesce(excluded.ai_parsed, public.jamoa_daily_reports.ai_parsed)
     returning ${REP_COLS}`,
    [employeeId, date, patch.submittedAt ?? null, patch.numbers ? JSON.stringify(patch.numbers) : null, patch.win ?? null,
      patch.problem ?? null, patch.note ?? null, patch.morningTop3 ?? null, patch.photoFileId ?? null,
      patch.aiParsed === undefined ? null : JSON.stringify(patch.aiParsed)],
  );
  return toReport(r!);
}
export async function reportsMissing(date: string): Promise<Employee[]> {
  const r = await query<EmpRow>(
    `select ${EMP_COLS} from public.jamoa_employees e where e.active and not e.is_director and e.telegram_id is not null
       and not exists (select 1 from public.jamoa_daily_reports d where d.employee_id = e.id and d.date = $1 and d.submitted_at is not null)`,
    [date],
  );
  return r.rows.map(toEmployee);
}

/* ---------------- савол-жавоб ---------------- */
const Q_COLS = `q.id, q.to_id, q.from_id, q.kind, q.text, q.answer, q.answered_at, q.created_at, q.task_id, t.due_date, t.due_time`;
const Q_FROM = `from public.jamoa_questions q left join public.jamoa_tasks t on t.id = q.task_id`;
export async function listQuestions(employeeId: string, limit = 50): Promise<Question[]> {
  const r = await query<QRow>(`select ${Q_COLS} ${Q_FROM} where q.to_id = $1 order by q.created_at desc limit $2`, [employeeId, limit]);
  return r.rows.map(toQuestion);
}
export async function getQuestion(id: string): Promise<Question | null> {
  const r = await queryOne<QRow>(`select ${Q_COLS} ${Q_FROM} where q.id = $1`, [id]);
  return r ? toQuestion(r) : null;
}
export async function createQuestion(q: {
  toId: string; fromId: string | null; kind: 'QUESTION' | 'TASK'; text: string; commandKey?: string | null; taskId?: string | null;
  recurringId?: string | null;
}): Promise<Question> {
  const r = await queryOne<{ id: string }>(
    `insert into public.jamoa_questions (to_id, from_id, kind, text, command_key, task_id, recurring_id) values ($1,$2,$3,$4,$5,$6,$7) returning id`,
    [q.toId, q.fromId, q.kind, q.text, q.commandKey ?? null, q.taskId ?? null, q.recurringId ?? null],
  );
  return (await getQuestion(r!.id))!;
}
export async function setQuestionMessageId(id: string, tgMessageId: number): Promise<void> {
  await query(`update public.jamoa_questions set tg_message_id = $2 where id = $1`, [id, tgMessageId]);
}
export async function answerQuestion(id: string, answer: string): Promise<Question | null> {
  await query(`update public.jamoa_questions set answer = $2, answered_at = now() where id = $1`, [id, answer]);
  return getQuestion(id);
}
export async function findQuestionByReply(toId: string, tgMessageId: number): Promise<Question | null> {
  const r = await queryOne<QRow>(`select ${Q_COLS} ${Q_FROM} where q.to_id = $1 and q.tg_message_id = $2 and q.answer is null`, [toId, tgMessageId]);
  return r ? toQuestion(r) : null;
}
export async function lastOpenQuestion(toId: string): Promise<Question | null> {
  const r = await queryOne<QRow>(`select ${Q_COLS} ${Q_FROM} where q.to_id = $1 and q.kind = 'QUESTION' and q.answer is null order by q.created_at desc limit 1`, [toId]);
  return r ? toQuestion(r) : null;
}
export async function unansweredQuestions(olderThanHours: number): Promise<(Question & { chatId: number | null; fromName: string | null })[]> {
  const r = await query<QRow & { telegram_id: string | null; from_name: string | null }>(
    `select ${Q_COLS}, e.telegram_id::text as telegram_id, f.full_name as from_name ${Q_FROM}
       join public.jamoa_employees e on e.id = q.to_id left join public.jamoa_employees f on f.id = q.from_id
     where q.kind = 'QUESTION' and q.answer is null and q.created_at < now() - ($1 || ' hours')::interval
       and q.created_at > now() - interval '2 days' and q.recurring_id is null`,
    [String(olderThanHours)],
  );
  return r.rows.map((row) => ({ ...toQuestion(row), chatId: row.telegram_id ? Number(row.telegram_id) : null, fromName: row.from_name }));
}

export async function listRecurring(employeeId: string): Promise<RecurringQuestion[]> {
  const r = await query<{ id: string; employee_id: string; text: string; time: string; active: boolean }>(
    `select id, employee_id, text, time, active from public.jamoa_recurring_questions where employee_id = $1 and active order by time`, [employeeId],
  );
  return r.rows.map((x) => ({ id: x.id, employeeId: x.employee_id, text: x.text, time: x.time, active: x.active }));
}
export async function createRecurring(employeeId: string, text: string, time: string): Promise<RecurringQuestion> {
  const r = await queryOne<{ id: string }>(
    `insert into public.jamoa_recurring_questions (employee_id, text, time) values ($1,$2,$3) returning id`, [employeeId, text, time],
  );
  return { id: r!.id, employeeId, text, time, active: true };
}
export async function setRecurringActive(id: string, active: boolean): Promise<void> {
  await query(`update public.jamoa_recurring_questions set active = $2 where id = $1`, [id, active]);
}
export async function recurringDue(date: string, hm: string): Promise<(RecurringQuestion & { chatId: number | null })[]> {
  const r = await query<{ id: string; employee_id: string; text: string; time: string; active: boolean; telegram_id: string | null }>(
    `select r.id, r.employee_id, r.text, r.time, r.active, e.telegram_id::text as telegram_id from public.jamoa_recurring_questions r
       join public.jamoa_employees e on e.id = r.employee_id
     where r.active and e.active and e.telegram_id is not null and r.time <= $2 and (r.last_sent_date is null or r.last_sent_date < $1)`,
    [date, hm],
  );
  return r.rows.map((x) => ({ id: x.id, employeeId: x.employee_id, text: x.text, time: x.time, active: x.active, chatId: x.telegram_id ? Number(x.telegram_id) : null }));
}
export async function markRecurringSent(id: string, date: string): Promise<void> {
  await query(`update public.jamoa_recurring_questions set last_sent_date = $2 where id = $1`, [id, date]);
}

/* ---------------- масалалар (Issue) ---------------- */
const ISSUE_COLS = `id, branch_id, raised_by_id, owner_id, task_id, title, severity, source, due_at, status, snoozed_until, director_action, created_at, escalated_at`;
export async function listIssues(status: Issue['status'][] = ['OPEN', 'ESCALATED', 'SNOOZED']): Promise<IssueRecord[]> {
  const r = await query<IssueRow>(`select ${ISSUE_COLS} from public.jamoa_issues where status = any($1) order by severity desc, due_at`, [status]);
  return r.rows.map(toIssue);
}
export async function getIssue(id: string): Promise<IssueRecord | null> {
  const r = await queryOne<IssueRow>(`select ${ISSUE_COLS} from public.jamoa_issues where id = $1`, [id]);
  return r ? toIssue(r) : null;
}
/** Вазифа учун масала — бир вазифага битта (unique task_id). */
export async function upsertTaskIssue(i: {
  taskId: string; branchId: string | null; raisedById: string; ownerId: string; title: string; severity: number; dueAt: Date;
}): Promise<{ issue: IssueRecord; created: boolean }> {
  const existing = await queryOne<IssueRow>(`select ${ISSUE_COLS} from public.jamoa_issues where task_id = $1`, [i.taskId]);
  if (existing) {
    const r = await queryOne<IssueRow>(
      `update public.jamoa_issues set severity = greatest(severity, $2), title = $3 where id = $1 returning ${ISSUE_COLS}`,
      [existing.id, i.severity, i.title],
    );
    return { issue: toIssue(r!), created: false };
  }
  const r = await queryOne<IssueRow>(
    `insert into public.jamoa_issues (task_id, branch_id, raised_by_id, owner_id, title, severity, source, due_at)
     values ($1,$2,$3,$4,$5,$6,'task',$7) returning ${ISSUE_COLS}`,
    [i.taskId, i.branchId, i.raisedById, i.ownerId, i.title, i.severity, i.dueAt],
  );
  return { issue: toIssue(r!), created: true };
}
export async function createIssue(i: {
  branchId: string | null; raisedById: string | null; ownerId: string | null; title: string; severity: number; source: string; dueAt: Date;
  status?: Issue['status'];
}): Promise<IssueRecord> {
  const r = await queryOne<IssueRow>(
    `insert into public.jamoa_issues (branch_id, raised_by_id, owner_id, title, severity, source, due_at, status, escalated_at)
     values ($1,$2,$3,$4,$5,$6,$7,$8, case when $8 = 'ESCALATED' then now() else null end) returning ${ISSUE_COLS}`,
    [i.branchId, i.raisedById, i.ownerId, i.title, i.severity, i.source, i.dueAt, i.status ?? 'OPEN'],
  );
  return toIssue(r!);
}
export async function updateIssue(id: string, patch: {
  status?: Issue['status']; ownerId?: string | null; snoozedUntil?: Date | null; directorAction?: string | null; dueAt?: Date;
}): Promise<IssueRecord | null> {
  const sets: string[] = [];
  const vals: unknown[] = [];
  const put = (col: string, v: unknown) => { vals.push(v); sets.push(`${col} = $${vals.length}`); };
  if (patch.status !== undefined) {
    put('status', patch.status);
    if (patch.status === 'RESOLVED') sets.push('resolved_at = now()');
    if (patch.status === 'ESCALATED') sets.push('escalated_at = coalesce(escalated_at, now())');
  }
  if (patch.ownerId !== undefined) put('owner_id', patch.ownerId);
  if (patch.snoozedUntil !== undefined) put('snoozed_until', patch.snoozedUntil);
  if (patch.directorAction !== undefined) put('director_action', patch.directorAction);
  if (patch.dueAt !== undefined) put('due_at', patch.dueAt);
  if (!sets.length) return getIssue(id);
  vals.push(id);
  const r = await queryOne<IssueRow>(`update public.jamoa_issues set ${sets.join(', ')} where id = $${vals.length} returning ${ISSUE_COLS}`, vals);
  return r ? toIssue(r) : null;
}
/** Муддати ўтган очиқ масалалар эскалация қилинади; snooze муддати тугаганлар қайтади */
export async function escalateDueIssues(): Promise<number> {
  const a = await query(`update public.jamoa_issues set status = 'ESCALATED', escalated_at = now() where status = 'OPEN' and due_at < now()`);
  const b = await query(`update public.jamoa_issues set status = 'ESCALATED', escalated_at = coalesce(escalated_at, now()) where status = 'SNOOZED' and snoozed_until < now()`);
  return (a.rowCount ?? 0) + (b.rowCount ?? 0);
}
/** Раҳбар учун: шу ҳафта муаммоларни муддатда ёпиш улуши */
export async function issueCloseStats(ownerId: string, from: string, to: string): Promise<{ total: number; onTime: number }> {
  const r = await queryOne<{ total: string; on_time: string }>(
    `select count(*)::text as total, count(*) filter (where resolved_at is not null and resolved_at <= due_at)::text as on_time
     from public.jamoa_issues where owner_id = $1 and created_at >= $2::date and created_at < ($3::date + 1)`, [ownerId, from, to],
  );
  return { total: Number(r?.total ?? 0), onTime: Number(r?.on_time ?? 0) };
}
export async function issueCountsByOwner(): Promise<Map<string, { open: number; overdue: number }>> {
  const r = await query<{ owner_id: string; open: string; overdue: string }>(
    `select owner_id, count(*)::text as open, count(*) filter (where due_at < now() or status = 'ESCALATED')::text as overdue
     from public.jamoa_issues where status in ('OPEN','ESCALATED','SNOOZED') and owner_id is not null group by owner_id`,
  );
  return new Map(r.rows.map((x) => [x.owner_id, { open: Number(x.open), overdue: Number(x.overdue) }]));
}

/* ---------------- ваъдалар ---------------- */
export type PromiseRecord = { id: string; employeeId: string; text: string; dueAt: string; source: string; status: 'OPEN' | 'KEPT' | 'BROKEN' };
type PromiseRow = { id: string; employee_id: string; text: string; due_at: Date; source: string; status: PromiseRecord['status'] };
const toPromise = (x: PromiseRow): PromiseRecord => ({ id: x.id, employeeId: x.employee_id, text: x.text, dueAt: x.due_at.toISOString(), source: x.source, status: x.status });
export async function createPromise(p: { employeeId: string; text: string; dueAt: Date; source: string }): Promise<PromiseRecord> {
  const r = await queryOne<PromiseRow>(
    `insert into public.jamoa_promises (employee_id, text, due_at, source) values ($1,$2,$3,$4) returning id, employee_id, text, due_at, source, status`,
    [p.employeeId, p.text, p.dueAt, p.source],
  );
  return toPromise(r!);
}
export async function listOpenPromises(): Promise<PromiseRecord[]> {
  const r = await query<PromiseRow>(`select id, employee_id, text, due_at, source, status from public.jamoa_promises where status = 'OPEN' order by due_at`);
  return r.rows.map(toPromise);
}
export async function setPromiseStatus(id: string, status: PromiseRecord['status']): Promise<void> {
  await query(`update public.jamoa_promises set status = $2, checked_at = now() where id = $1`, [id, status]);
}
export async function promisesDue(): Promise<(PromiseRecord & { chatId: number | null; fullName: string })[]> {
  const r = await query<PromiseRow & { telegram_id: string | null; full_name: string }>(
    `select p.id, p.employee_id, p.text, p.due_at, p.source, p.status, e.telegram_id::text as telegram_id, e.full_name
     from public.jamoa_promises p join public.jamoa_employees e on e.id = p.employee_id
     where p.status = 'OPEN' and p.due_at < now() and p.checked_at is null`,
  );
  return r.rows.map((x) => ({ ...toPromise(x), chatId: x.telegram_id ? Number(x.telegram_id) : null, fullName: x.full_name }));
}
export async function markPromiseChecked(id: string): Promise<void> {
  await query(`update public.jamoa_promises set checked_at = now() where id = $1`, [id]);
}

/* ---------------- KPI ---------------- */
const KPI_SQL = `select k.id, k.employee_id, k.name, k.unit, k.target::text as target, k.higher_is_better, k.period, k.sort,
    v.date as last_date, v.value::text as last_value, v.raw as last_raw
  from public.jamoa_kpis k
  left join lateral (select date, value, raw from public.jamoa_kpi_values where kpi_id = k.id order by date desc limit 1) v on true`;
export async function listKpis(employeeId: string): Promise<Kpi[]> {
  const r = await query<KpiRow>(`${KPI_SQL} where k.employee_id = $1 order by k.sort`, [employeeId]);
  return r.rows.map(toKpi);
}
export async function listAllKpis(): Promise<Map<string, Kpi[]>> {
  const r = await query<KpiRow>(`${KPI_SQL} order by k.sort`);
  const m = new Map<string, Kpi[]>();
  for (const row of r.rows) {
    const k = toKpi(row);
    m.set(k.employeeId, [...(m.get(k.employeeId) ?? []), k]);
  }
  return m;
}
export async function createKpi(k: { employeeId: string; name: string; unit: string; target: number | null; higherIsBetter: boolean; period: Kpi['period']; sort: number }): Promise<void> {
  await query(
    `insert into public.jamoa_kpis (employee_id, name, unit, target, higher_is_better, period, sort) values ($1,$2,$3,$4,$5,$6,$7)`,
    [k.employeeId, k.name, k.unit, k.target, k.higherIsBetter, k.period, k.sort],
  );
}
export async function updateKpi(id: string, patch: { target?: number | null; name?: string; unit?: string }): Promise<void> {
  const sets: string[] = [];
  const vals: unknown[] = [];
  const put = (col: string, v: unknown) => { vals.push(v); sets.push(`${col} = $${vals.length}`); };
  if (patch.target !== undefined) put('target', patch.target);
  if (patch.name !== undefined) put('name', patch.name);
  if (patch.unit !== undefined) put('unit', patch.unit);
  if (!sets.length) return;
  vals.push(id);
  await query(`update public.jamoa_kpis set ${sets.join(', ')} where id = $${vals.length}`, vals);
}
export async function deleteKpi(id: string): Promise<void> {
  await query(`delete from public.jamoa_kpis where id = $1`, [id]);
}
export async function upsertKpiValue(kpiId: string, date: string, raw: string): Promise<void> {
  const num = Number(String(raw).replace(/[^\d.,-]/g, '').replace(',', '.'));
  await query(
    `insert into public.jamoa_kpi_values (kpi_id, date, value, raw) values ($1,$2,$3,$4)
     on conflict (kpi_id, date) do update set value = excluded.value, raw = excluded.raw`,
    [kpiId, date, Number.isFinite(num) && raw.trim() !== '' ? num : null, raw.slice(0, 120)],
  );
}

/* ---------------- ҳафта якуни ---------------- */
export type WeeklyReviewRecord = {
  employeeId: string; weekStart: string; avg: number | null; green: number; yellow: number; red: number; missing: number; late: number;
  recommendation: string; selfAssessment: number | null; nextWeekPlan: string | null; decision: string | null; approved: boolean;
};
type WRRow = {
  employee_id: string; week_start: string; avg: string | null; green: number; yellow: number; red: number; missing: number; late: number;
  recommendation: string; self_assessment: number | null; next_week_plan: string | null; decision: string | null; approved: boolean;
};
const toWR = (r: WRRow): WeeklyReviewRecord => ({
  employeeId: r.employee_id, weekStart: r.week_start, avg: r.avg == null ? null : Number(r.avg), green: r.green, yellow: r.yellow,
  red: r.red, missing: r.missing, late: r.late, recommendation: r.recommendation, selfAssessment: r.self_assessment,
  nextWeekPlan: r.next_week_plan, decision: r.decision, approved: r.approved,
});
export async function listWeeklyReviews(weekStart: string): Promise<Map<string, WeeklyReviewRecord>> {
  const r = await query<WRRow>(`select * from public.jamoa_weekly_reviews where week_start = $1`, [weekStart]);
  return new Map(r.rows.map((x) => [x.employee_id, toWR(x)]));
}
/** Статистика қисмини ёзади (decision/approved га тегмайди) */
export async function upsertWeeklyStats(w: {
  employeeId: string; weekStart: string; avg: number | null; green: number; yellow: number; red: number; missing: number; late: number; recommendation: string;
}): Promise<void> {
  await query(
    `insert into public.jamoa_weekly_reviews (employee_id, week_start, avg, green, yellow, red, missing, late, recommendation)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9)
     on conflict (employee_id, week_start) do update set avg = excluded.avg, green = excluded.green, yellow = excluded.yellow,
       red = excluded.red, missing = excluded.missing, late = excluded.late, recommendation = excluded.recommendation`,
    [w.employeeId, w.weekStart, w.avg, w.green, w.yellow, w.red, w.missing, w.late, w.recommendation],
  );
}
export async function setWeeklyDecision(employeeId: string, weekStart: string, decision: string | null, approved: boolean): Promise<void> {
  await query(
    `insert into public.jamoa_weekly_reviews (employee_id, week_start, decision, approved, approved_at)
     values ($1,$2,$3,$4, case when $4 then now() else null end)
     on conflict (employee_id, week_start) do update set decision = excluded.decision, approved = excluded.approved,
       approved_at = case when excluded.approved then now() else null end`,
    [employeeId, weekStart, decision, approved],
  );
}
export async function setWeeklySelf(employeeId: string, weekStart: string, selfAssessment: number | null, nextWeekPlan: string | null): Promise<void> {
  await query(
    `insert into public.jamoa_weekly_reviews (employee_id, week_start, self_assessment, next_week_plan) values ($1,$2,$3,$4)
     on conflict (employee_id, week_start) do update set
       self_assessment = coalesce(excluded.self_assessment, public.jamoa_weekly_reviews.self_assessment),
       next_week_plan = coalesce(excluded.next_week_plan, public.jamoa_weekly_reviews.next_week_plan)`,
    [employeeId, weekStart, selfAssessment, nextWeekPlan],
  );
}
export async function weeklyHistory(employeeId: string, weeks: number): Promise<WeeklyReviewRecord[]> {
  const r = await query<WRRow>(`select * from public.jamoa_weekly_reviews where employee_id = $1 order by week_start desc limit $2`, [employeeId, weeks]);
  return r.rows.map(toWR).reverse();
}
export async function activeImprovementPlan(employeeId: string): Promise<{ id: string; endDate: string; status: string } | null> {
  const r = await queryOne<{ id: string; end_date: string; status: string }>(
    `select id, end_date, status from public.jamoa_improvement_plans where employee_id = $1 order by created_at desc limit 1`, [employeeId],
  );
  return r ? { id: r.id, endDate: r.end_date, status: r.status } : null;
}
export async function createImprovementPlan(employeeId: string, startDate: string, endDate: string, goals: string[]): Promise<void> {
  await query(`insert into public.jamoa_improvement_plans (employee_id, start_date, end_date, goals) values ($1,$2,$3,$4::jsonb)`,
    [employeeId, startDate, endDate, JSON.stringify(goals)]);
}
export async function createOneOnOne(employeeId: string, date: string, agenda: string[]): Promise<void> {
  await query(`insert into public.jamoa_one_on_ones (employee_id, date, agenda) values ($1,$2,$3::jsonb)`, [employeeId, date, JSON.stringify(agenda)]);
}
export async function listOneOnOnes(employeeId: string): Promise<{ id: string; date: string; agenda: string[]; notes: string | null }[]> {
  const r = await query<{ id: string; date: string; agenda: string[]; notes: string | null }>(
    `select id, date, agenda, notes from public.jamoa_one_on_ones where employee_id = $1 order by date desc limit 6`, [employeeId],
  );
  return r.rows;
}

/* ---------------- хулосалар (AI матнлари) ---------------- */
export type SummaryKind = 'DAILY' | 'WEEKLY' | 'VERDICT' | 'PERSON_NOTE';
export async function saveSummary(kind: SummaryKind, date: string, scope: string, text: string, data?: unknown): Promise<void> {
  await query(`delete from public.jamoa_summaries where kind = $1 and date = $2 and scope = $3`, [kind, date, scope]);
  await query(`insert into public.jamoa_summaries (kind, date, scope, text, data) values ($1,$2,$3,$4,$5::jsonb)`,
    [kind, date, scope, text, data === undefined ? null : JSON.stringify(data)]);
}
export async function getSummary<T = unknown>(kind: SummaryKind, date: string, scope: string): Promise<{ text: string; data: T | null; createdAt: string } | null> {
  const r = await queryOne<{ text: string; data: T | null; created_at: Date }>(
    `select text, data, created_at from public.jamoa_summaries where kind = $1 and date = $2 and scope = $3 order by created_at desc limit 1`, [kind, date, scope],
  );
  return r ? { text: r.text, data: r.data, createdAt: r.created_at.toISOString() } : null;
}

/* ---------------- бот ҳолати ---------------- */
export type BotState =
  | { step: 'idle' }
  | { step: 'value'; taskId: string; then: 'comment' | 'next' }
  | { step: 'comment'; taskId: string }
  | { step: 'answer'; questionId: string }
  | { step: 'evening-note' }
  | { step: 'leader-morning' }
  | { step: 'leader-evening'; index: number; answers: string[] }
  | { step: 'leader-weekly'; stage: 'score' | 'plan'; score?: number }
  | { step: 'assign'; stage: 'who' | 'text' | 'when' | 'confirm'; toId?: string; text?: string; dueDate?: string; dueTime?: string; critical?: boolean }
  | { step: 'clarify'; question: string };
export async function getBotState(tgId: number): Promise<BotState> {
  const r = await queryOne<{ state: BotState }>(`select state from public.jamoa_bot_sessions where telegram_id = $1`, [String(tgId)]);
  return r?.state ?? { step: 'idle' };
}
export async function setBotState(tgId: number, state: BotState): Promise<void> {
  await query(
    `insert into public.jamoa_bot_sessions (telegram_id, state, updated_at) values ($1, $2::jsonb, now())
     on conflict (telegram_id) do update set state = excluded.state, updated_at = now()`, [String(tgId), JSON.stringify(state)],
  );
}

/* ---------------- аудит ва «Қайтариш» ---------------- */
export type AuditEntry = { id: string; at: string; label: string; action: string; entity: string; entityId: string | null; undone: boolean; undoable: boolean };
export async function logAction(a: {
  actor: string; action: string; entity: string; entityId?: string | null; label: string; before?: unknown; payload?: unknown;
}): Promise<string> {
  const r = await queryOne<{ id: string }>(
    `insert into public.jamoa_audit_log (actor, action, entity, entity_id, label, before, payload) values ($1,$2,$3,$4,$5,$6::jsonb,$7::jsonb) returning id`,
    [a.actor, a.action, a.entity, a.entityId ?? null, a.label, a.before === undefined ? null : JSON.stringify(a.before),
      a.payload === undefined ? null : JSON.stringify(a.payload)],
  );
  return r!.id;
}
export async function listFeed(limit = 8): Promise<AuditEntry[]> {
  const r = await query<{ id: string; at: Date; label: string; action: string; entity: string; entity_id: string | null; undone: boolean; has_before: boolean }>(
    `select id, at, label, action, entity, entity_id, undone, (before is not null) as has_before from public.jamoa_audit_log
     where at > now() - interval '2 days' and label <> '' order by at desc limit $1`, [limit],
  );
  return r.rows.map((x) => ({ id: x.id, at: x.at.toISOString(), label: x.label, action: x.action, entity: x.entity, entityId: x.entity_id, undone: x.undone, undoable: x.has_before && !x.undone }));
}
export type AuditRecord = { id: string; action: string; entity: string; entityId: string | null; before: Record<string, unknown> | null; payload: Record<string, unknown> | null; undone: boolean; at: Date };
export async function getAudit(id: string): Promise<AuditRecord | null> {
  const r = await queryOne<{ id: string; action: string; entity: string; entity_id: string | null; before: Record<string, unknown> | null; payload: Record<string, unknown> | null; undone: boolean; at: Date }>(
    `select id, action, entity, entity_id, before, payload, undone, at from public.jamoa_audit_log where id = $1`, [id],
  );
  return r ? { id: r.id, action: r.action, entity: r.entity, entityId: r.entity_id, before: r.before, payload: r.payload, undone: r.undone, at: r.at } : null;
}
export async function markUndone(id: string): Promise<void> {
  await query(`update public.jamoa_audit_log set undone = true where id = $1`, [id]);
}
/** «before» снапшотини жадвалга қайтариш (устунлар snake_case) */
const UNDO_TABLES: Record<string, string> = {
  task: 'jamoa_tasks', issue: 'jamoa_issues', plan_item: 'jamoa_plan_items', employee: 'jamoa_employees',
  recurring: 'jamoa_recurring_questions', kpi: 'jamoa_kpis',
};
export async function restoreSnapshot(entity: string, id: string, before: Record<string, unknown>): Promise<boolean> {
  const table = UNDO_TABLES[entity];
  if (!table) return false;
  const cols = Object.keys(before).filter((c) => /^[a-z_]+$/.test(c) && c !== 'id');
  if (!cols.length) return false;
  const vals = cols.map((c) => before[c]);
  const sets = cols.map((c, i) => `${c} = $${i + 2}`).join(', ');
  const r = await query(`update public.${table} set ${sets} where id = $1`, [id, ...vals]);
  return (r.rowCount ?? 0) > 0;
}
export async function snapshot(entity: string, id: string): Promise<Record<string, unknown> | null> {
  const table = UNDO_TABLES[entity];
  if (!table) return null;
  const r = await queryOne<Record<string, unknown>>(`select * from public.${table} where id = $1`, [id]);
  if (!r) return null;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(r)) {
    if (k === 'created_at' || k === 'updated_at') continue;
    out[k] = v instanceof Date ? v.toISOString() : v;
  }
  return out;
}
export async function deleteTask(id: string): Promise<void> {
  await query(`delete from public.jamoa_questions where task_id = $1`, [id]);
  await query(`delete from public.jamoa_issues where task_id = $1`, [id]);
  await query(`delete from public.jamoa_tasks where id = $1`, [id]);
}
export async function deleteQuestion(id: string): Promise<void> {
  await query(`delete from public.jamoa_questions where id = $1`, [id]);
}
export async function deleteRecurring(id: string): Promise<void> {
  await query(`delete from public.jamoa_recurring_questions where id = $1`, [id]);
}
export async function countEmployees(): Promise<number> {
  const r = await queryOne<{ n: string }>(`select count(*)::text as n from public.jamoa_employees`);
  return Number(r?.n ?? 0);
}

/* ---------- Бот ҳолати (Жамоа → Бот экрани учун) ---------- */
export type BotEmployeeState = { employeeId: string; telegramLinked: boolean; step: string; askedToday: number; openQuestions: number; reportedToday: boolean };
export async function botEmployeeStates(date: string): Promise<BotEmployeeState[]> {
  const r = await query<{ id: string; telegram_id: string | null; step: string | null; asked: string; open_q: string; reported: boolean }>(
    `select e.id, e.telegram_id::text as telegram_id, s.state->>'step' as step,
            (select count(*) from public.jamoa_tasks t where t.employee_id = e.id and t.date = $1 and t.asked_at is not null)::text as asked,
            (select count(*) from public.jamoa_questions q where q.to_id = e.id and q.kind = 'QUESTION' and q.answer is null)::text as open_q,
            exists(select 1 from public.jamoa_daily_reports d where d.employee_id = e.id and d.date = $1 and d.submitted_at is not null) as reported
       from public.jamoa_employees e left join public.jamoa_bot_sessions s on s.telegram_id = e.telegram_id
      where e.active and not e.is_director order by e.sort, e.full_name`, [date],
  );
  return r.rows.map((x) => ({ employeeId: x.id, telegramLinked: x.telegram_id != null, step: x.step ?? 'idle', askedToday: Number(x.asked), openQuestions: Number(x.open_q), reportedToday: x.reported }));
}
export async function botStats(date: string): Promise<{ asked: number; reminded: number; done: number; pending: number; questionsOpen: number; promisesOpen: number; issuesOpen: number }> {
  const r = await queryOne<Record<string, string>>(
    `select (select count(*) from public.jamoa_tasks where date = $1 and asked_at is not null)::text as asked,
            (select count(*) from public.jamoa_tasks where date = $1 and reminded_at is not null)::text as reminded,
            (select count(*) from public.jamoa_tasks where date = $1 and status = 'DONE')::text as done,
            (select count(*) from public.jamoa_tasks where date = $1 and status = 'PENDING')::text as pending,
            (select count(*) from public.jamoa_questions where kind = 'QUESTION' and answer is null)::text as questions_open,
            (select count(*) from public.jamoa_promises where status = 'OPEN')::text as promises_open,
            (select count(*) from public.jamoa_issues where status in ('OPEN','ESCALATED','SNOOZED'))::text as issues_open`, [date],
  );
  const n = (k: string) => Number(r?.[k] ?? 0);
  return { asked: n('asked'), reminded: n('reminded'), done: n('done'), pending: n('pending'), questionsOpen: n('questions_open'), promisesOpen: n('promises_open'), issuesOpen: n('issues_open') };
}
