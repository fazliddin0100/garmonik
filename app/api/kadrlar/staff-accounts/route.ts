import { canAccessKadrlarHr } from '@/lib/auth/department-staff-access';
import { getAdminSessionFromRequest } from '@/lib/auth/request-session';
import {
  listKadrlarEmployees,
  replaceKadrlarEmployees,
  type KadrlarEmployeeInput,
} from '@/lib/kadrlar/db-employees';
import { isKadrlarRoleKey } from '@/lib/kadrlar/roles';
import { NextRequest, NextResponse } from 'next/server';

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

function getClientIp(request: NextRequest): string {
  return request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    request.headers.get('x-real-ip')?.trim() ||
    'unknown';
}

function isKadrlarAccount(x: unknown): x is KadrlarEmployeeInput {
  if (!x || typeof x !== 'object') return false;
  const o = x as Record<string, unknown>;
  return (
    typeof o.id === 'string' &&
    typeof o.login === 'string' &&
    typeof o.passwordHash === 'string' &&
    typeof o.fullName === 'string' &&
    typeof o.role === 'string' &&
    isKadrlarRoleKey(o.role) &&
    typeof o.department === 'string' &&
    typeof o.isActive === 'boolean' &&
    typeof o.createdAt === 'string' &&
    (o.plainPassword === undefined || typeof o.plainPassword === 'string')
  );
}

/** Admin JWT (cookie) bilan — kadrlar xodimlarini Supabase bilan sinxronlash */
export async function GET(request: NextRequest) {
  const clientIp = getClientIp(request);
  if (!checkRateLimit(clientIp)) {
    return NextResponse.json(
      { error: 'Juda ko\'p so\'rov. Keyinroq qayta urinib ko\'ring.' },
      { status: 429 },
    );
  }

  const admin = await getAdminSessionFromRequest(request);
  if (!canAccessKadrlarHr(admin)) {
    return NextResponse.json({ error: 'Ruxsat yo‘q' }, { status: 403 });
  }
  try {
    const accounts = await listKadrlarEmployees();
    return NextResponse.json({ accounts });
  } catch (e) {
    console.error('staff-accounts GET:', e);
    return NextResponse.json({ error: 'Server xatoligi' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  const clientIp = getClientIp(request);
  if (!checkRateLimit(clientIp)) {
    return NextResponse.json(
      { error: 'Juda ko\'p so\'rov. Keyinroq qayta urinib ko\'ring.' },
      { status: 429 },
    );
  }

  const admin = await getAdminSessionFromRequest(request);
  if (!canAccessKadrlarHr(admin)) {
    return NextResponse.json({ error: 'Ruxsat yo‘q' }, { status: 403 });
  }
  try {
    const body = await request.json();
    const raw = body?.accounts;
    if (!Array.isArray(raw) || !raw.every(isKadrlarAccount)) {
      return NextResponse.json({ error: 'Noto‘g‘ri ma’lumot' }, { status: 400 });
    }
    await replaceKadrlarEmployees(raw);
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error('staff-accounts PUT:', e);
    return NextResponse.json({ error: 'Server xatoligi' }, { status: 500 });
  }
}
}

export async function PUT(request: NextRequest) {
  const clientIp = getClientIp(request);
  if (!checkRateLimit(clientIp)) {
    return NextResponse.json(
      { error: 'Juda ko\'p so\'rov. Keyinroq qayta urinib ko\'ring.' },
      { status: 429 },
    );
  }

  const admin = await getAdminSessionFromRequest(request);
  if (!canAccessKadrlarHr(admin)) {
    return NextResponse.json({ error: 'Ruxsat yo‘q' }, { status: 403 });
  }
  try {
    const body = await request.json();
    const raw = body?.accounts;
    if (!Array.isArray(raw) || !raw.every(isKadrlarAccount)) {
      return NextResponse.json({ error: 'Noto‘g‘ri ma’lumot' }, { status: 400 });
    }
    await replaceKadrlarEmployees(raw);
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error('staff-accounts PUT:', e);
    return NextResponse.json({ error: 'Server xatoligi' }, { status: 500 });
  }
}
