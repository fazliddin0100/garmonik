import { NextResponse, type NextRequest } from 'next/server';
import { withTashxis } from '@/lib/gormonik-tashxis/access';
import { ensureEpisodesSchema } from '@/lib/gormonik-tashxis/episodes-schema';
import { getDocumentContent } from '@/lib/gormonik-tashxis/episodes-repository';

export const runtime = 'nodejs';
type Ctx = { params: Promise<{ id: string }> };

/** Hujjatni yuklab olish (?inline=1 — brauzerda ochish). */
export async function GET(request: NextRequest, { params }: Ctx) {
  const { id } = await params;
  return withTashxis(request, async (ctx) => {
    await ensureEpisodesSchema();
    const found = await getDocumentContent(ctx.clinicId, id);
    if (!found) return NextResponse.json({ error: 'Ҳужжат топилмади' }, { status: 404 });
    const inline = request.nextUrl.searchParams.get('inline') === '1';
    const name = encodeURIComponent(found.doc.fileName);
    return new Response(new Uint8Array(found.data), {
      headers: {
        'content-type': found.doc.mime || 'application/octet-stream',
        'content-length': String(found.data.length),
        'content-disposition': `${inline ? 'inline' : 'attachment'}; filename*=UTF-8''${name}`,
        'cache-control': 'private, no-store',
      },
    });
  });
}
