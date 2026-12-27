import 'server-only';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as repo from '@/lib/jamoa/repository';
import {
  SERIOUS, addDays, advice, branchVerdict, colorOfPct, evaluateDay, evaluateWeek, fallbackAction, firstName, focusBranch, senderName,
  goesToDirector, isExternalCause, isProblem, isWorkday, issueOwner, leaderLadder, liveStatus, minutes, mondayOf, phrase,
  promiseFromText, severity, shortDate, shortTitle, slaHours, tashkentNow, tashkentToDate, trackRecord, weekday, type DayEval,
  type LiveStatus, type Settings, type TaskLite, type TrackRecord, type WeekEval,
} from '@/lib/jamoa/rules';
import { aiBranchVerdict, aiEnabled, aiPersonNote, type ParsedReport, type PersonNote, type VerdictItems } from '@/lib/jamoa/ai';
import { issueKb, sendTo, taskKb } from '@/lib/jamoa/notify';
import { T } from '@/lib/jamoa/texts';
import type {
  Command, DayCell, Decision, Employee, LeaderCard, Overview, PersonPage, Promise_, Suggestion, Task, TeamFace, WeekPage, WeekRow,
} from '@/lib/jamoa/types';

/* ---------------- буйруқлар каталоги (03-malumotlar/buyruqlar.json) ---------------- */
type CommandFile = { toifalar: Record<string, string>; buyruqlar: (Command & { sampleAnswer: string | null })[] };
let commandsCache: CommandFile | null = null;
export function commandCatalog(): CommandFile {
  if (!commandsCache) commandsCache = JSON.parse(readFileSync(join(process.cwd(), 'lib', 'jamoa', 'data', 'buyruqlar.json'), 'utf8')) as CommandFile;
  return commandsCache;
}
export function commandsFor(emp: Employee): Command[] {
  const all = commandCatalog().buyruqlar;
  const cats = emp.commandCats.length ? emp.commandCats : ['kun', 'shaxs'];
  const order = ['kun', 'shaxs', ...cats];
  const uniq = [...new Set(cats.includes('kun') ? order : [...cats, 'kun', 'shaxs'])];
  return uniq.flatMap((c) => all.filter((x) => x.category === c)).map(({ key, category, categoryName, kind, text, params }) => ({ key, category, categoryName, kind, text, params }));
}

/* ---------------- умумий контекст ---------------- */
export type Ctx = {
  settings: Settings; today: string; hm: string; employees: Employee[]; byId: Map<string, Employee>;
  director: Employee | null; finance: Employee | null; branches: Awaited<ReturnType<typeof repo.listBranches>>;
};
export async function loadCtx(): Promise<Ctx> {
  const [settings, employees, branches, director, finance] = await Promise.all([
    repo.getSettings(), repo.listEmployees(), repo.listBranches(), repo.director(), repo.financeEmployee(),
  ]);
  const { date, hm } = tashkentNow();
  return { settings, today: date, hm, employees, byId: new Map(employees.map((e) => [e.id, e])), director, finance, branches };
}
export const branchName = (ctx: Ctx, id: string | null) => (id ? ctx.branches.find((b) => b.id === id)?.name ?? id : 'Иккала филиал');
const otherBranch = (ctx: Ctx, focus: string) => ctx.branches.find((b) => b.id !== focus)?.id ?? focus;
export async function currentFocus(ctx: Ctx): Promise<{ focus: string; override: boolean }> {
  const o = await repo.getSetting<{ date: string; branch: string }>('focus_override');
  if (o && o.date === ctx.today && ctx.branches.some((b) => b.id === o.branch)) return { focus: o.branch, override: true };
  return { focus: focusBranch(ctx.today, ctx.settings), override: false };
}

const withLive = (t: repo.TaskRecord, ctx: Ctx): Task => ({ ...t, live: liveStatus(toLite(t), ctx.today, ctx.hm, ctx.settings) });
const toLite = repo.toLite;

/* ---------------- 5.3 масалалар: бугунги муаммолар → Issue ---------------- */
export type Problem = { emp: Employee; task: repo.TaskRecord; live: LiveStatus; rec: number; sev: number };

export async function todaysProblems(ctx: Ctx): Promise<Problem[]> {
  const [tasks, fails, overdue] = await Promise.all([
    repo.tasksRange(ctx.today, ctx.today), repo.recentFailsMap(ctx.today, ctx.settings), repo.overdueAdhoc(ctx.today),
  ]);
  const out: Problem[] = [];
  for (const emp of ctx.employees) {
    if (emp.isDirector) continue;
    for (const t of tasks.get(emp.id) ?? []) {
      const live = liveStatus(toLite(t), ctx.today, ctx.hm, ctx.settings);
      if (!isProblem(live)) continue;
      const rec = t.kind === 'PLAN' ? fails.get(repo.failKey(t)) ?? 0 : 0;
      out.push({ emp, task: t, live, rec, sev: severity(toLite(t), live, rec) });
    }
  }
  for (const t of overdue) {
    const emp = ctx.byId.get(t.employeeId);
    if (!emp) continue;
    out.push({ emp, task: t, live: 'late', rec: 0, sev: severity(toLite(t), 'late', 0) });
  }
  return out.sort((a, b) => b.sev - a.sev);
}

