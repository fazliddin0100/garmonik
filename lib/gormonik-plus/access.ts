import type { VerifiedSession } from '@/lib/auth/session-jwt';

/** Gormonik Plus (joylar) ochiladigan xodim rollari — Kabinet va Call-markaz. */
const STAFF_ROLES_ALLOWED = new Set(['kabinet', 'call_center']);

/** Joylar bilan ishlaydigan admin guruhlari (oshxona, dorixona, ta'minot, marketing, IT — yo'q). */
const ADMIN_GROUPS_ALLOWED = new Set([
  'superadmin',
  'admin_only',
  'office',
  'clinical',
  'nursing',
  'reception',
  'call_center',
]);

/** Gormonik Plus ma'lumotini o'qish/yozish huquqi: tegishli admin guruhi yoki kabinet/call-markaz xodimi. */
export function canAccessGormonikPlus(session: VerifiedSession | null): boolean {
  if (!session) return false;
  if (session.kind === 'admin') return ADMIN_GROUPS_ALLOWED.has(session.routeGroup);
  if (session.kind === 'staff') return STAFF_ROLES_ALLOWED.has(String(session.role));
  return false;
}
