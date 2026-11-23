import { publicErrorMessage } from '@/lib/server/public-error';
import { getDoctorToolsSession } from '@/lib/gormonik-plus/doctor-access';
import { listDoctorQueue } from '@/lib/queue/doctor-queue';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  // Shifokor xodim yoki shifokor kabinetiga kirgan klinika admini (bosh shifokor)
  const session = await getDoctorToolsSession(request);
  if (!session) {
    return NextResponse.json({ error: 'Faqat shifokor uchun' }, { status: 403 });
  }

  try {
    const items = await listDoctorQueue(session.id);
    return NextResponse.json({ items });
  } catch (error) {
    const message = publicErrorMessage(error, 'Navbat yuklanmadi');
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