/** Муаммоли вазифалардан масала яратади/янгилайди; эгасига хабар юборади (ТЗ 5.5). */
export async function syncIssues(ctx: Ctx, problems?: Problem[]): Promise<Problem[]> {
  const ps = problems ?? (await todaysProblems(ctx));
  const director = ctx.director;
  if (!director) return ps;
  for (const p of ps) {
    const ownerId = issueOwner({ id: p.emp.id, managerId: p.emp.managerId, isLeader: p.emp.isLeader }, director, ctx.finance?.id ?? null, p.task.comment);
    const dueAt = new Date(Date.now() + slaHours(p.sev, ctx.settings) * 3600e3);
    const { issue, created } = await repo.upsertTaskIssue({
      taskId: p.task.id, branchId: p.emp.branchId, raisedById: p.emp.id, ownerId,
      title: phrase(firstName(p.emp.fullName), toLite(p.task), p.live, p.rec), severity: p.sev, dueAt,
    });
    if (created && ownerId !== director.id && ownerId !== p.emp.id) {
      const chat = await repo.employeeChatId(ownerId);
      await sendTo(chat, T.issue(p.emp.fullName, issue.title, shortDate(ctx.today) + ' ' + tashkentNow(dueAt).hm), issueKb(issue.id));
    }
  }
  // ҳал бўлган вазифаларнинг масалалари ёпилади
  const open = await repo.listIssues();
  const openTaskIds = new Set(ps.map((p) => p.task.id));
  for (const i of open) {
    if (i.taskId && !openTaskIds.has(i.taskId)) {
      const t = await repo.getTask(i.taskId);
      if (t && t.status === 'DONE') await repo.updateIssue(i.id, { status: 'RESOLVED' });
    }
  }
  return ps;
}

/* ---------------- қарорлар навбати ---------------- */
export async function decisions(ctx: Ctx, focus: string, problems: Problem[]): Promise<{ list: Decision[]; away: number; verdicts: Overview['verdicts'] }> {
  const issues = await repo.listIssues();
  const byTask = new Map(problems.map((p) => [p.task.id, p]));
  const cached = await repo.getSummary<VerdictItems>('VERDICT', ctx.today, 'all');
  const ai = new Map((cached?.data?.items ?? []).map((i) => [i.issueId, i]));
  const branchLines: Record<string, string> = (cached?.data as { branchLines?: Record<string, string> } | null)?.branchLines ?? {};
  const list: Decision[] = [];
  let away = 0;
  const openByBranch = new Map<string, { severity: number }[]>();
  const handledByBranch = new Map<string, number>();
  const now = Date.now();
  for (const i of issues) {
    const handled = !!i.directorAction && i.status !== 'ESCALATED';
    const bkey = i.branchId ?? 'all';
    if (handled) handledByBranch.set(bkey, (handledByBranch.get(bkey) ?? 0) + 1);
    else openByBranch.set(bkey, [...(openByBranch.get(bkey) ?? []), { severity: i.severity }]);
    if (handled) continue;
    const snoozedPassed = i.status !== 'SNOOZED' || !i.snoozedUntil || new Date(i.snoozedUntil).getTime() <= now;
    const toDirector = goesToDirector({
      severity: i.severity, escalated: i.status === 'ESCALATED', snoozedUntilPassed: snoozedPassed, branchId: i.branchId, focusBranch: focus,
    });
    const inFocus = i.branchId === null || i.branchId === focus;
    if (!toDirector) {
      if (!inFocus && snoozedPassed) away++;
      continue;
    }
    const p = i.taskId ? byTask.get(i.taskId) : undefined;
    const emp = ctx.byId.get(i.raisedById ?? '') ?? (p ? p.emp : null);
    if (!emp) continue;
    const a = ai.get(i.id);
    const manager = emp.managerId ? ctx.byId.get(emp.managerId) ?? null : null;
    const fb = p
      ? fallbackAction(toLite(p.task), p.rec, manager ? { name: firstName(manager.fullName), isDirector: manager.isDirector } : null, ctx.finance ? firstName(ctx.finance.fullName) : null)
      : { action: 'SELF' as const, label: 'Ўзим кўраман' };
    list.push({
      issueId: i.id, taskId: i.taskId,
      employee: { id: emp.id, fullName: emp.fullName, branchId: emp.branchId },
      severity: i.severity,
      what: a?.what ?? (p ? phrase(firstName(emp.fullName), toLite(p.task), p.live, p.rec) : i.title),
      advice: a?.advice ?? (p ? advice(firstName(emp.fullName), manager ? firstName(manager.fullName) : null, !!manager?.isDirector, toLite(p.task), p.rec) : 'Масалани ўзингиз кўриб чиқинг.'),
      action: a?.action ?? fb.action,
      actionLabel: a?.actionLabel ?? fb.label,
      away: !inFocus,
    });
  }
  const verdicts: Overview['verdicts'] = {};
  for (const b of ctx.branches) {
    const open = [...(openByBranch.get(b.id) ?? []), ...(openByBranch.get('all') ?? [])];
    const v = branchVerdict(open, (handledByBranch.get(b.id) ?? 0) + (handledByBranch.get('all') ?? 0));
    verdicts[b.id] = { ...v, line: branchLines[b.id] ?? (open.length ? `${b.name}да ${open.length} та очиқ масала.` : `${b.name} ўз ҳолида яхши кетяпти — аралашманг.`) };
  }
  return { list: list.sort((a, b) => b.severity - a.severity), away, verdicts };
}

