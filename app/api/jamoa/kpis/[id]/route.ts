import type { NextRequest } from 'next/server';
import { JamoaError, readBody, str, uuidRe, withJamoa } from '@/lib/jamoa/api';
import * as repo from '@/lib/jamoa/repository';

export const runtime = 'nodejs';
type P = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, { params }: P) {
  const { id } = await params;
  const b = await readBody(request);
  return withJamoa(request, async (_ctx, actor) => {
    if (!uuidRe.test(id)) throw new JamoaError(400, 'ID нотўғри');
    const before = await repo.snapshot('kpi', id);
    if (!before) throw new JamoaError(404, 'Топилмади');
    await repo.updateKpi(id, {
      target: 'target' in b ? (typeof b.target === 'number' ? b.target : null) : undefined,
      name: typeof b.name === 'string' ? str(b.name, 120) : undefined, unit: typeof b.unit === 'string' ? str(b.unit, 30) : undefined,
    });
    const auditId = await repo.logAction({ actor, action: 'kpi_update', entity: 'kpi', entityId: id, label: `KPI режаси янгиланди: ${String(before.name ?? '')}.`, before });
    return { ok: true, auditId };
  });
}

export async function DELETE(request: NextRequest, { params }: P) {
  const { id } = await params;
  return withJamoa(request, async (_ctx, actor) => {
    if (!uuidRe.test(id)) throw new JamoaError(400, 'ID нотўғри');
    await repo.deleteKpi(id);
    await repo.logAction({ actor, action: 'kpi_delete', entity: 'kpi', entityId: id, label: '' });
    return { ok: true };
  });
}
