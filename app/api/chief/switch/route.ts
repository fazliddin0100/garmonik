import { NextResponse, type NextRequest } from 'next/server';
import { ChiefError, readChief, sessionForTarget, setChiefCookies } from '@/lib/chief/access';

/**
 * Oynani almashtirish: {target: 'doctor' | 'kassa:<filial>'}.
 * Bosh shifokor shaxsi imzolangan cookie dan va bazadan qayta tekshiriladi, keyin
 * tanlangan sahifa uchun sessiya o'rnatiladi (sahifalarning o'zi o'zgarmaydi).
 */
export async function POST(request: NextRequest) {
  const chief = await readChief(request);
  if (!chief) return NextResponse.json({ error: 'Faqat bosh shifokor uchun', code: 'not_granted' }, { status: 403 });
  let target = '';
  try {
    const body = (await request.json()) as { target?: unknown };
    target = typeof body.target === 'string' ? body.target.slice(0, 120) : '';
  } catch {
    /* bo'sh tana */
  }
  if (!target) return NextResponse.json({ error: 'Oyna ko‘rsatilmagan' }, { status: 400 });
  try {
    const next = await sessionForTarget(chief, target);
    const res = NextResponse.json({ ok: true, path: next.path });
    await setChiefCookies(res, next.chief, next);
    return res;
  } catch (error) {
    if (error instanceof ChiefError) return NextResponse.json({ error: error.message }, { status: 403 });
    console.error('[chief/switch]', error);
    return NextResponse.json({ error: 'Server xatosi' }, { status: 500 });
  }
}
