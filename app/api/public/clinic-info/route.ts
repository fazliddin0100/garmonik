import { queryOne } from '@/lib/db/query';
import { getDefaultClinicId } from '@/lib/server/default-clinic';
import { NextResponse } from 'next/server';

const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 30;
const rateLimitBuckets = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const bucket = rateLimitBuckets.get(ip);
  if (!bucket || bucket.resetAt <= now) {
    rateLimitBuckets.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return true;
  }
  if (bucket.count >= RATE_LIMIT_MAX_REQUESTS) {
    return false;
  }
  bucket.count++;
  return true;
}

export async function GET(request: Request) {
  const ip = (request.headers.get('x-forwarded-for') || '').split(',')[0]?.trim() ||
    (request.headers.get('x-real-ip') || '').trim() ||
    'unknown';

  if (!checkRateLimit(ip)) {
    return NextResponse.json(
      { error: 'Juda ko\'p so\'rov. Keyinroq qayta urinib ko\'ring.' },
      { status: 429 },
    );
  }

  try {
    const clinicId = await getDefaultClinicId();
    const clinic = await queryOne<{ name: string; logo_file_path: string | null }>(
      `select name, logo_file_path from public.clinics where id = $1`,
      [clinicId],
    );
    return NextResponse.json({
      name: clinic?.name?.trim() || '',
      logoPath: clinic?.logo_file_path?.trim() || '',
    });
  } catch {
    return NextResponse.json({
      name: '',
      logoPath: '',
    });
  }
}
