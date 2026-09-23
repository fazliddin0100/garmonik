import { getVerifiedSessionFromRequest } from '@/lib/auth/request-session';
import {
  readClinicResource,
  writeClinicResource,
} from '@/lib/server/clinic-resource-service';
import { blockedIpResponse, isRequestIpBlocked } from '@/lib/server/ip-block';
import { logSecurityEvent } from '@/lib/server/security-log';
import { canManageCourierOrders } from '@/lib/supply/courier-access';
import {
  isKitchenSupplyOrder,
  isPharmacySupplyOrder,
  type SupplyOrder,
} from '@/lib/supply/types';
import { NextRequest, NextResponse } from 'next/server';

type AcceptSource = 'kitchen' | 'pharmacy' | 'household';

function matchesSource(order: SupplyOrder, source: AcceptSource): boolean {
  if (source === 'kitchen') return isKitchenSupplyOrder(order);
  if (source === 'pharmacy') return isPharmacySupplyOrder(order);
  return !isKitchenSupplyOrder(order) && !isPharmacySupplyOrder(order);
}

function isAcceptSource(value: unknown): value is AcceptSource {
  return value === 'kitchen' || value === 'pharmacy' || value === 'household';
}

/**
 * Yangi zayavkani qabul qiladi (yangi → qabul_qilindi).
 * Body: { ids?: string[], source?: 'kitchen' | 'pharmacy' | 'household', all?: boolean }
 */
export async function POST(request: NextRequest) {
  if (await isRequestIpBlocked(request)) {
    return blockedIpResponse();
  }

  const session = await getVerifiedSessionFromRequest(request);
  if (!canManageCourierOrders(session) || !session) {
    return NextResponse.json({ error: 'Ruxsat yo‘q' }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Noto‘g‘ri so‘rov' }, { status: 400 });
  }

  const b = body && typeof body === 'object' ? (body as Record<string, unknown>) : {};
  const ids = Array.isArray(b.ids)
    ? b.ids.filter((id): id is string => typeof id === 'string' && id.trim().length > 0)
    : [];
  const source = isAcceptSource(b.source) ? b.source : null;
  const all = b.all === true;

  if (ids.length === 0 && !source && !all) {
    return NextResponse.json(
      { error: 'Qabul qilinadigan zayavka tanlanmagan' },
      { status: 400 },
    );
  }

  try {
    const raw = await readClinicResource('supply-orders');
    const orders = Array.isArray(raw) ? (raw as SupplyOrder[]) : [];
    const idSet = new Set(ids);
    const now = new Date().toISOString();
    let accepted = 0;

    const next = orders.map((order) => {
      if (!order || order.status !== 'yangi') return order;
      if (source && !matchesSource(order, source)) return order;
      if (ids.length > 0 && !idSet.has(order.id)) return order;
      accepted += 1;
      return { ...order, status: 'qabul_qilindi' as const, updatedAt: now };
    });

    if (accepted > 0) {
      await writeClinicResource('supply-orders', next);
      await logSecurityEvent({
        request,
        session,
        eventType: 'clinic_data_write',
        target: '/api/supply/orders/accept',
        meta: { key: 'supply-orders', accepted, source: source ?? 'mixed' },
      });
    }

    return NextResponse.json({ ok: true, accepted, orders: next });
  } catch (e) {
    console.error('supply/orders accept:', e);
    return NextResponse.json({ error: 'Qabul qilib bo‘lmadi' }, { status: 500 });
  }
}
