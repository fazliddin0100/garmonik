import 'server-only';
import {
  answerCallbackQuery, clearTelegramKeyboard, editTelegramMessage, getTelegramFileUrl, sendTelegramMessage, sendWithMarkup,
} from '@/lib/telegram/bot';
import * as repo from '@/lib/jamoa/repository';
import { addDays, firstName, humanDate, isHM, isIsoDate, shortDate, tashkentToDate } from '@/lib/jamoa/rules';
import { aiEnabled, aiParseCommand, aiParseReport } from '@/lib/jamoa/ai';
import { confirmKb, promiseKb, taskKb } from '@/lib/jamoa/notify';
import { BTN, ICON, T } from '@/lib/jamoa/texts';
import { applyParsedReport, loadCtx, promiseFromComment, raiseProblem, sendTask, todayPct, type Ctx } from '@/lib/jamoa/service';
import type { Employee } from '@/lib/jamoa/types';

/**
 * Жамоа бот оқимлари (ТЗ, 9-бўлим). Garmonik Telegram webhook'ининг бошида чақирилади:
 * чат Жамоа ходимига уланган бўлса — шу ерда қайта ишланади ва true қайтади; акс ҳолда false (эски оқим давом этади).
 */
export type JamoaUpdate = {
  callback_query?: { id?: string; data?: string; from?: { id?: number }; message?: { message_id?: number; chat?: { id?: number } } };
  message?: {
    message_id?: number; chat?: { id?: number; type?: string }; text?: string; caption?: string;
    photo?: { file_id?: string; file_size?: number }[]; reply_to_message?: { message_id?: number }; from?: { id?: number };
  };
};

const INVITE_RE = /^\/start(?:@\w+)?\s+([A-Za-z0-9]{8})$/;

