import type { NextRequest } from 'next/server';
import { JamoaError, readBody, str, uuidRe, withJamoa } from '@/lib/jamoa/api';
import * as repo from '@/lib/jamoa/repository';
import { isHM } from '@/lib/jamoa/rules';

export const runtime = 'nodejs';

/** Доимий режа банди қўшиш */
export async function POST(request: NextRequest) {
  const b = await readBody(request);
  return withJamoa(request, async (_ctx, actor) => {
    const employeeId = str(b.employeeId, 36);
    const title = str(b.title, 200);
    const time = str(b.time, 5);
    if (!uuidRe.test(employeeId) || !title || !isHM(time)) throw new JamoaError(400, 'Ходим, вазифа номи ва вақт керак');
    const freq = (['DAILY', 'WEEKLY', 'MONTHLY'] as const).find((x) => x === b.freq) ?? 'DAILY';
    const item = await repo.createPlanItem({
      employeeId, title, time, freq,
      weekday: freq === 'WEEKLY' && typeof b.weekday === 'number' ? Math.max(0, Math.min(6, b.weekday)) : null,
      monthday: freq === 'MONTHLY' && typeof b.monthday === 'number' ? Math.max(1, Math.min(31, b.monthday)) : null,
      metricLabel: str(b.metricLabel, 80) || null, critical: b.critical === true, sort: typeof b.sort === 'number' ? b.sort : 99,
    });
    const auditId = await repo.logAction({ actor, action: 'plan_create', entity: 'plan_item', entityId: item.id, label: `Режага қўшилди: ${time} ${title}.`, before: { active: false } });
    return { item, auditId };
  });
}
