import { getVerifiedSessionFromRequest } from '@/lib/auth/request-session';
import { ensureLabModuleSchema } from '@/lib/laboratory/ensure-lab-schema';
import {
  deleteLabOrder,
  insertLabOrder,
  listLabOrders,
  type LabOrderItem,
  updateLabOrderStatus,
} from '@/lib/laboratory/lab-module';
import { NextRequest, NextResponse } from 'next/server';

const DOCTOR_ROLES = new Set(['doctor', 'shifokor']);
/** Lab buyurtmalarini ko'rish/holatini o'zgartirish — oshxona, dorixona, call-center emas. */
const LAB_ORDER_ROLES = new Set(['doctor', 'shifokor', 'laboratory', 'nurse', 'head_nurse', 'specialist']);

function serverError(e: unknown) {
  console.error('lab-orders', e);
  return NextResponse.json({ error: 'Serverda xatolik' }, { status: 500 });
}

// GET /api/lab-orders  – buyurtmalar ro'yxati
export async function GET(request: NextRequest) {
  const session = await getVerifiedSessionFromRequest(request);
  if (!session || session.kind !== 'staff' || !LAB_ORDER_ROLES.has(session.role)) {
    return NextResponse.json({ error: 'Ruxsat yoq' }, { status: 403 });
  }

  const url = request.nextUrl;
  const status = url.searchParams.get('status') ?? undefined;
  const onlyMine = url.searchParams.get('mine') === '1';

  try {
    await ensureLabModuleSchema();
    const orders = await listLabOrders(session.clinicId, {
      doctorUserId: onlyMine ? session.id : undefined,
      status,
      limit: 200,
    });
    return NextResponse.json({ orders });
  } catch (e) {
    return serverError(e);
  }
}

// POST /api/lab-orders  – yangi buyurtma yaratish (faqat shifokor)
export async function POST(request: NextRequest) {
  const session = await getVerifiedSessionFromRequest(request);
  if (!session || session.kind !== 'staff' || !DOCTOR_ROLES.has(session.role)) {
    return NextResponse.json({ error: 'Faqat shifokor uchun' }, { status: 403 });
  }

  try {
    await ensureLabModuleSchema();
    const body = (await request.json()) as {
      patient_id?: string | null;
      patient_name?: string;
      patient_byear?: string;
      complaint?: string;
      objective?: string;
      items?: LabOrderItem[];
      total_price?: number;
      preparation?: string;
      initial_thought?: string;
      note?: string;
    };

    if (!body.patient_name?.trim()) {
      return NextResponse.json({ error: 'patient_name majburiy' }, { status: 400 });
    }
    if (!Array.isArray(body.items) || body.items.length === 0) {
      return NextResponse.json({ error: "items bo'sh bo'lmasin" }, { status: 400 });
    }

    const order = await insertLabOrder(session.clinicId, session.id, {
      patient_id: body.patient_id ?? null,
      patient_name: body.patient_name,
      patient_byear: body.patient_byear ?? '',
      complaint: body.complaint ?? '',
      objective: body.objective ?? '',
      items: body.items,
      total_price: Number(body.total_price) || 0,
      preparation: body.preparation ?? '',
      initial_thought: body.initial_thought ?? '',
      note: body.note ?? '',
    });
    return NextResponse.json({ order }, { status: 201 });
  } catch (e) {
    return serverError(e);
  }
}

// PATCH /api/lab-orders?id=...  – status o'zgartirish
export async function PATCH(request: NextRequest) {
  const session = await getVerifiedSessionFromRequest(request);
  if (!session || session.kind !== 'staff' || !LAB_ORDER_ROLES.has(session.role)) {
    return NextResponse.json({ error: 'Ruxsat yoq' }, { status: 403 });
  }

  const id = request.nextUrl.searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'id kerak' }, { status: 400 });

  try {
    const body = (await request.json()) as { status?: string };
    const st = body.status;
    if (st !== 'pending' && st !== 'done' && st !== 'cancelled') {
      return NextResponse.json({ error: "Noto'g'ri status" }, { status: 400 });
    }
    const order = await updateLabOrderStatus(id, session.clinicId, st);
    if (!order) return NextResponse.json({ error: 'Topilmadi' }, { status: 404 });
    return NextResponse.json({ order });
  } catch (e) {
    return serverError(e);
  }
}

// DELETE /api/lab-orders?id=...  – o'chirish (faqat shifokor)
export async function DELETE(request: NextRequest) {
  const session = await getVerifiedSessionFromRequest(request);
  if (!session || session.kind !== 'staff' || !DOCTOR_ROLES.has(session.role)) {
    return NextResponse.json({ error: 'Faqat shifokor uchun' }, { status: 403 });
  }

  const id = request.nextUrl.searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'id kerak' }, { status: 400 });

  try {
    // Shifokor faqat o'zi yaratgan buyurtmani o'chiradi.
    const ok = await deleteLabOrder(id, session.clinicId, session.id);
    if (!ok) return NextResponse.json({ error: 'Topilmadi' }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return serverError(e);
  }
}

