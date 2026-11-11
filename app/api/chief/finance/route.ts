import { NextResponse, type NextRequest } from 'next/server';
import { forEachBranch, withChief } from '@/lib/chief/access';
import { branchFinance } from '@/lib/chief/finance';
import { isChiefPeriod } from '@/lib/chief/overview';

/**
 * Buxgalter oynasi: bitta filial kassasining batafsil hisobotlari (faqat o'qish).
 * ?branch=<key>&period=day|month|half_year|year — branch berilmasa birinchi ruxsat etilgan filial.
 */
export async function GET(request: NextRequest) {
  return withChief(request, async (ctx) => {
    const sp = request.nextUrl.searchParams;
    const p = sp.get('period');
    const period = isChiefPeriod(p) ? p : 'month';
    const want = sp.get('branch');
    const branch = want ? ctx.branches.find((b) => b.key === want) : ctx.branches[0];
    if (!branch) return NextResponse.json({ error: 'Filial topilmadi' }, { status: 404 });
    const [result] = await forEachBranch([branch], () => branchFinance(period));
    return NextResponse.json({ period, at: new Date().toISOString(), ...result });
  });
}
