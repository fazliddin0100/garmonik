import { NextResponse, type NextRequest } from 'next/server';
import { readJson, withTashxis } from '@/lib/gormonik-tashxis/access';
import { ensureStationarySchema } from '@/lib/gormonik-tashxis/stationary-schema';
import { createStationary, listStationary } from '@/lib/gormonik-tashxis/stationary-repository';

export const runtime = 'nodejs';

/** GET ?patientId=&kind=course|emergency|qabul&limit= — сақланган стационар варақалари (охиргилари биринчи). */
export async function GET(request: NextRequest) {
  return withTashxis(request, async (ctx) => {
    await ensureStationarySchema();
    const sp = request.nextUrl.searchParams;
    const kind = sp.get('kind');
    const docs = await listStationary(ctx.clinicId, {
      patientId: sp.get('patientId') || null,
      kind: kind === 'course' || kind === 'emergency' || kind === 'qabul' ? kind : null,
      limit: Number(sp.get('limit')) || 50,
    });
    return NextResponse.json({ docs });
  });
}

/** POST { kind, patientId?, protocolKey?, days?, status?, title, patientName, data } */
export async function POST(request: NextRequest) {
  return withTashxis(request, async (ctx) => {
    await ensureStationarySchema();
    const body = await readJson(request);
    const doc = await createStationary(ctx.clinicId, { userId: ctx.userId, name: ctx.name }, {
      ...body,
      patientId: typeof body.patientId === 'string' ? body.patientId : null,
    });
    return NextResponse.json({ doc }, { status: 201 });
  });
}
