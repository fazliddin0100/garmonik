import { getAdminSessionFromRequest } from '@/lib/auth/request-session';
import { passwordPolicyError } from '@/lib/auth/password-policy';
import { attachSessionCookie } from '@/lib/auth/session-cookie';
import { isSuperAdminUser } from '@/lib/auth/superadmin';
import {
  updatePortalAuthPassword,
  verifyPortalAuthPassword,
} from '@/lib/auth/portal-session';
import { findAdminProfileByLogin } from '@/lib/db/portal-profiles';
import {
  authRateLimitKey,
  checkAuthRateLimit,
  clearAuthRateLimit,
  recordAuthFailure,
} from '@/lib/server/auth-rate-limit';
import { clientIpFromRequest, logSecurityEvent } from '@/lib/server/security-log';
import { NextRequest, NextResponse } from 'next/server';

/**
 * Admin panel parolini PostgreSQL `app_users` da yangilash.
 *
 * «Joriy parol» — tizimga kirgan foydalanuvchining O'Z paroli (qayta tasdiqlash).
 * O'z parolini har bir admin almashtira oladi; boshqa adminning parolini — faqat klinika direktori.
 * Avval bu yerda nishondagi adminning paroli tekshirilardi va urinishlar cheklanmagan edi —
 * istalgan admin boshqalarning parolini cheksiz terib ko'rishi mumkin edi.
 */
export async function POST(request: NextRequest) {
  try {
    const session = await getAdminSessionFromRequest(request);
    if (!session) {
      return NextResponse.json({ error: 'Sessiya talab qilinadi' }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const loginRaw = typeof body.login === 'string' ? body.login.trim() : '';
    const currentPassword =
      typeof body.currentPassword === 'string' ? body.currentPassword : '';
    const newPassword =
      typeof body.newPassword === 'string' ? body.newPassword : '';

    if (!loginRaw || !currentPassword || !newPassword) {
      return NextResponse.json(
        { error: 'Login, joriy va yangi parol kiritilishi kerak' },
        { status: 400 },
      );
    }
    const weak = passwordPolicyError(newPassword, loginRaw);
    if (weak) {
      return NextResponse.json({ error: weak }, { status: 400 });
    }

    const norm = loginRaw.toLowerCase();
    const isSelf = norm === session.login.trim().toLowerCase();
    if (!isSelf && session.routeGroup !== 'admin_only') {
      return NextResponse.json(
        { error: 'Boshqa foydalanuvchi parolini faqat klinika direktori almashtiradi' },
        { status: 403 },
      );
    }

    const rateKey = authRateLimitKey('sync-password', session.login, clientIpFromRequest(request));
    const limited = checkAuthRateLimit(rateKey);
    if (!limited.ok) {
      return NextResponse.json(
        { error: limited.error },
        { status: 429, headers: { 'Retry-After': String(limited.retryAfterSec) } },
      );
    }

    const ok = await verifyPortalAuthPassword(session.id, currentPassword);
    if (!ok) {
      const fail = recordAuthFailure(rateKey);
      return NextResponse.json(
        { error: fail.ok ? 'Joriy parol noto‘g‘ri' : fail.error },
        { status: fail.ok ? 400 : 429 },
      );
    }
    clearAuthRateLimit(rateKey);

    const profile = await findAdminProfileByLogin(norm);
    if (!profile) {
      return NextResponse.json(
        {
          error:
            'Bu login bilan admin profili topilmadi. Login tizimda yaratilgan admin bilan mos kelishi kerak.',
        },
        { status: 404 },
      );
    }
    if (String(profile.clinic_id) !== String(session.clinicId)) {
      return NextResponse.json({ error: 'Ruxsat yo‘q' }, { status: 403 });
    }
    if (
      !isSelf &&
      isSuperAdminUser(profile.staff_login || profile.auth_email || '', profile.role_label)
    ) {
      return NextResponse.json(
        { error: 'Super administrator parolini faqat uning o‘zi almashtiradi' },
        { status: 403 },
      );
    }

    await updatePortalAuthPassword(profile.user_id, newPassword);
    await logSecurityEvent({
      request,
      session,
      eventType: 'password_changed',
      target: '/api/admin/sync-mongo-password',
      meta: { login: norm, self: isSelf },
    });

    const response = NextResponse.json({
      ok: true,
      message: 'Parol yangilandi',
    });
    // Parol almashgach eski tokenlar bekor bo'ladi — o'z parolini almashtirgan foydalanuvchiga yangi cookie.
    if (isSelf) await attachSessionCookie(response, session);
    return response;
  } catch (e) {
    console.error('sync-mongo-password:', e);
    return NextResponse.json(
      { error: 'Serverda xatolik yuz berdi' },
      { status: 500 },
    );
  }
}
