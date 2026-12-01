import { NextResponse, type NextRequest } from 'next/server';
import { EPISODE_MAX_BYTES, readJson, withTashxis } from '@/lib/gormonik-tashxis/access';
import { ensureEpisodesSchema } from '@/lib/gormonik-tashxis/episodes-schema';
import { deleteOpenEpisode, getEpisode, updateEpisode } from '@/lib/gormonik-tashxis/episodes-repository';
import { syncTiroidUzi } from '@/lib/gormonik-tashxis/tiroid-uzi';
import type { EpisodePayload } from '@/lib/gormonik-tashxis/episode-types';
import { ensureMonitoringSchema } from '@/lib/strict-monitoring/schema';
import { completeByApprovedVisit } from '@/lib/strict-monitoring/repository';

export const runtime = 'nodejs';
type Ctx = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, { params }: Ctx) {
  const { id } = await params;
  return withTashxis(request, async (ctx) => {
    await ensureEpisodesSchema();
    const episode = await getEpisode(ctx.clinicId, id);
    return episode ? NextResponse.json({ episode }) : NextResponse.json({ error: 'Қабул топилмади' }, { status: 404 });
  });
}

/**
 * PATCH { payload?, status?, paymentStatus? } — avtomatik saqlash.
 * Tasdiqlangan qabulning ma'lumoti faqat ataylab qayta ochilganda (status ham yuborilganda) o‘zgaradi.
 */
export async function PATCH(request: NextRequest, { params }: Ctx) {
  const { id } = await params;
  return withTashxis(request, async (ctx) => {
    await ensureEpisodesSchema();
    const body = await readJson(request, EPISODE_MAX_BYTES);
    const current = await getEpisode(ctx.clinicId, id);
    if (!current) return NextResponse.json({ error: 'Қабул топилмади' }, { status: 404 });
    const status = typeof body.status === 'string' ? body.status : undefined;
    // Boshqa shifokorning qabulini o'zgartirish (ma'lumot, holat, to'lov) — faqat muallif yoki
    // muharrir (bosh shifokor). Aks holda istalgan shifokor birovning ochiq qabulini qayta yozib yuborardi.
    if (current.doctorUserId !== ctx.userId && !ctx.canEdit) {
      return NextResponse.json(
        { error: 'Бошқа шифокор қабули — фақат муаллиф ёки бош шифокор ўзгартиради', code: 'permission_denied' },
        { status: 403 },
      );
    }
    if (current.status === 'approved' && body.payload && !status) {
      return NextResponse.json({ error: 'Қабул тасдиқланган — ўзгартириш учун қайта очинг', code: 'approved' }, { status: 409 });
    }
    const episode = await updateEpisode(ctx.clinicId, id, {
      payload: body.payload && typeof body.payload === 'object' ? (body.payload as EpisodePayload) : undefined,
      status,
      paymentStatus: typeof body.paymentStatus === 'string' ? body.paymentStatus : undefined,
    });
    if (!episode) return NextResponse.json({ error: 'Қабул топилмади' }, { status: 404 });
    // Қалқонсимон без УЗИ (Тезкор 5.14) — алоҳида жадвалга (беморнинг УЗИ тарихи ва ҳажм динамикаси)
    if (body.payload && typeof body.payload === 'object') await syncTiroidUzi(ctx.clinicId, ctx.userId, episode);
    // Қайта кўрик тасдиқланди → «Қатъий назорат» вазифаси автоматик якунланади
    let monitoringCompleted = null;
    if (status === 'approved' && current.status !== 'approved') {
      try {
        await ensureMonitoringSchema();
        const dx = episode.payload?.approvedPlan?.asosiy?.t ?? '';
        monitoringCompleted = await completeByApprovedVisit(
          ctx.clinicId,
          { id: episode.id, patientId: episode.patientId, kind: episode.kind, createdAt: episode.createdAt, seq: episode.seq },
          `${episode.seq}-қабул (${episode.kind === 'revisit' ? 'қайта кўрик' : 'қабул'}) тасдиқланди${dx ? `. Ташхис: ${dx}` : ''}`,
          { id: ctx.userId, name: ctx.name },
        );
      } catch (error) {
        console.error('strict-monitoring complete:', error instanceof Error ? error.message : error);
      }
    }
    return NextResponse.json({ episode, monitoringCompleted });
  });
}

/**
 * DELETE — «Тугалланмаган қабуллар» дан кераксиз қабулни ўчириш.
 * Фақат тасдиқланмаган қабул; фақат муаллиф шифокор ёки муҳаррир (бош шифокор).
 */
export async function DELETE(request: NextRequest, { params }: Ctx) {
  const { id } = await params;
  return withTashxis(request, async (ctx) => {
    await ensureEpisodesSchema();
    const current = await getEpisode(ctx.clinicId, id);
    if (!current) return NextResponse.json({ error: 'Қабул топилмади' }, { status: 404 });
    if (current.status === 'approved') {
      return NextResponse.json({ error: 'Тасдиқланган қабулни ўчириб бўлмайди', code: 'approved' }, { status: 409 });
    }
    if (current.doctorUserId !== ctx.userId && !ctx.canEdit) {
      return NextResponse.json(
        { error: 'Бошқа шифокор қабули — фақат муаллиф ёки бош шифокор ўчиради', code: 'permission_denied' },
        { status: 403 },
      );
    }
    const out = await deleteOpenEpisode(ctx.clinicId, id);
    if (!out.deleted) return NextResponse.json({ error: 'Қабул топилмади' }, { status: 404 });
    console.info(`gormonik-tashxis: қабул ўчирилди ${id} (бемор ${out.patientId}${out.patientDeleted ? ', бўш карточка ҳам' : ''}) — ${ctx.userId}`);
    return NextResponse.json({ ok: true, patientDeleted: out.patientDeleted });
  });
}
