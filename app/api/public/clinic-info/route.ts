import { clientIpFromHeaders, createRateLimiter } from '@/lib/server/client-ip';
import { queryOne } from '@/lib/db/query';
import { getDefaultClinicId } from '@/lib/server/default-clinic';
import { NextResponse } from 'next/server';

// Har IP uchun daqiqasiga 30 ta so'rov (xotira o'zi tozalanadi).
const checkRateLimit = createRateLimiter({ windowMs: 60_000, max: 30 });

export async function GET(request: Request) {
  const ip = clientIpFromHeaders(request.headers) || 'unknown';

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