/* ---------------- Бош экран ---------------- */
export async function overview(ctx: Ctx): Promise<Overview> {
  const { focus, override } = await currentFocus(ctx);
  const problems = await syncIssues(ctx);
  const { list, away, verdicts } = await decisions(ctx, focus, problems);
  const [tasks, reports, promises, feed, summary] = await Promise.all([
    repo.tasksRange(ctx.today, ctx.today), repo.reportsRange(ctx.today, ctx.today), repo.listOpenPromises(), repo.listFeed(6),
    repo.getSummary('DAILY', addDays(ctx.today, -1), 'all'),
  ]);
  const team: TeamFace[] = [];
  let done = 0;
  let all = 0;
  const hourly: Overview['hourly'] = [];
  for (const e of ctx.employees) {
    if (e.isDirector) continue;
    const ts = tasks.get(e.id) ?? [];
    const rep = reports.get(`${e.id}|${ctx.today}`);
    const ev = evaluateDay(ts.map(toLite), rep?.submittedAt ? { submittedAtHM: tashkentNow(new Date(rep.submittedAt)).hm } : null, ctx.today, ctx.today, ctx.hm, e.isLeader, ctx.settings);
    team.push({ id: e.id, fullName: e.fullName, role: e.role, branchId: e.branchId, color: ev.color, pct: ev.pct, isLeader: e.isLeader });
    const cells: Overview['hourly'][number]['cells'] = [];
    for (let h = 8; h <= 18; h++) {
      const x = ts.filter((t) => Number(t.dueTime.slice(0, 2)) === h);
      if (!x.length) { cells.push({ hour: h, status: 'none', titles: [] }); continue; }
      const ord: LiveStatus[] = ['not_done', 'late', 'partial', 'now', 'ahead', 'done'];
      const s = x.map((t) => liveStatus(toLite(t), ctx.today, ctx.hm, ctx.settings)).sort((a, b) => ord.indexOf(a) - ord.indexOf(b))[0];
      cells.push({ hour: h, status: s, titles: x.map((t) => `${t.dueTime} ${t.title}`) });
    }
    hourly.push({ employee: { id: e.id, fullName: e.fullName, branchId: e.branchId }, cells, pct: ev.pct, color: ev.color });
    for (const t of ts) {
      const s = liveStatus(toLite(t), ctx.today, ctx.hm, ctx.settings);
      if (s !== 'ahead') { all++; if (s === 'done') done++; }
    }
  }
  const pr: Promise_[] = [];
  for (const p of promises) {
    const e = ctx.byId.get(p.employeeId);
    if (!e) continue;
    const due = tashkentNow(new Date(p.dueAt));
    const late = new Date(p.dueAt).getTime() < Date.now();
    pr.push({ id: p.id, employee: { id: e.id, fullName: e.fullName }, text: p.text, source: p.source,
      when: late ? 'муддат ўтди' : due.date === ctx.today ? 'бугун текшираман' : due.date === addDays(ctx.today, 1) ? 'эртага текшираман' : `${shortDate(due.date)} ${due.hm} да текшираман`, late });
  }
  for (const [eid, ts] of tasks) {
    void eid;
    for (const t of ts) if (t.kind === 'ADHOC' && t.status !== 'DONE' && t.dueDate > ctx.today) {
      const e = ctx.byId.get(t.employeeId);
      if (e) pr.push({ id: t.id, employee: { id: e.id, fullName: e.fullName }, text: t.title, source: 'task', when: `${shortDate(t.dueDate)} ${t.dueTime} да текшираман`, late: false });
    }
  }
  const adhocFuture = await repo.overdueAdhoc(addDays(ctx.today, 60));
  for (const t of adhocFuture) {
    if (t.dueDate <= ctx.today || pr.some((x) => x.id === t.id)) continue;
    const e = ctx.byId.get(t.employeeId);
    if (e) pr.push({ id: t.id, employee: { id: e.id, fullName: e.fullName }, text: t.title, source: 'task', when: `${shortDate(t.dueDate)} ${t.dueTime} да текшираман`, late: false });
  }
  const other = otherBranch(ctx, focus);
  const deputyId = ctx.branches.find((b) => b.id === other)?.deputyId;
  const focusDeputyId = ctx.branches.find((b) => b.id === focus)?.deputyId;
  return {
    today: ctx.today, nowHM: ctx.hm, focus, other, focusOverride: override, branches: ctx.branches,
    decisions: list, awayCount: away, awayDeputy: deputyId ? firstName(ctx.byId.get(deputyId)?.fullName ?? '') || null : null,
    focusDeputy: focusDeputyId ? firstName(ctx.byId.get(focusDeputyId)?.fullName ?? '') || null : null,
    verdicts, team, doneCount: done, allCount: all, promises: pr.slice(0, 12),
    feed: feed.map((f) => ({ id: f.id, at: f.at, label: f.label, undoable: f.undoable })),
    hourly, summary: summary?.text ?? null,
  };
}

/* ---------------- Ходим саҳифаси ---------------- */
async function dayEvals(ctx: Ctx, emp: Employee, from: string, to: string): Promise<Map<string, DayEval & { tasks: repo.TaskRecord[] }>> {
  const [tasks, reports] = await Promise.all([repo.tasksRange(from, to), repo.reportsRange(from, to)]);
  const mine = tasks.get(emp.id) ?? [];
  const out = new Map<string, DayEval & { tasks: repo.TaskRecord[] }>();
  for (let d = from; d <= to; d = addDays(d, 1)) {
    const ts = mine.filter((t) => (t.kind === 'PLAN' ? t.date === d : t.dueDate === d));
    const rep = reports.get(`${emp.id}|${d}`);
    const ev = evaluateDay(ts.map(toLite), rep?.submittedAt ? { submittedAtHM: tashkentNow(new Date(rep.submittedAt)).hm } : null, d, ctx.today, ctx.hm, emp.isLeader, ctx.settings);
    out.set(d, { ...ev, tasks: ts });
  }
  return out;
}

function fallbackNote(emp: Employee, record: TrackRecord, pastTasks: repo.TaskRecord[]): string {
  if (record.level === 'none' || record.avg === null) return `${firstName(emp.fullName)} ҳақида ҳали маълумот йўқ — вазифаларга жавоб бера бошлагач хулоса чиқади.`;
  const fails = new Map<string, repo.TaskRecord[]>();
  for (const t of pastTasks) if (t.status !== 'DONE') fails.set(t.title, [...(fails.get(t.title) ?? []), t]);
  const top = [...fails.entries()].sort((a, b) => b[1].length - a[1].length)[0];
  const coms = top ? [...new Set(top[1].map((t) => t.comment).filter(Boolean))].slice(0, 2) as string[] : [];
  let s = `${firstName(emp.fullName)} охирги 30 кунда ўртача ${Math.round(record.avg * 100)}% бажарган. `;
  if (!top || top[1].length < 2) return s + (record.level === 'reliable' ? 'Такрорланадиган муаммо йўқ — ишончли ходим.' : 'Такрорланадиган муаммо йўқ.');
  s += `Такрорланадиган муаммо: «${shortTitle(top[0])}» — 2 ҳафтада ${top[1].length} марта бажарилмади ёки чала қолди.` + (coms.length ? ` Сабаблари: ${coms.map((x) => '«' + x + '»').join(', ')}.` : '');
  const cj = coms.join(' ').toLowerCase();
  return s + (/вақт|кўп|етмади/.test(cj) ? ' Дангасалик эмас, юк кўп — ёрдамчи бериш ёки режани енгиллатиш керак.' : isExternalCause(cj) ? ' Сабаб ташқи — шароитни тузатиш керак.' : ' Бир марта жиддий гаплашиш керак.');
}

