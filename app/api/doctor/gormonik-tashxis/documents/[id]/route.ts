import { NextResponse, type NextRequest } from 'next/server';
import { withTashxis } from '@/lib/gormonik-tashxis/access';
import { ensureEpisodesSchema } from '@/lib/gormonik-tashxis/episodes-schema';
import { getDocumentContent } from '@/lib/gormonik-tashxis/episodes-repository';

export const runtime = 'nodejs';
type Ctx = { params: Promise<{ id: string }> };

const INLINE_SAFE_TYPES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'image/gif',
  'text/plain',
]);

/** Hujjatni yuklab olish (?inline=1 — brauzerda ochish). */
export async function GET(request: NextRequest, { params }: Ctx) {
  const { id } = await params;
  return withTashxis(request, async (ctx) => {
    await ensureEpisodesSchema();
    const found = await getDocumentContent(ctx.clinicId, id);
    if (!found) return NextResponse.json({ error: 'Ҳужжат топилмади' }, { status: 404 });
    const mime = (found.doc.mime || '').toLowerCase().split(';')[0].trim();
    // Faqat brauzerda xavfsiz ochiladigan turlar «inline» beriladi. HTML, SVG, XML va boshqalar
    // sayt nomidan skript ishga tushirishi mumkin (saqlanadigan XSS) — ular faqat yuklab olinadi.
    const safe = INLINE_SAFE_TYPES.has(mime);
    const inline = safe && request.nextUrl.searchParams.get('inline') === '1';
    const name = encodeURIComponent(found.doc.fileName);
    return new Response(new Uint8Array(found.data), {
      headers: {
        'content-type': safe ? (mime === 'text/plain' ? 'text/plain; charset=utf-8' : mime) : 'application/octet-stream',
        'content-length': String(found.data.length),
        'content-disposition': `${inline ? 'inline' : 'attachment'}; filename*=UTF-8''${name}`,
        'cache-control': 'private, no-store',
        'x-content-type-options': 'nosniff',
        ...(mime === 'application/pdf' ? {} : { 'content-security-policy': "sandbox; default-src 'none'; img-src 'self' data:; style-src 'unsafe-inline'" }),
      },
    });
  });
}
