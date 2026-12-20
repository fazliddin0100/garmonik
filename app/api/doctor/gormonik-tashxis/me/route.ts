import { NextResponse, type NextRequest } from 'next/server';
import { sessionBranch, withTashxis } from '@/lib/gormonik-tashxis/access';

/** Asl dasturdagi claude.use('user'): id, ism, muharrir huquqi va sessiya filiali. */
export async function GET(request: NextRequest) {
  return withTashxis(request, async (ctx) =>
    NextResponse.json({
      id: ctx.userId,
      name: ctx.name,
      canEdit: ctx.canEdit,
      ai: Boolean(process.env.ANTHROPIC_API_KEY?.trim()),
      /** Sessiya filiali: tash | bux. Oddiy shifokor uchun qat’iy, bosh shifokor tanlay oladi. */
      branch: await sessionBranch(ctx.session),
    }), { schema: false });
}