export async function personPage(ctx: Ctx, id: string): Promise<PersonPage | null> {
  const emp = ctx.byId.get(id) ?? (await repo.getEmployee(id));
  if (!emp) return null;
  const from30 = addDays(ctx.today, -30);
  const [evals, openAdhoc, plan, recurring, questions, kpis, fails] = await Promise.all([
    dayEvals(ctx, emp, from30, ctx.today), repo.openAdhoc(emp.id, ctx.today), repo.listPlanItems(emp.id), repo.listRecurring(emp.id),
    repo.listQuestions(emp.id), emp.isLeader ? repo.listKpis(emp.id) : Promise.resolve([]), repo.recentFailsMap(ctx.today, ctx.settings),
  ]);
  const todayEv = evals.get(ctx.today)!;
  const todayTasks = todayEv.tasks.map((t) => withLive(t, ctx)).sort((a, b) => (a.dueTime < b.dueTime ? -1 : 1));
  const week: PersonPage['week'] = [];
  for (let i = 6; i >= 0; i--) {
    const d = addDays(ctx.today, -i);
    if (!isWorkday(d, ctx.settings)) continue;
    const v = evals.get(d)!;
    if (v.color === 'off') continue;
    const st = (t: repo.TaskRecord) => (d === ctx.today ? liveStatus(toLite(t), ctx.today, ctx.hm, ctx.settings) : liveStatus(toLite(t), ctx.today, '23:59', ctx.settings));
    const done = v.tasks.filter((t) => st(t) === 'done').length;
    const bad = v.tasks.filter((t) => ['not_done', 'partial', 'late'].includes(st(t))).map((t) => shortTitle(t.title));
    week.push({ date: d, color: v.color, pct: v.pct, done, total: v.tasks.length, bad });
  }
  const weekDays = [...evals.entries()].filter(([d]) => d >= mondayOf(ctx.today)).map(([, v]) => v);
  const weekEval = evaluateWeek(weekDays);
  const reports: PersonPage['reports'] = [];
  const reportsMap = await repo.reportsRange(addDays(ctx.today, -13), ctx.today);
  for (let i = 0; i < 14; i++) {
    const d = addDays(ctx.today, -i);
    const v = evals.get(d);
    const rep = reportsMap.get(`${emp.id}|${d}`) ?? null;
    if (!v || (!v.tasks.length && !rep)) continue;
    const items = v.tasks.filter((t) => t.value || t.comment).map((t) => `${shortTitle(t.title)}${t.value ? ': ' + t.value : ''}${t.comment ? ' — «' + t.comment + '»' : ''}`);
    const late = !!rep?.submittedAt && minutes(tashkentNow(new Date(rep.submittedAt)).hm) > minutes(emp.isLeader ? ctx.settings.leaderReportDeadline : ctx.settings.reportDeadline);
    reports.push({ date: d, report: rep, items, late });
  }
  const hist = [...evals.entries()].filter(([d]) => d < ctx.today && isWorkday(d, ctx.settings)).map(([, v]) => v);
  const pastTasks = [...evals.entries()].filter(([d]) => d < ctx.today && d >= addDays(ctx.today, -14)).flatMap(([, v]) => v.tasks);
  const problems = todayTasks.filter((t) => isProblem(t.live));
  // AI кузатуви (кунига бир марта кешланади), бўлмаса fallback
  const record = trackRecord(hist, hist.some((v) => v.submitted || v.tasks.some((t) => t.status !== 'PENDING')));
  let note = fallbackNote(emp, record, pastTasks);
  let suggestions: Suggestion[] = [];
  // Маълумот йўқ бўлса AI дан ҳам, кешдан ҳам баҳо олинмайди
  const hasRecord = record.level !== 'none';
  const cachedNote = hasRecord ? await repo.getSummary<PersonNote>('PERSON_NOTE', ctx.today, emp.id) : null;
  if (cachedNote?.data) {
    note = cachedNote.data.note;
    suggestions = cachedNote.data.suggestions;
  } else if (hasRecord && aiEnabled()) {
    const r = await aiPersonNote({
      employee: { name: emp.fullName, role: emp.role, isLeader: emp.isLeader }, today: ctx.today,
      avg30: record.avg,
      todayProblems: problems.map((t) => ({ title: t.title, status: t.live, value: t.value, comment: t.comment })),
      failed14: pastTasks.filter((t) => t.status !== 'DONE').map((t) => ({ date: t.date, title: t.title, status: t.status, comment: t.comment })),
      recentAnswers: questions.slice(0, 5).map((q) => ({ q: q.text, a: q.answer })),
    });
    if (r) {
      note = r.note;
      suggestions = r.suggestions;
      await repo.saveSummary('PERSON_NOTE', ctx.today, emp.id, r.note, r);
    }
  }
  if (!suggestions.length) {
    for (const t of problems) suggestions.push({ kind: 'question', text: `«${shortTitle(t.title)}» нима бўлди? Нима халақит беряпти?` });
    for (const c of commandsFor(emp)) { if (suggestions.length >= 3) break; if (!c.params.length) suggestions.push({ kind: c.kind, text: c.text }); }
    suggestions = suggestions.slice(0, 3);
  }
  const say = (problems.length
    ? `Бугун: ${problems.map((t) => phrase(firstName(emp.fullName), toLite(t), t.live, t.kind === 'PLAN' ? fails.get(repo.failKey(t)) ?? 0 : 0).replace(/^[^:]*: /, '')).join(' ')} `
    : todayEv.pct === null ? 'Бугун ҳали баҳоланадиган вазифа йўқ. ' : 'Бугун ҳаммаси вақтида. ') + note;
  const manager = emp.managerId ? ctx.byId.get(emp.managerId) ?? null : null;
  const teamFaces: TeamFace[] = [];
  if (emp.isLeader) {
    const tasks = await repo.tasksRange(ctx.today, ctx.today);
    for (const e of ctx.employees) {
      if (e.managerId !== emp.id) continue;
      const ev = evaluateDay((tasks.get(e.id) ?? []).map(toLite), null, ctx.today, ctx.today, ctx.hm, e.isLeader, ctx.settings);
      teamFaces.push({ id: e.id, fullName: e.fullName, role: e.role, branchId: e.branchId, color: ev.color, pct: ev.pct, isLeader: e.isLeader });
    }
  }
  return {
    employee: emp, manager: manager ? { id: manager.id, fullName: manager.fullName } : null,
    branch: ctx.branches.find((b) => b.id === emp.branchId) ?? null,
    todayPct: todayEv.pct, todayColor: todayEv.color, weekAvg: weekEval.avg, note: say,
    today: todayTasks, openAdhoc: openAdhoc.map((t) => withLive(t, ctx)), week, reports, plan, recurring, questions,
    suggestions, commands: commandsFor(emp), kpis, team: teamFaces,
  };
}

