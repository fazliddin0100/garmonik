import {
  createAppointmentRequestForClinic,
  parseAppointmentRequestCreateBody,
} from '@/lib/appointment-requests/create';
import { APPOINTMENT_REQUEST_STATUSES } from '@/lib/appointment-requests/types';
import { getDefaultClinicId } from '@/lib/server/default-clinic';
import { blockedIpResponse, isRequestIpBlocked } from '@/lib/server/ip-block';
import { NextRequest, NextResponse } from 'next/server';

const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 5;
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

function getClientIp(request: NextRequest): string {
  return request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    request.headers.get('x-real-ip')?.trim() ||
    'unknown';
}

export async function POST(request: NextRequest) {
  if (await isRequestIpBlocked(request)) {
    return blockedIpResponse();
  }

  const clientIp = getClientIp(request);
  if (!checkRateLimit(clientIp)) {
    return NextResponse.json(
      { error: 'Juda ko\'p so\'rov. Keyinroq qayta urinib ko\'ring.' },
      { status: 429 },
    );
  }

  const body = await request.json().catch(() => ({}));
  const parsed = parseAppointmentRequestCreateBody({
    ...body,
    source: 'instagram',
  });
  if ('error' in parsed) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  try {
    const clinicId = await getDefaultClinicId();
    const row = await createAppointmentRequestForClinic(clinicId, {
      ...parsed,
      source: 'instagram',
    });

    return NextResponse.json(
      {
        ok: true,
        queueNumber: row.queue_number,
        message: `Arizangiz qabul qilindi. Navbat raqamingiz: ${row.queue_number}`,
      },
      { status: 201 },
    );
  } catch (error) {
    console.error('appointment-request POST:', error);
    return NextResponse.json({ error: 'Saqlanmadi' }, { status: 500 });
  }
}

export async function GET() {
  return NextResponse.json({
    fields: [
      'firstName',
      'lastName',
      'phone',
      'address',
      'diseaseType',
      'preferredTime',
    ],
    statuses: APPOINTMENT_REQUEST_STATUSES,
  });
}
