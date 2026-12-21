import type { NextRequest } from 'next/server';
import { JamoaError, readBody, str, uuidRe, withJamoa } from '@/lib/jamoa/api';
import * as repo from '@/lib/jamoa/repository';

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  const b = await readBody(request);
  return withJamoa(request, async (_ctx, actor) => {
    const employeeId = str(b.employeeId, 36);
    const name = str(b.name, 120);
    if (!uuidRe.test(employeeId) || !name) throw new JamoaError(400, 'Ходим ва ном керак');
    await repo.createKpi({
      employeeId, name, unit: str(b.unit, 30), target: typeof b.target === 'number' ? b.target : null, higherIsBetter: b.higherIsBetter !== false,
      period: (['DAY', 'WEEK', 'MONTH'] as const).find((x) => x === b.period) ?? 'DAY', sort: typeof b.sort === 'number' ? b.sort : 99,
    });
    await repo.logAction({ actor, action: 'kpi_create', entity: 'kpi', label: `KPI қўшилди: ${name}.` });
    return { ok: true };
  });
}
