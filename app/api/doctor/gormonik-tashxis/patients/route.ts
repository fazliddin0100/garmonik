import { NextResponse, type NextRequest } from 'next/server';
import { readJson, withTashxis, EPISODE_MAX_BYTES } from '@/lib/gormonik-tashxis/access';
import { ensureEpisodesSchema } from '@/lib/gormonik-tashxis/episodes-schema';
import {
  createPatientWithEpisode, findMatches, listOpenEpisodes, listRecentPatients, normalizeIdentity, searchPatients,
} from '@/lib/gormonik-tashxis/episodes-repository';
import { syncTiroidUzi } from '@/lib/gormonik-tashxis/tiroid-uzi';
import type { EpisodePayload } from '@/lib/gormonik-tashxis/episode-types';

export const runtime = 'nodejs';

/**
 * GET ?q=…            — qidiruv (Ф.И.Ш., telefon, JSHSHIR, karta raqami)
 * GET ?open=1[&mine=1][&limit=&offset=] — «Тугалланмаган қабуллар» (бўлиб юкланади, total — жами)
 * GET ?recent=1[&offset=] — «Архив»: барча беморлар (охирги ташриф бўйича, 50 тадан)
 * GET ?match=1&fullName=&byear=&phone=&jshshir= — yangi bemor ochishdan oldin mos bemorlar
 */
export async function GET(request: NextRequest) {
  return withTashxis(request, async (ctx) => {
    await ensureEpisodesSchema();
    const sp = request.nextUrl.searchParams;
    if (sp.get('open') === '1') {
      return NextResponse.json(await listOpenEpisodes(ctx.clinicId, {
        doctorUserId: sp.get('mine') === '1' ? ctx.userId : undefined,
        limit: Number(sp.get('limit') ?? 100),
        offset: Number(sp.get('offset') ?? 0),
      }));
    }
    if (sp.get('recent') === '1') {
      return NextResponse.json(await listRecentPatients(ctx.clinicId, Number(sp.get('offset') ?? 0)));
    }
    if (sp.get('match') === '1') {
      const identity = normalizeIdentity(Object.fromEntries(sp.entries()));
      return NextResponse.json({ patients: await findMatches(ctx.clinicId, identity) });
    }
    return NextResponse.json({ patients: await searchPatients(ctx.clinicId, sp.get('q') ?? '') });
  });
}

/** POST { identity, payload } — yangi bemor kartasi va uning birinchi qabuli. */
export async function POST(request: NextRequest) {
  return withTashxis(request, async (ctx) => {
    await ensureEpisodesSchema();
    const body = await readJson(request, EPISODE_MAX_BYTES);
    const identity = normalizeIdentity((body.identity as Record<string, unknown>) ?? {});
    const payload = (body.payload && typeof body.payload === 'object' ? body.payload : { snapshot: null }) as EpisodePayload;
    const out = await createPatientWithEpisode(ctx.clinicId, { userId: ctx.userId, name: ctx.name }, identity, payload);
    await syncTiroidUzi(ctx.clinicId, ctx.userId, out.episode);
    return NextResponse.json(out, { status: 201 });
  });
}
