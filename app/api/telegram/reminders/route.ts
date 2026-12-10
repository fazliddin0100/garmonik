import { timingSafeEqual } from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { sendTelegramMessage } from '@/lib/telegram/bot';
import { linksMissingReport, markReminderSent } from '@/lib/telegram/store';
import { reminderMessage, type ReminderStage } from '@/lib/telegram/messages';

export const runtime = 'nodejs';

const TZ = 'Asia/Tashkent';
const STAGES: ReminderStage[] = ['warning', 'final'];

function todayInTashkent(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}

function secretMatches(provided: string, expected: string): boolean {
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * Hisobot eslatmasi. Cron ?stage=warning (masalan 17:00) va ?stage=final (masalan 17:45) bilan chaqiradi.
 * Faqat bugun hisobot topshirmagan, ulangan va shu bosqich uchun hali eslatilmagan xodimlarga yuboradi.
 * Himoya: `x-cron-secret` sarlavhasi TELEGRAM_CRON_SECRET ga teng bo'lishi shart.
 */
export async function POST(request: NextRequest) {
  const secret = process.env.TELEGRAM_CRON_SECRET?.trim();
  if (!secret || !secretMatches(request.headers.get('x-cron-secret') ?? '', secret)) {
    return NextResponse.json({ error: 'Ruxsat yo‘q' }, { status: 403 });
  }

  const stage = request.nextUrl.searchParams.get('stage') as ReminderStage | null;
  if (!stage || !STAGES.includes(stage)) {
    return NextResponse.json({ error: 'stage=warning yoki final bo‘lishi kerak' }, { status: 400 });
  }

  const today = todayInTashkent();
  let sent = 0;
  let failed = 0;
  try {
    const targets = await linksMissingReport(today, stage);
    for (const link of targets) {
      try {
        const ok = await sendTelegramMessage(link.chatId, reminderMessage(link.userName, stage));
        if (ok) {
          await markReminderSent(link, today, stage);
          sent += 1;
        } else {
          failed += 1;
        }
      } catch (error) {
        failed += 1;
        console.error('telegram reminder:', error instanceof Error ? error.message : error);
      }
    }
  } catch (error) {
    console.error('telegram reminders list:', error instanceof Error ? error.message : error);
    return NextResponse.json({ error: 'Server xatosi' }, { status: 500 });
  }

  return NextResponse.json({ date: today, stage, sent, failed });
}
