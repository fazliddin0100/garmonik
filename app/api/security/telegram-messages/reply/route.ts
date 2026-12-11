import { NextRequest, NextResponse } from 'next/server';
import { requireSuperadminApiSession } from '@/lib/server/require-superadmin-api';
import { publicErrorMessage } from '@/lib/server/public-error';
import { sendTelegramMessage } from '@/lib/telegram/bot';
import { saveUserMessageReply } from '@/lib/telegram/store';

export const runtime = 'nodejs';

/** POST { id, body } — xabarga javob yozadi va uni foydalanuvchiga botdan yuboradi (faqat superadmin). */
export async function POST(request: NextRequest) {
  const session = await requireSuperadminApiSession(request);
  if (!session) return NextResponse.json({ error: 'Ruxsat yo‘q' }, { status: 403 });
  const body = await request.json().catch(() => ({}));
  const id = Number(body.id);
  const text = typeof body.body === 'string' ? body.body.trim() : '';
  if (!Number.isSafeInteger(id) || id <= 0) {
    return NextResponse.json({ error: 'Xabar noto‘g‘ri' }, { status: 400 });
  }
  if (text.length < 1 || text.length > 2000) {
    return NextResponse.json({ error: 'Javob 1 dan 2000 belgigacha bo‘lishi kerak' }, { status: 400 });
  }
  let chatId: number | null;
  try {
    chatId = await saveUserMessageReply(id, text, session.login || 'admin');
  } catch (error) {
    return NextResponse.json({ error: publicErrorMessage(error, 'Saqlanmadi') }, { status: 500 });
  }
  if (chatId === null) {
    return NextResponse.json({ error: 'Xabar topilmadi' }, { status: 404 });
  }
  const delivered = await sendTelegramMessage(chatId, `Administrator javobi:\n\n${text}`).catch(() => false);
  return NextResponse.json({ ok: true, delivered });
}
