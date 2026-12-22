import { type NextRequest } from 'next/server';
import { actorOf, resolvePaymentAccess } from '@/lib/payments/access';
import { errorResponse, handleError, json, readJsonBody } from '@/lib/payments/http';
import { PAYMENT_BRANCH_IDS } from '@/lib/payments/constants';
import { isIsoDate, tashkentToday } from '@/lib/payments/period';
import { PaymentError, closeDay, getDayClose, inMainDatabase } from '@/lib/payments/repository';
import { dayCloseSchema } from '@/lib/payments/validation';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** GET /api/payments/day-close?date=YYYY-MM-DD&branch=BUX — kun yopilganmi. */
export async function GET(request: NextRequest) {
  try {
    const access = await resolvePaymentAccess(request);
    if (!access) return errorResponse(401, 'Tizimga kiring');
    if (!access.canView) return errorResponse(403, 'Ruxsat yo‘q');

    const sp = request.nextUrl.searchParams;
    const date = sp.get('date') ?? tashkentToday();
    const branch = sp.get('branch') ?? '';
    if (!isIsoDate(date)) throw new PaymentError(400, 'Sana noto‘g‘ri');
    if (!PAYMENT_BRANCH_IDS.includes(branch)) throw new PaymentError(400, 'Filial noto‘g‘ri');

    const close = await inMainDatabase(() => getDayClose(date, branch));
    return json({ date, branchId: branch, closed: Boolean(close), close });
  } catch (error) {
    return handleError('day-close get', error);
  }
}

/**
 * POST /api/payments/day-close { date, branchId } — kunni yopadi (bухгалтер).
 * Qayta chaqirilsa — mavjud yopilish qaytariladi (idempotent).
 */
export async function POST(request: NextRequest) {
  try {
    const access = await resolvePaymentAccess(request);
    if (!access) return errorResponse(401, 'Tizimga kiring');
    if (!access.canRecord) return errorResponse(403, 'Kunni yopish huquqi yo‘q');

    const input = dayCloseSchema.parse(await readJsonBody(request));
    const result = await inMainDatabase(() => closeDay(input.date, input.branchId, actorOf(access.session)));
    return json(result, result.created ? 201 : 200);
  } catch (error) {
    return handleError('day-close post', error);
  }
}
