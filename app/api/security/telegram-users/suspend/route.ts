import { NextRequest, NextResponse } from 'next/server';
import { requireSuperadminApiSession } from '@/lib/server/require-superadmin-api';
import { publicErrorMessage } from '@/lib/server/public-error';
import { sendTelegramMessage } from '@/lib/telegram/bot';
import { RESUMED_MESSAGE, SUSPENDED_MESSAGE } from '@/lib/telegram/messages';
import { setMemberStatus } from '@/lib/telegram/store';

export const runtime = 'nodejs';

/** POST { chatId, suspended } — foydalanuvchini vaqtincha cheklaydi yoki cheklovni olib tashlaydi (faqat superadmin). */
export async function POST(request: NextRequest) {
  const session = await requireSuperadminApiSession(request);
  if (!session) return NextResponse.json({ error: 'Ruxsat yo‘q' }, { status: 403 });
  const body = await request.json().catch(() => ({}));
  const chatId = Number(body.chatId);
  const suspended = body.suspended === true;
  if (!Number.isSafeInteger(chatId) || chatId <= 0) {
    return NextResponse.json({ error: 'Foydalanuvchi noto‘g‘ri' }, { status: 400 });
  }
  try {
    await setMemberStatus(chatId, suspended ? 'suspended' : 'active', session.login || 'admin');
  } catch (error) {
    return NextResponse.json({ error: publicErrorMessage(error, 'Saqlanmadi') }, { status: 500 });
  }
  try {
    await sendTelegramMessage(chatId, suspended ? SUSPENDED_MESSAGE : RESUMED_MESSAGE);
  } catch (error) {
    console.error('telegram suspend notify:', error instanceof Error ? error.message : error);
  }
  return NextResponse.json({ ok: true });
}
