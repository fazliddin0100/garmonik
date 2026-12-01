import { NextResponse, type NextRequest } from 'next/server';
import { listBemorlar, withHamshira } from '@/lib/gormonik-tashxis/hamshira';

export const runtime = 'nodejs';

/** GET ?q=… — такрорий кўрик учун бемор базаси: [{pid, p, baseline, visits}] (10_HAMSHIRA_ANAMNEZ.txt, 4-банд). */
export async function GET(request: NextRequest) {
  return withHamshira(request, async (ctx) => {
    const q = request.nextUrl.searchParams.get('q') ?? '';
    return NextResponse.json(await listBemorlar(ctx.clinicId, q, 100));
  });
}
