import { timingSafeEqual } from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { sendTelegramMessage } from '@/lib/telegram/bot';
import { linksNeedingMorning, markMorningSent } from '@/lib/telegram/store';
import { morningMessage } from '@/lib/telegram/messages';

export const runtime = 'nodejs';

const TZ = 'Asia/Tashkent';

function todayInTashkent(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}

function secretMatches(provided: string, expected: string): boolean {
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * Ertalabki vazifalarni yuboradi (cron, masalan 08:00 Toshkent vaqti bilan).
 * Himoya: `x-cron-secret` sarlavhasi TELEGRAM_CRON_SECRET ga teng bo'lishi shart.
 * Idempotent: bir kunda har bir foydalanuvchiga bir marta yuboriladi, cron bir necha marta chaqirsa ham.
 */
export async function POST(request: NextRequest) {
  const secret = process.env.TELEGRAM_CRON_SECRET?.trim();
  if (!secret || !secretMatches(request.headers.get('x-cron-secret') ?? '', secret)) {
    return NextResponse.json({ error: 'Ruxsat yo‘q' }, { status: 403 });
  }

  const today = todayInTashkent();
  let sent = 0;
  let failed = 0;
  try {
    const links = await linksNeedingMorning(today);
    for (const link of links) {
      try {
        const ok = await sendTelegramMessage(link.chatId, morningMessage(link.userName, link.category));
        if (ok) {
          await markMorningSent(link, today);
          sent += 1;
        } else {
          failed += 1;
        }
      } catch (error) {
        failed += 1;
        console.error('telegram morning:', error instanceof Error ? error.message : error);
      }
    }
  } catch (error) {
    console.error('telegram morning list:', error instanceof Error ? error.message : error);
    return NextResponse.json({ error: 'Server xatosi' }, { status: 500 });
  }

  return NextResponse.json({ date: today, sent, failed });
}
