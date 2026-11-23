import { clientIpFromHeaders, createRateLimiter } from '@/lib/server/client-ip';
import {
  createAppointmentRequestForClinic,
  parseAppointmentRequestCreateBody,
} from '@/lib/appointment-requests/create';
import { APPOINTMENT_REQUEST_STATUSES } from '@/lib/appointment-requests/types';
import { getDefaultClinicId } from '@/lib/server/default-clinic';
import { blockedIpResponse, isRequestIpBlocked } from '@/lib/server/ip-block';
import { NextRequest, NextResponse } from 'next/server';

// Har IP: daqiqasiga 5 ta, soatiga 20 ta ariza. Xotira cheklangan (createRateLimiter o'zi tozalaydi).
const perMinute = createRateLimiter({ windowMs: 60_000, max: 5 });
const perHour = createRateLimiter({ windowMs: 60 * 60_000, max: 20 });

function checkRateLimit(ip: string): boolean {
  return perMinute(ip) && perHour(ip);
}

function getClientIp(request: NextRequest): string {
  return clientIpFromHeaders(request.headers) || 'unknown';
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
