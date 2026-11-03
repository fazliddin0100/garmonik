import { NextResponse, type NextRequest } from 'next/server';
import { withTashxis } from '@/lib/gormonik-tashxis/access';
import { listAllBlanks } from '@/lib/gormonik-tashxis/repository';

/** «Назорат» — barcha shifokorlar blankalari (faqat bosh shifokor). */
export async function GET(request: NextRequest) {
  return withTashxis(request, async (ctx) => NextResponse.json({ docs: await listAllBlanks(ctx.clinicId) }), { editorOnly: true });
}
