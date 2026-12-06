import { NextResponse, type NextRequest } from 'next/server';
import { withTashxis } from '@/lib/gormonik-tashxis/access';
import { ensureEpisodesSchema } from '@/lib/gormonik-tashxis/episodes-schema';
import { doctorActivity } from '@/lib/gormonik-tashxis/doctor-activity';
import { ensureMonitoringSchema } from '@/lib/strict-monitoring/schema';

export const runtime = 'nodejs';

/**
 * «Шифокорлар фаолияти» — фақат муҳаррир (бош шифокор).
 * GET ?from=YYYY-MM-DD&to=YYYY-MM-DD&branch=tash|bux
 */
export async function GET(request: NextRequest) {
  return withTashxis(request, async (ctx) => {
    await ensureEpisodesSchema();
    try { await ensureMonitoringSchema(); } catch { /* назорат жадвалисиз ҳам ҳисобот чиқади */ }
    const sp = request.nextUrl.searchParams;
    const data = await doctorActivity(ctx.clinicId, {
      from: sp.get('from'),
      to: sp.get('to'),
      branch: sp.get('branch'),
    });
    return NextResponse.json(data, { headers: { 'cache-control': 'no-store' } });
  }, { editorOnly: true });
}
