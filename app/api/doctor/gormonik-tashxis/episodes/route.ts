import { NextResponse, type NextRequest } from 'next/server';
import { readJson, withTashxis } from '@/lib/gormonik-tashxis/access';
import { ensureEpisodesSchema } from '@/lib/gormonik-tashxis/episodes-schema';
import { createEpisode } from '@/lib/gormonik-tashxis/episodes-repository';
import type { EpisodePayload } from '@/lib/gormonik-tashxis/episode-types';

export const runtime = 'nodejs';

/** POST { patientId, kind: 'first' | 'revisit', payload } — mavjud bemorga yangi qabul. */
export async function POST(request: NextRequest) {
  return withTashxis(request, async (ctx) => {
    await ensureEpisodesSchema();
    const body = await readJson(request);
    const patientId = typeof body.patientId === 'string' ? body.patientId : '';
    if (!patientId) return NextResponse.json({ error: 'Бемор кўрсатилмаган' }, { status: 400 });
    const kind = body.kind === 'first' ? 'first' : 'revisit';
    const payload = (body.payload && typeof body.payload === 'object' ? body.payload : { snapshot: null }) as EpisodePayload;
    const episode = await createEpisode(ctx.clinicId, patientId, kind, { userId: ctx.userId, name: ctx.name }, payload);
    return NextResponse.json({ episode }, { status: 201 });
  });
}
