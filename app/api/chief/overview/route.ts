import { NextResponse, type NextRequest } from 'next/server';
import { forEachBranch, pickBranches, withChief } from '@/lib/chief/access';
import { branchOverview, isChiefPeriod } from '@/lib/chief/overview';

/** Umumiy panel: har bir filial bo'yicha bemorlar, navbat, statsionar va kassa (faqat o'qish). ?period=day|month|half_year|year&branch=<key> */
export async function GET(request: NextRequest) {
  return withChief(request, async (ctx) => {
    const p = request.nextUrl.searchParams.get('period');
    const period = isChiefPeriod(p) ? p : 'day';
    const results = await forEachBranch(pickBranches(ctx, request), () => branchOverview(period));
    return NextResponse.json({ period, at: new Date().toISOString(), branches: results });
  });
}
