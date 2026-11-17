import { NextResponse, type NextRequest } from 'next/server';
import { readJson, withTashxis } from '@/lib/gormonik-tashxis/access';
import { addTezkorJournal, ensureTezkorSchema, listTezkorJournal } from '@/lib/gormonik-tashxis/tezkor-journal';

/** Журнал (Excel учун) — фақат муҳаррир (бош шифокор). ?from=YYYY-MM-DD&to=YYYY-MM-DD */
export async function GET(request: NextRequest) {
  return withTashxis(request, async (ctx) => {
    await ensureTezkorSchema();
    const sp = request.nextUrl.searchParams;
    return NextResponse.json({ docs: await listTezkorJournal(ctx.clinicId, sp.get('from'), sp.get('to')) });
  }, { editorOnly: true });
}

/** Бланка тузилганда бир қатор (исмсиз) — барча шифокорлар ёзади. */
export async function POST(request: NextRequest) {
  return withTashxis(request, async (ctx) => {
    await ensureTezkorSchema();
    const doc = await addTezkorJournal(ctx.clinicId, ctx.userId, await readJson(request));
    return NextResponse.json({ doc }, { status: 201 });
  });
}
