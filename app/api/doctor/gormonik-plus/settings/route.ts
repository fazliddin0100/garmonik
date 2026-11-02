import { getDoctorToolsSession, doctorUserId } from '@/lib/gormonik-plus/doctor-access';
import { readDoctorSettings, writeDoctorSetting } from '@/lib/gormonik-plus/doctor-repository';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  const session = await getDoctorToolsSession(request);
  if (!session) return NextResponse.json({ error: 'Ruxsat yo‘q' }, { status: 403 });
  try {
    return NextResponse.json({ settings: await readDoctorSettings(session.clinicId) });
  } catch (error) {
    console.error('doctor gormonik settings GET:', error);
    return NextResponse.json({ error: 'Sozlamalarni yuklab bo‘lmadi' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  const session = await getDoctorToolsSession(request);
  if (!session) return NextResponse.json({ error: 'Ruxsat yo‘q' }, { status: 403 });
  try {
    const body = await request.json() as { protocols?: unknown; videos?: unknown };
    for (const [key, value] of Object.entries({ protocols: body.protocols, videos: body.videos })) {
      if (value === undefined) continue;
      if (!value || typeof value !== 'object' || Array.isArray(value)) {
        return NextResponse.json({ error: 'Sozlama formati noto‘g‘ri' }, { status: 400 });
      }
      await writeDoctorSetting(session.clinicId, doctorUserId(session), key, value as Record<string, unknown>);
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('doctor gormonik settings PUT:', error);
    return NextResponse.json({ error: 'Sozlamalarni saqlab bo‘lmadi' }, { status: 500 });
  }
}