/* ---------------- Ҳафта ---------------- */
export async function weekPage(ctx: Ctx, weekStart: string): Promise<WeekPage> {
  const monday = mondayOf(weekStart);
  const days = [0, 1, 2, 3, 4, 5].map((i) => addDays(monday, i)).filter((d) => isWorkday(d, ctx.settings));
  const to = days.at(-1) ?? monday;
  const [tasks, reports, reviews, summary] = await Promise.all([
    repo.tasksRange(monday, to), repo.reportsRange(monday, to), repo.listWeeklyReviews(monday), repo.getSummary('WEEKLY', monday, 'all'),
  ]);
  const rows: WeekRow[] = [];
  for (const e of ctx.employees) {
    if (e.isDirector) continue;
    const mine = tasks.get(e.id) ?? [];
    const cells: DayCell[] = [];
    const evals: DayEval[] = [];
    for (const d of days) {
      const ts = mine.filter((t) => (t.kind === 'PLAN' ? t.date === d : t.dueDate === d));
      const rep = reports.get(`${e.id}|${d}`);
      const ev = evaluateDay(ts.map(toLite), rep?.submittedAt ? { submittedAtHM: tashkentNow(new Date(rep.submittedAt)).hm } : null, d, ctx.today, ctx.hm, e.isLeader, ctx.settings);
      evals.push(ev);
      cells.push({ date: d, color: ev.color, pct: ev.pct, submitted: ev.submitted, late: ev.late });
    }
    const w = evaluateWeek(evals);
    if (w.avg == null) continue;
    let recommendation = w.bonus ? 'BONUS' : w.control ? 'TALK' : 'NONE';
    if (e.isLeader) recommendation = await leaderRecommendation(ctx, e, monday, w);
    await repo.upsertWeeklyStats({ employeeId: e.id, weekStart: monday, avg: w.avg, green: w.green, yellow: w.yellow, red: w.red, missing: w.missing, late: w.late, recommendation });
    const rv = reviews.get(e.id);
    rows.push({
      employee: { id: e.id, fullName: e.fullName, role: e.role, branchId: e.branchId, isLeader: e.isLeader },
      days: cells, avg: w.avg, red: w.red, bonus: w.bonus, control: w.control, recommendation: recommendation as WeekRow['recommendation'],
      decision: rv?.decision ?? null, approved: rv?.approved ?? false, selfAssessment: rv?.selfAssessment ?? null, nextWeekPlan: rv?.nextWeekPlan ?? null,
    });
  }
  rows.sort((a, b) => (b.avg ?? 0) - (a.avg ?? 0));
  return { weekStart: monday, weekEnd: to, rows, summary: summary?.text ?? null };
}

async function leaderRecommendation(ctx: Ctx, e: Employee, monday: string, cur: WeekEval): Promise<string> {
  const hist = await repo.weeklyHistory(e.id, 4);
  const weeks: { eval: WeekEval; issueClosedOnTime?: number | null }[] = hist
    .filter((h) => h.weekStart < monday)
    .map((h) => ({ eval: { avg: h.avg, green: h.green, yellow: h.yellow, red: h.red, missing: h.missing, late: h.late, control: h.red >= 2, bonus: h.recommendation === 'BONUS' } }));
  const st = await repo.issueCloseStats(e.id, monday, addDays(monday, 6));
  weeks.push({ eval: cur, issueClosedOnTime: st.total ? st.onTime / st.total : null });
  const plan = await repo.activeImprovementPlan(e.id);
  return leaderLadder(weeks, plan?.status === 'FAILED');
}

/* ---------------- Раҳбарлар ---------------- */
export async function leaders(ctx: Ctx): Promise<LeaderCard[]> {
  const monday = mondayOf(ctx.today);
  const [kpis, counts, tasks, reports] = await Promise.all([repo.listAllKpis(), repo.issueCountsByOwner(), repo.tasksRange(monday, ctx.today), repo.reportsRange(monday, ctx.today)]);
  const out: LeaderCard[] = [];
  for (const e of ctx.employees) {
    if (!e.isLeader) continue;
    const mine = tasks.get(e.id) ?? [];
    const evals: DayEval[] = [];
    for (let d = monday; d <= ctx.today; d = addDays(d, 1)) {
      if (!isWorkday(d, ctx.settings)) continue;
      const ts = mine.filter((t) => (t.kind === 'PLAN' ? t.date === d : t.dueDate === d));
      const rep = reports.get(`${e.id}|${d}`);
      evals.push(evaluateDay(ts.map(toLite), rep?.submittedAt ? { submittedAtHM: tashkentNow(new Date(rep.submittedAt)).hm } : null, d, ctx.today, ctx.hm, true, ctx.settings));
    }
    const w = evaluateWeek(evals);
    const hist = await repo.weeklyHistory(e.id, 3);
    const ladder = [...hist.filter((h) => h.weekStart < monday).map((h) => (h.red >= 2 ? 'red' : h.yellow > 0 || (h.avg ?? 1) < 0.9 ? 'yellow' : 'green') as 'green' | 'yellow' | 'red'),
      (w.control ? 'red' : w.yellow > 0 || (w.avg ?? 1) < 0.9 ? 'yellow' : 'green') as 'green' | 'yellow' | 'red'].slice(-3);
    const c = counts.get(e.id) ?? { open: 0, overdue: 0 };
    out.push({
      employee: e, branch: ctx.branches.find((b) => b.id === e.branchId) ?? null, kpis: kpis.get(e.id) ?? [],
      openIssues: c.open, overdueIssues: c.overdue, weekAvg: w.avg, recommendation: (await leaderRecommendation(ctx, e, monday, w)) as LeaderCard['recommendation'],
      ladder, teamSize: ctx.employees.filter((x) => x.managerId === e.id).length,
    });
  }
  return out;
}

