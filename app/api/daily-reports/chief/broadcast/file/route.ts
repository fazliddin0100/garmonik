import { NextResponse, type NextRequest } from 'next/server';
import { getVerifiedSessionFromRequest } from '@/lib/auth/request-session';
import { isChiefSession } from '@/lib/chief/role';
import { getTashxisContext } from '@/lib/gormonik-tashxis/access';
import { getTelegramFileUrl } from '@/lib/telegram/bot';
import { getTaskSubmission } from '@/lib/telegram/store';

export const runtime = 'nodejs';

/** GET ?id=N: xodim yuborgan fayl (Word/PDF/Excel/rasm). Faqat shifokor/bosh shifokor uchun. */
export async function GET(request: NextRequest) {
  const s = await getVerifiedSessionFromRequest(request);
  const editor = (await getTashxisContext(request))?.canEdit ?? false;
  if (!s || !(editor || isChiefSession(s))) {
    return NextResponse.json({ error: 'Ruxsat yo‘q' }, { status: 403 });
  }
  const id = Number(request.nextUrl.searchParams.get('id'));
  if (!Number.isSafeInteger(id) || id <= 0) {
    return NextResponse.json({ error: 'Noto‘g‘ri id' }, { status: 400 });
  }
  const sub = await getTaskSubmission(id);
  if (!sub?.fileId) return NextResponse.json({ error: 'Fayl topilmadi' }, { status: 404 });

  const url = await getTelegramFileUrl(sub.fileId);
  if (!url) return NextResponse.json({ error: 'Fayl Telegram’da topilmadi' }, { status: 404 });
  const upstream = await fetch(url, { signal: AbortSignal.timeout(30_000) });
  if (!upstream.ok || !upstream.body) {
    return NextResponse.json({ error: 'Faylni yuklab bo‘lmadi' }, { status: 502 });
  }
  const name = encodeURIComponent(sub.fileName || 'fayl');
  return new NextResponse(upstream.body, {
    headers: {
      'content-type': sub.mimeType || 'application/octet-stream',
      'content-disposition': `attachment; filename*=UTF-8''${name}`,
      'cache-control': 'private, no-store',
    },
  });
}
