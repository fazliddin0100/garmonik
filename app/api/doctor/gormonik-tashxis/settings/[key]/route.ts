import { NextResponse, type NextRequest } from 'next/server';
import { readJson, withTashxis } from '@/lib/gormonik-tashxis/access';
import {
  getSetting,
  setSetting,
  SETTING_KEYS,
  SHARED_WRITE_KEYS,
  type TashxisSettingKey,
} from '@/lib/gormonik-tashxis/repository';

type Ctx = { params: Promise<{ key: string }> };
const isKey = (k: string): k is TashxisSettingKey => (SETTING_KEYS as readonly string[]).includes(k);
const MAX_BYTES: Record<TashxisSettingKey, number> = {
  videos: 20_000,
  protocols: 200_000,
  branding: 3_000_000, // Buxoro blanka shapkasi (JPEG data URL)
  stationary: 2_000, // «Стационар» протоколлари тасдиғи: {approved, by, at}
  st_drugs: 400_000, // стационар дорилар базаси: {items:[…]}
  kurs_shablon: 800_000, // курс шаблонлари: {items:[…]}
  fizio_apparat: 100_000, // физиотерапия аппаратлари: {items:[…]}
  fizio_band: 300_000, // аппарат банд вақтлари: {items:[{sana,vaqt,apparat,bemor_id}]}
  st_taklif: 100_000, // таклиф қилинган дорилар: {items:[{dori,n,last}]}
};

export async function GET(request: NextRequest, { params }: Ctx) {
  const { key } = await params;
  if (!isKey(key)) return NextResponse.json({ error: 'Номаълум созлама' }, { status: 404 });
  return withTashxis(request, async (ctx) => {
    const data = await getSetting(ctx.clinicId, key);
    return NextResponse.json({ exists: data !== null, data });
  });
}

/** Sozlamalarni faqat muharrir (bosh shifokor) yozadi; fizio_band va st_taklif — har bir shifokor (umumiy jadval/hisob). */
export async function PUT(request: NextRequest, { params }: Ctx) {
  const { key } = await params;
  if (!isKey(key)) return NextResponse.json({ error: 'Номаълум созлама' }, { status: 404 });
  return withTashxis(request, async (ctx) => {
    const body = await readJson(request);
    if (JSON.stringify(body).length > MAX_BYTES[key]) {
      return NextResponse.json({ error: 'Ҳажм жуда катта' }, { status: 413 });
    }
    await setSetting(ctx.clinicId, ctx.userId, key, body);
    return NextResponse.json({ ok: true });
  }, { editorOnly: !SHARED_WRITE_KEYS.includes(key) });
}
