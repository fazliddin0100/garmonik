import { getVerifiedSessionFromRequest } from '@/lib/auth/request-session';
import type { VerifiedSession } from '@/lib/auth/session-jwt';
import type { NextRequest } from 'next/server';

export type DoctorToolsSession = Extract<VerifiedSession, { kind: 'staff' | 'admin' }>;

export async function getDoctorToolsSession(
  request: NextRequest,
): Promise<DoctorToolsSession | null> {
  const session = await getVerifiedSessionFromRequest(request);
  if (!session || session.kind === 'kassa') return null;
  if (session.kind === 'staff') {
    return session.role === 'doctor' || session.role === 'shifokor' ? session : null;
  }
  return session.routeGroup === 'clinical' ? session : null;
}

export function doctorUserId(session: DoctorToolsSession): string {
  return session.id;
}

export function doctorDisplayName(session: DoctorToolsSession): string {
  return session.kind === 'staff' ? session.fullName : session.displayName;
}
