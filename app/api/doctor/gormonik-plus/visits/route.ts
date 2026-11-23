import { getDoctorToolsSession, doctorDisplayName, doctorUserId } from '@/lib/gormonik-plus/doctor-access';
import { ensureDoctorGormonikSchema } from '@/lib/gormonik-plus/ensure-doctor-schema';
import { isEditor } from '@/lib/gormonik-tashxis/access';
import {
  createDoctorVisit,
  deleteDoctorVisit,
  listDoctorVisits,
} from '@/lib/gormonik-plus/doctor-repository';
import { createHash } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}

export async function GET(request: NextRequest) {
  const session = await getDoctorToolsSession(request);
  if (!session) return NextResponse.json({ error: 'Ruxsat yo‘q' }, { status: 403 });
  try {
    await ensureDoctorGormonikSchema();
    const visits = await listDoctorVisits(session.clinicId);
    return NextResponse.json({ visits });
  } catch (error) {
    console.error('doctor gormonik visits GET:', error);
    return NextResponse.json({ error: 'Arxivni yuklab bo‘lmadi' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const session = await getDoctorToolsSession(request);
  if (!session) return NextResponse.json({ error: 'Ruxsat yo‘q' }, { status: 403 });
  try {
    await ensureDoctorGormonikSchema();
    const body = await request.json() as Record<string, unknown>;
    const patientName = typeof body.patient_name === 'string' ? body.patient_name.trim() : '';
    const patientByear = typeof body.patient_byear === 'string' ? body.patient_byear.trim() : '';
    if (!patientName) return NextResponse.json({ error: 'Bemor ismi kerak' }, { status: 400 });
    const patientKey = createHash('sha256')
      .update(`${patientName.toLocaleLowerCase('uz')}|${patientByear}`)
      .digest('hex');
    const visit = await createDoctorVisit({
      clinicId: session.clinicId,
      doctorUserId: doctorUserId(session),
      doctorName: doctorDisplayName(session),
      patientName,
      patientKey,
      patientByear,
      category: typeof body.category === 'string' ? body.category : 'Tashrif',
      pending: body.pending === true,
      clinicalData: asRecord(body.clinical_data),
      diagnosisData: asRecord(body.diagnosis_data),
    });
    return NextResponse.json({ visit }, { status: 201 });
  } catch (error) {
    console.error('doctor gormonik visits POST:', error);
    return NextResponse.json({ error: 'Tashrif saqlanmadi' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const session = await getDoctorToolsSession(request);
  if (!session) return NextResponse.json({ error: 'Ruxsat yo‘q' }, { status: 403 });
  const id = request.nextUrl.searchParams.get('id')?.trim();
  if (!id) return NextResponse.json({ error: 'id kerak' }, { status: 400 });
  try {
    // Shifokor faqat o'z tashrifini o'chiradi; muharrir (bosh shifokor) — istalganini.
    const ok = await deleteDoctorVisit(id, session.clinicId, isEditor(session) ? undefined : doctorUserId(session));
    return ok ? NextResponse.json({ ok: true }) : NextResponse.json({ error: 'Topilmadi' }, { status: 404 });
  } catch (error) {
    console.error('doctor gormonik visits DELETE:', error);
    return NextResponse.json({ error: 'Tashrif o‘chirilmadi' }, { status: 500 });
  }
}
