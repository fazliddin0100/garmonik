import { type NextRequest } from 'next/server';
import { z } from 'zod';
import { actorOf, resolvePaymentAccess } from '@/lib/payments/access';
import { errorResponse, handleError, json, readJsonBody } from '@/lib/payments/http';
import { PaymentError, deletePayment, getPayment, inMainDatabase, updatePayment } from '@/lib/payments/repository';
import { paymentPatchSchema } from '@/lib/payments/validation';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ id: string }> };

async function parseId(ctx: Ctx): Promise<string> {
  const { id } = await ctx.params;
  if (!z.uuid().safeParse(id).success) throw new PaymentError(400, 'ID noto‘g‘ri');
  return id;
}

/** GET /api/payments/:id */
export async function GET(request: NextRequest, ctx: Ctx) {
  try {
    const access = await resolvePaymentAccess(request);
    if (!access) return errorResponse(401, 'Tizimga kiring');
    if (!access.canView) return errorResponse(403, 'Ruxsat yo‘q');

    const id = await parseId(ctx);
    const payment = await inMainDatabase(() => getPayment(id));
    if (!payment) return errorResponse(404, 'To‘lov topilmadi');
    return json({ payment });
  } catch (error) {
    return handleError('get', error);
  }
}

/** PATCH /api/payments/:id — qisman tahrir (faqat buxgalter / superadmin). */
export async function PATCH(request: NextRequest, ctx: Ctx) {
  try {
    const access = await resolvePaymentAccess(request);
    if (!access) return errorResponse(401, 'Tizimga kiring');
    if (!access.canRecord) return errorResponse(403, 'Tahrirlash huquqi yo‘q');

    const id = await parseId(ctx);
    const patch = paymentPatchSchema.parse(await readJsonBody(request));
    const payment = await inMainDatabase(() => updatePayment(id, patch, actorOf(access.session)));
    return json({ payment });
  } catch (error) {
    return handleError('update', error);
  }
}

/** DELETE /api/payments/:id — yumshoq o'chirish (deleted_at). Qatorni o'chirmaydi, audit yoziladi. */
export async function DELETE(request: NextRequest, ctx: Ctx) {
  try {
    const access = await resolvePaymentAccess(request);
    if (!access) return errorResponse(401, 'Tizimga kiring');
    if (!access.canRecord) return errorResponse(403, 'O‘chirish huquqi yo‘q');

    const id = await parseId(ctx);
    await inMainDatabase(() => deletePayment(id, actorOf(access.session)));
    return json({ ok: true });
  } catch (error) {
    return handleError('delete', error);
  }
}
