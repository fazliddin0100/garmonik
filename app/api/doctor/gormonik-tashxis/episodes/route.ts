import { NextResponse, type NextRequest } from 'next/server';
import { EPISODE_MAX_BYTES, readJson, withTashxis } from '@/lib/gormonik-tashxis/access';
import { ensureEpisodesSchema } from '@/lib/gormonik-tashxis/episodes-schema';
import { createEpisode } from '@/lib/gormonik-tashxis/episodes-repository';
import { syncTiroidUzi } from '@/lib/gormonik-tashxis/tiroid-uzi';
import type { EpisodePayload } from '@/lib/gormonik-tashxis/episode-types';
import { ensureMonitoringSchema } from '@/lib/strict-monitoring/schema';
import { linkVisitStarted } from '@/lib/strict-monitoring/repository';

export const runtime = 'nodejs';

/** POST { patientId, kind: 'first' | 'revisit', payload } — mavjud bemorga yangi qabul. */
export async function POST(request: NextRequest) {
  return withTashxis(request, async (ctx) => {
    await ensureEpisodesSchema();
    const body = await readJson(request, EPISODE_MAX_BYTES);
    const patientId = typeof body.patientId === 'string' && body.patientId.length <= 100 ? body.patientId : '';
    if (!patientId) return NextResponse.json({ error: 'Бемор кўрсатилмаган' }, { status: 400 });
    const kind = body.kind === 'first' ? 'first' : 'revisit';
    const payload = (body.payload && typeof body.payload === 'object' ? body.payload : { snapshot: null }) as EpisodePayload;
    const episode = await createEpisode(ctx.clinicId, patientId, kind, { userId: ctx.userId, name: ctx.name }, payload);
    await syncTiroidUzi(ctx.clinicId, ctx.userId, episode);
    if (kind === 'revisit') {
      // «Қатъий назорат» даги бемор қайта кўрикка келди — янги қабул назорат вазифасига боғланади
      try {
        await ensureMonitoringSchema();
        await linkVisitStarted(ctx.clinicId, patientId, episode.id, { id: ctx.userId, name: ctx.name });
      } catch (error) {
        console.error('strict-monitoring link:', error instanceof Error ? error.message : error);
      }
    }
    return NextResponse.json({ episode }, { status: 201 });
  });
}
