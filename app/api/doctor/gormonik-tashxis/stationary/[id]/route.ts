import { NextResponse, type NextRequest } from 'next/server';
import { readJson, withTashxis } from '@/lib/gormonik-tashxis/access';
import { ensureStationarySchema } from '@/lib/gormonik-tashxis/stationary-schema';
import {
  deleteStationary, getStationary, updateStationary,
} from '@/lib/gormonik-tashxis/stationary-repository';

export const runtime = 'nodejs';
type Ctx = { params: Promise<{ id: string }> };
const notFound = () => NextResponse.json({ error: 'Варақа топилмади' }, { status: 404 });

export async function GET(request: NextRequest, { params }: Ctx) {
  const { id } = await params;
  return withTashxis(request, async (ctx) => {
    await ensureStationarySchema();
    const doc = await getStationary(ctx.clinicId, id);
    return doc ? NextResponse.json({ doc }) : notFound();
  });
}

/** PUT — варақани тўлиқ янгилаш (режа қайта тузилганда, Word юклаб олинганда status: 'issued'). */
export async function PUT(request: NextRequest, { params }: Ctx) {
  const { id } = await params;
  return withTashxis(request, async (ctx) => {
    await ensureStationarySchema();
    const body = await readJson(request);
    const current = await getStationary(ctx.clinicId, id);
    if (!current) return notFound();
    if (current.doctorUserId !== ctx.userId && !ctx.canEdit) {
      return NextResponse.json({ error: 'Бошқа шифокор варақаси — фақат кўриш мумкин', code: 'permission_denied' }, { status: 403 });
    }
    const doc = await updateStationary(ctx.clinicId, id, {
      ...body,
      patientId: 'patientId' in body ? (typeof body.patientId === 'string' ? body.patientId : null) : undefined,
    });
    return doc ? NextResponse.json({ doc }) : notFound();
  });
}

/** DELETE — фақат муаллиф шифокор ёки муҳаррир (бош шифокор). */
export async function DELETE(request: NextRequest, { params }: Ctx) {
  const { id } = await params;
  return withTashxis(request, async (ctx) => {
    await ensureStationarySchema();
    const current = await getStationary(ctx.clinicId, id);
    if (!current) return notFound();
    if (current.doctorUserId !== ctx.userId && !ctx.canEdit) {
      return NextResponse.json({ error: 'Фақат муаллиф ёки бош шифокор ўчира олади', code: 'permission_denied' }, { status: 403 });
    }
    await deleteStationary(ctx.clinicId, id);
    return NextResponse.json({ ok: true });
  });
}
