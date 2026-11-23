import { clientIpFromHeaders, createRateLimiter } from '@/lib/server/client-ip';
import { getVerifiedSessionFromRequest } from '@/lib/auth/request-session';
import type { VerifiedSession } from '@/lib/auth/session-jwt';
import { adminCanAccessClinicResource } from '@/lib/admins/portal-routes';
import { isClinicResourceKey, type ClinicResourceKey } from '@/lib/clinic-data/keys';
import { logClinicDataDeniedAccess } from '@/lib/server/audit-log';
import { blockedIpResponse, isRequestIpBlocked } from '@/lib/server/ip-block';
import { logSecurityEvent } from '@/lib/server/security-log';
import { readClinicResource, writeClinicResource } from '@/lib/server/clinic-resource-service';
import { NextRequest, NextResponse } from 'next/server';

// Har IP uchun daqiqasiga 60 ta so'rov (xotira o'zi tozalanadi).
const checkRateLimit = createRateLimiter({ windowMs: 60_000, max: 60 });

function getClientIp(request: NextRequest): string {
  return clientIpFromHeaders(request.headers) || 'unknown';
}

function canAccessResource(
  session: VerifiedSession | null,
  key: ClinicResourceKey,
  method: 'GET' | 'PUT',
): boolean {
  if (!session) return false;
  if (session.kind === 'admin') {
    return adminCanAccessClinicResource(session.routeGroup, key, method);
  }
  if (session.kind === 'staff') {
    if (session.role === 'head_nurse') {
      if (
        (method === 'GET' || method === 'PUT') &&
        (key === 'patients' || key === 'rooms' || key === 'inpatient-admissions')
      ) {
        return true;
      }
    }
    if (
      method === 'GET' &&
      (key === 'patients' ||
        key === 'lab-catalog' ||
        key === 'queue' ||
        key === 'service-prices' ||
        key === 'service-types' ||
        (key === 'inpatient-admissions' &&
          (session.role === 'doctor' || session.role === 'shifokor')) ||
        (key === 'pharmacy-products' &&
          (session.role === 'doctor' ||
            session.role === 'shifokor' ||
            session.role === 'head_nurse' ||
            session.role === 'farmatsevt')) ||
        (key === 'kitchen-products' && session.role === 'oshpaz') ||
        (key === 'supply-orders' &&
          (session.role === 'oshpaz' || session.role === 'farmatsevt')))
    ) {
      return true;
    }
    if (
      method === 'PUT' &&
      (key === 'patients' || key === 'queue') &&
      CLINICAL_WRITER_ROLES.has(session.role)
    ) {
      return true;
    }
    if (method === 'PUT' && key === 'lab-catalog' && session.role === 'laboratory') {
      return true;
    }
    if (
      method === 'PUT' &&
      key === 'pharmacy-products' &&
      session.role === 'farmatsevt'
    ) {
      return true;
    }
    if (
      method === 'PUT' &&
      session.role === 'oshpaz' &&
      (key === 'kitchen-products' || key === 'supply-orders')
    ) {
      return true;
    }
  }
  return false;
}

/** Bemorlar ro'yxati va navbatni yozishi mumkin bo'lgan xodim rollari (oshxona, dorixona, call-center — yo'q). */
const CLINICAL_WRITER_ROLES = new Set<string>([
  'doctor',
  'shifokor',
  'laboratory',
  'nurse',
  'head_nurse',
  'kabinet',
  'specialist',
]);

/**
 * Xodim bitta so'rov bilan butun ro'yxatni o'chirib yubormasligi uchun:
 * bo'sh ro'yxat yoki ko'p yozuvni birdaniga olib tashlash rad etiladi.
 */
async function rejectsMassDeletion(key: ClinicResourceKey, body: unknown): Promise<boolean> {
  // Navbatni tozalash (yetim/statsionar qatorlar) qonuniy ravishda ko'p qatorni olib tashlaydi.
  if (key !== 'patients') return false;
  if (!Array.isArray(body)) return false;
  const current = await readClinicResource(key).catch(() => null);
  if (!Array.isArray(current)) return false;
  const removed = current.length - body.length;
  const limit = Math.max(5, Math.ceil(current.length * 0.1));
  return removed > limit || (body.length === 0 && current.length > 0);
}

type Ctx = { params: Promise<{ key: string }> };

export async function GET(request: NextRequest, ctx: Ctx) {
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
  const { key: raw } = await ctx.params;
  if (!isClinicResourceKey(raw)) {
    await logClinicDataDeniedAccess({
      request,
      session: null,
      resourceKey: String(raw),
      method: 'GET',
      reason: 'invalid_resource_key',
    });
    return NextResponse.json({ error: 'Noto‘g‘ri kalit' }, { status: 404 });
  }
  const session = await getVerifiedSessionFromRequest(request);
  if (!canAccessResource(session, raw, 'GET')) {
    await logClinicDataDeniedAccess({
      request,
      session,
      resourceKey: raw,
      method: 'GET',
      reason: 'access_denied_by_role',
    });
    return NextResponse.json({ error: 'Ruxsat yo‘q' }, { status: 401 });
  }
  try {
    const data = await readClinicResource(raw);
    return NextResponse.json({ data });
  } catch (e) {
    console.error('clinic-data GET', raw, e);
    return NextResponse.json({ error: 'O‘qib bo‘lmadi' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest, ctx: Ctx) {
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
  const { key: raw } = await ctx.params;
  if (!isClinicResourceKey(raw)) {
    await logClinicDataDeniedAccess({
      request,
      session: null,
      resourceKey: String(raw),
      method: 'PUT',
      reason: 'invalid_resource_key',
    });
    return NextResponse.json({ error: 'Noto‘g‘ri kalit' }, { status: 404 });
  }
  const session = await getVerifiedSessionFromRequest(request);
  if (!canAccessResource(session, raw, 'PUT')) {
    await logClinicDataDeniedAccess({
      request,
      session,
      resourceKey: raw,
      method: 'PUT',
      reason: 'access_denied_by_role',
    });
    return NextResponse.json({ error: 'Ruxsat yo‘q' }, { status: 401 });
  }
  try {
    const body = await request.json();
    if (session?.kind === 'staff' && (await rejectsMassDeletion(raw, body))) {
      await logClinicDataDeniedAccess({
        request,
        session,
        resourceKey: raw,
        method: 'PUT',
        reason: 'mass_deletion_blocked',
      });
      return NextResponse.json(
        { error: 'Bir vaqtda juda ko‘p yozuvni o‘chirib bo‘lmaydi' },
        { status: 409 },
      );
    }
    await writeClinicResource(raw, body);
    await logSecurityEvent({
      request,
      session,
      eventType: 'clinic_data_write',
      target: `/api/clinic-data/${raw}`,
      meta: { key: raw },
    });
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error('clinic-data PUT', raw, e);
    return NextResponse.json(
      { error: 'Saqlab bo‘lmadi: ma’lumot formati noto‘g‘ri' },
      { status: 400 },
    );
  }
}

