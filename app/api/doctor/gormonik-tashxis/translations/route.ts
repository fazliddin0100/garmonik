import { NextResponse, type NextRequest } from 'next/server';
import { readJson, withTashxis } from '@/lib/gormonik-tashxis/access';
import {
  ensureTranslationsSchema,
  listTranslations,
  upsertTranslations,
} from '@/lib/gormonik-tashxis/translations-repository';

/**
 * «Word — русча» таржималари (Тезкор 4.2, ru_word.js) — клиника бўйича PostgreSQL да.
 *  GET  → { items: { ўзбекча: русча } }
 *  POST { items: { ўзбекча: русча } } → { ok, saved }
 * Ҳар бир шифокор ўқийди ва ёзади (таржима — умумий луғат, бемор Ф.И.Ш. ўгирилмайди).
 */

const MAX_ITEMS = 200;
const MAX_LEN = 4000;

export async function GET(request: NextRequest) {
  return withTashxis(request, async (ctx) => {
    await ensureTranslationsSchema();
    return NextResponse.json({ items: await listTranslations(ctx.clinicId) });
  });
}

export async function POST(request: NextRequest) {
  return withTashxis(request, async (ctx) => {
    const body = await readJson(request);
    const raw = body.items;
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      return NextResponse.json({ error: 'items объекти керак' }, { status: 400 });
    }
    const entries = Object.entries(raw as Record<string, unknown>);
    if (entries.length > MAX_ITEMS) {
      return NextResponse.json({ error: `Бир сўровда кўпи билан ${MAX_ITEMS} та жумла` }, { status: 413 });
    }
    const items: Record<string, string> = {};
    for (const [src, ru] of entries) {
      if (typeof ru !== 'string') continue;
      const s = src.trim() ? src : '';
      const r = ru.trim() ? ru : '';
      if (!s || !r || s.length > MAX_LEN || r.length > MAX_LEN) continue;
      items[s] = r;
    }
    await ensureTranslationsSchema();
    const saved = await upsertTranslations(ctx.clinicId, ctx.userId, items);
    return NextResponse.json({ ok: true, saved });
  });
}
