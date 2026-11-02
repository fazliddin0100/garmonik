import { getDoctorToolsSession, doctorDisplayName, doctorUserId } from '@/lib/gormonik-plus/doctor-access';
import { ensureDoctorGormonikSchema } from '@/lib/gormonik-plus/ensure-doctor-schema';
import {
  createDoctorReview,
  listDoctorReviews,
  updateDoctorReview,
} from '@/lib/gormonik-plus/doctor-repository';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  const session = await getDoctorToolsSession(request);
  if (!session) return NextResponse.json({ error: 'Ruxsat yo‘q' }, { status: 403 });
  try {
    await ensureDoctorGormonikSchema();
    return NextResponse.json({ reviews: await listDoctorReviews(session.clinicId) });
  } catch (error) {
    console.error('doctor gormonik reviews GET:', error);
    return NextResponse.json({ error: 'Nazorat ro‘yxatini yuklab bo‘lmadi' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const session = await getDoctorToolsSession(request);
  if (!session) return NextResponse.json({ error: 'Ruxsat yo‘q' }, { status: 403 });
  try {
    await ensureDoctorGormonikSchema();
    const body = await request.json() as { visit_id?: string | null; patient_name?: string };
    const review = await createDoctorReview({
      clinicId: session.clinicId,
      visitId: body.visit_id || null,
      doctorUserId: doctorUserId(session),
      doctorName: doctorDisplayName(session),
      patientName: body.patient_name?.trim() ?? '',
    });
    return NextResponse.json({ review }, { status: 201 });
  } catch (error) {
    console.error('doctor gormonik reviews POST:', error);
    return NextResponse.json({ error: 'Бланка назоратга қўшилмади' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  const session = await getDoctorToolsSession(request);
  if (!session) return NextResponse.json({ error: 'Ruxsat yo‘q' }, { status: 403 });
  const id = request.nextUrl.searchParams.get('id')?.trim();
  if (!id) return NextResponse.json({ error: 'id kerak' }, { status: 400 });
  try {
    const body = await request.json() as { reviewed?: boolean; note?: string };
    const review = await updateDoctorReview(id, session.clinicId, body.reviewed === true, body.note ?? '');
    return review ? NextResponse.json({ review }) : NextResponse.json({ error: 'Topilmadi' }, { status: 404 });
  } catch (error) {
    console.error('doctor gormonik reviews PATCH:', error);
    return NextResponse.json({ error: 'Nazorat yozuvi yangilanmadi' }, { status: 500 });
  }
}
