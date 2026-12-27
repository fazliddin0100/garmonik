import { NextResponse, type NextRequest } from 'next/server';
import { withTashxis } from '@/lib/gormonik-tashxis/access';
import { listAdmissionQueue } from '@/lib/gormonik-tashxis/admission-queue';
import { ensureStationarySchema } from '@/lib/gormonik-tashxis/stationary-schema';

export const runtime = 'nodejs';

/** GET — стационарга ётқизишни кутаётган беморлар (аввал қабул листи ҳали сақланмаганлар). */
export async function GET(request: NextRequest) {
  return withTashxis(request, async (ctx) => {
    await ensureStationarySchema();
    return NextResponse.json({ docs: await listAdmissionQueue(ctx.clinicId) });
  });
}