function menuMarkup(e: Employee) {
  const rows: { text: string }[][] = [[{ text: BTN.plan }, { text: BTN.report }]];
  if (e.isLeader || e.isDirector) rows.push([{ text: BTN.assign }, { text: BTN.panel }]);
  return { keyboard: rows, resize_keyboard: true, is_persistent: true };
}
const reply = (chatId: number, text: string, e?: Employee) => (e ? sendWithMarkup(chatId, text, menuMarkup(e)) : sendTelegramMessage(chatId, text));
const inline = (chatId: number, text: string, kb: { text: string; callbackData: string }[][]) => sendTelegramMessage(chatId, text, { inlineKeyboard: kb });
const isNo = (t: string) => /^(йўқ|йук|yo'?q|yoq|нет|-)$/i.test(t.trim());

export async function handleJamoaUpdate(update: JamoaUpdate): Promise<boolean> {
  return repo.onJamoaDb(async () => {
    const cb = update.callback_query;
    if (cb?.id && cb.data && /^j[tipc]:/.test(cb.data)) {
      await handleCallback(cb);
      return true;
    }
    const msg = update.message;
    const chatId = msg?.chat?.id;
    if (!msg || !chatId || msg.chat?.type !== 'private') return false;
    const text = (msg.text ?? msg.caption ?? '').trim();

    const m = INVITE_RE.exec(text);
    if (m && (await repo.hasInviteCode(m[1]))) {
      const emp = await repo.linkTelegram(m[1], chatId);
      if (emp) await reply(chatId, T.welcome(firstName(emp.fullName)), emp);
      return true;
    }
    const emp = await repo.findEmployeeByTelegram(chatId);
    if (!emp) return false;
    const ctx = await loadCtx();

    if (/^\/start(?:@\w+)?$/.test(text)) { await reply(chatId, T.welcome(firstName(emp.fullName)), emp); return true; }
    if (text === BTN.plan) { await showPlan(ctx, emp, chatId); return true; }
    if (text === BTN.report) { await startEvening(ctx, emp, chatId); return true; }
    if (text === BTN.panel) { await reply(chatId, T.panel, emp); return true; }
    if (text === BTN.assign && (emp.isLeader || emp.isDirector)) {
      await repo.setBotState(chatId, { step: 'assign', stage: 'who' });
      await sendTelegramMessage(chatId, aiEnabled() ? 'Топшириқни ёзинг: «Аъзамга эртагача кондиционерни тузаттириш». Ёрдамчи тушуниб, тасдиқ учун кўрсатади.' : T.assignWho);
      return true;
    }
    if (text === '/bekor' || text === '/cancel') { await repo.setBotState(chatId, { step: 'idle' }); await reply(chatId, 'Бекор қилинди.', emp); return true; }

    // Reply орқали саволга жавоб
    const replyTo = msg.reply_to_message?.message_id;
    if (replyTo && text) {
      const q = await repo.findQuestionByReply(emp.id, replyTo);
      if (q) {
        await repo.answerQuestion(q.id, text);
        await notifyAsker(ctx, emp, q.fromId, q.text, text);
        await sendTelegramMessage(chatId, T.thanks);
        return true;
      }
    }

    if (msg.photo?.length) { await handlePhoto(ctx, emp, chatId, msg.photo, text); return true; }
    if (!text) return true;
    await handleText(ctx, emp, chatId, text);
    return true;
  });
}

async function notifyAsker(ctx: Ctx, emp: Employee, fromId: string | null, q: string, a: string) {
  if (!fromId) return;
  const chat = await repo.employeeChatId(fromId);
  if (chat) await sendTelegramMessage(chat, `💬 ${firstName(emp.fullName)} жавоб берди:\n«${q}»\n→ ${a}`);
}

/* ---------- 📋 Режам ---------- */
export async function showPlan(ctx: Ctx, emp: Employee, chatId: number) {
  const list = await repo.morningTasks(emp.id, ctx.today);
  if (!list.length) { await reply(chatId, T.noTasks, emp); return; }
  const lines = list.map((t) => `${ICON[t.status]} ${t.dueTime} ${t.title}${t.critical ? ' ❗' : ''}`);
  const kb = list.filter((t) => t.status === 'PENDING').slice(0, 8).map((t) => [{ text: `${t.dueTime} ${t.title.slice(0, 28)}`, callbackData: `jt:${t.id}:open` }]);
  await inline(chatId, `Бугунги режа\n\n${lines.join('\n')}\n\nОлдинроқ бажарган бўлсангиз — пастдан танлаб белгиланг.`, kb);
}

/* ---------- 📝 Ҳисобот (кечки) ---------- */
export async function startEvening(ctx: Ctx, emp: Employee, chatId: number) {
  if (emp.isLeader) {
    const kpis = (await repo.listKpis(emp.id)).slice(0, 3);
    await repo.setBotState(chatId, { step: 'leader-evening', index: 0, answers: [] });
    await sendTelegramMessage(chatId, `${T.leaderEveningIntro}\n1) ${kpis[0] ? `${kpis[0].name} (${kpis[0].unit})?` : T.leaderWin}`);
    return;
  }
  const open = (await repo.dayTasks(emp.id, ctx.today)).filter((t) => t.status === 'PENDING');
  if (open.length) {
    await sendTelegramMessage(chatId, T.eveningIntro);
    for (const t of open) await inline(chatId, T.ask(t.dueTime, t.title), taskKb(t.id));
  }
  await repo.setBotState(chatId, { step: 'evening-note' });
  await sendTelegramMessage(chatId, T.eveningNote);
}

/* ---------- тугмалар ---------- */
async function handleCallback(cb: NonNullable<JamoaUpdate['callback_query']>) {
  const chatId = cb.message?.chat?.id ?? cb.from?.id;
  const msgId = cb.message?.message_id;
  const data = cb.data ?? '';
  if (!chatId) { await answerCallbackQuery(cb.id!, ''); return; }
  const emp = await repo.findEmployeeByTelegram(chatId);
  if (!emp) { await answerCallbackQuery(cb.id!, T.notLinked); return; }
  const ctx = await loadCtx();

  let m = /^jt:([0-9a-f-]{36}):(open|DONE|PARTIAL|NOT_DONE)$/.exec(data);
  if (m) {
    const t = await repo.getTask(m[1]);
    if (!t || t.employeeId !== emp.id) { await answerCallbackQuery(cb.id!, 'Бу вазифа сизга тегишли эмас'); return; }
    if (m[2] === 'open') { await answerCallbackQuery(cb.id!, ''); await inline(chatId, T.ask(t.dueTime, t.title), taskKb(t.id)); return; }
    const status = m[2] as 'DONE' | 'PARTIAL' | 'NOT_DONE';
    await repo.setTaskStatus(t.id, status);
    await answerCallbackQuery(cb.id!, 'Белгиланди');
    if (msgId) await editTelegramMessage(chatId, msgId, `${ICON[status]} ${t.dueTime} ${t.title}`);
    if (status === 'DONE') for (const i of await repo.listIssues()) if (i.taskId === t.id) await repo.updateIssue(i.id, { status: 'RESOLVED' });
    if (t.metricLabel && status !== 'NOT_DONE') {
      await repo.setBotState(chatId, { step: 'value', taskId: t.id, then: status === 'PARTIAL' ? 'comment' : 'next' });
      await sendTelegramMessage(chatId, T.askValue(t.metricLabel));
      return;
    }
    if (status !== 'DONE') { await repo.setBotState(chatId, { step: 'comment', taskId: t.id }); await sendTelegramMessage(chatId, T.askReason); }
    return;
  }
  m = /^ji:([0-9a-f-]{36}):(ok|more|dir)$/.exec(data);
  if (m) {
    const issue = await repo.getIssue(m[1]);
    if (!issue || issue.ownerId !== emp.id) { await answerCallbackQuery(cb.id!, 'Топилмади'); return; }
    if (m[2] === 'ok') await repo.updateIssue(issue.id, { status: 'RESOLVED' });
    if (m[2] === 'more') await repo.updateIssue(issue.id, { dueAt: new Date(new Date(issue.dueAt).getTime() + 24 * 3600e3), status: 'OPEN' });
    if (m[2] === 'dir') await repo.updateIssue(issue.id, { status: 'ESCALATED' });
    await answerCallbackQuery(cb.id!, 'Қабул қилинди');
    if (msgId) await clearTelegramKeyboard(chatId, msgId);
    return;
  }
  m = /^jp:([0-9a-f-]{36}):(KEPT|BROKEN)$/.exec(data);
  if (m) {
    await repo.setPromiseStatus(m[1], m[2] as 'KEPT' | 'BROKEN');
    await answerCallbackQuery(cb.id!, 'Ёзиб олдим');
    if (msgId) await clearTelegramKeyboard(chatId, msgId);
    return;
  }
  m = /^jc:(assign):(yes|no)$/.exec(data);
  if (m) {
    const st = await repo.getBotState(chatId);
    await answerCallbackQuery(cb.id!, '');
    if (msgId) await clearTelegramKeyboard(chatId, msgId);
    if (st.step !== 'assign' || st.stage !== 'confirm' || !st.toId || !st.text) { await repo.setBotState(chatId, { step: 'idle' }); return; }
    if (m[2] === 'no') { await repo.setBotState(chatId, { step: 'assign', stage: 'who' }); await sendTelegramMessage(chatId, T.assignWho); return; }
    await finishAssign(ctx, emp, chatId, { toId: st.toId, text: st.text, dueDate: st.dueDate ?? addDays(ctx.today, 1), dueTime: st.dueTime ?? '17:00', critical: !!st.critical });
    return;
  }
  await answerCallbackQuery(cb.id!, '');
}

/* ---------- матн: ҳолатга қараб ---------- */
async function handleText(ctx: Ctx, emp: Employee, chatId: number, text: string) {
  const st = await repo.getBotState(chatId);
  switch (st.step) {
    case 'value': {
      await repo.setTaskField(st.taskId, 'value', text.slice(0, 60));
      const t = await repo.getTask(st.taskId);
      if (t?.metricLabel && emp.isLeader) {
        const k = (await repo.listKpis(emp.id)).find((x) => x.name === t.metricLabel);
        if (k) await repo.upsertKpiValue(k.id, ctx.today, text);
      }
      if (st.then === 'comment') { await repo.setBotState(chatId, { step: 'comment', taskId: st.taskId }); await sendTelegramMessage(chatId, T.askReason); return; }
      await repo.setBotState(chatId, { step: 'idle' });
      await sendTelegramMessage(chatId, T.thanks);
      return;
    }
    case 'comment':
      await repo.setTaskField(st.taskId, 'comment', text.slice(0, 300));
      await promiseFromComment(ctx, emp, text);
      await repo.setBotState(chatId, { step: 'idle' });
      await sendTelegramMessage(chatId, T.thanks);
      return;
    case 'answer': {
      const q = await repo.answerQuestion(st.questionId, text);
      if (q) await notifyAsker(ctx, emp, q.fromId, q.text, text);
      await repo.setBotState(chatId, { step: 'idle' });
      await sendTelegramMessage(chatId, T.thanks);
      return;
    }
    case 'evening-note': {
      const note = isNo(text) ? null : text.slice(0, 2000);
      await repo.upsertReport(emp.id, ctx.today, { submittedAt: new Date(), note });
      if (note) await raiseProblemIfAny(ctx, emp, note);
      await repo.setBotState(chatId, { step: 'idle' });
      await reply(chatId, T.eveningDone(await todayPct(ctx, emp)), emp);
      return;
    }
    case 'leader-morning':
      await repo.upsertReport(emp.id, ctx.today, { morningTop3: text.split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 3) });
      await repo.setBotState(chatId, { step: 'idle' });
      await sendTelegramMessage(chatId, T.thanks);
      return;
    case 'leader-evening': {
      const kpis = (await repo.listKpis(emp.id)).slice(0, 3);
      const qs = [...kpis.map((k) => `${k.name} (${k.unit})?`), T.leaderWin, T.leaderProblem];
      const answers = [...st.answers, text];
      if (answers.length < qs.length) {
        await repo.setBotState(chatId, { step: 'leader-evening', index: answers.length, answers });
        await sendTelegramMessage(chatId, `${answers.length + 1}) ${qs[answers.length]}`);
        return;
      }
      const numbers: Record<string, string> = {};
      for (let i = 0; i < kpis.length; i++) { numbers[kpis[i].name] = answers[i]; await repo.upsertKpiValue(kpis[i].id, ctx.today, answers[i]); }
      const problem = isNo(answers.at(-1)!) ? null : answers.at(-1)!;
      await repo.upsertReport(emp.id, ctx.today, { submittedAt: new Date(), numbers, win: answers.at(-2) ?? null, problem });
      if (problem) await raiseProblem(ctx, emp, problem);
      await repo.setBotState(chatId, { step: 'idle' });
      await reply(chatId, T.eveningDone(await todayPct(ctx, emp)), emp);
      return;
    }
    case 'leader-weekly': {
      const monday = ctx.today.slice(0, 10);
      if (st.stage === 'score') {
        const score = Number(text.replace(/[^\d]/g, ''));
        if (!(score >= 1 && score <= 5)) { await sendTelegramMessage(chatId, '1 дан 5 гача рақам ёзинг.'); return; }
        await repo.setBotState(chatId, { step: 'leader-weekly', stage: 'plan', score });
        await sendTelegramMessage(chatId, T.leaderWeeklyPlan);
        return;
      }
      const { mondayOf } = await import('@/lib/jamoa/rules');
      await repo.setWeeklySelf(emp.id, mondayOf(monday), st.score ?? null, text.slice(0, 1000));
      await repo.setBotState(chatId, { step: 'idle' });
      await reply(chatId, T.thanks, emp);
      return;
    }
    case 'assign':
      await handleAssign(ctx, emp, chatId, st, text);
      return;
    case 'clarify':
      await repo.setBotState(chatId, { step: 'idle' });
      await freeText(ctx, emp, chatId, `${st.question}\nЖавоб: ${text}`);
      return;
    default:
      await freeText(ctx, emp, chatId, text);
  }
}

