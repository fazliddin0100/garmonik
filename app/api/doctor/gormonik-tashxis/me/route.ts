import { NextResponse, type NextRequest } from 'next/server';
import { withTashxis } from '@/lib/gormonik-tashxis/access';

/** Asl dasturdagi claude.use('user'): id, ism va muharrir huquqi. */
export async function GET(request: NextRequest) {
  return withTashxis(request, async (ctx) =>
    NextResponse.json({
      id: ctx.userId,
      name: ctx.name,
      canEdit: ctx.canEdit,
      ai: Boolean(process.env.ANTHROPIC_API_KEY?.trim()),
    }), { schema: false });
}
