import { NextResponse, type NextRequest } from 'next/server';
import { readJson } from '@/lib/gormonik-tashxis/access';
import { importStDrugs, listStDrugs, withStDrugs } from '@/lib/gormonik-tashxis/stationary-drugs';

/** Файлдан ажратилган ро‘йхатни сақлаш: {items, replace} — replace=true эски ро‘йхатни алмаштиради. */
export async function POST(request: NextRequest) {
  return withStDrugs(request, async (ctx) => {
    const body = await readJson(request);
    if (JSON.stringify(body).length > 1_500_000) return NextResponse.json({ error: 'Ҳажм жуда катта' }, { status: 413 });
    const r = await importStDrugs(ctx.clinicId, ctx.userId, body.items, body.replace === true);
    return NextResponse.json({ ...r, docs: await listStDrugs(ctx.clinicId, ctx.userId) });
  }, { write: true });
}