/* ---------------- Қидирув (Ctrl+K) ---------------- */
export type SearchHit = { label: string; sub: string; go: { kind: 'person'; id: string } | { kind: 'command'; id: string; cmd: Command } | { kind: 'week' } };
export function search(ctx: Ctx, q: string): SearchHit[] {
  const toks = q.toLowerCase().split(/\s+/).filter(Boolean);
  if (!toks.length) return [];
  const hit = (s: string, t: string) => s.toLowerCase().split(/[\s,.?«»—()]+/).some((w) => w.startsWith(t.slice(0, Math.max(3, Math.min(t.length, 5)))));
  const out: SearchHit[] = [];
  const ppl = ctx.employees.filter((e) => !e.isDirector && toks.some((t) => hit(e.fullName, t)));
  if (ppl.length) {
    for (const e of ppl.slice(0, 3)) {
      const rest = toks.filter((t) => !hit(e.fullName, t));
      if (rest.length) for (const c of commandsFor(e)) if (rest.some((t) => hit(c.text, t))) out.push({ label: `${firstName(e.fullName)}дан ${c.kind === 'question' ? 'сўраш' : 'топшириқ'}: ${c.text}`, sub: e.role, go: { kind: 'command', id: e.id, cmd: c } });
      out.push({ label: `${e.fullName} — саҳифасини очиш`, sub: e.role, go: { kind: 'person', id: e.id } });
    }
  } else {
    for (const e of ctx.employees) if (!e.isDirector && toks.some((t) => hit(e.role, t))) out.push({ label: e.fullName, sub: e.role, go: { kind: 'person', id: e.id } });
    if (toks.some((t) => hit('ҳафта премия якун', t))) out.push({ label: 'Ўтган ҳафта якуни', sub: 'премия ва суҳбатлар', go: { kind: 'week' } });
  }
  return out.slice(0, 8);
}

/* ---------------- Амаллар (директор) ---------------- */
const actorName = (ctx: Ctx) => ctx.director?.fullName ?? 'director';

export async function sendQuestion(ctx: Ctx, opts: { toId: string; text: string; fromId?: string | null; commandKey?: string | null; recurringTime?: string | null }) {
  const emp = ctx.byId.get(opts.toId) ?? (await repo.getEmployee(opts.toId));
  if (!emp) throw new Error('Ходим топилмади');
  const fromId = opts.fromId ?? ctx.director?.id ?? null;
  const from = fromId ? ctx.byId.get(fromId)?.fullName ?? 'Директор' : 'Директор';
  let recurringId: string | null = null;
  if (opts.recurringTime) recurringId = (await repo.createRecurring(emp.id, opts.text, opts.recurringTime)).id;
  const q = await repo.createQuestion({ toId: emp.id, fromId, kind: 'QUESTION', text: opts.text, commandKey: opts.commandKey, recurringId });
  const chat = await repo.employeeChatId(emp.id);
  const mid = await sendTo(chat, T.question(firstName(from), opts.text));
  if (mid) await repo.setQuestionMessageId(q.id, mid);
  if (recurringId) await repo.markRecurringSent(recurringId, ctx.today);
  await repo.logAction({ actor: actorName(ctx), action: 'question', entity: 'question', entityId: q.id, label: `${firstName(emp.fullName)}дан сўралди: «${opts.text}»`, payload: { recurringId } });
  return { question: q, delivered: !!mid };
}

export async function sendTask(ctx: Ctx, opts: { toId: string; text: string; dueDate: string; dueTime: string; critical?: boolean; personal?: boolean; fromId?: string | null }) {
  const emp = ctx.byId.get(opts.toId) ?? (await repo.getEmployee(opts.toId));
  if (!emp) throw new Error('Ходим топилмади');
  const fromId = opts.fromId ?? ctx.director?.id ?? null;
  const from = fromId ? ctx.byId.get(fromId)?.fullName ?? 'Директор' : 'Директор';
  const task = await repo.createAdhocTask({
    employeeId: emp.id, title: opts.text, date: ctx.today, dueDate: opts.dueDate, dueTime: opts.dueTime, critical: opts.critical,
    line: opts.personal ? 'PERSONAL' : 'WORK', assignedById: fromId,
  });
  const q = await repo.createQuestion({ toId: emp.id, fromId, kind: 'TASK', text: opts.text, taskId: task.id });
  const chat = await repo.employeeChatId(emp.id);
  const mid = await sendTo(chat, T.task(senderName(from), opts.text, opts.dueDate, opts.dueTime), taskKb(task.id));
  await repo.logAction({ actor: actorName(ctx), action: 'task', entity: 'task_create', entityId: task.id, label: `Топшириқ: ${firstName(emp.fullName)} — ${opts.text} (${shortDate(opts.dueDate)} ${opts.dueTime}).`, before: { taskId: task.id, questionId: q.id } });
  return { task, question: q, delivered: !!mid };
}

