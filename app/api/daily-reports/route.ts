import { NextResponse, type NextRequest } from 'next/server';
import { getVerifiedSessionFromRequest } from '@/lib/auth/request-session';
import { isChiefSession } from '@/lib/chief/role';
import { getTashxisContext } from '@/lib/gormonik-tashxis/access';
import { DailyReportError, getMyReport, isIsoDate, saveMyReport, todayInClinic } from '@/lib/daily-reports/repository';

export const runtime = 'nodejs';

const CHIEF_ERROR = 'Bosh shifokor kunlik hisobot topshirmaydi — xodimlar hisobotini «Kunlik hisobotlar» bo‘limida qabul qiladi';

/** Bosh shifokor (yoki muharrir) hisobot topshirmaydi — u hisobotlarni qabul qiladi. */
async function isChief(request: NextRequest, s: NonNullable<Awaited<ReturnType<typeof getVerifiedSessionFromRequest>>>) {
  if (isChiefSession(s)) return true;
  return (await getTashxisContext(request))?.canEdit ?? false;
}

/** Kunlik ish hisoboti — har qanday rol (xodim, administrator, kassir) o'zinikini ko'radi va yuboradi. */
export async function GET(request: NextRequest) {
  const s = await getVerifiedSessionFromRequest(request);
  if (!s) return NextResponse.json({ error: 'Tizimga kiring' }, { status: 401 });
  if (await isChief(request, s)) return NextResponse.json({ error: CHIEF_ERROR, code: 'chief' }, { status: 403 });
  const d = request.nextUrl.searchParams.get('date');
  try {
    const report = await getMyReport(s, isIsoDate(d) ? d : todayInClinic());
    return NextResponse.json({ report, today: todayInClinic() }, { headers: { 'cache-control': 'no-store' } });
  } catch (error) {
    console.error('daily-reports GET:', error instanceof Error ? error.message : error);
    return NextResponse.json({ error: 'Server xatosi' }, { status: 500 });
  }
}

/** POST { payload } — bugungi hisobotni yozadi yoki yangilaydi. */
export async function POST(request: NextRequest) {
  const s = await getVerifiedSessionFromRequest(request);
  if (!s) return NextResponse.json({ error: 'Tizimga kiring' }, { status: 401 });
  if (await isChief(request, s)) return NextResponse.json({ error: CHIEF_ERROR, code: 'chief' }, { status: 403 });
  const text = await request.text();
  if (text.length > 64 * 1024) return NextResponse.json({ error: 'Hisobot juda katta' }, { status: 413 });
  let body: { payload?: unknown } = {};
  try { body = JSON.parse(text || '{}'); } catch { return NextResponse.json({ error: 'Noto‘g‘ri so‘rov' }, { status: 400 }); }
  try {
    const report = await saveMyReport(s, body.payload);
    return NextResponse.json({ report });
  } catch (error) {
    if (error instanceof DailyReportError) return NextResponse.json({ error: error.message }, { status: error.status });
    console.error('daily-reports POST:', error instanceof Error ? error.message : error);
    return NextResponse.json({ error: 'Server xatosi' }, { status: 500 });
  }
}
