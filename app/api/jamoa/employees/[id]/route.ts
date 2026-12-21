import type { NextRequest } from 'next/server';
import { JamoaError, readBody, str, uuidRe, withJamoa } from '@/lib/jamoa/api';
import * as repo from '@/lib/jamoa/repository';
import { personPage } from '@/lib/jamoa/service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type P = { params: Promise<{ id: string }> };

/** Ходим саҳифаси: бугун, ҳафта, ҳисоботлар, режа, савол-жавоб, тавсиялар */
export async function GET(request: NextRequest, { params }: P) {
  const { id } = await params;
  return withJamoa(request, async (ctx) => {
    if (!uuidRe.test(id)) throw new JamoaError(400, 'ID нотўғри');
    const page = await personPage(ctx, id);
    if (!page) throw new JamoaError(404, 'Ходим топилмади');
    return page;
  });
}

/** Ходимни таҳрирлаш (ўчириш йўқ — active=false) */
export async function PATCH(request: NextRequest, { params }: P) {
  const { id } = await params;
  const b = await readBody(request);
  return withJamoa(request, async (_ctx, actor) => {
    if (!uuidRe.test(id)) throw new JamoaError(400, 'ID нотўғри');
    const before = await repo.snapshot('employee', id);
    if (!before) throw new JamoaError(404, 'Ходим топилмади');
    const patch: Parameters<typeof repo.updateEmployee>[1] = {};
    if (typeof b.fullName === 'string') patch.fullName = str(b.fullName, 120) || undefined;
    if (typeof b.role === 'string') patch.role = str(b.role, 120);
    if ('branchId' in b) patch.branchId = typeof b.branchId === 'string' && b.branchId ? b.branchId : null;
    if ('managerId' in b) patch.managerId = typeof b.managerId === 'string' && b.managerId ? b.managerId : null;
    if (typeof b.isLeader === 'boolean') patch.isLeader = b.isLeader;
    if (typeof b.scope === 'string' && ['ALL', 'BRANCH', 'TEAM', 'SELF'].includes(b.scope)) patch.scope = b.scope as 'ALL';
    if (typeof b.personalLine === 'boolean') patch.personalLine = b.personalLine;
    if (Array.isArray(b.commandCats)) patch.commandCats = b.commandCats.filter((x): x is string => typeof x === 'string').slice(0, 10);
    if (typeof b.sort === 'number') patch.sort = b.sort;
    if (typeof b.active === 'boolean') patch.active = b.active;
    const emp = await repo.updateEmployee(id, patch);
    if (!emp) throw new JamoaError(404, 'Ходим топилмади');
    const auditId = await repo.logAction({ actor, action: 'employee_update', entity: 'employee', entityId: id, label: patch.active === false ? `${emp.fullName} нофаол қилинди.` : `${emp.fullName} маълумоти янгиланди.`, before });
    return { employee: emp, auditId };
  });
}
