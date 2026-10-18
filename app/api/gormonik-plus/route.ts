import { NextRequest, NextResponse } from 'next/server';
import { getDefaultClinicId } from '@/lib/server/default-clinic';
import {
  readClinicResourcePayload,
  upsertClinicResourcePayload,
} from '@/lib/db/clinic-json-resources';
import { createInitialSeed } from '@/lib/gormonik-plus/storage';

export async function GET() {
  try {
    const clinicId = await getDefaultClinicId();
    const payload = await readClinicResourcePayload(clinicId, 'gormonik-plus');
    if (payload && typeof payload === 'object' && Object.keys(payload).length > 0) {
      return NextResponse.json({ ok: true, data: payload, source: 'database' });
    }

    // Agar bazada hali mavjud bo'lmasa, dastlabki namuna ma'lumotlarni bazaga yozamiz
    const init = createInitialSeed();
    await upsertClinicResourcePayload(clinicId, 'gormonik-plus', init);
    return NextResponse.json({ ok: true, data: init, source: 'database_seeded' });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    console.error('Error in GET /api/gormonik-plus:', message);
    return NextResponse.json(
      { ok: false, error: message },
      { status: 500 },
    );
  }
}

export async function PUT(req: NextRequest) {
  try {
    const clinicId = await getDefaultClinicId();
    const body = await req.json();
    if (!body || typeof body !== 'object') {
      return NextResponse.json(
        { ok: false, error: "Noto'g'ri ma'lumot shakli" },
        { status: 400 },
      );
    }

    await upsertClinicResourcePayload(clinicId, 'gormonik-plus', body);
    return NextResponse.json({ ok: true, message: 'PostgreSQL bazasiga muvaffaqiyatli saqlandi' });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    console.error('Error in PUT /api/gormonik-plus:', message);
    return NextResponse.json(
      { ok: false, error: message },
      { status: 500 },
    );
  }
}
