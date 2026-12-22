import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { PaymentError } from './repository';

const NO_STORE = { 'cache-control': 'no-store' } as const;

export function json(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: NO_STORE });
}

export function errorResponse(status: number, error: string, extra?: Record<string, unknown>) {
  return NextResponse.json({ error, ...extra }, { status, headers: NO_STORE });
}

/** Zod xatosini foydalanuvchiga tushunarli shaklda qaytaradi. */
export function validationResponse(error: ZodError) {
  const issues = error.issues.map((i) => ({ path: i.path.join('.'), message: i.message }));
  return errorResponse(422, issues[0]?.message ?? 'Ma‘lumot noto‘g‘ri', { issues });
}

/** Umumiy xatolarni bir xil ko'rinishda qaytaradi. */
export function handleError(scope: string, error: unknown) {
  if (error instanceof ZodError) return validationResponse(error);
  if (error instanceof PaymentError) return errorResponse(error.status, error.message);
  console.error(`payments ${scope}:`, error instanceof Error ? error.message : error);
  return errorResponse(500, 'Server xatosi');
}

/** JSON tanasini xavfsiz o'qiydi (katta hajm va noto'g'ri JSON uchun xato qaytaradi). */
export async function readJsonBody(request: Request, maxBytes = 32 * 1024): Promise<unknown> {
  const text = await request.text();
  if (text.length > maxBytes) throw new PaymentError(413, 'So‘rov juda katta');
  try {
    return JSON.parse(text || '{}');
  } catch {
    throw new PaymentError(400, 'Noto‘g‘ri JSON');
  }
}
