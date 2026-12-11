import { NextResponse, type NextRequest } from 'next/server';
import { getVerifiedSessionFromRequest } from '@/lib/auth/request-session';
import { isChiefSession } from '@/lib/chief/role';

export const runtime = 'nodejs';

/** Joriy foydalanuvchi bosh shifokormi. Kunlik hisobotlar bo‘limi faqat shu holatda ochiladi. */
export async function GET(request: NextRequest) {
  const s = await getVerifiedSessionFromRequest(request);
  return NextResponse.json({ chief: isChiefSession(s) }, { headers: { 'cache-control': 'no-store' } });
}
