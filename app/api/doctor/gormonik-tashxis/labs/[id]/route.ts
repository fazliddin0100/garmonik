import { NextResponse, type NextRequest } from 'next/server';
import { readJson, withTashxis } from '@/lib/gormonik-tashxis/access';
import { deleteLab, updateLab } from '@/lib/gormonik-tashxis/repository';

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, { params }: Ctx) {
  const { id } = await params;
  return withTashxis(request, async (ctx) => {
    const ok = await updateLab(ctx.clinicId, id, await readJson(request));
    return ok ? NextResponse.json({ ok: true }) : NextResponse.json({ error: 'Топилмади' }, { status: 404 });
  });
}

export async function DELETE(request: NextRequest, { params }: Ctx) {
  const { id } = await params;
  return withTashxis(request, async (ctx) => {
    const ok = await deleteLab(ctx.clinicId, id);
    return ok ? NextResponse.json({ ok: true }) : NextResponse.json({ error: 'Топилмади' }, { status: 404 });
  }, { editorOnly: true });
}
