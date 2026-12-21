import type { NextRequest } from 'next/server';
import { JamoaError, readBody, uuidRe, withJamoa } from '@/lib/jamoa/api';
import { actOnDecision } from '@/lib/jamoa/service';

export const runtime = 'nodejs';

/** Қарор карточкаси: do (тавсия амали) / self / later */
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const b = await readBody(request);
  return withJamoa(request, async (ctx) => {
    if (!uuidRe.test(id)) throw new JamoaError(400, 'ID нотўғри');
    const kind = (['do', 'self', 'later'] as const).find((x) => x === b.kind);
    if (!kind) throw new JamoaError(400, 'Амал нотўғри');
    return actOnDecision(ctx, id, kind);
  });
}
