import { NextResponse, type NextRequest } from 'next/server';
import { readJson, withTashxis } from '@/lib/gormonik-tashxis/access';
import {
  createArchiveConfigOnce,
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
  archive: 4_000,
};

export async function GET(request: NextRequest, { params }: Ctx) {
  const { key } = await params;
  if (!isKey(key)) return NextResponse.json({ error: 'Номаълум созлама' }, { status: 404 });
  return withTashxis(request, async (ctx) => {
    const data = await getSetting(ctx.clinicId, key);
    return NextResponse.json({ exists: data !== null, data });
  });
}

/** Sozlamalarni faqat muharrir (bosh shifokor) yozadi; arxiv kaliti faqat bir marta yaratiladi. */
export async function PUT(request: NextRequest, { params }: Ctx) {
  const { key } = await params;
  if (!isKey(key)) return NextResponse.json({ error: 'Номаълум созлама' }, { status: 404 });
  return withTashxis(request, async (ctx) => {
    const body = await readJson(request);
    if (JSON.stringify(body).length > MAX_BYTES[key]) {
      return NextResponse.json({ error: 'Ҳажм жуда катта' }, { status: 413 });
    }
    if (key === 'archive') {
      if (typeof body.salt !== 'string' || !body.check || typeof body.check !== 'object') {
        return NextResponse.json({ error: 'Архив созламаси нотўғри' }, { status: 400 });
      }
      const created = await createArchiveConfigOnce(ctx.clinicId, ctx.userId, body);
      return created ? NextResponse.json({ ok: true }) : NextResponse.json({ error: 'Архив аллақачон яратилган' }, { status: 409 });
    }
    await setSetting(ctx.clinicId, ctx.userId, key, body);
    return NextResponse.json({ ok: true });
  }, { editorOnly: true });
}
