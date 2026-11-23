import { publicErrorMessage } from '@/lib/server/public-error';
import {
  canManageDepartmentStaff,
  canResetDepartmentStaffPassword,
} from '@/lib/auth/department-staff-access';
import { getAdminSessionFromRequest } from '@/lib/auth/request-session';
import {
  createCallCenterStaffAccount,
  deleteCallCenterStaffAccount,
  listCallCenterStaffAccounts,
  updateCallCenterStaffAccount,
} from '@/lib/call-center/db-call-center-staff';
import { NextRequest, NextResponse } from 'next/server';

function errorMessage(e: unknown): string {
  return publicErrorMessage(e, 'Server xatoligi');
}

function canAccess(admin: Awaited<ReturnType<typeof getAdminSessionFromRequest>>) {
  return canManageDepartmentStaff(admin, ['call_center', 'reception', 'office'] as const);
}

export async function GET(request: NextRequest) {
  const admin = await getAdminSessionFromRequest(request);
  if (!canAccess(admin)) {
    return NextResponse.json({ error: 'Ruxsat yo‘q' }, { status: 403 });
  }
  try {
    const items = await listCallCenterStaffAccounts();
    return NextResponse.json({ items });
  } catch (e) {
    console.error('call-center/staff GET:', e);
    return NextResponse.json({ error: 'Server xatoligi' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const admin = await getAdminSessionFromRequest(request);
  if (!canAccess(admin)) {
    return NextResponse.json({ error: 'Ruxsat yo‘q' }, { status: 403 });
  }
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const id = String(body?.id ?? '').trim();
    if (id && body?.password && !canResetDepartmentStaffPassword(admin)) {
      return NextResponse.json(
        { error: 'Mavjud xodim parolini faqat klinika direktori yoki kadrlar bo‘limi almashtiradi' },
        { status: 403 },
      );
    }
    const input = {
      fullName: String(body?.fullName ?? ''),
      roleName: body?.roleName ? String(body.roleName) : undefined,
      department: body?.department ? String(body.department) : undefined,
      login: String(body?.login ?? ''),
      password: body?.password ? String(body.password) : undefined,
      phone: body?.phone ? String(body.phone) : undefined,
    };
    const item = id
      ? await updateCallCenterStaffAccount({ id, ...input })
      : await createCallCenterStaffAccount(input);
    return NextResponse.json({ item });
  } catch (e) {
    console.error('call-center/staff POST:', e);
    return NextResponse.json({ error: errorMessage(e) }, { status: 400 });
  }
}

export async function PATCH(request: NextRequest) {
  const admin = await getAdminSessionFromRequest(request);
  if (!canAccess(admin)) {
    return NextResponse.json({ error: 'Ruxsat yo‘q' }, { status: 403 });
  }
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const id = String(body?.id ?? '').trim();
    if (id && body?.password && !canResetDepartmentStaffPassword(admin)) {
      return NextResponse.json(
        { error: 'Mavjud xodim parolini faqat klinika direktori yoki kadrlar bo‘limi almashtiradi' },
        { status: 403 },
      );
    }
    if (!id) {
      return NextResponse.json({ error: 'ID majburiy' }, { status: 400 });
    }
    const input = {
      fullName: String(body?.fullName ?? ''),
      roleName: body?.roleName ? String(body.roleName) : undefined,
      department: body?.department ? String(body.department) : undefined,
      login: String(body?.login ?? ''),
      password: body?.password ? String(body.password) : undefined,
      phone: body?.phone ? String(body.phone) : undefined,
    };
    const item = await updateCallCenterStaffAccount({ id, ...input });
    return NextResponse.json({ item });
  } catch (e) {
    console.error('call-center/staff PATCH:', e);
    return NextResponse.json({ error: errorMessage(e) }, { status: 400 });
  }
}

export async function DELETE(request: NextRequest) {
  const admin = await getAdminSessionFromRequest(request);
  if (!canAccess(admin)) {
    return NextResponse.json({ error: 'Ruxsat yo‘q' }, { status: 403 });
  }
  const id = request.nextUrl.searchParams.get('id')?.trim();
  if (!id) {
    return NextResponse.json({ error: 'ID majburiy' }, { status: 400 });
  }
  try {
    await deleteCallCenterStaffAccount(id);
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error('call-center/staff DELETE:', e);
    return NextResponse.json({ error: errorMessage(e) }, { status: 400 });
  }
}
