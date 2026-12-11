import { NextResponse, type NextRequest } from 'next/server';
import { getVerifiedSessionFromRequest } from '@/lib/auth/request-session';
import { isChiefSession } from '@/lib/chief/role';
import { getTashxisContext } from '@/lib/gormonik-tashxis/access';
import { CheckError, runSubmissionCheck } from '@/lib/telegram/submission-check';

export const runtime = 'nodejs';
export const maxDuration = 180;

/** POST { id }: xodim javobini AI orqali haqiqiy tizim ma’lumoti bilan tekshiradi. Faqat shifokor/bosh shifokor. */
export async function POST(request: NextRequest) {
  const s = await getVerifiedSessionFromRequest(request);
  const editor = (await getTashxisContext(request))?.canEdit ?? false;
  if (!s || !(editor || isChiefSession(s))) {
    return NextResponse.json({ error: 'Ruxsat yo‘q' }, { status: 403 });
  }
  const body = (await request.json().catch(() => ({}))) as { id?: unknown };
  const id = Number(body.id);
  if (!Number.isSafeInteger(id) || id <= 0) {
    return NextResponse.json({ error: 'Noto‘g‘ri id' }, { status: 400 });
  }
  try {
    const checkedBy = 'displayName' in s ? String(s.displayName || s.login || '') : '';
    const result = await runSubmissionCheck(id, checkedBy);
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    if (error instanceof CheckError) return NextResponse.json({ error: error.message }, { status: error.status });
    console.error('submission check:', error instanceof Error ? error.message : error);
    return NextResponse.json({ error: 'Tekshiruvda xatolik. Qayta urinib ko‘ring.' }, { status: 500 });
  }
}
