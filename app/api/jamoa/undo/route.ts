import type { NextRequest } from 'next/server';
import { JamoaError, readBody, str, uuidRe, withJamoa } from '@/lib/jamoa/api';
import { undo } from '@/lib/jamoa/service';

export const runtime = 'nodejs';

/** «Қайтариш» — охирги амални бекор қилиш */
export async function POST(request: NextRequest) {
  const b = await readBody(request);
  return withJamoa(request, async (ctx) => {
    const id = str(b.auditId, 36);
    if (!uuidRe.test(id)) throw new JamoaError(400, 'ID нотўғри');
    const ok = await undo(ctx, id);
    if (!ok) throw new JamoaError(409, 'Қайтариб бўлмади');
    return { ok: true };
  });
}
