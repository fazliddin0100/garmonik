import { NextResponse, type NextRequest } from 'next/server';
import { withTashxis } from '@/lib/gormonik-tashxis/access';
import { ensureTiroidUziSchema, listTiroidUzi } from '@/lib/gormonik-tashxis/tiroid-uzi';

export const runtime = 'nodejs';

const isUuid = (s: string) => /^[0-9a-f-]{36}$/i.test(s);

/**
 * Қалқонсимон без УЗИ кўриклари (Тезкор 5.14).
 *  GET ?patientId=… — шу беморнинг ҳамма қабулларидаги УЗИ (янгиси олдин): хулоса, тавсия, ҳажм, TI-RADS.
 * Ёзиш алоҳида эмас: қабул сақланганда (episodes / patients API) снапшотдаги УЗИ шу жадвалга тушади.
 */
export async function GET(request: NextRequest) {
  return withTashxis(request, async (ctx) => {
    const patientId = request.nextUrl.searchParams.get('patientId') ?? '';
    if (!isUuid(patientId)) return NextResponse.json({ error: 'Бемор кўрсатилмаган' }, { status: 400 });
    await ensureTiroidUziSchema();
    return NextResponse.json({ items: await listTiroidUzi(ctx.clinicId, patientId) });
  });
}
