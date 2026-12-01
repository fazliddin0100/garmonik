import { NextResponse, type NextRequest } from 'next/server';
import { readJson, withTashxis } from '@/lib/gormonik-tashxis/access';
import { ensureHamshiraSchema, updateYuborish } from '@/lib/gormonik-tashxis/hamshira';

export const runtime = 'nodejs';

type Ctx = { params: Promise<{ id: string }> };

/**
 * PATCH { patientId?: string | null, applied?: true }
 *  - patientId — ҳамшира анамнезини бемор картасига боғлаш (null — боғламни олиб ташлаш);
 *  - applied   — «Формага қўшилди» (шифокор маълумотни қабул формасига ўтказди).
 */
export async function PATCH(request: NextRequest, { params }: Ctx) {
  const { id } = await params;
  return withTashxis(request, async (ctx) => {
    await ensureHamshiraSchema();
    const body = await readJson(request, 16 * 1024);
    const patch: { patientId?: string | null; applied?: boolean } = {};
    if ('patientId' in body) patch.patientId = typeof body.patientId === 'string' && body.patientId ? body.patientId : null;
    if (body.applied === true) patch.applied = true;
    return NextResponse.json({ doc: await updateYuborish(ctx.clinicId, id, ctx.userId, patch) });
  });
}
