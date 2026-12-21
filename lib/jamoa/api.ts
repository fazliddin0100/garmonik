import 'server-only';
import { NextResponse, type NextRequest } from 'next/server';
import { getVerifiedSessionFromRequest } from '@/lib/auth/request-session';
import { isChiefSession } from '@/lib/chief/role';
import { onJamoaDb } from '@/lib/jamoa/schema';
import { loadCtx, type Ctx } from '@/lib/jamoa/service';

/** Жамоа API: фақат бош шифокор. Ҳар бир сўров асосий базада, контекст билан ишлайди. */
export class JamoaError extends Error {
  constructor(public status: number, message: string) { super(message); }
}
const NO_STORE = { 'cache-control': 'no-store' };
export const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: NO_STORE });

export async function withJamoa(request: NextRequest, handler: (ctx: Ctx, actor: string) => Promise<unknown>): Promise<NextResponse> {
  const s = await getVerifiedSessionFromRequest(request);
  if (!isChiefSession(s)) return json({ error: 'Faqat bosh shifokor uchun', code: 'permission_denied' }, 403);
  const actor = s.displayName || s.login;
  try {
    const body = await onJamoaDb(async () => handler(await loadCtx(), actor));
    return json(body ?? { ok: true });
  } catch (e) {
    if (e instanceof JamoaError) return json({ error: e.message }, e.status);
    console.error('jamoa api:', e instanceof Error ? e.message : e);
    return json({ error: 'Жамоа: сервер хатоси' }, 500);
  }
}

export async function readBody<T = Record<string, unknown>>(request: NextRequest): Promise<T> {
  try {
    return (await request.json()) as T;
  } catch {
    throw new JamoaError(400, 'JSON нотўғри');
  }
}
export const str = (v: unknown, max = 400): string => (typeof v === 'string' ? v.trim().slice(0, max) : '');
export const bool = (v: unknown): boolean | undefined => (typeof v === 'boolean' ? v : undefined);
export const uuidRe = /^[0-9a-f-]{36}$/;
