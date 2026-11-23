import { readSessionTokenFromRequest } from '@/lib/auth/session-cookie';
import { verifySessionTokenDetailed } from '@/lib/auth/session-jwt';
import { queryOne } from '@/lib/db/query';
import { bindSessionDatabase } from '@/lib/filials/branches';
import type { NextRequest } from 'next/server';
import { kassaUserStillValid } from '@/lib/kassa/session-validity';
import { loadVerifiedSessionFromUserId } from './portal-session';
import type { VerifiedSession } from './session-jwt';

export { sessionCookieOptions } from '@/lib/auth/session-cookie';

/**
 * JWT 5 soat amal qiladi. Xodim o'chirilsa, bloklansa yoki roli o'zgarsa — eski cookie bilan
 * ishlashni davom ettirmasligi uchun profil bazadan qayta tekshiriladi (30 soniyalik kesh bilan).
 * Kassa sessiyalari o'z jadvalida tekshiriladi, bu yerda emas.
 */
const VALIDITY_TTL_MS = 30_000;
const validityCache = new Map<string, { ok: boolean; changedAtMs: number; at: number }>();

/** Parol oxirgi marta qachon almashtirilgan (`app_users.updated_at`); topilmasa 0. */
async function passwordChangedAtMs(userId: string): Promise<number> {
  const row = await queryOne<{ t: string | null }>(
    `select (extract(epoch from updated_at) * 1000)::bigint::text as t
     from public.app_users where id = $1 limit 1`,
    [userId],
  );
  const n = Number(row?.t ?? 0);
  return Number.isFinite(n) ? n : 0;
}

function sameAccess(a: VerifiedSession, b: VerifiedSession): boolean {
  if (a.kind !== b.kind) return false;
  if (a.kind === 'staff' && b.kind === 'staff') return a.role === b.role;
  // Admin routeGroup i login paytida rol nomidan qayta hisoblanadi — bu yerda faqat hisob
  // mavjudligi va faolligi tekshiriladi (noto'g'ri chiqarib yuborishning oldini olish uchun).
  return true;
}

async function sessionStillValid(s: VerifiedSession, issuedAtSec: number): Promise<boolean> {
  if (s.kind === 'kassa') {
    return kassaUserStillValid({ id: s.id, role: String(s.role), databaseName: s.databaseName });
  }
  const key = `${s.databaseName ?? 'main'}:${s.id}:${s.kind}:${s.kind === 'staff' ? s.role : ''}`;
  const now = Date.now();
  // Parol almashtirilgandan oldin chiqarilgan token (o'g'irlangan cookie) endi ishlamaydi.
  const issuedBeforeChange = (changedAtMs: number) =>
    changedAtMs > 0 && issuedAtSec > 0 && issuedAtSec * 1000 < changedAtMs - 2000;
  const hit = validityCache.get(key);
  if (hit && now - hit.at < VALIDITY_TTL_MS) return hit.ok && !issuedBeforeChange(hit.changedAtMs);
  let ok: boolean;
  let changedAtMs = 0;
  try {
    const fresh = await loadVerifiedSessionFromUserId(s.id);
    ok = Boolean(fresh && sameAccess(s, fresh));
    if (ok) changedAtMs = await passwordChangedAtMs(s.id).catch(() => 0);
  } catch (error) {
    // Baza vaqtincha javob bermasa — sessiyani o'chirmaymiz (route o'zi bazaga murojaat qiladi).
    console.error('[session] profilni tekshirib bo‘lmadi', error instanceof Error ? error.message : error);
    return true;
  }
  if (validityCache.size > 5000) validityCache.clear();
  validityCache.set(key, { ok, changedAtMs, at: now });
  return ok && !issuedBeforeChange(changedAtMs);
}

export async function getVerifiedSessionFromRequest(
  req: NextRequest,
  opts?: { fresh?: boolean },
): Promise<VerifiedSession | null> {
  const token = readSessionTokenFromRequest(req);
  if (!token) return null;

  const detailed = await verifySessionTokenDetailed(token);
  if (!detailed) return null;
  const fromJwt = detailed.session;

  await bindSessionDatabase(fromJwt.databaseName);

  if (!(await sessionStillValid(fromJwt, detailed.issuedAtSec))) return null;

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
