import { NextResponse, type NextRequest } from 'next/server';
import { readJson, withTashxis } from '@/lib/gormonik-tashxis/access';
import { ensureEpisodesSchema } from '@/lib/gormonik-tashxis/episodes-schema';
import {
  getPatient, listDocuments, listEpisodes, normalizeIdentity, updatePatientIdentity,
} from '@/lib/gormonik-tashxis/episodes-repository';

export const runtime = 'nodejs';
type Ctx = { params: Promise<{ id: string }> };

/** Bemor kartasi: shaxsiy ma'lumot, barcha qabullar (eskidan yangiga) va hujjatlar ro‘yxati. */
export async function GET(request: NextRequest, { params }: Ctx) {
  const { id } = await params;
  return withTashxis(request, async (ctx) => {
    await ensureEpisodesSchema();
    const patient = await getPatient(ctx.clinicId, id);
    if (!patient) return NextResponse.json({ error: 'Бемор топилмади' }, { status: 404 });
    const [episodes, documents] = await Promise.all([listEpisodes(ctx.clinicId, id), listDocuments(ctx.clinicId, id)]);
    return NextResponse.json({ patient, episodes, documents });
  });
}

/** PATCH { identity } — Ф.И.Ш., туғилган йил, телефон, ЖШШИР, манзил. */
export async function PATCH(request: NextRequest, { params }: Ctx) {
  const { id } = await params;
  return withTashxis(request, async (ctx) => {
    await ensureEpisodesSchema();
    const body = await readJson(request);
    const ok = await updatePatientIdentity(ctx.clinicId, id, normalizeIdentity((body.identity as Record<string, unknown>) ?? {}));
    return ok ? NextResponse.json({ ok: true }) : NextResponse.json({ error: 'Бемор топилмади' }, { status: 404 });
  });
}
