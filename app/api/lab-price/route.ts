import { getVerifiedSessionFromRequest } from '@/lib/auth/request-session';
import { ensureLabModuleSchema } from '@/lib/laboratory/ensure-lab-schema';
import {
  deleteLabPriceItem,
  insertLabPriceItem,
  listLabPriceItems,
  seedGormonikLabPrices,
  updateLabPriceItem,
} from '@/lib/laboratory/lab-module';
import { NextRequest, NextResponse } from 'next/server';

const ALLOWED_ROLES = new Set(['doctor', 'shifokor', 'laboratory', 'nurse', 'head_nurse']);
/** Narxnomani o'zgartirish — hamshiralar emas, faqat shifokor va laboratoriya. */
const WRITE_ROLES = new Set(['doctor', 'shifokor', 'laboratory']);

function serverError(e: unknown) {
  console.error('lab-price', e);
  return NextResponse.json({ error: 'Serverda xatolik' }, { status: 500 });
}

// GET /api/lab-price  – narxnomani olish
export async function GET(request: NextRequest) {
  const session = await getVerifiedSessionFromRequest(request);
  if (!session || session.kind !== 'staff' || !ALLOWED_ROLES.has(session.role)) {
    return NextResponse.json({ error: 'Ruxsat yoq' }, { status: 403 });
  }

  try {
    await ensureLabModuleSchema();
    let items = await listLabPriceItems(session.clinicId);
    if (items.length === 0) {
      await seedGormonikLabPrices(session.clinicId, { replace: false });
      items = await listLabPriceItems(session.clinicId);
    }
    return NextResponse.json({ items });
  } catch (e) {
    return serverError(e);
  }
}

// POST /api/lab-price  – yangi tahlil qo'shish yoki Gormonik narxnoma seed
export async function POST(request: NextRequest) {
  const session = await getVerifiedSessionFromRequest(request);
  if (!session || session.kind !== 'staff' || !WRITE_ROLES.has(session.role)) {
    return NextResponse.json({ error: 'Ruxsat yoq' }, { status: 403 });
  }

  try {
    await ensureLabModuleSchema();
    const body = (await request.json()) as {
      seed?: string;
      replace?: boolean;
      name?: string;
      price?: number;
      group_name?: string;
      prep?: string;
    };

    if (body.seed === 'gormonik') {
      const result = await seedGormonikLabPrices(session.clinicId, { replace: Boolean(body.replace) });
      const items = await listLabPriceItems(session.clinicId);
      return NextResponse.json({ ...result, items });
    }

    if (!body.name?.trim()) {
      return NextResponse.json({ error: 'name majburiy' }, { status: 400 });
    }
    const item = await insertLabPriceItem(session.clinicId, {
      name: body.name,
      price: Number(body.price) || 0,
      group_name: body.group_name ?? 'Boshqa',
      prep: body.prep ?? '',
    });
    return NextResponse.json({ item }, { status: 201 });
  } catch (e) {
    return serverError(e);
  }
}

// PATCH /api/lab-price?id=...  – tahrirlash
export async function PATCH(request: NextRequest) {
  const session = await getVerifiedSessionFromRequest(request);
  if (!session || session.kind !== 'staff' || !WRITE_ROLES.has(session.role)) {
    return NextResponse.json({ error: 'Ruxsat yoq' }, { status: 403 });
  }

  const id = request.nextUrl.searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'id kerak' }, { status: 400 });

  try {
    const body = (await request.json()) as Partial<{
      name: string;
      price: number;
      group_name: string;
      prep: string;
    }>;
    const item = await updateLabPriceItem(id, session.clinicId, body);
    if (!item) return NextResponse.json({ error: 'Topilmadi' }, { status: 404 });
    return NextResponse.json({ item });
  } catch (e) {
    return serverError(e);
  }
}

// DELETE /api/lab-price?id=...  – o'chirish
export async function DELETE(request: NextRequest) {
  const session = await getVerifiedSessionFromRequest(request);
  if (!session || session.kind !== 'staff' || !WRITE_ROLES.has(session.role)) {
    return NextResponse.json({ error: 'Ruxsat yoq' }, { status: 403 });
  }

  const id = request.nextUrl.searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'id kerak' }, { status: 400 });

  try {
    const ok = await deleteLabPriceItem(id, session.clinicId);
    if (!ok) return NextResponse.json({ error: 'Topilmadi' }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return serverError(e);
  }
}
