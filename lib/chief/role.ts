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

/** Bosh shifokor uchun filial kassasida yaratiladigan ADMIN login (access.ts va proxy.ts da bir xil). */
export function chiefKassaLogin(chief: ChiefAdminSession): string {
  return `bosh.${chief.login}`.toLowerCase().replace(/[^a-z0-9._-]/g, '').slice(0, 60);
}

/**
 * Bosh shifokor cookie si qachon amal qiladi: joriy sessiya yo'q (filial kassasi sessiyasi tugagan)
 * yoki joriy sessiya — aynan shu bosh shifokor almashtirgan kassa sessiyasi.
 * Boshqa odam shu brauzerda o'z hisobi bilan kirgan bo'lsa — rejim ishlamaydi.
 */
export function chiefCookieApplies(chief: ChiefAdminSession, current: VerifiedSession | null): boolean {
  if (!current) return true;
  if (current.kind !== 'kassa') return false;
  return current.login.toLowerCase() === chiefKassaLogin(chief);
}
