import { timingSafeEqual } from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { runJamoaCron } from '@/lib/jamoa/worker';

export const runtime = 'nodejs';
export const maxDuration = 120;

function secretMatches(provided: string, expected: string): boolean {
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * Жамоа worker: ҳар дақиқа чақиринг. Ҳимоя: `x-cron-secret` = JAMOA_CRON_SECRET (ёки TELEGRAM_CRON_SECRET).
 * Мисол (сервер crontab): `* * * * * curl -s -H "x-cron-secret: $SECRET" http://127.0.0.1:3000/api/jamoa/cron`
 */
async function handle(request: NextRequest) {
  const secret = (process.env.JAMOA_CRON_SECRET ?? process.env.TELEGRAM_CRON_SECRET)?.trim();
  if (!secret || !secretMatches(request.headers.get('x-cron-secret') ?? '', secret)) {
    return NextResponse.json({ error: 'Ruxsat yo‘q' }, { status: 403 });
  }
  try {
    const result = await runJamoaCron();
    return NextResponse.json({ ok: true, ...result }, { headers: { 'cache-control': 'no-store' } });
  } catch (error) {
    console.error('jamoa cron:', error instanceof Error ? error.message : error);
    return NextResponse.json({ error: 'Жамоа cron хатоси' }, { status: 500 });
  }
}
export const GET = handle;
export const POST = handle;
