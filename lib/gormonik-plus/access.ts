import type { VerifiedSession } from '@/lib/auth/session-jwt';

/** Gormonik Plus (joylar) ochiladigan xodim rollari — Kabinet va Call-markaz. */
const STAFF_ROLES_ALLOWED = new Set(['kabinet', 'call_center']);

/** Gormonik Plus ma'lumotini o'qish/yozish huquqi: istalgan admin yoki kabinet/call-markaz xodimi. */
export function canAccessGormonikPlus(session: VerifiedSession | null): boolean {
  if (!session) return false;
  if (session.kind === 'admin') return true;
  if (session.kind === 'staff') return STAFF_ROLES_ALLOWED.has(String(session.role));
  return false;
}
