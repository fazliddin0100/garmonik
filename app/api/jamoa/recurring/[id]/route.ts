import type { NextRequest } from 'next/server';
import { JamoaError, uuidRe, withJamoa } from '@/lib/jamoa/api';
import * as repo from '@/lib/jamoa/repository';

export const runtime = 'nodejs';

/** Доимий саволни ўчириш (active=false) */
export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return withJamoa(request, async (_ctx, actor) => {
    if (!uuidRe.test(id)) throw new JamoaError(400, 'ID нотўғри');
    const before = await repo.snapshot('recurring', id);
    if (!before) throw new JamoaError(404, 'Топилмади');
    await repo.setRecurringActive(id, false);
    const auditId = await repo.logAction({ actor, action: 'recurring_delete', entity: 'recurring', entityId: id, label: `Доимий савол ўчирилди: «${String(before.text ?? '')}».`, before });
    return { ok: true, auditId };
  });
}
