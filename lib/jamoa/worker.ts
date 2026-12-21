import 'server-only';
import * as repo from '@/lib/jamoa/repository';
import { addDays, canNotifyNow, evaluateDay, evaluateWeek, firstName, isWorkday, minutes, mondayOf, tashkentNow, weekday } from '@/lib/jamoa/rules';
import { aiDailySummary, aiEnabled, aiOneOnOne, aiWeeklySummary } from '@/lib/jamoa/ai';
import { pause, promiseKb, sendTo, taskKb } from '@/lib/jamoa/notify';
import { T } from '@/lib/jamoa/texts';
import { loadCtx, refreshVerdicts, syncIssues, type Ctx } from '@/lib/jamoa/service';

/**
 * Жамоа — жадвал бўйича ишлар (ТЗ, 11-бўлим). Сервер crontab ҳар дақиқа /api/jamoa/cron ни чақиради.
 * Ҳар бир иш такрор чақирилса ҳам зарарсиз: «кунига бир марта» ишлар jamoa_settings да белгиланади,
 * вазифа саволлари asked_at/reminded_at билан текширилади.
 */
type Result = Record<string, number | string | boolean>;

/** Иш бугун бажарилмаган бўлса ва вақт ойнаси (time .. time+30 дақиқа) ичида бўлсак — true ва белгилайди */
async function once(ctx: Ctx, name: string, time: string, windowMin = 30): Promise<boolean> {
  const n = minutes(ctx.hm);
  const a = minutes(time);
  if (n < a || n >= a + windowMin) return false;
  const done = await repo.getSetting<string>(`job:${name}`);
  if (done === ctx.today) return false;
  await repo.setSetting(`job:${name}`, ctx.today);
  return true;
}
async function every(ctx: Ctx, name: string, minutesGap: number): Promise<boolean> {
  const last = await repo.getSetting<string>(`job:${name}`);
  if (last && Date.now() - new Date(last).getTime() < minutesGap * 60e3) return false;
  await repo.setSetting(`job:${name}`, new Date().toISOString());
  return true;
}

const staffWithTg = (ctx: Ctx, leaders?: boolean) =>
  ctx.employees.filter((e) => !e.isDirector && e.telegramLinked && (leaders === undefined || e.isLeader === leaders));

