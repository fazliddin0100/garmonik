import type { NextRequest } from 'next/server';
import { getVerifiedSessionFromRequest } from '@/lib/auth/request-session';
import type { VerifiedSession } from '@/lib/auth/session-jwt';
import { isChiefSession } from '@/lib/chief/role';

/*
 * Ruxsat qoidalari (bitta joyda — o'zgartirish uchun shu fayl).
 *  - Yozish (yaratish, tahrirlash, o'chirish, kunni yopish): bухгалтер — `finance` admin guruhi, va superadmin.
 *  - Ko'rish: yuqoridagilar + klinika rahbari (`admin_only`) va bosh shifokor (директор).
 *  - Kassir, shifokor, hamshira va boshqa xodimlar — hech qanday kirish yo'q.
 */

export type PaymentAccess = {
  session: VerifiedSession;
  canRecord: boolean;
  canView: boolean;
};

export function canRecordPayments(s: VerifiedSession): boolean {
  // Buxgalter logini kassa sessiyasi (role ADMIN) bilan kiradi — lib/kassa/portal-cashier-bridge.ts
  if (s.kind === 'kassa') return s.role === 'ADMIN';
  if (s.kind !== 'admin') return false;
  return s.routeGroup === 'superadmin' || s.routeGroup === 'finance';
}

export function canViewPayments(s: VerifiedSession): boolean {
  if (canRecordPayments(s)) return true;
  if (s.kind === 'admin' && s.routeGroup === 'admin_only') return true;
  return isChiefSession(s);
}

/** Sessiya bo'lmasa — `null`. Ruxsat yo'q bo'lsa — `canView`/`canRecord` false. */
export async function resolvePaymentAccess(request: NextRequest): Promise<PaymentAccess | null> {
  const session = await getVerifiedSessionFromRequest(request);
  if (!session) return null;
  return {
    session,
    canRecord: canRecordPayments(session),
    canView: canViewPayments(session),
  };
}

/** Yozuvchi uchun aktor ma'lumoti (audit log va created_by uchun). */
export function actorOf(s: VerifiedSession): { id: string; name: string } {
  if (s.kind === 'admin') return { id: s.id, name: s.displayName || s.login };
  if (s.kind === 'staff') return { id: s.id, name: s.fullName || s.login };
  return { id: s.id, name: s.fullName || s.login };
}
