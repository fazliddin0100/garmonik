import { readSessionTokenFromRequest } from '@/lib/auth/session-cookie';
import { verifySessionToken } from '@/lib/auth/session-jwt';
import { bindSessionDatabase } from '@/lib/filials/branches';
import type { NextRequest } from 'next/server';
import { loadVerifiedSessionFromUserId } from './portal-session';
import type { VerifiedSession } from './session-jwt';

export { sessionCookieOptions } from '@/lib/auth/session-cookie';

/**
 * JWT 5 soat amal qiladi. Xodim o'chirilsa, bloklansa yoki roli o'zgarsa — eski cookie bilan
 * ishlashni davom ettirmasligi uchun profil bazadan qayta tekshiriladi (30 soniyalik kesh bilan).
 * Kassa sessiyalari o'z jadvalida tekshiriladi, bu yerda emas.
 */
const VALIDITY_TTL_MS = 30_000;
const validityCache = new Map<string, { ok: boolean; at: number }>();

function sameAccess(a: VerifiedSession, b: VerifiedSession): boolean {
  if (a.kind !== b.kind) return false;
  if (a.kind === 'staff' && b.kind === 'staff') return a.role === b.role;
  // Admin routeGroup i login paytida rol nomidan qayta hisoblanadi — bu yerda faqat hisob
  // mavjudligi va faolligi tekshiriladi (noto'g'ri chiqarib yuborishning oldini olish uchun).
  return true;
}

async function sessionStillValid(s: VerifiedSession): Promise<boolean> {
  if (s.kind === 'kassa') return true;
  const key = `${s.databaseName ?? 'main'}:${s.id}:${s.kind}:${s.kind === 'staff' ? s.role : ''}`;
  const now = Date.now();
  const hit = validityCache.get(key);
  if (hit && now - hit.at < VALIDITY_TTL_MS) return hit.ok;
  let ok: boolean;
  try {
    const fresh = await loadVerifiedSessionFromUserId(s.id);
    ok = Boolean(fresh && sameAccess(s, fresh));
  } catch (error) {
    // Baza vaqtincha javob bermasa — sessiyani o'chirmaymiz (route o'zi bazaga murojaat qiladi).
    console.error('[session] profilni tekshirib bo‘lmadi', error instanceof Error ? error.message : error);
    return true;
  }
  if (validityCache.size > 5000) validityCache.clear();
  validityCache.set(key, { ok, at: now });
  return ok;
}

export async function getVerifiedSessionFromRequest(
  req: NextRequest,
  opts?: { fresh?: boolean },
): Promise<VerifiedSession | null> {
  const token = readSessionTokenFromRequest(req);
  if (!token) return null;

  const fromJwt = await verifySessionToken(token);
  if (!fromJwt) return null;

  await bindSessionDatabase(fromJwt.databaseName);

  if (!(await sessionStillValid(fromJwt))) return null;

  if (opts?.fresh) {
    const fresh = await loadVerifiedSessionFromUserId(fromJwt.id);
    if (!fresh) return null;
    return fromJwt.databaseName ? { ...fresh, databaseName: fromJwt.databaseName } : fresh;
  }

  return fromJwt;
}

export async function getAdminSessionFromRequest(
  req: NextRequest,
): Promise<Extract<VerifiedSession, { kind: 'admin' }> | null> {
  const s = await getVerifiedSessionFromRequest(req, { fresh: true });
  if (!s || s.kind !== 'admin') return null;
  return s;
}
