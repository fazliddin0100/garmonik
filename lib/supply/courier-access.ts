import type { VerifiedSession } from '@/lib/auth/session-jwt';

/** Mahsulot olib keluvchi: Ta'minot kabineti yoki klinika direktori. */
export function canManageCourierOrders(
  session: VerifiedSession | null,
): boolean {
  if (!session || session.kind !== 'admin') return false;
  return session.routeGroup === 'supply' || session.routeGroup === 'admin_only';
}
