import { NextResponse, type NextRequest } from 'next/server';
import { readJson, withTashxis } from '@/lib/gormonik-tashxis/access';
import { deleteLab, updateLab } from '@/lib/gormonik-tashxis/repository';

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, { params }: Ctx) {
  const { id } = await params;
  return withTashxis(request, async (ctx) => {
    const patch = await readJson(request);
    // Narxlarni faqat muharrir (bosh shifokor) o'zgartiradi.
    if (!ctx.canEdit) {
      delete patch.price;
      delete patch.price_tash;
      delete patch.price_bux;
    }
    const ok = await updateLab(ctx.clinicId, id, patch);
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