/** Директор экрандан вазифа ҳолатини белгилади */
export async function directorSetTaskStatus(ctx: Ctx, taskId: string, status: 'DONE' | 'PARTIAL' | 'NOT_DONE' | 'PENDING') {
  const before = await repo.snapshot('task', taskId);
  if (!before) throw new Error('Вазифа топилмади');
  const t = await repo.setTaskStatus(taskId, status);
  const emp = t ? ctx.byId.get(t.employeeId) : null;
  const label = { DONE: 'бажарилди', PARTIAL: 'қисман', NOT_DONE: 'бажарилмади', PENDING: 'кутилмоқда' }[status];
  const auditId = await repo.logAction({ actor: actorName(ctx), action: 'task_status', entity: 'task', entityId: taskId, label: `${emp ? firstName(emp.fullName) : ''}: «${t ? shortTitle(t.title) : ''}» — ${label}.`, before });
  if (status === 'DONE' && t) {
    const issues = await repo.listIssues();
    for (const i of issues) if (i.taskId === t.id) await repo.updateIssue(i.id, { status: 'RESOLVED' });
  }
  return { task: t, auditId };
}

/** Қарор карточкаси тугмалари: do (тавсия амали) / self / later */
export async function actOnDecision(ctx: Ctx, issueId: string, kind: 'do' | 'self' | 'later'): Promise<{ label: string; auditId: string }> {
  const issue = await repo.getIssue(issueId);
  if (!issue) throw new Error('Масала топилмади');
  const before = await repo.snapshot('issue', issueId);
  const emp = ctx.byId.get(issue.raisedById ?? '');
  const name = emp ? firstName(emp.fullName) : 'Ходим';
  const task = issue.taskId ? await repo.getTask(issue.taskId) : null;
  const tt = task ? shortTitle(task.title) : issue.title;
  let label = '';
  if (kind === 'later') {
    await repo.updateIssue(issueId, { status: 'SNOOZED', snoozedUntil: new Date(Date.now() + 3600e3), directorAction: null });
    label = `${name} масаласи 1 соатга қолдирилди.`;
  } else if (kind === 'self') {
    await repo.updateIssue(issueId, { status: 'OPEN', ownerId: ctx.director?.id ?? issue.ownerId, directorAction: 'SELF', dueAt: new Date(Date.now() + slaHours(issue.severity, ctx.settings) * 3600e3), snoozedUntil: null });
    label = `${name} — «${tt}»: ўзингиз ҳал қиласиз.`;
  } else {
    const { list } = await decisions(ctx, (await currentFocus(ctx)).focus, await todaysProblems(ctx));
    const d = list.find((x) => x.issueId === issueId);
    const action = d?.action ?? 'REMIND';
    const sla = new Date(Date.now() + slaHours(issue.severity, ctx.settings) * 3600e3);
    if (action === 'DELEGATE_MANAGER' || action === 'DELEGATE_FINANCE') {
      const ownerId = action === 'DELEGATE_FINANCE' ? ctx.finance?.id ?? null : emp?.managerId ?? null;
      const owner = ownerId ? ctx.byId.get(ownerId) : null;
      await repo.updateIssue(issueId, { status: 'OPEN', ownerId: ownerId ?? issue.ownerId, directorAction: action, dueAt: sla, snoozedUntil: null });
      if (owner) await sendTo(await repo.employeeChatId(owner.id), T.issue(emp?.fullName ?? '', issue.title, tashkentNow(sla).hm), issueKb(issueId));
      label = `${owner ? firstName(owner.fullName) : 'Раҳбар'}га топширилди: ${name} — «${tt}».`;
    } else if (action === 'CALL_TALK') {
      const tomorrow = addDays(ctx.today, 1);
      await repo.updateIssue(issueId, { status: 'SNOOZED', directorAction: action, snoozedUntil: tashkentToDate(tomorrow, '09:30') });
      if (emp) await sendTo(await repo.employeeChatId(emp.id), `📅 Эртага 09:00 да директор билан 5 дақиқалик суҳбат. Мавзу: «${tt}».`);
      label = `${name} эртага 09:00 да 5 дақиқалик суҳбатга чақирилди.`;
    } else if (action === 'SELF') {
      await repo.updateIssue(issueId, { status: 'OPEN', ownerId: ctx.director?.id ?? issue.ownerId, directorAction: 'SELF', dueAt: sla, snoozedUntil: null });
      label = `${name} — «${tt}»: ўзингиз ҳал қиласиз.`;
    } else {
      await repo.updateIssue(issueId, { status: 'SNOOZED', directorAction: 'REMIND', snoozedUntil: sla });
      if (emp && task) await sendTo(await repo.employeeChatId(emp.id), '⏰ ' + T.ask(task.dueTime, task.title), taskKb(task.id));
      label = `${name}га эслатма юборилди: «${tt}».`;
    }
  }
  const auditId = await repo.logAction({ actor: actorName(ctx), action: `decision:${kind}`, entity: 'issue', entityId: issueId, label, before });
  return { label, auditId };
}

export async function approveWeek(ctx: Ctx, employeeId: string, weekStart: string, decision: 'BONUS' | 'TALK' | 'NONE'): Promise<{ label: string; auditId: string }> {
  const emp = ctx.byId.get(employeeId) ?? (await repo.getEmployee(employeeId));
  if (!emp) throw new Error('Ходим топилмади');
  const monday = mondayOf(weekStart);
  const before = (await repo.listWeeklyReviews(monday)).get(employeeId);
  await repo.setWeeklyDecision(employeeId, monday, decision, decision !== 'NONE');
  let label = '';
  if (decision === 'BONUS') label = `${firstName(emp.fullName)} премияси тасдиқланди.`;
  else if (decision === 'TALK') {
    label = `${firstName(emp.fullName)} суҳбатга чақирилди.`;
    await sendTo(await repo.employeeChatId(emp.id), '📅 Директор сизни ҳафта якуни бўйича қисқа суҳбатга чақирди. Вақтини раҳбарингиз айтади.');
  } else label = `${firstName(emp.fullName)} бўйича қарор бекор қилинди.`;
  const auditId = await repo.logAction({ actor: actorName(ctx), action: 'week_decision', entity: 'weekly_review', entityId: `${employeeId}|${monday}`, label, before: { decision: before?.decision ?? null, approved: before?.approved ?? false } });
  return { label, auditId };
}

