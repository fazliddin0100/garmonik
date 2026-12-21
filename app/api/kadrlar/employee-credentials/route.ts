import { canResetDepartmentStaffPassword } from '@/lib/auth/department-staff-access';
import { getAdminSessionFromRequest } from '@/lib/auth/request-session';
import {
  CredentialsValidationError,
  updateKadrlarEmployeeCredentials,
} from '@/lib/kadrlar/employee-credentials';
import { EmployeeNotFoundError } from '@/lib/kadrlar/employee-profiles';
import type { KadrlarStaffKind } from '@/lib/kadrlar/staff-kind';
import { NextRequest, NextResponse } from 'next/server';

const STAFF_KINDS = new Set<KadrlarStaffKind>([
  'doctor',
  'nurse',
  'laboratory',
  'reception',
  'pharmacist',
  'kitchen',
  'office',
]);

function parseStaffKind(raw: unknown): KadrlarStaffKind | null {
  const value = typeof raw === 'string' ? (raw.trim() as KadrlarStaffKind) : null;
  if (!value || !STAFF_KINDS.has(value)) return null;
  return value;
}

/**
 * Kadrlar → Xodimlar ro‘yxatidan xodim loginini va/yoki parolini almashtirish.
 * Faqat klinika direktori, superadmin yoki kadrlar bo‘limi. Parol javobga va logga chiqmaydi.
 */
export async function PATCH(request: NextRequest) {
  const session = await getAdminSessionFromRequest(request);
  if (!session || !canResetDepartmentStaffPassword(session)) {
    return NextResponse.json({ error: 'Ruxsat yo‘q' }, { status: 403 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'So‘rov noto‘g‘ri' }, { status: 400 });
  }

  const employeeId = typeof body.employeeId === 'string' ? body.employeeId.trim() : '';
  const staffKind = parseStaffKind(body.staffKind);
  if (!employeeId || !staffKind) {
    return NextResponse.json({ error: 'employeeId va staffKind kerak' }, { status: 400 });
  }

  const login = typeof body.login === 'string' ? body.login : '';
  const password = typeof body.password === 'string' ? body.password : '';
  if (!login.trim()) {
    return NextResponse.json({ error: 'Login kiriting' }, { status: 400 });
  }

  try {
    const result = await updateKadrlarEmployeeCredentials({
      employeeId,
      staffKind,
      roleKey: typeof body.roleKey === 'string' ? body.roleKey : '',
      currentLogin: typeof body.currentLogin === 'string' ? body.currentLogin : '',
      login,
      password: password || undefined,
    });
    return NextResponse.json({ ok: true, login: result.login });
  } catch (error) {
    if (error instanceof CredentialsValidationError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    if (error instanceof EmployeeNotFoundError) {
      return NextResponse.json({ error: 'Xodim topilmadi' }, { status: 404 });
    }
    // Parol yoki login qiymatini logga chiqarmaymiz — faqat xato obyekti.
    console.error('kadrlar/employee-credentials PATCH:', error);
    return NextResponse.json({ error: 'Server xatoligi' }, { status: 500 });
  }
}
