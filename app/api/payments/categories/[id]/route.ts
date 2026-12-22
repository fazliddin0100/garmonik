import { type NextRequest } from 'next/server';
import { z } from 'zod';
import { actorOf, resolvePaymentAccess } from '@/lib/payments/access';
import { errorResponse, handleError, json, readJsonBody } from '@/lib/payments/http';
import { PaymentError, inMainDatabase, updateCategory } from '@/lib/payments/repository';
import { categoryPatchSchema } from '@/lib/payments/validation';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * PATCH /api/payments/categories/:id — nomi, tartibi yoki faolligi.
 * Nomi o'zgarsa, eski tўlovlar ham yangi nom bilan yangilanadi (audit yoziladi).
 */
export async function PATCH(request: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try {
    const access = await resolvePaymentAccess(request);
    if (!access) return errorResponse(401, 'Tizimga kiring');
    if (!access.canRecord) return errorResponse(403, 'Ruxsat yo‘q');

    const { id } = await ctx.params;
    if (!z.uuid().safeParse(id).success) throw new PaymentError(400, 'ID noto‘g‘ri');

    const patch = categoryPatchSchema.parse(await readJsonBody(request));
    const category = await inMainDatabase(() => updateCategory(id, patch, actorOf(access.session)));
    return json({ category });
  } catch (error) {
    return handleError('categories patch', error);
  }
}
