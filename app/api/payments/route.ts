import { type NextRequest } from 'next/server';
import { actorOf, resolvePaymentAccess } from '@/lib/payments/access';
import { errorResponse, handleError, json, readJsonBody } from '@/lib/payments/http';
import { parsePaging, parseFilter } from '@/lib/payments/query-params';
import { createPayment, inMainDatabase, listPayments } from '@/lib/payments/repository';
import { paymentCreateSchema } from '@/lib/payments/validation';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * GET /api/payments
 *   ?period=day|week|month|custom&from=YYYY-MM-DD&to=YYYY-MM-DD
 *   &branch=BUX|TAS|all &category=... &method=CASH|CARD|TRANSFER &q=... &limit=50&offset=0
 * Javob: { items, count, total } — total filtrlangan jami (tiyinigacha aniq, butun so'm).
 */
export async function GET(request: NextRequest) {
  try {
    const access = await resolvePaymentAccess(request);
    if (!access) return errorResponse(401, 'Tizimga kiring');
    if (!access.canView) return errorResponse(403, 'Bu bo‘lim faqat buxgalter va direktor uchun');

    const sp = request.nextUrl.searchParams;
    const filter = parseFilter(sp);
    const paging = parsePaging(sp);
    const data = await inMainDatabase(() => listPayments(filter, paging));
    return json({ ...data, filter: { from: filter.from, to: filter.to }, canRecord: access.canRecord });
  } catch (error) {
    return handleError('list', error);
  }
}

/** POST /api/payments — yangi to'lov (faqat bухгалтер / superadmin). */
export async function POST(request: NextRequest) {
  try {
    const access = await resolvePaymentAccess(request);
    if (!access) return errorResponse(401, 'Tizimga kiring');
    if (!access.canRecord) return errorResponse(403, 'To‘lov kiritish huquqi yo‘q');

    const body = await readJsonBody(request);
    const input = paymentCreateSchema.parse(body);
    const payment = await inMainDatabase(() => createPayment(input, actorOf(access.session), 'WEB'));
    return json({ payment }, 201);
  } catch (error) {
    return handleError('create', error);
  }
}
