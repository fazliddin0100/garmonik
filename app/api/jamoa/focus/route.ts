import type { NextRequest } from 'next/server';
import { JamoaError, readBody, str, withJamoa } from '@/lib/jamoa/api';
import * as repo from '@/lib/jamoa/repository';

export const runtime = 'nodejs';

/** Бугунги фокус филиални қўлда алмаштириш («Сиз: Бухорода») */
export async function POST(request: NextRequest) {
  const b = await readBody(request);
  return withJamoa(request, async (ctx) => {
    const branch = str(b.branch, 10);
    if (!branch) { await repo.setSetting('focus_override', null); return { ok: true }; }
    if (!ctx.branches.some((x) => x.id === branch)) throw new JamoaError(400, 'Филиал топилмади');
    await repo.setSetting('focus_override', { date: ctx.today, branch });
    return { ok: true, focus: branch };
  });
}
