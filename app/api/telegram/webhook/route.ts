import { timingSafeEqual } from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { sendTelegramMessage } from '@/lib/telegram/bot';
import { consumeLinkCode, touchPendingUser } from '@/lib/telegram/store';
import { LINK_BAD_CODE, LINK_HELP, LINK_OK, PENDING_OK } from '@/lib/telegram/messages';

export const runtime = 'nodejs';

type TgUpdate = {
  message?: {
    chat?: { id?: number; type?: string };
    text?: string;
    from?: { first_name?: string; last_name?: string; username?: string };
  };
};

function secretMatches(provided: string, expected: string): boolean {
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * Telegram webhook. Telegram har bir yangilanishni shu yerga yuboradi.
 * Himoya: `x-telegram-bot-api-secret-token` sarlavhasi TELEGRAM_WEBHOOK_SECRET ga teng bo'lishi shart.
 * Faqat «/start KOD» xabarlarini qayta ishlaydi; boshqa xabarlarga yordam matnini yuboradi.
 */
export async function POST(request: NextRequest) {
  const expected = process.env.TELEGRAM_WEBHOOK_SECRET?.trim();
  const provided = request.headers.get('x-telegram-bot-api-secret-token') ?? '';
  if (!expected || !secretMatches(provided, expected)) {
    return NextResponse.json({ error: 'Ruxsat yo‘q' }, { status: 403 });
  }

  let update: TgUpdate;
  try {
    update = (await request.json()) as TgUpdate;
  } catch {
    return NextResponse.json({ ok: true });
  }

  const chat = update.message?.chat;
  const text = update.message?.text?.trim() ?? '';
  // Telegram qayta urinmasligi uchun doim 200 qaytaramiz.
  if (!chat?.id || chat.type !== 'private') return NextResponse.json({ ok: true });

  try {
    const match = /^\/start(?:@\w+)?\s+(\d{6})$/.exec(text);
    if (match) {
      const linked = await consumeLinkCode(match[1], chat.id);
      await sendTelegramMessage(chat.id, linked ? LINK_OK : LINK_BAD_CODE);
    } else if (/^\/start(?:@\w+)?$/.test(text)) {
      // Kodsiz /start — foydalanuvchi kutish ro'yxatiga tushadi, admin Security Center da tasdiqlaydi.
      const from = update.message?.from;
      const tgName = [from?.first_name, from?.last_name].filter(Boolean).join(' ');
      await touchPendingUser(chat.id, tgName, from?.username ?? '');
      await sendTelegramMessage(chat.id, PENDING_OK);
    } else {
      await sendTelegramMessage(chat.id, LINK_HELP);
    }
  } catch (error) {
    console.error('telegram webhook:', error instanceof Error ? error.message : error);
  }
  return NextResponse.json({ ok: true });
}
