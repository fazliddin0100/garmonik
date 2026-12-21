import type { NextRequest } from 'next/server';
import { JamoaError, readBody, str, uuidRe, withJamoa } from '@/lib/jamoa/api';
import * as repo from '@/lib/jamoa/repository';
import { isHM } from '@/lib/jamoa/rules';

export const runtime = 'nodejs';
type P = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, { params }: P) {
  const { id } = await params;
  const b = await readBody(request);
  return withJamoa(request, async (_ctx, actor) => {
    if (!uuidRe.test(id)) throw new JamoaError(400, 'ID нотўғри');
    const before = await repo.snapshot('plan_item', id);
    if (!before) throw new JamoaError(404, 'Топилмади');
    const patch: Parameters<typeof repo.updatePlanItem>[1] = {};
    if (typeof b.title === 'string' && str(b.title, 200)) patch.title = str(b.title, 200);
    if (typeof b.time === 'string' && isHM(b.time)) patch.time = b.time;
    if (typeof b.critical === 'boolean') patch.critical = b.critical;
    if ('metricLabel' in b) patch.metricLabel = str(b.metricLabel, 80) || null;
    if (typeof b.freq === 'string' && ['DAILY', 'WEEKLY', 'MONTHLY'].includes(b.freq)) patch.freq = b.freq as 'DAILY';
    if ('weekday' in b) patch.weekday = typeof b.weekday === 'number' ? b.weekday : null;
    if ('monthday' in b) patch.monthday = typeof b.monthday === 'number' ? b.monthday : null;
    const item = await repo.updatePlanItem(id, patch);
    const auditId = await repo.logAction({ actor, action: 'plan_update', entity: 'plan_item', entityId: id, label: `Режа ўзгартирилди: ${item?.time} ${item?.title}.`, before });
    return { item, auditId };
  });
}

/** Ўчириш — фақат active=false (ТЗ: ҳеч нарса ўчирилмайди) */
export async function DELETE(request: NextRequest, { params }: P) {
  const { id } = await params;
  return withJamoa(request, async (_ctx, actor) => {
    if (!uuidRe.test(id)) throw new JamoaError(400, 'ID нотўғри');
    const before = await repo.snapshot('plan_item', id);
    if (!before) throw new JamoaError(404, 'Топилмади');
    const item = await repo.updatePlanItem(id, { active: false });
    const auditId = await repo.logAction({ actor, action: 'plan_delete', entity: 'plan_item', entityId: id, label: `Режадан олинди: ${item?.title}.`, before });
    return { ok: true, auditId };
  });
}
