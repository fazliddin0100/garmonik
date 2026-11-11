import 'server-only';
import { NextResponse, type NextRequest } from 'next/server';
import { getVerifiedSessionFromRequest } from '@/lib/auth/request-session';
import type { VerifiedSession } from '@/lib/auth/session-jwt';
import { databaseUrlWithName } from '@/lib/db/database-url';
import { getMainDatabaseUrl } from '@/lib/db/pool';
import { runWithDatabase } from '@/lib/db/request-context';
import { listClinicBranches } from '@/lib/filials/branches';

/* =====================================================================
 *  Bosh shifokor paneli — kirish huquqi va filiallar bo'yicha yig'ish.
 *  Faqat O'QISH: mavjud funksiyalar har bir filial bazasida chaqiriladi,
 *  hech narsa yozilmaydi.
 * ===================================================================== */

export function isHeadDoctorRoleLabel(roleLabel: string | null | undefined): boolean {
  return String(roleLabel ?? '').trim().toLowerCase() === 'bosh shifokor';
}

type AdminSession = Extract<VerifiedSession, { kind: 'admin' }>;

/** Bosh shifokor (clinical + «Bosh shifokor»), klinika rahbari (admin_only) yoki superadmin. */
export function canUseChiefPanel(s: VerifiedSession | null | undefined): s is AdminSession {
  if (!s || s.kind !== 'admin') return false;
  if (s.routeGroup === 'superadmin' || s.routeGroup === 'admin_only') return true;
  return s.routeGroup === 'clinical' && isHeadDoctorRoleLabel(s.roleLabel);
}

export type ChiefBranch = { key: string; name: string; url: string; isMain: boolean };
export type ChiefContext = {
  session: AdminSession;
  /** all — asosiy bazadagi hisob barcha filiallarni ko'radi; own — filial hisobi faqat o'z filialini */
  scope: 'all' | 'own';
  branches: ChiefBranch[];
};

const MAIN_NAME = () =>
  (process.env.NEXT_PUBLIC_CLINIC_BRANCH || '').trim() || 'Asosiy filial (Toshkent)';

async function resolveBranches(session: AdminSession): Promise<ChiefBranch[]> {
  const main = getMainDatabaseUrl();
  let rows: Awaited<ReturnType<typeof listClinicBranches>> = [];
  try {
    rows = await listClinicBranches();
  } catch {
    rows = [];
  }
  const all: ChiefBranch[] = [
    { key: 'main', name: `${MAIN_NAME()} (asosiy baza)`, url: main, isMain: true },
    ...rows
      .slice()
      .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
      .map((b) => ({ key: b.database_name, name: b.name, url: databaseUrlWithName(main, b.database_name), isMain: false })),
  ];
  if (!session.databaseName) return all;
  return all.filter((b) => b.key === session.databaseName);
}

export async function getChiefContext(request: NextRequest): Promise<ChiefContext | null> {
  const session = await getVerifiedSessionFromRequest(request);
  if (!canUseChiefPanel(session)) return null;
  return { session, scope: session.databaseName ? 'own' : 'all', branches: await resolveBranches(session) };
}

/** `branch` parametri bo'lsa — faqat o'sha filial (ruxsat etilganlar ichidan). */
export function pickBranches(ctx: ChiefContext, request: NextRequest): ChiefBranch[] {
  const want = request.nextUrl.searchParams.get('branch');
  if (!want) return ctx.branches;
  return ctx.branches.filter((b) => b.key === want);
}

export type BranchResult<T> = { branch: { key: string; name: string; isMain: boolean }; ok: boolean; data?: T; error?: string };

/**
 * Har bir filial bazasida `fn` ni KETMA-KET bajaradi (so'rov konteksti aralashmasligi uchun).
 * Bitta filial xato bersa — qolganlari baribir qaytadi.
 */
export async function forEachBranch<T>(branches: ChiefBranch[], fn: (b: ChiefBranch) => Promise<T>): Promise<BranchResult<T>[]> {
  const out: BranchResult<T>[] = [];
  for (const b of branches) {
    const branch = { key: b.key, name: b.name, isMain: b.isMain };
    try {
      out.push({ branch, ok: true, data: await runWithDatabase(b.url, () => fn(b)) });
    } catch (error) {
      console.error('[chief]', b.key, error);
      out.push({ branch, ok: false, error: 'Bu filial ma’lumotini olib bo‘lmadi' });
    }
  }
  return out;
}

export async function withChief(
  request: NextRequest,
  handler: (ctx: ChiefContext) => Promise<Response>,
): Promise<Response> {
  try {
    const ctx = await getChiefContext(request);
    if (!ctx) return NextResponse.json({ error: 'Faqat bosh shifokor uchun', code: 'not_granted' }, { status: 403 });
    return await handler(ctx);
  } catch (error) {
    console.error('[chief]', error);
    return NextResponse.json({ error: 'Server xatosi' }, { status: 500 });
  }
}

/** Bo'limni xavfsiz bajarish: xato bo'lsa null va qisqa sabab. */
export async function safe<T>(fn: () => Promise<T>): Promise<{ value: T | null; error?: string }> {
  try {
    return { value: await fn() };
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    return { value: null, error: /does not exist|relation|schema/i.test(msg) ? 'bu bo‘lim hali sozlanmagan' : 'olib bo‘lmadi' };
  }
}
