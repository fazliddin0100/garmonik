import { NextResponse, type NextRequest } from 'next/server';
import { readBody, withMonitoring } from '@/lib/strict-monitoring/access';
import { createMonitoring, listDoctors, listMonitoring } from '@/lib/strict-monitoring/repository';

export const runtime = 'nodejs';

/**
 * GET «Қатъий назорат» рўйхати.
 *   ?status=active|closed|all|overdue|today|approaching|scheduled|contacted|rescheduled|completed|cancelled|calls
 *   (calls — бугун ёки олдин қўнғироқ қилиниши керак бўлганлар)
 *   &risk=high|medium|planned &doctor=<id> &branch=tash|bux|all (регистратурада одатий — ўз филиали) &from=YYYY-MM-DD &to=YYYY-MM-DD
 *   &q=<исм/телефон/ташхис> &patientId=<uuid> &sort=date|risk|recent
 * Шифокор — фақат ўзининг назоратидаги беморлар; бош шифокор ва регистратура — барчаси.
 */
export async function GET(request: NextRequest) {
  return withMonitoring(request, async (ctx) => {
    const p = request.nextUrl.searchParams;
    const { items, counts } = await listMonitoring(ctx, {
      status: p.get('status') ?? undefined,
      risk: p.get('risk') ?? undefined,
      doctorId: p.get('doctor') ?? undefined,
      branch: p.get('branch') ?? undefined,
      from: p.get('from') ?? undefined,
      to: p.get('to') ?? undefined,
      q: p.get('q') ?? undefined,
      patientId: p.get('patientId') ?? undefined,
      sort: p.get('sort') ?? undefined,
    });
    const doctors = p.get('doctors') === '0' ? [] : await listDoctors(ctx);
    return NextResponse.json({ items, counts, doctors, me: { id: ctx.userId, name: ctx.name, scope: ctx.scope, branchId: ctx.branchId } });
  });
}

/**
 * POST — беморни «Қатъий назорат» га олиш (фақат шифокор / бош шифокор).
 * { patientId, sourceVisitId?, reason, diagnosis, riskLevel, responsibleDoctorId?, branchId,
 *   assistantTask?, callDate?: 'YYYY-MM-DD', preset?, followUpDate: 'YYYY-MM-DD', remindBeforeDays: 1|3|7, note? }
 */
export async function POST(request: NextRequest) {
  return withMonitoring(request, async (ctx) => {
    const item = await createMonitoring(ctx, await readBody(request));
    return NextResponse.json({ item }, { status: 201 });
  }, { scopes: ['doctor', 'chief'] });
}
