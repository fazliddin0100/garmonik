import type { NextRequest } from 'next/server';
import { JamoaError, readBody, uuidRe, withJamoa } from '@/lib/jamoa/api';
import { directorSetTaskStatus } from '@/lib/jamoa/service';

export const runtime = 'nodejs';

/** Директор экрандан вазифа ҳолатини белгилайди (✓ ½ ✕) */
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const b = await readBody(request);
  return withJamoa(request, async (ctx) => {
    if (!uuidRe.test(id)) throw new JamoaError(400, 'ID нотўғри');
    const status = (['DONE', 'PARTIAL', 'NOT_DONE', 'PENDING'] as const).find((x) => x === b.status);
    if (!status) throw new JamoaError(400, 'Ҳолат нотўғри');
    return directorSetTaskStatus(ctx, id, status);
  });
}