async function raiseProblemIfAny(ctx: Ctx, emp: Employee, note: string) {
  if (/муаммо|тугаяпти|тугади|бузил|келмади|ишламаяпти|йўқ|носоз|етишмайди/i.test(note)) await raiseProblem(ctx, emp, note);
}

/** Эркин матн → ёрдамчи таҳлили (ТЗ 6, parseReport) */
async function freeText(ctx: Ctx, emp: Employee, chatId: number, text: string, image?: { mediaType: 'image/jpeg' | 'image/png'; base64: string }) {
  const tasks = await repo.dayTasks(emp.id, ctx.today);
  if (aiEnabled() && (tasks.length || image)) {
    const parsed = await aiParseReport({
      today: ctx.today, weekday: humanDate(ctx.today), employee: firstName(emp.fullName),
      tasks: tasks.map((t) => ({ taskId: t.id, time: t.dueTime, title: t.title, metricLabel: t.metricLabel, status: t.status })),
      text,
    }, image);
    if (parsed) {
      if (parsed.confidence === 'low' && parsed.clarifyQuestion) {
        await repo.setBotState(chatId, { step: 'clarify', question: text });
        await sendTelegramMessage(chatId, parsed.clarifyQuestion);
        return;
      }
      await applyParsedReport(ctx, emp, parsed);
      const byId = new Map(tasks.map((t) => [t.id, t]));
      const lines = parsed.tasks.map((t) => { const x = byId.get(t.taskId); return x ? `${ICON[t.status]} ${x.dueTime} ${x.title}${t.value ? ` — ${t.value}` : ''}` : null; }).filter(Boolean);
      const extra = [...parsed.problems.map((p) => `⚠️ Муаммо: ${p}`), ...parsed.promises.map((p) => `🤝 Ваъда: ${p.text} (${shortDate(p.dueDate)}${p.dueTime ? ' ' + p.dueTime : ''})`)];
      await reply(chatId, [T.parsedIntro, ...lines, ...extra, '', 'Нотўғри бўлса «📋 Режам» орқали тузатинг.'].join('\n'), emp);
      return;
    }
  }
  // AI йўқ: оддий изоҳ сифатида сақлаймиз
  await repo.upsertReport(emp.id, ctx.today, { note: text.slice(0, 2000) });
  await raiseProblemIfAny(ctx, emp, text);
  await reply(chatId, T.received, emp);
}

