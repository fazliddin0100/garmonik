import { randomInt } from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { getVerifiedSessionFromRequest } from '@/lib/auth/request-session';
import { identityOf } from '@/lib/daily-reports/repository';
import { createLinkCode } from '@/lib/telegram/store';

export const runtime = 'nodejs';

/**
 * POST — tizimga kirgan foydalanuvchi uchun 6 xonali ulash kodi va Telegram havolasini qaytaradi.
 * Foydalanuvchi havolani ochadi yoki botga «/start KOD» deb yozadi.
 */
export async function POST(request: NextRequest) {
  const s = await getVerifiedSessionFromRequest(request);
  if (!s) return NextResponse.json({ error: 'Tizimga kiring' }, { status: 401 });

  const username = process.env.TELEGRAM_BOT_USERNAME?.trim();
  if (!username) return NextResponse.json({ error: 'Telegram boti sozlanmagan' }, { status: 503 });

  const id = identityOf(s);
  const code = String(randomInt(100000, 1000000));
  try {
    await createLinkCode(
      {
        accountKind: id.accountKind,
        userId: id.userId,
        branchDb: id.branchDb,
        userName: id.userName,
        category: id.category,
        clinicId: id.clinicId,
      },
      code,
    );
  } catch (error) {
    console.error('telegram link code:', error instanceof Error ? error.message : error);
    return NextResponse.json({ error: 'Server xatosi' }, { status: 500 });
  }

  return NextResponse.json(
    { code, deepLink: `https://t.me/${username}?start=${code}`, expiresInMinutes: 15 },
    { headers: { 'cache-control': 'no-store' } },
  );
}
