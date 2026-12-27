import { NextResponse, type NextRequest } from 'next/server';
import { readBody, withMonitoring } from '@/lib/strict-monitoring/access';
import { actOnMonitoring, getMonitoring } from '@/lib/strict-monitoring/repository';

export const runtime = 'nodejs';
type Ctx = { params: Promise<{ id: string }> };

/** GET — назорат вазифаси ва унинг тўлиқ ўзгаришлар тарихи. */
export async function GET(request: NextRequest, { params }: Ctx) {
  const { id } = await params;
  return withMonitoring(request, async (ctx) => NextResponse.json(await getMonitoring(ctx, id)));
}

/**
 * PATCH — амаллар:
 *  { action: 'contact', result: 'called'|'will_come'|'no_answer', note? }      — шифокор ва регистратура
 *  { action: 'reschedule', followUpDate: 'YYYY-MM-DD', note, remindBeforeDays? } — шифокор ва регистратура
 *  { action: 'complete', visitId?, result? }                                  — шифокор
 *  { action: 'cancel', note }                                                 — шифокор
 *  { action: 'update', reason?, diagnosis?, note?, riskLevel?, responsibleDoctorId?, branchId?, assistantTask?, callDate?, remindBeforeDays? } — шифокор
 */
export async function PATCH(request: NextRequest, { params }: Ctx) {
  const { id } = await params;
  return withMonitoring(request, async (ctx) => {
    const item = await actOnMonitoring(ctx, id, await readBody(request));
    return NextResponse.json({ item });
  });
}
