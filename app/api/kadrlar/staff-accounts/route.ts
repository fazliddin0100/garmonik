import { clientIpFromHeaders } from '@/lib/server/client-ip';
import { canAccessKadrlarHr } from '@/lib/auth/department-staff-access';
import { getAdminSessionFromRequest } from '@/lib/auth/request-session';
import {
  listKadrlarEmployees,
} from '@/lib/kadrlar/db-employees';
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
  return clientIpFromHeaders(request.headers) || 'unknown';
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

/**
 * Ommaviy almashtirish o'chirilgan: u barcha xodim hisoblarini o'chirib, yangi parol berilmaganlarni
 * oldindan ma'lum parol bilan qayta yaratardi (hisobni egallab olish xavfi). Xodimlar alohida
 * bo'limlardagi (shifokorlar, hamshiralar va h.k.) API orqali qo'shiladi va tahrirlanadi.
 */
export async function PUT() {
  return NextResponse.json({ error: 'Bu amal o‘chirilgan' }, { status: 410 });
}
