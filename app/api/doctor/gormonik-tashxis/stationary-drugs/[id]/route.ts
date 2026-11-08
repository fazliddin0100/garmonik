import { NextResponse, type NextRequest } from 'next/server';
import { readJson } from '@/lib/gormonik-tashxis/access';
import { deleteStDrug, updateStDrug, withStDrugs } from '@/lib/gormonik-tashxis/stationary-drugs';

type Ctx = { params: Promise<{ id: string }> };
const isUuid = (s: string) => /^[0-9a-f-]{36}$/i.test(s);

/** Қаторни таҳрирлаш (жумладан фаол/нофаол, қолдиқ). */
export async function PATCH(request: NextRequest, { params }: Ctx) {
  const { id } = await params;
  if (!isUuid(id)) return NextResponse.json({ error: 'Топилмади' }, { status: 404 });
  return withStDrugs(request, async (ctx) => {
    const doc = await updateStDrug(ctx.clinicId, ctx.userId, id, await readJson(request));
    return doc ? NextResponse.json({ doc }) : NextResponse.json({ error: 'Топилмади' }, { status: 404 });
  }, { write: true });
}

export async function DELETE(request: NextRequest, { params }: Ctx) {
  const { id } = await params;
  if (!isUuid(id)) return NextResponse.json({ error: 'Топилмади' }, { status: 404 });
  return withStDrugs(request, async (ctx) => {
    const ok = await deleteStDrug(ctx.clinicId, id);
    return ok ? NextResponse.json({ ok: true }) : NextResponse.json({ error: 'Топилмади' }, { status: 404 });
  }, { write: true });
}
