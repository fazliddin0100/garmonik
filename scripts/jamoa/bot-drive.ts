/**
 * Жамоа Telegram ботини қўлда бошқариш (локал синов): `npx tsx scripts/jamoa/bot-drive.ts <amal> [args]`
 * Фақат .env даги (синов) бот токени билан; хабарлар ҳақиқатан кетади. Ишлаб чиқариш серверида ишлатилмайди.
 *
 *  seed                      — намуна ходимлар/режалар (бор бўлса ўтказиб юборади)
 *  status                    — ходимлар, уланганлар, бугунги вазифалар
 *  invite <key>              — таклиф ҳаволаси (t.me/<bot>?start=KOD)
 *  relink <keyFrom> <keyTo>  — Telegram ID ни бошқа ходимга кўчириш (бир аккаунт билан ҳамма ролни синаш)
 *  send <key> <matn>         — оддий хабар
 *  plan <key>                — бугунги режани тузиш ва юбориш (☀️)
 *  ask <key>                 — биринчи очиқ вазифани ҳозир сўраш (✅/🟡/❌)
 *  evening <key>             — кечки ҳисобот оқими
 *  remind <key>              — ҳисобот эслатмаси
 *  question <key> <matн>     — директор саволи (Reply билан жавоб)
 *  task <key> <matn>         — топшириқ (эртага 17:00) + дарҳол сўраш
 *  promise <key> <matn>      — ваъда яратиш ва ҳозир текшириш (🤝)
 *  leader-morning <key>      — раҳбар: 3 муҳим иш
 *  issue <key>               — масала: раҳбарга ⚠️ хабар (ёки директорга)
 *  summary                   — кун якуни хулосаси директорга (🌙)
 *  cron                      — runJamoaCron() бир марта
 */
import { config } from 'dotenv';
config({ path: '.env.local' });
config({ path: '.env' });

import { closePool } from '@/lib/db';
import { query } from '@/lib/db/query';
import * as repo from '@/lib/jamoa/repository';
import { onJamoaDb } from '@/lib/jamoa/schema';
import { seedJamoa } from '@/lib/jamoa/seed';
import { loadCtx, sendQuestion, sendTask, syncIssues } from '@/lib/jamoa/service';
import { showPlan, startEvening } from '@/lib/jamoa/bot';
import { runJamoaCron } from '@/lib/jamoa/worker';
import { issueKb, promiseKb, sendTo, taskKb } from '@/lib/jamoa/notify';
import { addDays, firstName, slaHours, tashkentNow } from '@/lib/jamoa/rules';
import { T } from '@/lib/jamoa/texts';

const [action, a1, ...rest] = process.argv.slice(2);
const text = rest.join(' ');

async function emp(key: string) {
  const e = await repo.getEmployeeByKey(key);
  if (!e) throw new Error(`Ходим топилмади: ${key}`);
  return e;
}
async function chat(id: string) {
  const c = await repo.employeeChatId(id);
  if (!c) throw new Error('Ходим Telegram га уланмаган — аввал invite');
  return c;
}

