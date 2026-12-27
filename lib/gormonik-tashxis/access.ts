import { NextResponse, type NextRequest } from 'next/server';
import {
  doctorDisplayName,
  doctorUserId,
  getDoctorToolsSession,
  type DoctorToolsSession,
} from '@/lib/gormonik-plus/doctor-access';
import { listClinicBranches } from '@/lib/filials/branches';
import { ensureTashxisSchema } from './schema';
import { HttpError } from './repository';

export type TashxisContext = {
  session: DoctorToolsSession;
  clinicId: string;
  userId: string;
  name: string;
  /** Asl dasturdagi «муҳаррир» (claude.ai artifact egasi) — bu yerda klinika rahbari. */
  canEdit: boolean;
};

/**
 * Muharrir (bosh shifokor) huquqi:
 *  - shifokor kabinetiga kirgan klinika administratori (routeGroup = clinical);
 *  - yoki GORMONIK_TASHXIS_EDITOR_LOGINS da vergul bilan ko‘rsatilgan shifokor loginlari.
 */
export function isEditor(session: DoctorToolsSession): boolean {
  if (session.kind === 'admin') return true;
  const list = (process.env.GORMONIK_TASHXIS_EDITOR_LOGINS ?? '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  return list.includes(session.login.toLowerCase());
}

export async function getTashxisContext(request: NextRequest): Promise<TashxisContext | null> {
  const session = await getDoctorToolsSession(request);
  if (!session) return null;
  return {
    session,
    clinicId: session.clinicId,
    userId: doctorUserId(session),
    name: doctorDisplayName(session),
    canEdit: isEditor(session),
  };
}

export type TashxisBranch = 'tash' | 'bux';

/**
 * Sessiya filiali (Ташхис бланкаси, лаборатория нархлари, сийдик модули учун).
 * Filial bazasida ishlayotgan xodim — `clinic_branches` dagi nomdan; asosiy baza — NEXT_PUBLIC_CLINIC_BRANCH,
 * u ham bo‘lmasa Toshkent. Oddiy shifokor buni o‘zgartira olmaydi; bosh shifokor (muharrir) filialni tanlay oladi.
 */
export async function sessionBranch(session: { databaseName?: string }): Promise<TashxisBranch> {
  const isBux = (name: string) => /бухоро|buxoro|bukhara/i.test(name);
  try {
    if (session.databaseName) {
      const row = (await listClinicBranches()).find((b) => b.database_name === session.databaseName);
      return row && isBux(row.name) ? 'bux' : 'tash';
    }
  } catch {
    /* ro‘yxat o‘qilmasa — asosiy baza qoidasi */
  }
  return isBux(process.env.NEXT_PUBLIC_CLINIC_BRANCH ?? '') ? 'bux' : 'tash';
}

/** Umumiy route o‘ramasi: sessiya, jadval va xatolarni bir joyda boshqaradi. */
export async function withTashxis(
  request: NextRequest,
  handler: (ctx: TashxisContext) => Promise<Response>,
  options: { editorOnly?: boolean; schema?: boolean } = {},
): Promise<Response> {
  const ctx = await getTashxisContext(request);
  if (!ctx) return NextResponse.json({ error: 'Ruxsat yo‘q', code: 'not_granted' }, { status: 403 });
  if (options.editorOnly && !ctx.canEdit) {
    return NextResponse.json({ error: 'Фақат муҳаррир (бош шифокор) учун', code: 'permission_denied' }, { status: 403 });
  }
  try {
    if (options.schema !== false) await ensureTashxisSchema();
    return await handler(ctx);
  } catch (error) {
    if (error instanceof HttpError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    // Хатонинг тўлиқ сабаби серверда ёзилади (pm2 logs), шифокорга эса уни топиш учун қисқа код кўрсатилади.
    const ref = Math.random().toString(36).slice(2, 8);
    const pg = error as { code?: string; detail?: string; table?: string; column?: string; constraint?: string };
    console.error(
      `gormonik-tashxis API [${ref}] ${request.method} ${request.nextUrl.pathname}:`,
      error instanceof Error ? error.message : error,
      pg?.code ? `pg=${pg.code} ${pg.table ?? ''} ${pg.column ?? ''} ${pg.constraint ?? ''} ${pg.detail ?? ''}` : '',
      error instanceof Error ? `\n${error.stack ?? ''}` : '',
    );
    return NextResponse.json({ error: `Сервер хатоси (код: ${ref})`, code: 'server_error', ref }, { status: 500 });
  }
}

/**
 * JSON tanani o'qiydi. `maxBytes` berilsa — undan katta so'rov 413 bilan rad etiladi
 * (xotira va bazani to'ldirib yuborishdan himoya).
 */
export async function readJson(request: NextRequest, maxBytes?: number): Promise<Record<string, unknown>> {
  if (maxBytes) {
    const declared = Number(request.headers.get('content-length') || 0);
    if (declared > maxBytes) throw new HttpError(413, 'Маълумот ҳажми жуда катта');
  }
  let text: string;
  try {
    text = await request.text();
  } catch {
    throw new HttpError(400, 'So‘rov formati noto‘g‘ri');
  }
  if (maxBytes && Buffer.byteLength(text, 'utf8') > maxBytes) throw new HttpError(413, 'Маълумот ҳажми жуда катта');
  try {
    const body = JSON.parse(text);
    if (body && typeof body === 'object' && !Array.isArray(body)) return body as Record<string, unknown>;
  } catch {
    /* pastda */
  }
  throw new HttpError(400, 'So‘rov formati noto‘g‘ri');
}

/** Bitta qabul (epizod) ma'lumotining yuqori chegarasi: odatda 10–40 KB, rasmlar alohida saqlanadi. */
export const EPISODE_MAX_BYTES = 2 * 1024 * 1024;
