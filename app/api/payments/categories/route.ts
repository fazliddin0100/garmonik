import { type NextRequest } from 'next/server';
import { actorOf, resolvePaymentAccess } from '@/lib/payments/access';
import { errorResponse, handleError, json, readJsonBody } from '@/lib/payments/http';
import { createCategory, inMainDatabase, listCategories } from '@/lib/payments/repository';
import { categoryCreateSchema } from '@/lib/payments/validation';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** GET /api/payments/categories?all=1 — tўлов turlari (all=1 bo'lsa o'chirilganlari ham). */
export async function GET(request: NextRequest) {
  try {
    const access = await resolvePaymentAccess(request);
    if (!access) return errorResponse(401, 'Tizimga kiring');
    if (!access.canView) return errorResponse(403, 'Ruxsat yo‘q');

    const includeInactive = request.nextUrl.searchParams.get('all') === '1' && access.canRecord;
    const categories = await inMainDatabase(() => listCategories(includeInactive));
    return json({ categories });
  } catch (error) {
    return handleError('categories get', error);
  }
}

/** POST /api/payments/categories { name, sortOrder? } — yangi tur (buxgalter / superadmin). */
export async function POST(request: NextRequest) {
  try {
    const access = await resolvePaymentAccess(request);
    if (!access) return errorResponse(401, 'Tizimga kiring');
    if (!access.canRecord) return errorResponse(403, 'Ruxsat yo‘q');

    const input = categoryCreateSchema.parse(await readJsonBody(request));
    const category = await inMainDatabase(() => createCategory(input.name, input.sortOrder, actorOf(access.session)));
    return json({ category }, 201);
  } catch (error) {
    return handleError('categories post', error);
  }
}
