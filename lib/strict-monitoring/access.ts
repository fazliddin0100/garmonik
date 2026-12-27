import 'server-only';
import { NextResponse, type NextRequest } from 'next/server';
import { getVerifiedSessionFromRequest } from '@/lib/auth/request-session';
import { getTashxisContext, sessionBranch, type TashxisBranch } from '@/lib/gormonik-tashxis/access';
import { HttpError } from '@/lib/gormonik-tashxis/repository';
import { ensureMonitoringSchema } from './schema';
import type { MonitoringScope } from './types';

export const RECEPTION_RECIPIENT = 'role:reception';

export type MonitoringContext = {
  clinicId: string;
  userId: string;
  name: string;
  /**
   * doctor — ўз назоратидаги беморлар; chief — бош шифокор (барча шифокорлар);
   * reception — регистратура / call-марказ: барча беморлар, алоқа ва сана ўзгартириш (назоратга олиш — йўқ).
   */
  scope: MonitoringScope;
  /** Ходим ишлаётган филиал (сессия базаси бўйича). */
  branchId: TashxisBranch;
};

const RECEPTION_STAFF = new Set(['kabinet', 'call_center']);
const RECEPTION_ADMIN = new Set(['office', 'call_center', 'reception']);

export async function getMonitoringContext(request: NextRequest): Promise<MonitoringContext | null> {
  const doctor = await getTashxisContext(request);
  if (doctor) {
    return {
      clinicId: doctor.clinicId, userId: doctor.userId, name: doctor.name,
      scope: doctor.canEdit ? 'chief' : 'doctor', branchId: await sessionBranch(doctor.session),
    };
  }
  const s = await getVerifiedSessionFromRequest(request);
  if (!s || s.kind === 'kassa') return null;
  if (s.kind === 'staff' && RECEPTION_STAFF.has(s.role)) {
    return { clinicId: s.clinicId, userId: s.id, name: s.fullName, scope: 'reception', branchId: await sessionBranch(s) };
  }
  if (s.kind === 'admin' && RECEPTION_ADMIN.has(String(s.routeGroup))) {
    return { clinicId: s.clinicId, userId: s.id, name: s.displayName, scope: 'reception', branchId: await sessionBranch(s) };
  }
  return null;
}

export async function withMonitoring(
  request: NextRequest,
  handler: (ctx: MonitoringContext) => Promise<Response>,
  options: { scopes?: MonitoringScope[] } = {},
): Promise<Response> {
  const ctx = await getMonitoringContext(request);
  if (!ctx) return NextResponse.json({ error: 'Ruxsat yo‘q', code: 'not_granted' }, { status: 403 });
  if (options.scopes && !options.scopes.includes(ctx.scope)) {
    return NextResponse.json({ error: 'Бу амал учун рухсат йўқ', code: 'permission_denied' }, { status: 403 });
  }
  try {
    await ensureMonitoringSchema();
    return await handler(ctx);
  } catch (error) {
    if (error instanceof HttpError) return NextResponse.json({ error: error.message }, { status: error.status });
    console.error('strict-monitoring API:', error instanceof Error ? error.message : error);
    return NextResponse.json({ error: 'Сервер хатоси' }, { status: 500 });
  }
}

export async function readBody(request: NextRequest): Promise<Record<string, unknown>> {
  try {
    const body = await request.json();
    if (body && typeof body === 'object' && !Array.isArray(body)) return body as Record<string, unknown>;
  } catch {
    /* пастда */
  }
  throw new HttpError(400, 'So‘rov formati noto‘g‘ri');
}
