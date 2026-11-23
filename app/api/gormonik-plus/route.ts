import { NextRequest, NextResponse } from 'next/server';
import { getVerifiedSessionFromRequest } from '@/lib/auth/request-session';
import { canAccessGormonikPlus } from '@/lib/gormonik-plus/access';
import { getDefaultClinicId } from '@/lib/server/default-clinic';
import { blockedIpResponse, isRequestIpBlocked } from '@/lib/server/ip-block';
import {
  readClinicResourcePayload,
  upsertClinicResourcePayload,
} from '@/lib/db/clinic-json-resources';
import { createInitialSeed } from '@/lib/gormonik-plus/storage';

/** Sessiyani tekshiradi; ruxsat bo‘lmasa javob (401/403) qaytaradi. */
async function guard(request: NextRequest): Promise<NextResponse | null> {
  if (await isRequestIpBlocked(request)) return blockedIpResponse();
  const session = await getVerifiedSessionFromRequest(request);
  if (!session) {
    return NextResponse.json({ ok: false, error: 'Avval tizimga kiring' }, { status: 401 });
  }
  if (!canAccessGormonikPlus(session)) {
    return NextResponse.json({ ok: false, error: 'Ruxsat yo‘q' }, { status: 403 });
  }
  return null;
}

export async function GET(request: NextRequest) {
  const denied = await guard(request);
  if (denied) return denied;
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
    return NextResponse.json({ ok: false, error: 'O‘qib bo‘lmadi' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  const denied = await guard(request);
  if (denied) return denied;
  try {
    const clinicId = await getDefaultClinicId();
    const body = await request.json();
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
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
    return NextResponse.json({ ok: false, error: 'Saqlab bo‘lmadi' }, { status: 500 });
  }
}
