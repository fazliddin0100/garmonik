import { NextRequest, NextResponse } from 'next/server';
import { requireSuperadminApiSession } from '@/lib/server/require-superadmin-api';
import { publicErrorMessage } from '@/lib/server/public-error';
import { sendTelegramMessage } from '@/lib/telegram/bot';
import { STOPPED_MESSAGE } from '@/lib/telegram/messages';
import { setMemberStatus } from '@/lib/telegram/store';

export const runtime = 'nodejs';

/** POST { chatId } — foydalanuvchini botdan to‘xtatadi; ma'lumotlari saqlanadi, tiklash mumkin (faqat superadmin). */
export async function POST(request: NextRequest) {
  const session = await requireSuperadminApiSession(request);
  if (!session) return NextResponse.json({ error: 'Ruxsat yo‘q' }, { status: 403 });
  const body = await request.json().catch(() => ({}));
  const chatId = Number(body.chatId);
  if (!Number.isSafeInteger(chatId) || chatId <= 0) {
    return NextResponse.json({ error: 'Foydalanuvchi noto‘g‘ri' }, { status: 400 });
  }
  try {
    await setMemberStatus(chatId, 'stopped', session.login || 'admin');
  } catch (error) {
    return NextResponse.json({ error: publicErrorMessage(error, 'To‘xtatib bo‘lmadi') }, { status: 500 });
  }
  // Xabar yuborilmasa ham to‘xtatish saqlangan bo‘ladi.
  try {
    await sendTelegramMessage(chatId, STOPPED_MESSAGE);
  } catch (error) {
    console.error('telegram revoke notify:', error instanceof Error ? error.message : error);
  }
  return NextResponse.json({ ok: true });
}
