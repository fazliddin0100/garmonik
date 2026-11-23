import type { AdminJwtRouteGroup } from '@/lib/admins/portal-routes';
import type { StaffRole } from '@/lib/staff-portal/types';
import { SignJWT, jwtVerify } from 'jose';
import { getJwtSecret } from '@/lib/db/env';

/** Sessiya JWT — maksimal 5 soat */
const JWT_EXPIRES = '5h';
const KASSA_JWT_EXPIRES = '30m';
const SESSION_CLAIM = 'garmonik_session';

function secretKey() {
  return new TextEncoder().encode(getJwtSecret());
}

export type { AdminJwtRouteGroup };

export type VerifiedSession =
  | {
      kind: 'admin';
      id: string;
      clinicId: string;
      routeGroup: AdminJwtRouteGroup;
      login: string;
      displayName: string;
      roleLabel: string;
      /** Filial bazasi. Asosiy klinikada yo‘q. */
      databaseName?: string;
    }
  | {
      kind: 'staff';
      id: string;
      clinicId: string;
      role: StaffRole;
      login: string;
      fullName: string;
      narrowSpecialistId?: string;
      databaseName?: string;
    }
  | {
      kind: 'kassa';
      id: string;
      role: 'ADMIN' | 'CASHIER';
      login: string;
      fullName: string;
      databaseName?: string;
    };

function hasOptionalDatabaseName(value: object): boolean {
  const name = (value as { databaseName?: unknown }).databaseName;
  return name === undefined || (typeof name === 'string' && /^[a-z][a-z0-9_]{0,62}$/.test(name));
}

function isVerifiedSession(value: unknown): value is VerifiedSession {
  if (!value || typeof value !== 'object') return false;
  const v = value as VerifiedSession;
  if (v.kind === 'admin') {
    return (
      typeof v.id === 'string' &&
      typeof v.clinicId === 'string' &&
      typeof v.routeGroup === 'string' &&
      typeof v.login === 'string' &&
      hasOptionalDatabaseName(v)
    );
  }
  if (v.kind === 'staff') {
    return (
      typeof v.id === 'string' &&
      typeof v.clinicId === 'string' &&
      typeof v.role === 'string' &&
      typeof v.login === 'string' &&
      hasOptionalDatabaseName(v)
    );
  }
  if (v.kind === 'kassa') {
    return (
      typeof v.id === 'string' &&
      (v.role === 'ADMIN' || v.role === 'CASHIER') &&
      typeof v.login === 'string' &&
      typeof v.fullName === 'string' &&
      hasOptionalDatabaseName(v)
    );
  }
  return false;
}

/** JWT ichida to‘liq sessiya — Edge middleware uchun DB kerak emas. */
export async function signVerifiedSession(
  session: VerifiedSession,
): Promise<string> {
  return new SignJWT({ [SESSION_CLAIM]: session })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(session.id)
    .setIssuedAt()
    // Kassa cookie 30 daqiqa yashaydi — token ham undan uzoq yashamasin.
    .setExpirationTime(session.kind === 'kassa' ? KASSA_JWT_EXPIRES : JWT_EXPIRES)
    .sign(secretKey());
}

/** Token + uning chiqarilgan vaqti (parol almashtirilgandan keyin eski tokenlarni rad etish uchun). */
export async function verifySessionTokenDetailed(
  token: string,
): Promise<{ session: VerifiedSession; issuedAtSec: number } | null> {
  try {
    const { payload } = await jwtVerify(token, secretKey(), {
      algorithms: ['HS256'],
    });
    const session = (payload as Record<string, unknown>)[SESSION_CLAIM];
    if (!isVerifiedSession(session)) return null;
    return { session, issuedAtSec: typeof payload.iat === 'number' ? payload.iat : 0 };
  } catch {
    return null;
  }
}

export async function verifySessionToken(
  token: string,
): Promise<VerifiedSession | null> {
  try {
    const { payload } = await jwtVerify(token, secretKey(), {
      algorithms: ['HS256'],
    });
    const session = (payload as Record<string, unknown>)[SESSION_CLAIM];
    if (isVerifiedSession(session)) return session;
    return null;
  } catch {
    return null;
  }
}

export async function verifyJwtSub(token: string): Promise<string | null> {
  const session = await verifySessionToken(token);
  return session?.id ?? null;
}