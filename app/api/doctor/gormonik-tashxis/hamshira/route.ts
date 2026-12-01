import { NextResponse, type NextRequest } from 'next/server';
import { withTashxis } from '@/lib/gormonik-tashxis/access';
import { ensureHamshiraSchema, listForPatient, listRecent } from '@/lib/gormonik-tashxis/hamshira';

export const runtime = 'nodejs';

const isUuid = (s: string) => /^[0-9a-f-]{36}$/i.test(s);

/**
 * Шифокор: ҳамшира юборган анамнезлар.
 *  GET ?patientId=…            — шу бемор картасига боғланганлар (янгиси олдин)
 *  GET ?unlinked=1[&q=…&days=] — ҳали картага боғланмаганлар (бугун келган, карта ҳали очилмаган беморлар)
 */
export async function GET(request: NextRequest) {
  return withTashxis(request, async (ctx) => {
    await ensureHamshiraSchema();
    const sp = request.nextUrl.searchParams;
    const patientId = sp.get('patientId') ?? '';
    if (patientId) {
      if (!isUuid(patientId)) return NextResponse.json({ error: 'Топилмади' }, { status: 404 });
      return NextResponse.json({ docs: await listForPatient(ctx.clinicId, patientId) });
    }
    const docs = await listRecent(ctx.clinicId, {
      days: Number(sp.get('days') ?? 3),
      unlinked: sp.get('unlinked') === '1',
      q: sp.get('q') ?? '',
      limit: 30,
    });
    return NextResponse.json({ docs });
  });
}
