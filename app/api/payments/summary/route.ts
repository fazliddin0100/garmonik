import { type NextRequest } from 'next/server';
import { resolvePaymentAccess } from '@/lib/payments/access';
import { errorResponse, handleError, json } from '@/lib/payments/http';
import { parseFilter } from '@/lib/payments/query-params';
import { inMainDatabase, paymentSummary } from '@/lib/payments/repository';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * GET /api/payments/summary?period=...&from=...&to=...&branch=...
 * Direktor kartochkalari uchun: jami, eng katta to'lov, tur/usul/filial bo'yicha, top 7 kimga, kun yopilishlari.
 */
export async function GET(request: NextRequest) {
  try {
    const access = await resolvePaymentAccess(request);
    if (!access) return errorResponse(401, 'Tizimga kiring');
    if (!access.canView) return errorResponse(403, 'Ruxsat yo‘q');

    const filter = parseFilter(request.nextUrl.searchParams);
    const summary = await inMainDatabase(() => paymentSummary(filter));
    return json({ ...summary, filter: { from: filter.from, to: filter.to, branch: filter.branchId ?? 'all' } });
  } catch (error) {
    return handleError('summary', error);
  }
}
