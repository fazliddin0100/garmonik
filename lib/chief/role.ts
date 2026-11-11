import type { VerifiedSession } from '@/lib/auth/session-jwt';

/* Bosh shifokor roli — sof funksiyalar (proxy.ts va server kodida ishlatiladi). */

/** Bosh shifokor rejimidagi asl admin sessiyasi saqlanadigan cookie (httpOnly, imzolangan). */
export const CHIEF_COOKIE_NAME = 'garmonik_chief';
/** Faqat UI belgisi (sirsiz, httpOnly emas): brauzer bosh shifokor navbarini ko'rsatishi uchun. Huquq har doim serverda tekshiriladi. */
export const CHIEF_UI_COOKIE_NAME = 'garmonik_chief_ui';

export function isHeadDoctorRoleLabel(roleLabel: string | null | undefined): boolean {
  return String(roleLabel ?? '').trim().toLowerCase() === 'bosh shifokor';
}

export type ChiefAdminSession = Extract<VerifiedSession, { kind: 'admin' }>;

/** Bosh shifokor (clinical + «Bosh shifokor»), klinika rahbari (admin_only) yoki superadmin. */
export function isChiefSession(s: VerifiedSession | null | undefined): s is ChiefAdminSession {
  if (!s || s.kind !== 'admin') return false;
  if (s.routeGroup === 'superadmin' || s.routeGroup === 'admin_only') return true;
  return s.routeGroup === 'clinical' && isHeadDoctorRoleLabel(s.roleLabel);
}
