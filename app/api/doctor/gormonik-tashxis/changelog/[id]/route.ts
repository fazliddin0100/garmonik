import { NextResponse, type NextRequest } from 'next/server';
import { withTashxis } from '@/lib/gormonik-tashxis/access';
import { deleteChangelog, ensureChangelogSchema } from '@/lib/gormonik-tashxis/changelog';

type Ctx = { params: Promise<{ id: string }> };

export async function DELETE(request: NextRequest, { params }: Ctx) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ error: 'Топилмади' }, { status: 404 });
  return withTashxis(request, async (ctx) => {
    await ensureChangelogSchema();
    const ok = await deleteChangelog(ctx.clinicId, id);
    return ok ? NextResponse.json({ ok: true }) : NextResponse.json({ error: 'Топилмади' }, { status: 404 });
  }, { editorOnly: true });
}
