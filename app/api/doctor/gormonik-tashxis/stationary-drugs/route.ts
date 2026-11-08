import { NextResponse, type NextRequest } from 'next/server';
import { readJson } from '@/lib/gormonik-tashxis/access';
import { addStDrug, listStDrugs, withStDrugs } from '@/lib/gormonik-tashxis/stationary-drugs';

/** «Стационар дорилари» базаси (ТЗ 2А): ро‘йхат. `canWrite` — жорий фойдаланувчи ёза оладими. */
export async function GET(request: NextRequest) {
  return withStDrugs(request, async (ctx) =>
    NextResponse.json({ docs: await listStDrugs(ctx.clinicId, ctx.userId), canWrite: ctx.canWrite }),
  );
}

/** Битта дори қўшиш — муҳаррир ёки катта ҳамшира. */
export async function POST(request: NextRequest) {
  return withStDrugs(request, async (ctx) => {
    const doc = await addStDrug(ctx.clinicId, ctx.userId, await readJson(request));
    return NextResponse.json({ doc }, { status: 201 });
  }, { write: true });
}
