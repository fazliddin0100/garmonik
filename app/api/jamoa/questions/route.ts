import type { NextRequest } from 'next/server';
import { JamoaError, readBody, str, uuidRe, withJamoa } from '@/lib/jamoa/api';
import { isHM, isIsoDate } from '@/lib/jamoa/rules';
import { sendQuestion, sendTask } from '@/lib/jamoa/service';

export const runtime = 'nodejs';

/** Савол бериш ёки топшириқ юбориш (Telegram орқали ўзи кетади) */
export async function POST(request: NextRequest) {
  const b = await readBody(request);
  return withJamoa(request, async (ctx) => {
    const toId = str(b.toId, 36);
    const text = str(b.text, 400);
    if (!uuidRe.test(toId) || !text) throw new JamoaError(400, 'Ходим ва матн керак');
    if (b.kind === 'task') {
      const dueDate = str(b.dueDate, 10);
      const dueTime = str(b.dueTime, 5);
      if (!isIsoDate(dueDate) || !isHM(dueTime)) throw new JamoaError(400, 'Муддат нотўғри');
      const r = await sendTask(ctx, { toId, text, dueDate, dueTime, critical: b.critical === true, personal: b.personal === true });
      return { ok: true, delivered: r.delivered, task: r.task };
    }
    const recurringTime = typeof b.recurringTime === 'string' && isHM(b.recurringTime) ? b.recurringTime : null;
    const r = await sendQuestion(ctx, { toId, text, commandKey: str(b.commandKey, 20) || null, recurringTime });
    return { ok: true, delivered: r.delivered, question: r.question };
  });
}