async function handlePhoto(ctx: Ctx, emp: Employee, chatId: number, photos: { file_id?: string; file_size?: number }[], caption: string) {
  const best = [...photos].sort((a, b) => (b.file_size ?? 0) - (a.file_size ?? 0))[0];
  if (!best?.file_id) return;
  await repo.upsertReport(emp.id, ctx.today, { photoFileId: best.file_id });
  if (!aiEnabled()) { await reply(chatId, 'Суратни қабул қилдим.', emp); return; }
  try {
    const url = await getTelegramFileUrl(best.file_id);
    if (!url) throw new Error('file url');
    const res = await fetch(url, { signal: AbortSignal.timeout(15_000) });
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length > 4_000_000) throw new Error('катта сурат');
    await freeText(ctx, emp, chatId, caption || 'Журнал сурати', { mediaType: 'image/jpeg', base64: buf.toString('base64') });
  } catch (e) {
    console.warn('jamoa photo:', (e as Error).message);
    await reply(chatId, 'Суратни қабул қилдим, лекин ўқий олмадим. Қисқача матн билан ёзинг.', emp);
  }
}

/* ---------- ➕ Топшириқ (раҳбар) ---------- */
function canAct(leader: Employee, target: Employee, all: Employee[]): boolean {
  if (leader.isDirector || leader.scope === 'ALL') return true;
  if (leader.scope === 'BRANCH') return target.branchId === leader.branchId && !target.isDirector;
  if (leader.scope === 'TEAM') return target.managerId === leader.id || (all.find((x) => x.id === target.managerId)?.managerId === leader.id);
  return false;
}
function findByName(ctx: Ctx, leader: Employee, text: string): Employee | null {
  const t = text.toLowerCase().replace(/(га|дан|нинг|ни|ga|dan|ning|ni)$/u, '');
  const hits = ctx.employees.filter((e) => !e.isDirector && canAct(leader, e, ctx.employees) && e.fullName.toLowerCase().split(/\s+/).some((w) => w.startsWith(t.slice(0, Math.max(3, t.length)))));
  return hits.length === 1 ? hits[0] : null;
}
function parseWhen(text: string, today: string): { dueDate: string; dueTime: string } | null {
  const t = text.toLowerCase();
  const time = /(\d{1,2})[:.](\d{2})/.exec(t);
  const hm = time ? `${time[1].padStart(2, '0')}:${time[2]}` : '17:00';
  if (!isHM(hm)) return null;
  const dm = /(\d{1,2})\.(\d{1,2})(?!\d)/.exec(t.replace(time?.[0] ?? '', ''));
  if (/эртага|ertaga/.test(t)) return { dueDate: addDays(today, 1), dueTime: hm };
  if (/бугун|bugun/.test(t)) return { dueDate: today, dueTime: hm };
  if (/индинга|indinga/.test(t)) return { dueDate: addDays(today, 2), dueTime: hm };
  const nd = /(\d+)\s*кун/.exec(t);
  if (nd) return { dueDate: addDays(today, Number(nd[1])), dueTime: hm };
  if (dm) { const d = `${today.slice(0, 4)}-${dm[2].padStart(2, '0')}-${dm[1].padStart(2, '0')}`; if (isIsoDate(d)) return { dueDate: d, dueTime: hm }; }
  return null;
}
async function handleAssign(ctx: Ctx, leader: Employee, chatId: number, st: Extract<repo.BotState, { step: 'assign' }>, text: string) {
  if (st.stage === 'who') {
    if (aiEnabled() && text.split(/\s+/).length >= 3) {
      const parsed = await aiParseCommand({
        today: ctx.today, weekday: humanDate(ctx.today), command: text,
        employees: ctx.employees.filter((e) => !e.isDirector && canAct(leader, e, ctx.employees)).map((e) => ({ id: e.id, name: e.fullName, role: e.role })),
      });
      if (parsed?.employeeId && ctx.byId.get(parsed.employeeId)) {
        const to = ctx.byId.get(parsed.employeeId)!;
        if (parsed.kind === 'question') {
          const { sendQuestion } = await import('@/lib/jamoa/service');
          await sendQuestion(ctx, { toId: to.id, text: parsed.text, fromId: leader.id });
          await repo.setBotState(chatId, { step: 'idle' });
          await reply(chatId, `❓ ${firstName(to.fullName)}дан сўралди: «${parsed.text}». Жавоб келганда хабар бераман.`, leader);
          return;
        }
        const dueDate = parsed.dueDate ?? addDays(ctx.today, 1);
        const dueTime = parsed.dueTime ?? '17:00';
        await repo.setBotState(chatId, { step: 'assign', stage: 'confirm', toId: to.id, text: parsed.text, dueDate, dueTime, critical: parsed.critical });
        await inline(chatId, `${T.parsedIntro}\n📌 ${to.fullName}\n${parsed.text}\nМуддат: ${humanDate(dueDate)}, ${dueTime}${parsed.critical ? '\n❗ муҳим' : ''}`, confirmKb('assign'));
        return;
      }
    }
    const to = findByName(ctx, leader, text.split(/\s+/)[0] ?? text);
    if (!to) { await sendTelegramMessage(chatId, T.notFound); return; }
    await repo.setBotState(chatId, { step: 'assign', stage: 'text', toId: to.id });
    await sendTelegramMessage(chatId, T.assignText);
    return;
  }
  if (st.stage === 'text') {
    await repo.setBotState(chatId, { ...st, stage: 'when', text: text.slice(0, 400) });
    await sendTelegramMessage(chatId, T.assignWhen);
    return;
  }
  if (st.stage === 'when') {
    const w = parseWhen(text, ctx.today);
    if (!w) { await sendTelegramMessage(chatId, T.assignWhen); return; }
    await finishAssign(ctx, leader, chatId, { toId: st.toId!, text: st.text!, ...w, critical: false });
    return;
  }
  await sendTelegramMessage(chatId, 'Тасдиқ тугмасини босинг ёки /bekor.');
}
async function finishAssign(ctx: Ctx, leader: Employee, chatId: number, a: { toId: string; text: string; dueDate: string; dueTime: string; critical: boolean }) {
  const to = ctx.byId.get(a.toId);
  await repo.setBotState(chatId, { step: 'idle' });
  if (!to) { await reply(chatId, T.notFound, leader); return; }
  await sendTask(ctx, { toId: to.id, text: a.text, dueDate: a.dueDate, dueTime: a.dueTime, critical: a.critical, fromId: leader.id });
  await reply(chatId, T.assignDone(firstName(to.fullName), a.dueDate, a.dueTime), leader);
}

/* ---------- worker учун экспорт ---------- */
export { promiseKb };
export const promiseDue = (d: Date) => tashkentToDate(d.toISOString().slice(0, 10), '18:00');
