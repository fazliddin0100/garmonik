import type { NextRequest } from 'next/server';
import { JamoaError, readBody, str, withJamoa } from '@/lib/jamoa/api';
import * as repo from '@/lib/jamoa/repository';

export const runtime = 'nodejs';

export async function GET(request: NextRequest) {
  return withJamoa(request, async (ctx) => ({
    employees: await repo.listEmployees({ includeInactive: request.nextUrl.searchParams.get('all') === '1' }),
    branches: ctx.branches,
    categories: (await import('@/lib/jamoa/service')).commandCatalog().toifalar,
  }));
}

/** Янги ходим */
export async function POST(request: NextRequest) {
  const b = await readBody(request);
  return withJamoa(request, async (ctx, actor) => {
    const fullName = str(b.fullName, 120);
    if (!fullName) throw new JamoaError(400, 'Исм керак');
    const emp = await repo.createEmployee({
      fullName, role: str(b.role, 120), branchId: typeof b.branchId === 'string' && b.branchId ? b.branchId : null,
      managerId: typeof b.managerId === 'string' && b.managerId ? b.managerId : ctx.director?.id ?? null,
      isLeader: b.isLeader === true, scope: (['ALL', 'BRANCH', 'TEAM', 'SELF'] as const).find((x) => x === b.scope) ?? (b.isLeader === true ? 'TEAM' : 'SELF'),
      personalLine: b.personalLine === true, commandCats: Array.isArray(b.commandCats) ? b.commandCats.filter((x): x is string => typeof x === 'string').slice(0, 10) : [],
      sort: typeof b.sort === 'number' ? b.sort : 99,
    });
    await repo.logAction({ actor, action: 'employee_create', entity: 'employee', entityId: emp.id, label: `${emp.fullName} қўшилди.`, before: { active: false } });
    return { employee: emp };
  });
}