async function main() {
  await onJamoaDb(async () => {
    const ctx = await loadCtx();
    switch (action) {
      case 'seed': {
        console.log(await seedJamoa({ force: false }));
        break;
      }
      case 'status': {
        const tasks = await repo.tasksRange(ctx.today, ctx.today);
        for (const e of ctx.employees) console.log(`${e.telegramLinked ? '🟢' : '⚪'} ${(e.key ?? '-').padEnd(11)} ${e.fullName.padEnd(24)} ${e.isDirector ? 'директор' : e.isLeader ? 'раҳбар' : 'ходим'} ${e.branchId ?? ''} вазифа: ${(tasks.get(e.id) ?? []).length}${e.inviteCode ? ` код: ${e.inviteCode}` : ''}`);
        break;
      }
      case 'invite': {
        const e = await emp(a1);
        const code = await repo.newInviteCode(e.id);
        const bot = (process.env.TELEGRAM_BOT_USERNAME ?? '').replace(/^@/, '');
        console.log(`https://t.me/${bot}?start=${code}`);
        console.log(`ёки ботга ёзинг: /start ${code}`);
        break;
      }
      case 'relink': {
        const from = await emp(a1);
        const to = await emp(rest[0]);
        const c = await chat(from.id);
        await repo.unlinkTelegram(from.id);
        await query(`update public.jamoa_employees set telegram_id = $2, invite_code = null, updated_at = now() where id = $1`, [to.id, String(c)]);
        await repo.setBotState(c, { step: 'idle' });
        console.log(`${firstName(from.fullName)} → ${firstName(to.fullName)}: Telegram кўчирилди`);
        break;
      }
      case 'send': {
        const e = await emp(a1);
        console.log('mid:', await sendTo(await chat(e.id), text));
        break;
      }
      case 'plan': {
        const e = await emp(a1);
        console.log('тузилди:', await repo.generateDay(ctx.today, ctx.settings));
        await showPlan(ctx, e, await chat(e.id));
        console.log('режа юборилди');
        break;
      }
      case 'ask': {
        const e = await emp(a1);
        const t = (await repo.morningTasks(e.id, ctx.today)).find((x) => x.status === 'PENDING');
        if (!t) throw new Error('Очиқ вазифа йўқ (аввал plan)');
        await sendTo(await chat(e.id), T.ask(t.dueTime, t.title), taskKb(t.id));
        await repo.markTaskAsked(t.id, 'asked_at');
        console.log('сўралди:', t.dueTime, t.title);
        break;
      }
      case 'evening': {
        const e = await emp(a1);
        await startEvening(ctx, e, await chat(e.id));
        console.log('кечки ҳисобот бошланди');
        break;
      }
      case 'remind': {
        const e = await emp(a1);
        await sendTo(await chat(e.id), T.reportRemind);
        console.log('эслатма кетди');
        break;
      }
      case 'question': {
        const e = await emp(a1);
        await chat(e.id);
        console.log(await sendQuestion(ctx, { toId: e.id, text, fromId: ctx.director?.id ?? null }));
        break;
      }
      case 'task': {
        const e = await emp(a1);
        const c = await chat(e.id);
        const r = await sendTask(ctx, { toId: e.id, text, dueDate: addDays(ctx.today, 1), dueTime: '17:00', critical: true, fromId: ctx.director?.id ?? null });
        console.log(r);
        const t = (await repo.morningTasks(e.id, addDays(ctx.today, 1))).find((x) => x.kind === 'ADHOC' && x.status === 'PENDING');
        if (t) { await sendTo(c, T.ask(t.dueTime, t.title), taskKb(t.id)); await repo.markTaskAsked(t.id, 'asked_at'); console.log('муддат текшируви ҳозир сўралди'); }
        break;
      }
      case 'promise': {
        const e = await emp(a1);
        const p = await repo.createPromise({ employeeId: e.id, text: text || 'Кондиционер устаси келади', dueAt: new Date(), source: 'demo' });
        await sendTo(await chat(e.id), T.promiseCheck(p.text), promiseKb(p.id));
        console.log('ваъда текшируви юборилди:', p.id);
        break;
      }
      case 'leader-morning': {
        const e = await emp(a1);
        const c = await chat(e.id);
        await repo.setBotState(c, { step: 'leader-morning' });
        await sendTo(c, T.leaderMorning);
        console.log('раҳбар эрталаб саволи кетди');
        break;
      }
      case 'issue': {
        const e = await emp(a1);
        /* Эга: раҳбар (Telegram га уланган бўлса), бўлмаса ходимнинг ўзи — тугмалар фақат эгага ишлайди */
        const mgr0 = e.managerId ? ctx.byId.get(e.managerId) : ctx.director;
        let mgr = mgr0 ?? null;
        let mgrChat = mgr ? await repo.employeeChatId(mgr.id) : null;
        if (!mgrChat && ctx.director) { mgr = ctx.director; mgrChat = await repo.employeeChatId(mgr.id); } /* раҳбар уланмаган — директорга */
        const owner = mgrChat && mgr ? mgr : e;
        const due = new Date(Date.now() + slaHours(3, ctx.settings) * 3600e3);
        const i = await repo.createIssue({ branchId: e.branchId, raisedById: e.id, ownerId: owner.id, title: text || 'Выписка ва эпикризлар ўз вақтида — бажарилмади', severity: 3, source: 'demo', dueAt: due });
        await sendTo(mgrChat ?? (await chat(e.id)), T.issue(e.fullName, i.title, tashkentNow(due).hm), issueKb(i.id));
        console.log('масала:', i.id, '→', firstName(owner.fullName));
        break;
      }
      case 'summary': {
        await syncIssues(ctx);
        const r = await runJamoaCronSummary();
        console.log(r);
        break;
      }
      case 'cron': {
        console.log(await runJamoaCron());
        break;
      }
      default:
        console.log('Амал нотўғри. Файл бошидаги рўйхатга қаранг.');
    }
  });
}

/** Кун якуни: worker ичидаги dailySummary экспорт қилинмаган — директорга қисқа хулосани шу ерда тузамиз. */
async function runJamoaCronSummary(): Promise<string> {
  const ctx = await loadCtx();
  const tasks = await repo.tasksRange(ctx.today, ctx.today);
  const lines = ctx.branches.map((b) => {
    const ps = ctx.employees.filter((e) => e.branchId === b.id && !e.isDirector);
    const all = ps.flatMap((e) => tasks.get(e.id) ?? []);
    const done = all.filter((t) => t.status === 'DONE').length;
    const red = ps.filter((e) => (tasks.get(e.id) ?? []).some((t) => t.status === 'NOT_DONE')).map((e) => firstName(e.fullName));
    return `${b.name} — ${all.length ? Math.round((done / all.length) * 100) + '%' : 'маълумот йўқ'}${red.length ? `. Қизил: ${red.join(', ')}` : ''}.`;
  }).join('\n');
  if (!ctx.director) return 'директор йўқ';
  const c = await repo.employeeChatId(ctx.director.id);
  if (!c) return 'директор Telegram га уланмаган';
  await sendTo(c, `🌙 Кун якуни\n\n${lines}`);
  return 'директорга юборилди';
}

main()
  .catch((e) => { console.error('ХАТО:', e instanceof Error ? e.message : e); process.exitCode = 1; })
  .finally(() => closePool().catch(() => undefined));