/** «Қайтариш» — охирги амалнинг олдинги ҳолатини тиклайди */
export async function undo(ctx: Ctx, auditId: string): Promise<boolean> {
  const a = await repo.getAudit(auditId);
  if (!a || a.undone || !a.before) return false;
  let ok = false;
  if (a.entity === 'weekly_review' && a.entityId) {
    const [employeeId, monday] = a.entityId.split('|');
    await repo.setWeeklyDecision(employeeId, monday, (a.before.decision as string | null) ?? null, !!a.before.approved);
    ok = true;
  } else if (a.entity === 'task_create' && a.entityId) {
    await repo.deleteTask(a.entityId);
    ok = true;
  } else if (a.entity === 'question_create' && a.entityId) {
    await repo.deleteQuestion(a.entityId);
    ok = true;
  } else if (a.entity === 'recurring_create' && a.entityId) {
    await repo.deleteRecurring(a.entityId);
    ok = true;
  } else if (a.entityId) {
    ok = await repo.restoreSnapshot(a.entity, a.entityId, a.before);
  }
  if (ok) {
    await repo.markUndone(auditId);
    await repo.logAction({ actor: actorName(ctx), action: 'undo', entity: a.entity, entityId: a.entityId, label: '' });
  }
  return ok;
}

/* ---------------- Ҳисобот таҳлили (бот ва AI учун) ---------------- */
/** Эркин матндан/суратдан ажратилган ҳисоботни базага ёзади: вазифа ҳолати, муаммо → Issue, ваъда → Promise */
export async function applyParsedReport(ctx: Ctx, emp: Employee, parsed: ParsedReport): Promise<void> {
  for (const t of parsed.tasks) {
    const task = await repo.getTask(t.taskId);
    if (!task || task.employeeId !== emp.id) continue;
    await repo.setTaskStatus(task.id, t.status, { value: t.value, comment: t.comment });
  }
  for (const p of parsed.problems) await raiseProblem(ctx, emp, p);
  for (const p of parsed.promises) await repo.createPromise({ employeeId: emp.id, text: p.text, dueAt: tashkentToDate(p.dueDate, p.dueTime ?? '18:00'), source: 'report' });
}

/** Ходим ёзган муаммо → масала (эгаси: ўзи раҳбар бўлса — ўзи; бўлмаса раҳбари; ташқи сабаб — молия) */
export async function raiseProblem(ctx: Ctx, emp: Employee, text: string): Promise<void> {
  if (!ctx.director) return;
  const ownerId = issueOwner({ id: emp.id, managerId: emp.managerId, isLeader: emp.isLeader }, ctx.director, ctx.finance?.id ?? null, text);
  const sev = isExternalCause(text) ? 2 : 1;
  const issue = await repo.createIssue({ branchId: emp.branchId, raisedById: emp.id, ownerId, title: `${firstName(emp.fullName)}: ${text.slice(0, 180)}`, severity: sev, source: 'report', dueAt: new Date(Date.now() + slaHours(sev, ctx.settings) * 3600e3) });
  if (ownerId !== emp.id && ownerId !== ctx.director.id) await sendTo(await repo.employeeChatId(ownerId), T.issue(emp.fullName, text, tashkentNow(new Date(issue.dueAt)).hm), issueKb(issue.id));
}

/** Изоҳдан ваъда ажратиш (AI бўлмаганда ҳам) */
export async function promiseFromComment(ctx: Ctx, emp: Employee, text: string): Promise<void> {
  const p = promiseFromText(text, ctx.today);
  if (!p) return;
  await repo.createPromise({ employeeId: emp.id, text, dueAt: tashkentToDate(p.dueDate, p.dueTime ?? '18:00'), source: 'comment' });
}

/** Ходимнинг бугунги фоизи (бот жавоби учун) */
export async function todayPct(ctx: Ctx, emp: Employee): Promise<number | null> {
  const ts = await repo.dayTasks(emp.id, ctx.today);
  return evaluateDay(ts.map(toLite), { submittedAtHM: ctx.hm }, ctx.today, ctx.today, ctx.hm, emp.isLeader, ctx.settings).pct;
}

/* ---------------- AI вердиктлар (worker, ҳар 30 дақиқа) ---------------- */
export async function refreshVerdicts(ctx: Ctx): Promise<boolean> {
  if (!aiEnabled()) return false;
  const problems = await syncIssues(ctx);
  const issues = (await repo.listIssues()).filter((i) => !i.directorAction || i.status === 'ESCALATED');
  if (!issues.length) { await repo.saveSummary('VERDICT', ctx.today, 'all', '', { items: [], branchLines: {} }); return true; }
  const byTask = new Map(problems.map((p) => [p.task.id, p]));
  const facts = {
    today: ctx.today, now: ctx.hm, financeName: ctx.finance ? firstName(ctx.finance.fullName) : null,
    issues: issues.map((i) => {
      const p = i.taskId ? byTask.get(i.taskId) : undefined;
      const emp = ctx.byId.get(i.raisedById ?? '');
      const manager = emp?.managerId ? ctx.byId.get(emp.managerId) : null;
      return {
        issueId: i.id, employee: emp ? firstName(emp.fullName) : null, role: emp?.role, branch: branchName(ctx, i.branchId),
        manager: manager ? { name: firstName(manager.fullName), isDirector: manager.isDirector } : null, severity: i.severity, title: i.title,
        task: p ? { title: p.task.title, dueTime: p.task.dueTime, status: p.live, value: p.task.value, comment: p.task.comment, repeatsThisWeek: p.rec, critical: p.task.critical } : null,
      };
    }),
    branches: ctx.branches.map((b) => ({ id: b.id, name: b.name })),
  };
  const r = await aiBranchVerdict(facts);
  if (!r) return false;
  const branchLines: Record<string, string> = {};
  for (const b of ctx.branches) if (r.branchLine.includes(b.name)) branchLines[b.id] = r.branchLine;
  await repo.saveSummary('VERDICT', ctx.today, 'all', r.branchLine, { items: r.items, branchLines });
  return true;
}

export const helpers = { colorOfPct, weekday, SERIOUS, isWorkday, mondayOf };
export type { TaskLite };
