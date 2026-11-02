import { getDoctorToolsSession } from '@/lib/gormonik-plus/doctor-access';
import { ensureDoctorGormonikSchema } from '@/lib/gormonik-plus/ensure-doctor-schema';
import {
  deleteDoctorDrug,
  listDoctorDrugs,
  updateDoctorDrug,
  upsertDoctorDrug,
  type DoctorDrug,
} from '@/lib/gormonik-plus/doctor-repository';
import { NextRequest, NextResponse } from 'next/server';

function asDrug(value: unknown): (Partial<DoctorDrug> & { inn: string }) | null {
  if (!value || typeof value !== 'object') return null;
  const row = value as Record<string, unknown>;
  if (typeof row.inn !== 'string' || !row.inn.trim()) return null;
  const num = (v: unknown) => v === null || v === '' || v === undefined ? null : Number(v);
  const maxMonths = num(row.max_months);
  const maxDailyDose = num(row.max_daily_dose);
  if ((maxMonths !== null && !Number.isFinite(maxMonths)) || (maxDailyDose !== null && !Number.isFinite(maxDailyDose))) return null;
  return {
    inn: row.inn.trim(),
    trade: typeof row.trade === 'string' ? row.trade : '',
    dose: typeof row.dose === 'string' ? row.dose : '',
    group_name: typeof row.group_name === 'string' ? row.group_name : '',
    note: typeof row.note === 'string' ? row.note : '',
    pharmacy: row.pharmacy === true,
    max_months: maxMonths,
    max_daily_dose: maxDailyDose,
  };
}

export async function GET(request: NextRequest) {
  const session = await getDoctorToolsSession(request);
  if (!session) return NextResponse.json({ error: 'Ruxsat yo‘q' }, { status: 403 });
  try {
    await ensureDoctorGormonikSchema();
    return NextResponse.json({ items: await listDoctorDrugs(session.clinicId) });
  } catch (error) {
    console.error('doctor gormonik drugs GET:', error);
    return NextResponse.json({ error: 'Dori ro‘yxatini yuklab bo‘lmadi' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const session = await getDoctorToolsSession(request);
  if (!session) return NextResponse.json({ error: 'Ruxsat yo‘q' }, { status: 403 });
  try {
    const body = await request.json() as { items?: unknown; item?: unknown };
    const list = Array.isArray(body.items) ? body.items : [body.item ?? body];
    if (!list.length || list.length > 1000) {
      return NextResponse.json({ error: 'Dori soni 1–1000 oralig‘ida bo‘lsin' }, { status: 400 });
    }
    const items = list.map(asDrug);
    if (items.some((item) => item === null)) {
      return NextResponse.json({ error: 'Dori nomi noto‘g‘ri' }, { status: 400 });
    }
    for (const item of items) await upsertDoctorDrug(session.clinicId, item!);
    return NextResponse.json({ items: await listDoctorDrugs(session.clinicId) }, { status: 201 });
  } catch (error) {
    console.error('doctor gormonik drugs POST:', error);
    return NextResponse.json({ error: 'Dori saqlanmadi' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  const session = await getDoctorToolsSession(request);
  if (!session) return NextResponse.json({ error: 'Ruxsat yo‘q' }, { status: 403 });
  const id = request.nextUrl.searchParams.get('id')?.trim();
  if (!id) return NextResponse.json({ error: 'id kerak' }, { status: 400 });
  try {
    const body = await request.json() as Record<string, unknown>;
    const patch = asDrug({ inn: typeof body.inn === 'string' ? body.inn : '_', ...body });
    if (!patch) return NextResponse.json({ error: 'Dori ma’lumoti noto‘g‘ri' }, { status: 400 });
    const item = await updateDoctorDrug(id, session.clinicId, patch);
    return item ? NextResponse.json({ item }) : NextResponse.json({ error: 'Topilmadi' }, { status: 404 });
  } catch (error) {
    console.error('doctor gormonik drugs PATCH:', error);
    return NextResponse.json({ error: 'Dori yangilanmadi' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const session = await getDoctorToolsSession(request);
  if (!session) return NextResponse.json({ error: 'Ruxsat yo‘q' }, { status: 403 });
  const id = request.nextUrl.searchParams.get('id')?.trim();
  if (!id) return NextResponse.json({ error: 'id kerak' }, { status: 400 });
  try {
    const ok = await deleteDoctorDrug(id, session.clinicId);
    return ok ? NextResponse.json({ ok: true }) : NextResponse.json({ error: 'Topilmadi' }, { status: 404 });
  } catch (error) {
    console.error('doctor gormonik drugs DELETE:', error);
    return NextResponse.json({ error: 'Dori o‘chirilmadi' }, { status: 500 });
  }
}
