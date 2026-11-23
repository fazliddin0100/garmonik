import { NextResponse, type NextRequest } from 'next/server';
import { readUserStore, writeUserStore } from '@/lib/db/user-store';
import { blockedIpResponse, isRequestIpBlocked } from '@/lib/server/ip-block';
import { isUserStoreName, USER_STORE_MAX_BYTES } from '@/lib/user-store/names';
import { getUserStoreSession } from '@/lib/user-store/server-session';

export const runtime = 'nodejs';

type Ctx = { params: Promise<{ name: string }> };

/** Joriy foydalanuvchining shaxsiy ma'lumoti (shablonlar, tanlovlar, qoralama). */
export async function GET(request: NextRequest, { params }: Ctx) {
  if (await isRequestIpBlocked(request)) return blockedIpResponse();
  const { name } = await params;
  if (!isUserStoreName(name)) return NextResponse.json({ error: 'Noma’lum kalit' }, { status: 404 });
  const session = await getUserStoreSession(request);
  if (!session) return NextResponse.json({ error: 'Avval tizimga kiring' }, { status: 401 });
  try {
    const data = await readUserStore(session.clinicId, session.id, name);
    return NextResponse.json({ exists: data !== null, data });
  } catch (e) {
    console.error('user-store GET', name, e instanceof Error ? e.message : e);
    return NextResponse.json({ error: 'O‘qib bo‘lmadi' }, { status: 500 });
  }
}

/** Butun qiymatni almashtiradi; `null` yuborilsa o‘chiradi. */
export async function PUT(request: NextRequest, { params }: Ctx) {
  if (await isRequestIpBlocked(request)) return blockedIpResponse();
  const { name } = await params;
  if (!isUserStoreName(name)) return NextResponse.json({ error: 'Noma’lum kalit' }, { status: 404 });
  const session = await getUserStoreSession(request);
  if (!session) return NextResponse.json({ error: 'Avval tizimga kiring' }, { status: 401 });
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'So‘rov formati noto‘g‘ri' }, { status: 400 });
  }
  if (body !== null && typeof body !== 'object') {
    return NextResponse.json({ error: 'So‘rov formati noto‘g‘ri' }, { status: 400 });
  }
  if (JSON.stringify(body).length > USER_STORE_MAX_BYTES[name]) {
    return NextResponse.json({ error: 'Hajm juda katta' }, { status: 413 });
  }
  try {
    await writeUserStore(session.clinicId, session.id, name, body);
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error('user-store PUT', name, e instanceof Error ? e.message : e);
    return NextResponse.json({ error: 'Saqlab bo‘lmadi' }, { status: 500 });
  }
}