export async function runJamoaCron(): Promise<Result> {
  return repo.onJamoaDb(async () => {
    const ctx = await loadCtx();
    const out: Result = { date: ctx.today, hm: ctx.hm };
    const workday = isWorkday(ctx.today, ctx.settings);
    const safe = async (name: string, fn: () => Promise<unknown>) => {
      try { const r = await fn(); if (r !== undefined) out[name] = r as number | string | boolean; } catch (e) { out[name] = 'xato: ' + (e as Error).message; console.error(`jamoa cron ${name}:`, e); }
    };

    // 06:50 ва ҳар 30 дақиқа — бугунги вазифалар
    if (workday) await safe('generate', async () => ((await every(ctx, 'generate', 30)) ? repo.generateDay(ctx.today, ctx.settings) : undefined));
    // 07:00 — эрталабки режа
    if (workday) await safe('morning', async () => {
      if (!(await once(ctx, 'morning', '07:00', 60))) return undefined;
      await repo.generateDay(ctx.today, ctx.settings);
      let n = 0;
      for (const e of staffWithTg(ctx)) {
        const list = await repo.morningTasks(e.id, ctx.today);
        if (!list.length) continue;
        const lines = list.map((t) => `${t.dueTime} ${t.title}${t.critical ? ' ❗' : ''}`).join('\n');
        if (await sendTo(await repo.employeeChatId(e.id), T.morning(firstName(e.fullName), lines))) n++;
        await pause();
      }
      return n;
    });
    // ҳар дақиқа — вақти келган вазифага савол, 60 дақиқадан кейин эслатма
    if (workday && canNotifyNow(ctx.hm, 0, ctx.settings)) await safe('askDue', async () => {
      let n = 0;
      for (const t of await repo.dueTasks(ctx.today, ctx.hm)) {
        const late = minutes(ctx.hm) - minutes(t.dueTime);
        if (!t.askedAt) { await sendTo(t.chatId, T.ask(t.dueTime, t.title), taskKb(t.id)); await repo.markTaskAsked(t.id, 'asked_at'); n++; }
        else if (late >= ctx.settings.lateAfterMin && !t.remindedAt) { await sendTo(t.chatId, '⏰ ' + T.ask(t.dueTime, t.title), taskKb(t.id)); await repo.markTaskAsked(t.id, 'reminded_at'); n++; }
      }
      // доимий саволлар
      for (const r of await repo.recurringDue(ctx.today, ctx.hm)) {
        const q = await repo.createQuestion({ toId: r.employeeId, fromId: ctx.director?.id ?? null, kind: 'QUESTION', text: r.text, recurringId: r.id });
        const mid = await sendTo(r.chatId, T.question(ctx.director ? firstName(ctx.director.fullName) : 'Директор', r.text));
        if (mid) await repo.setQuestionMessageId(q.id, mid);
        await repo.markRecurringSent(r.id, ctx.today);
        n++;
      }
      // ваъда муддати
      for (const p of await repo.promisesDue()) {
        await sendTo(p.chatId, T.promiseCheck(p.text), promiseKb(p.id));
        await repo.markPromiseChecked(p.id);
        n++;
      }
      // савол 2 соат жавобсиз → эслатма (бир марта)
      const reminded = (await repo.getSetting<string[]>('q_reminded')) ?? [];
      const next = [...reminded];
      for (const q of await repo.unansweredQuestions(2)) {
        if (reminded.includes(q.id)) continue;
        await sendTo(q.chatId, T.questionRemind(q.fromName ? firstName(q.fromName) : 'Директор', q.text));
        next.push(q.id);
        n++;
      }
      if (next.length !== reminded.length) await repo.setSetting('q_reminded', next.slice(-200));
      return n;
    });
    // ҳар 5 дақиқа — масалалар ва эскалация (ТЗ 5.5)
    await safe('escalate', async () => {
      if (!(await every(ctx, 'escalate', 5))) return undefined;
      if (workday) await syncIssues(ctx);
      return repo.escalateDueIssues();
    });
    // ҳар 30 дақиқа — AI вердиктлар (иш вақтида)
    if (workday && aiEnabled() && minutes(ctx.hm) >= minutes('08:00') && minutes(ctx.hm) <= minutes('20:00')) {
      await safe('verdicts', async () => ((await every(ctx, 'verdicts', 30)) ? refreshVerdicts(ctx) : undefined));
    }
    // 08:30 — раҳбар эрталаб
    if (workday) await safe('leaderMorning', async () => {
      if (!(await once(ctx, 'leaderMorning', '08:30'))) return undefined;
      let n = 0;
      for (const e of staffWithTg(ctx, true)) { await repo.setBotState((await repo.employeeChatId(e.id))!, { step: 'leader-morning' }); if (await sendTo(await repo.employeeChatId(e.id), T.leaderMorning)) n++; }
      return n;
    });
    // 17:00 ходим, 18:00 раҳбар — кечки ҳисобот
    if (workday) await safe('evening', async () => {
      if (!(await once(ctx, 'evening', '17:00'))) return undefined;
      let n = 0;
      for (const e of staffWithTg(ctx, false)) {
        const chat = await repo.employeeChatId(e.id);
        if (!chat) continue;
        const open = (await repo.dayTasks(e.id, ctx.today)).filter((t) => t.status === 'PENDING');
        if (open.length) { await sendTo(chat, T.eveningIntro); for (const t of open) await inlineAsk(chat, t.id, t.dueTime, t.title); }
        await repo.setBotState(chat, { step: 'evening-note' });
        await sendTo(chat, T.eveningNote);
        n++;
        await pause();
      }
      return n;
    });
    if (workday) await safe('leaderEvening', async () => {
      if (!(await once(ctx, 'leaderEvening', '18:00'))) return undefined;
      let n = 0;
      for (const e of staffWithTg(ctx, true)) {
        const chat = await repo.employeeChatId(e.id);
        if (!chat) continue;
        const kpi = (await repo.listKpis(e.id))[0];
        await repo.setBotState(chat, { step: 'leader-evening', index: 0, answers: [] });
        await sendTo(chat, `${T.leaderEveningIntro}\n1) ${kpi ? `${kpi.name} (${kpi.unit})?` : T.leaderWin}`);
        n++;
      }
      return n;
    });
    // 18:30 — ҳисобот бермаганларга эслатма
    if (workday) await safe('remind', async () => {
      if (!(await once(ctx, 'remind', '18:30'))) return undefined;
      let n = 0;
      for (const e of await repo.reportsMissing(ctx.today)) { if (await sendTo(await repo.employeeChatId(e.id), T.reportRemind)) n++; }
      return n;
    });
    // 19:30 — кун якуни хулосаси (AI) ва ҳисобот бермаганлар
    if (workday) await safe('dailySummary', async () => {
      if (!(await once(ctx, 'dailySummary', '19:30', 60))) return undefined;
      return dailySummary(ctx);
    });
    // шанба 17:00 — раҳбар ҳафта якуни саволи
    if (weekday(ctx.today) === 5) await safe('leaderWeekly', async () => {
      if (!(await once(ctx, 'leaderWeekly', '17:00'))) return undefined;
      let n = 0;
      for (const e of staffWithTg(ctx, true)) { const chat = await repo.employeeChatId(e.id); if (!chat) continue; await repo.setBotState(chat, { step: 'leader-weekly', stage: 'score' }); await sendTo(chat, T.leaderWeekly); n++; }
      return n;
    });
    // шанба 20:00 — ҳафта якуни (статистика + AI)
    if (weekday(ctx.today) === 5) await safe('weeklyReview', async () => {
      if (!(await once(ctx, 'weeklyReview', '20:00', 60))) return undefined;
      return weeklyReview(ctx);
    });
    // ойнинг 25-куни 10:00 — раҳбарлар билан суҳбат режаси
    if (ctx.today.endsWith('-25')) await safe('oneOnOne', async () => {
      if (!(await once(ctx, 'oneOnOne', '10:00', 120))) return undefined;
      return oneOnOnePrep(ctx);
    });
    await repo.setSetting('worker_heartbeat', new Date().toISOString());
    return out;
  });
}

