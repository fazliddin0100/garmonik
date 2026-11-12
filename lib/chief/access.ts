import 'server-only';
import { randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import type { NextRequest, NextResponse } from 'next/server';
import { loadVerifiedSessionFromUserId } from '@/lib/auth/portal-session';
import { SESSION_COOKIE_NAME, sessionCookieOptions, SESSION_MAX_AGE_SEC } from '@/lib/auth/session-cookie';
import { signVerifiedSession, verifySessionToken, type VerifiedSession } from '@/lib/auth/session-jwt';
import { databaseUrlWithName } from '@/lib/db/database-url';
import { getMainDatabaseUrl } from '@/lib/db/pool';
import { runWithDatabase } from '@/lib/db/request-context';
import { listClinicBranches } from '@/lib/filials/branches';
import { prisma } from '@/lib/kassa/prisma';
import { KASSA_SESSION_MAX_AGE_SEC } from '@/lib/kassa/unified-session';
import { CHIEF_COOKIE_NAME, CHIEF_UI_COOKIE_NAME, isChiefSession, type ChiefAdminSession } from './role';

/* =====================================================================
 *  Bosh shifokor rejimi: bitta sahifada /doctor va filiallar /kassa-admin i.
 *  Sahifalar o'zgarmaydi — server faqat sessiyani kerakli filialga almashtiradi.
 *  Asl (bosh shifokor) sessiyasi alohida imzolangan httpOnly cookie da turadi.
 * ===================================================================== */

export type ChiefTarget = { key: string; label: string; path: string; kind: 'doctor' | 'kassa' };
type Branch = { key: string; name: string; url: string; databaseName?: string };

/** Hozirgi sessiya yoki bosh shifokor cookie sidan asl bosh shifokor sessiyasini oladi. */
export async function readChief(request: NextRequest): Promise<ChiefAdminSession | null> {
  const currentToken = request.cookies.get(SESSION_COOKIE_NAME)?.value?.trim();
  const current = currentToken ? await verifySessionToken(currentToken) : null;
  if (!current) return null;
  if (isChiefSession(current)) return current;
  // Bosh shifokor cookie faqat joriy sessiya shu bosh shifokor almashtirgan kassa sessiyasi bo'lsa amal qiladi.
  // Boshqa odam shu brauzerda kirsa yoki sessiya tugasa — rejim avtomatik yopiladi.
  const chiefToken = request.cookies.get(CHIEF_COOKIE_NAME)?.value?.trim();
  if (!chiefToken || current.kind !== 'kassa') return null;
  const chief = await verifySessionToken(chiefToken);
  if (!isChiefSession(chief)) return null;
  return current.login.toLowerCase() === chiefKassaLogin(chief) ? chief : null;
}

function chiefKassaLogin(chief: ChiefAdminSession): string {
  return `bosh.${chief.login}`.toLowerCase().replace(/[^a-z0-9._-]/g, '').slice(0, 60);
}

/** Bazadan qayta tekshiradi: hisob hali mavjud va bosh shifokor rolida. */
async function freshChief(chief: ChiefAdminSession): Promise<ChiefAdminSession | null> {
  const main = getMainDatabaseUrl();
  const url = chief.databaseName ? databaseUrlWithName(main, chief.databaseName) : main;
  const fresh = await runWithDatabase(url, () => loadVerifiedSessionFromUserId(chief.id));
  if (!isChiefSession(fresh)) return null;
  return chief.databaseName ? { ...fresh, databaseName: chief.databaseName } : fresh;
}

const MAIN_NAME = () => (process.env.NEXT_PUBLIC_CLINIC_BRANCH || '').trim() || 'Toshkent';

/** Asosiy bazadagi bosh shifokor — barcha filiallar; filial hisobi — faqat o'z filiali. */
async function chiefBranches(chief: ChiefAdminSession): Promise<Branch[]> {
  const main = getMainDatabaseUrl();
  let rows: Awaited<ReturnType<typeof listClinicBranches>> = [];
  try { rows = await listClinicBranches(); } catch { rows = []; }
  // Test filiallar bosh shifokor navbarida ko'rsatilmaydi.
  rows = rows.filter((r) => !/\btest\b/i.test(r.name));
  rows = rows.slice().sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
  const toBranch = (r: (typeof rows)[number]): Branch => ({
    key: r.database_name, name: r.name, url: databaseUrlWithName(main, r.database_name), databaseName: r.database_name,
  });
  // Filial bosh shifokori — faqat o'z filiali.
  if (chief.databaseName) return rows.filter((r) => r.database_name === chief.databaseName).map(toBranch);
  // Asosiy baza nomi (NEXT_PUBLIC_CLINIC_BRANCH) bilan bir xil nomdagi filial navbarda ko'rsatilmaydi:
  // u filialni asosiy baza tugmasi ifodalaydi (masalan, Buxoro kassasi asosiy bazada ishlaydi).
  const mainName = MAIN_NAME();
  const sameName = (r: (typeof rows)[number]) => r.name.trim().toLowerCase() === mainName.toLowerCase();
  return [{ key: 'main', name: mainName, url: main }, ...rows.filter((r) => !sameName(r)).map(toBranch)];
}

export async function chiefTargets(chief: ChiefAdminSession): Promise<ChiefTarget[]> {
  const out: ChiefTarget[] = [];
  if (chief.routeGroup === 'clinical') out.push({ key: 'doctor', label: 'Shifokor', path: '/doctor', kind: 'doctor' });
  for (const b of await chiefBranches(chief)) out.push({ key: `kassa:${b.key}`, label: b.name, path: '/kassa-admin', kind: 'kassa' });
  return out;
}

export class ChiefError extends Error {}

/**
 * Filial kassasida bosh shifokor uchun ADMIN foydalanuvchi (bir marta yaratiladi).
 * Paroli tasodifiy — bu login bilan oddiy kirish imkoni yo'q; amallar kassa jurnalida bosh shifokor nomi bilan yoziladi.
 * Kassa admini uni o'chirib qo'ygan bo'lsa (isActive=false) — kirish berilmaydi.
 */
async function ensureChiefKassaUser(chief: ChiefAdminSession) {
  const login = chiefKassaLogin(chief);
  const fullName = `${chief.displayName || chief.login} (Bosh shifokor)`;
  const existing = await prisma.user.findFirst({ where: { login: { equals: login, mode: 'insensitive' } } });
  if (existing) {
    if (!existing.isActive) throw new ChiefError('Bu filial kassasida bosh shifokor hisobi o‘chirilgan (kassa admini tomonidan).');
    if (existing.role !== 'ADMIN' || existing.fullName !== fullName) {
      return prisma.user.update({ where: { id: existing.id }, data: { role: 'ADMIN', fullName } });
    }
    return existing;
  }
  const passwordHash = await bcrypt.hash(randomBytes(32).toString('base64url'), 12);
  try {
    return await prisma.user.create({ data: { login, fullName, passwordHash, role: 'ADMIN', isActive: true } });
  } catch (e) {
    // Parallel so'rov uni allaqachon yaratgan bo'lishi mumkin (unique login).
    if ((e as { code?: string })?.code !== 'P2002') throw e;
    const again = await prisma.user.findFirst({ where: { login: { equals: login, mode: 'insensitive' } } });
    if (!again) throw e;
    if (!again.isActive) throw new ChiefError('Bu filial kassasida bosh shifokor hisobi o‘chirilgan (kassa admini tomonidan).');
    return again;
  }
}

/** Tanlangan oynaga mos sessiyani yaratadi. */
export async function sessionForTarget(
  chiefIn: ChiefAdminSession,
  targetKey: string,
): Promise<{ session: VerifiedSession; maxAge: number; path: string; chief: ChiefAdminSession }> {
  const chief = await freshChief(chiefIn);
  if (!chief) throw new ChiefError('Bosh shifokor hisobi topilmadi yoki roli o‘zgargan. Qaytadan kiring.');
  const target = (await chiefTargets(chief)).find((t) => t.key === targetKey);
  if (!target) throw new ChiefError('Bu oyna sizga ruxsat etilmagan.');
  if (target.kind === 'doctor') return { session: chief, maxAge: SESSION_MAX_AGE_SEC, path: target.path, chief };
  const branch = (await chiefBranches(chief)).find((b) => `kassa:${b.key}` === targetKey);
  if (!branch) throw new ChiefError('Filial topilmadi.');
  const user = await runWithDatabase(branch.url, () => ensureChiefKassaUser(chief));
  const session: VerifiedSession = {
    kind: 'kassa', id: user.id, role: 'ADMIN', login: user.login, fullName: user.fullName,
    ...(branch.databaseName ? { databaseName: branch.databaseName } : {}),
  };
  return { session, maxAge: KASSA_SESSION_MAX_AGE_SEC, path: target.path, chief };
}

export async function setChiefCookies(
  res: NextResponse,
  chief: ChiefAdminSession,
  next?: { session: VerifiedSession; maxAge: number },
): Promise<void> {
  res.cookies.set(CHIEF_COOKIE_NAME, await signVerifiedSession(chief), sessionCookieOptions(SESSION_MAX_AGE_SEC));
  res.cookies.set(CHIEF_UI_COOKIE_NAME, '1', { ...sessionCookieOptions(SESSION_MAX_AGE_SEC), httpOnly: false });
  if (next) res.cookies.set(SESSION_COOKIE_NAME, await signVerifiedSession(next.session), sessionCookieOptions(next.maxAge));
}

export function clearChiefCookies(res: NextResponse): void {
  for (const name of [CHIEF_COOKIE_NAME, SESSION_COOKIE_NAME]) res.cookies.set(name, '', { ...sessionCookieOptions(0), maxAge: 0 });
  res.cookies.set(CHIEF_UI_COOKIE_NAME, '', { ...sessionCookieOptions(0), maxAge: 0, httpOnly: false });
}
