import { NextResponse, type NextRequest } from 'next/server';
import { getVerifiedSessionFromRequest } from '@/lib/auth/request-session';
import { isChiefSession } from '@/lib/chief/role';
import { getTashxisContext } from '@/lib/gormonik-tashxis/access';
import { chiefDailyReports, isIsoDate, todayInClinic } from '@/lib/daily-reports/repository';

export const runtime = 'nodejs';

/** Bosh shifokor: kunlik hisobotlar tizim ma'lumoti bilan solishtirilgan. GET ?date=YYYY-MM-DD */
export async function GET(request: NextRequest) {
  const s = await getVerifiedSessionFromRequest(request);
  const editor = (await getTashxisContext(request))?.canEdit ?? false;
  if (!s || !(editor || isChiefSession(s))) {
    return NextResponse.json({ error: 'Faqat bosh shifokor uchun', code: 'permission_denied' }, { status: 403 });
  }
  const d = request.nextUrl.searchParams.get('date');
  try {
    const data = await chiefDailyReports(isIsoDate(d) ? d : todayInClinic());
    return NextResponse.json(data, { headers: { 'cache-control': 'no-store' } });
  } catch (error) {
    console.error('daily-reports chief:', error instanceof Error ? error.message : error);
    return NextResponse.json({ error: 'Server xatosi' }, { status: 500 });
  }
}
