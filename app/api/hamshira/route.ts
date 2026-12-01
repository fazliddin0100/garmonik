import { NextResponse, type NextRequest } from 'next/server';
import { readJson } from '@/lib/gormonik-tashxis/access';
import { HAMSHIRA_MAX_BYTES, listRecent, submit, withHamshira } from '@/lib/gormonik-tashxis/hamshira';

export const runtime = 'nodejs';

/**
 * «Ҳамшира — анамнез»: шифокорга юбориш (асл дастурдаги window.HAMSHIRA_YUBOR).
 *
 * POST { tur: 'hamshira_qabul' | 'hamshira_kuzatuv', bemor, form, modul, asorat, xulosa, qizil, ehtimol, xom, … }
 *   → бемор базаси янгиланади, тўлиқ payload сақланади, бемор ташхис картасига (топилса) боғланади.
 * GET ?days=7 — шу хизматчи юборганлар рўйхати (ҳамшира кабинетидаги «Юборилганлар» учун).
 */
export async function POST(request: NextRequest) {
  return withHamshira(request, async (ctx) => {
    const body = await readJson(request, HAMSHIRA_MAX_BYTES);
    const out = await submit(ctx, body);
    return NextResponse.json(out, { status: 201 });
  });
}

export async function GET(request: NextRequest) {
  return withHamshira(request, async (ctx) => {
    const days = Number(request.nextUrl.searchParams.get('days') ?? 7);
    const docs = await listRecent(ctx.clinicId, { days, mine: ctx.userId, limit: 100 });
    // ҳамшира рўйхатида фақат қисқа маълумот: тўлиқ анамнез шифокор картасида кўрилади
    return NextResponse.json({
      docs: docs.map((d) => ({
        id: d.id,
        tur: d.tur,
        createdAt: d.createdAt,
        linked: !!d.patientId,
        qizilSoni: d.qizilSoni,
        fio: String((d.payload.bemor as { fio?: unknown } | undefined)?.fio ?? ''),
      })),
    });
  });
}
