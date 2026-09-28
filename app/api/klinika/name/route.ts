import { getAdminSessionFromRequest } from '@/lib/auth/request-session';
import { createClinic, findClinicByName } from '@/lib/db/clinics';
import { logSecurityEvent } from '@/lib/server/security-log';
import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const session = await getAdminSessionFromRequest(request);
    if (!session || session.routeGroup !== 'admin_only') {
      return NextResponse.json({ error: 'Ruxsat yo‘q' }, { status: 403 });
    }

    const { clinicName } = await request.json();
    if (!clinicName || typeof clinicName !== 'string') {
      return NextResponse.json({ error: 'Klinika nomi kerak' }, { status: 400 });
    }
    const exists = await findClinicByName(clinicName);
    if (exists) {
      return NextResponse.json(
        { error: `${clinicName} nomli klinika allaqachon mavjud` },
        { status: 409 },
      );
    }
    const row = await createClinic(clinicName);

    await logSecurityEvent({
      request,
      session,
      eventType: 'clinic_data_write',
      target: '/api/klinika/name',
      meta: { clinicName },
    });

    return NextResponse.json(
      { ...row, klinikName: row.name, _id: row.id },
      { status: 201 },
    );
  } catch (error) {
    console.log(error);
    return NextResponse.json(
      { error: 'Serverda xatolik yuz berdi' },
      { status: 500 },
    );
  }
}
