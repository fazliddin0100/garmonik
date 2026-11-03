import { NextResponse, type NextRequest } from 'next/server';
import { readJson, withTashxis } from '@/lib/gormonik-tashxis/access';
import { getBlanks, setBlanks } from '@/lib/gormonik-tashxis/repository';

/** Joriy shifokorning blanka jurnali (oxirgi 200 ta). */
export async function GET(request: NextRequest) {
  return withTashxis(request, async (ctx) => {
    const records = await getBlanks(ctx.clinicId, ctx.userId);
    return NextResponse.json({ exists: records !== null, data: records ? { records } : null });
  });
}

export async function PUT(request: NextRequest) {
  return withTashxis(request, async (ctx) => {
    const body = await readJson(request);
    await setBlanks(ctx.clinicId, ctx.userId, body.records);
    return NextResponse.json({ ok: true });
  });
}
