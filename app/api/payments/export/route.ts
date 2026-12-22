import { type NextRequest } from 'next/server';
import { resolvePaymentAccess } from '@/lib/payments/access';
import { paymentsToCsv } from '@/lib/payments/csv';
import { errorResponse, handleError } from '@/lib/payments/http';
import { parseFilter } from '@/lib/payments/query-params';
import { inMainDatabase, paymentsForExport } from '@/lib/payments/repository';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * GET /api/payments/export?period=...&from=...&to=...&branch=... — CSV (Excel uchun, ';' ajratgich, UTF-8 BOM).
 * Filtrlar jadvaldagi bilan bir xil; yozuvlar soni 10 000 gacha.
 */
export async function GET(request: NextRequest) {
  try {
    const access = await resolvePaymentAccess(request);
    if (!access) return errorResponse(401, 'Tizimga kiring');
    if (!access.canView) return errorResponse(403, 'Ruxsat yo‘q');

    const filter = parseFilter(request.nextUrl.searchParams);
    const items = await inMainDatabase(() => paymentsForExport(filter));
    const csv = paymentsToCsv(items);
    const filename = `tolovlar_${filter.from}_${filter.to}.csv`;

    return new Response(csv, {
      status: 200,
      headers: {
        'content-type': 'text/csv; charset=utf-8',
        'content-disposition': `attachment; filename="${filename}"`,
        'cache-control': 'no-store',
      },
    });
  } catch (error) {
    return handleError('export', error);
  }
}
