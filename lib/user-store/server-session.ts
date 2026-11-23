import { getVerifiedSessionFromRequest } from '@/lib/auth/request-session';
import type { VerifiedSession } from '@/lib/auth/session-jwt';
import type { NextRequest } from 'next/server';

export type UserStoreSession = Extract<VerifiedSession, { kind: 'admin' | 'staff' }>;

/** Klinika portaliga kirgan foydalanuvchi (admin yoki xodim). Kassa sessiyasi kirmaydi. */
export async function getUserStoreSession(request: NextRequest): Promise<UserStoreSession | null> {
  const session = await getVerifiedSessionFromRequest(request);
  if (!session || (session.kind !== 'admin' && session.kind !== 'staff')) return null;
  return session;
}
