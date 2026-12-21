import type { NextRequest } from 'next/server';
import { JamoaError, readBody, str, uuidRe, withJamoa } from '@/lib/jamoa/api';
import * as repo from '@/lib/jamoa/repository';
import { aiEnabled } from '@/lib/jamoa/ai';
import { botScenarios } from '@/lib/jamoa/bot-demo';
import { showPlan, startEvening } from '@/lib/jamoa/bot';
import { sendTo, taskKb } from '@/lib/jamoa/notify';
import { firstName } from '@/lib/jamoa/rules';
import { BTN, T } from '@/lib/jamoa/texts';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Жамоа → Бот: ҳолат, статистика, ходимлар бўйича бот сессиялари ва намойиш сценарийлари */
export async function GET(request: NextRequest) {
  return withJamoa(request, async (ctx) => {
    const [states, stats, heartbeat] = await Promise.all([repo.botEmployeeStates(ctx.today), repo.botStats(ctx.today), repo.getSetting<string>('worker_heartbeat')]);
    const byId = new Map(states.map((s) => [s.employeeId, s]));
    return {
      today: ctx.today, nowHM: ctx.hm,
      botUsername: process.env.TELEGRAM_BOT_USERNAME?.trim().replace(/^@/, '') ?? null,
      webhookSecret: !!process.env.TELEGRAM_WEBHOOK_SECRET?.trim(),
      cronSecret: !!(process.env.JAMOA_CRON_SECRET ?? process.env.TELEGRAM_CRON_SECRET)?.trim(),
      ai: aiEnabled(), heartbeat,
      buttons: BTN, stats,
      employees: ctx.employees.filter((e) => !e.isDirector).map((e) => {
        const s = byId.get(e.id);
        return { id: e.id, fullName: e.fullName, role: e.role, branchId: e.branchId, isLeader: e.isLeader, telegramLinked: e.telegramLinked, inviteCode: e.inviteCode,
          step: s?.step ?? 'idle', askedToday: s?.askedToday ?? 0, openQuestions: s?.openQuestions ?? 0, reportedToday: s?.reportedToday ?? false };
      }),
      scenarios: botScenarios(ctx.today),
    };
  });
}

/**
 * Ботни қўлда ишлатиш (ҳақиқий хабар кетади):
 *  send   — ходимга матн; plan — бугунги режа; evening — кечки ҳисобот оқимини бошлаш;
 *  remind — ҳисобот эслатмаси; ask — вазифани ҳозир сўраш (taskId).
 */
export async function POST(request: NextRequest) {
  const b = await readBody(request);
  return withJamoa(request, async (ctx, actor) => {
    const action = str(b.action, 20);
    const employeeId = str(b.employeeId, 36);
    if (action === 'ask') {
      const taskId = str(b.taskId, 36);
      if (!uuidRe.test(taskId)) throw new JamoaError(400, 'Вазифа ID нотўғри');
      const t = await repo.getTask(taskId);
      if (!t) throw new JamoaError(404, 'Вазифа топилмади');
      const chat = await repo.employeeChatId(t.employeeId);
      if (!chat) throw new JamoaError(409, 'Ходим Telegram га уланмаган');
      const mid = await sendTo(chat, T.ask(t.dueTime, t.title), taskKb(t.id));
      if (!mid) throw new JamoaError(502, 'Telegram га юборилмади');
      await repo.markTaskAsked(t.id, 'asked_at');
      await repo.logAction({ actor, action: 'bot_ask', entity: 'task', entityId: t.id, label: `Бот ҳозир сўради: «${t.title}».` });
      return { ok: true };
    }
    if (!uuidRe.test(employeeId)) throw new JamoaError(400, 'Ходим ID нотўғри');
    const emp = ctx.byId.get(employeeId);
    if (!emp) throw new JamoaError(404, 'Ходим топилмади');
    const chat = await repo.employeeChatId(emp.id);
    if (!chat) throw new JamoaError(409, `${firstName(emp.fullName)} Telegram га уланмаган — аввал таклиф ҳаволасини юборинг`);
    let label = '';
    if (action === 'send') {
      const text = str(b.text, 1000);
      if (!text) throw new JamoaError(400, 'Матн керак');
      if (!(await sendTo(chat, text))) throw new JamoaError(502, 'Telegram га юборилмади');
      label = `${firstName(emp.fullName)}га бот орқали хабар: «${text.slice(0, 60)}».`;
    } else if (action === 'plan') {
      await repo.generateDay(ctx.today, ctx.settings);
      await showPlan(ctx, emp, chat);
      label = `${firstName(emp.fullName)}га бугунги режа юборилди.`;
    } else if (action === 'evening') {
      await startEvening(ctx, emp, chat);
      label = `${firstName(emp.fullName)}дан кечки ҳисобот сўралди.`;
    } else if (action === 'remind') {
      if (!(await sendTo(chat, T.reportRemind))) throw new JamoaError(502, 'Telegram га юборилмади');
      label = `${firstName(emp.fullName)}га ҳисобот эслатмаси юборилди.`;
    } else {
      throw new JamoaError(400, 'Амал нотўғри');
    }
    await repo.logAction({ actor, action: `bot_${action}`, entity: 'employee', entityId: emp.id, label });
    return { ok: true, label };
  });
}