const inlineAsk = (chat: number, id: string, time: string, title: string) => sendTo(chat, T.ask(time, title), taskKb(id));

async function dailySummary(ctx: Ctx): Promise<string> {
  const tasks = await repo.tasksRange(ctx.today, ctx.today);
  const reports = await repo.reportsRange(ctx.today, ctx.today);
  const people = ctx.employees.filter((e) => !e.isDirector).map((e) => {
    const ts = tasks.get(e.id) ?? [];
    const rep = reports.get(`${e.id}|${ctx.today}`);
    const ev = evaluateDay(ts.map(repo.toLite), rep?.submittedAt ? { submittedAtHM: tashkentNow(new Date(rep.submittedAt)).hm } : null, ctx.today, ctx.today, '23:59', e.isLeader, ctx.settings);
    return {
      name: firstName(e.fullName), role: e.role, branch: e.branchId, pct: ev.pct, color: ev.color, submitted: ev.submitted, late: ev.late,
      failed: ts.filter((t) => t.status !== 'DONE').map((t) => ({ title: t.title, status: t.status, comment: t.comment })),
      win: rep?.win ?? null, problem: rep?.problem ?? null, note: rep?.note ?? null,
    };
  });
  let text: string | null = null;
  if (aiEnabled()) text = await aiDailySummary({ date: ctx.today, branches: ctx.branches.map((b) => ({ id: b.id, name: b.name })), people });
  if (!text) {
    text = ctx.branches.map((b) => {
      const ps = people.filter((p) => p.branch === b.id && p.pct != null);
      const avg = ps.length ? Math.round((ps.reduce((a, p) => a + (p.pct ?? 0), 0) / ps.length) * 100) : null;
      const red = ps.filter((p) => p.color === 'red').map((p) => p.name);
      return `${b.name} — ${avg == null ? 'маълумот йўқ' : avg >= 90 ? 'яхши' : avg >= 70 ? 'ўртача' : 'ёмон'}${avg == null ? '' : ` (${avg}%)`}.${red.length ? ` Қизил: ${red.join(', ')}.` : ''}`;
    }).join('\n') + `\nҲисобот бермаганлар: ${people.filter((p) => !p.submitted && p.pct != null).map((p) => p.name).join(', ') || 'йўқ'}.`;
  }
  await repo.saveSummary('DAILY', ctx.today, 'all', text);
  if (ctx.director) await sendTo(await repo.employeeChatId(ctx.director.id), `🌙 Кун якуни\n\n${text}`);
  return 'ok';
}

