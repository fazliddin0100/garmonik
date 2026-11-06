import { NextResponse, type NextRequest } from 'next/server';
import { readJson, withTashxis } from '@/lib/gormonik-tashxis/access';
import {
  getSetting,
  setSetting,
  SETTING_KEYS,
  type TashxisSettingKey,
} from '@/lib/gormonik-tashxis/repository';

type Ctx = { params: Promise<{ key: string }> };
const isKey = (k: string): k is TashxisSettingKey => (SETTING_KEYS as readonly string[]).includes(k);
const MAX_BYTES: Record<TashxisSettingKey, number> = {
  videos: 20_000,
  protocols: 200_000,
  branding: 3_000_000, // Buxoro blanka shapkasi (JPEG data URL)
  stationary: 2_000, // «Стационар» протоколлари тасдиғи: {approved, by, at}
};

export async function GET(request: NextRequest, { params }: Ctx) {
  const { key } = await params;
  if (!isKey(key)) return NextResponse.json({ error: 'Номаълум созлама' }, { status: 404 });
  return withTashxis(request, async (ctx) => {
    const data = await getSetting(ctx.clinicId, key);
    return NextResponse.json({ exists: data !== null, data });
  });
}

/** Sozlamalarni faqat muharrir (bosh shifokor) yozadi;  */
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
  }, { editorOnly: true });
}
