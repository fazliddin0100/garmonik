import { NextResponse, type NextRequest } from 'next/server';
import { readJson, withTashxis } from '@/lib/gormonik-tashxis/access';
import { deleteArchive, putArchive } from '@/lib/gormonik-tashxis/repository';

type Ctx = { params: Promise<{ id: string }> };

/** Zaxiradan tiklash (asl id bilan). */
export async function PUT(request: NextRequest, { params }: Ctx) {
  const { id } = await params;
  return withTashxis(request, async (ctx) => {
    await putArchive(ctx.clinicId, ctx.userId, id, await readJson(request));
    return NextResponse.json({ ok: true });
  });
}

/** «Таҳлил кутилмоқда» yozuvi yakuniy tashrif saqlanganda o‘chiriladi. */
export async function DELETE(request: NextRequest, { params }: Ctx) {
  const { id } = await params;
  return withTashxis(request, async (ctx) => {
    const ok = await deleteArchive(ctx.clinicId, id);
    return ok ? NextResponse.json({ ok: true }) : NextResponse.json({ error: 'Топилмади' }, { status: 404 });
  });
}