async function weeklyReview(ctx: Ctx): Promise<string> {
  const monday = mondayOf(ctx.today);
  const { weekPage } = await import('@/lib/jamoa/service');
  const page = await weekPage(ctx, monday);
  const facts = page.rows.map((r) => ({ name: r.employee.fullName, role: r.employee.role, branch: r.employee.branchId, avg: r.avg, red: r.red, bonus: r.bonus, control: r.control, recommendation: r.recommendation, self: r.selfAssessment, plan: r.nextWeekPlan }));
  let text: string | null = null;
  if (aiEnabled()) text = await aiWeeklySummary({ weekStart: monday, weekEnd: page.weekEnd, people: facts });
  if (!text) {
    const top = page.rows.slice(0, 3).map((r) => `${r.employee.fullName} ${Math.round((r.avg ?? 0) * 100)}%`).join(', ');
    text = `Энг яхши: ${top || '—'}.\nПремияга тавсия: ${page.rows.filter((r) => r.bonus).map((r) => r.employee.fullName).join(', ') || 'йўқ'}.\nСуҳбат керак: ${page.rows.filter((r) => r.control).map((r) => r.employee.fullName).join(', ') || 'йўқ'}.\nБу тавсиялар, қарор сизники.`;
  }
  await repo.saveSummary('WEEKLY', monday, 'all', text);
  if (ctx.director) await sendTo(await repo.employeeChatId(ctx.director.id), `📅 Ҳафта якуни\n\n${text}\n\nТасдиқлаш: Кунлик ҳисоботлар → Жамоа → Ҳафта якуни.`);
  return 'ok';
}

async function oneOnOnePrep(ctx: Ctx): Promise<number> {
  let n = 0;
  for (const e of ctx.employees.filter((x) => x.isLeader)) {
    const hist = await repo.weeklyHistory(e.id, 4);
    const kpis = await repo.listKpis(e.id);
    let points: string[] | null = null;
    if (aiEnabled()) points = await aiOneOnOne({ leader: e.fullName, role: e.role, weeks: hist, kpis: kpis.map((k) => ({ name: k.name, unit: k.unit, target: k.target, last: k.last })) });
    if (!points) points = ['Ойнинг ютуқлари', 'KPI натижалари', 'Такрорланган муаммолар', 'Раҳбарнинг сўровлари', 'Келаси ой учун 1–2 мақсад'];
    await repo.createOneOnOne(e.id, ctx.today, points);
    n++;
  }
  if (ctx.director && n) await sendTo(await repo.employeeChatId(ctx.director.id), `🗓 Ойлик суҳбатлар режаси тайёр (${n} раҳбар). Кунлик ҳисоботлар → Жамоа → Раҳбарлар.`);
  return n;
}

export const weekHelpers = { evaluateWeek, addDays };
