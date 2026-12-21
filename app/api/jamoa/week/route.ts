import type { NextRequest } from 'next/server';
import { JamoaError, readBody, str, uuidRe, withJamoa } from '@/lib/jamoa/api';
import { addDays, isIsoDate, mondayOf } from '@/lib/jamoa/rules';
import { approveWeek, weekPage } from '@/lib/jamoa/service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Ҳафта якуни. ?start=YYYY-MM-DD (душанба); кўрсатилмаса — ўтган ҳафта */
export async function GET(request: NextRequest) {
  const start = request.nextUrl.searchParams.get('start') ?? '';
  return withJamoa(request, (ctx) => weekPage(ctx, isIsoDate(start) ? mondayOf(start) : addDays(mondayOf(ctx.today), -7)));
}

/** Премия / суҳбат қарорини тасдиқлаш */
export async function POST(request: NextRequest) {
  const b = await readBody(request);
  return withJamoa(request, async (ctx) => {
    const employeeId = str(b.employeeId, 36);
    const weekStart = str(b.weekStart, 10);
    const decision = (['BONUS', 'TALK', 'NONE'] as const).find((x) => x === b.decision);
    if (!uuidRe.test(employeeId) || !isIsoDate(weekStart) || !decision) throw new JamoaError(400, 'Маълумот нотўғри');
    return approveWeek(ctx, employeeId, weekStart, decision);
  });
}
