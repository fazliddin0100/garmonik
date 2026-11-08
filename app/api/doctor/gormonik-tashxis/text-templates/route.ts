import { NextResponse, type NextRequest } from 'next/server';
import { readJson, withTashxis } from '@/lib/gormonik-tashxis/access';
import { getTextTemplates, setTextTemplates } from '@/lib/gormonik-tashxis/repository';

const MAX_BYTES = 600_000;

/** Joriy shifokorning matn shablonlari (maydon nomi → shablonlar). */
export async function GET(request: NextRequest) {
  return withTashxis(request, async (ctx) => {
    const fields = await getTextTemplates(ctx.clinicId, ctx.userId);
    return NextResponse.json({ exists: fields !== null, data: fields ? { fields } : null });
  });
}

export async function PUT(request: NextRequest) {
  return withTashxis(request, async (ctx) => {
    const body = await readJson(request);
    if (JSON.stringify(body).length > MAX_BYTES) {
      return NextResponse.json({ error: 'Ҳажм жуда катта' }, { status: 413 });
    }
    await setTextTemplates(ctx.clinicId, ctx.userId, body.fields);
    return NextResponse.json({ ok: true });
  });
}
