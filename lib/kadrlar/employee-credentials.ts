import { passwordPolicyError } from '@/lib/auth/password-policy';
import { updatePortalAuthPassword } from '@/lib/auth/portal-session';
import { isReservedSuperAdminLogin, isSuperAdminUser } from '@/lib/auth/superadmin';
import {
  listCallCenterStaffAccounts,
  updateCallCenterStaffAccount,
} from '@/lib/call-center/db-call-center-staff';
import {
  adminLoginExists,
  findAdminProfileByLogin,
  findProfileInClinic,
  updatePortalProfile,
} from '@/lib/db/portal-profiles';
import {
  listDoctorStaffAccounts,
  updateDoctorStaffAccount,
} from '@/lib/doctors/db-doctors';
import { EmployeeNotFoundError } from '@/lib/kadrlar/employee-profiles';
import { normalizeKadrlarRoleKey } from '@/lib/kadrlar/roles';
import type { KadrlarStaffKind } from '@/lib/kadrlar/staff-kind';
import {
  ensureKassaPortalUser,
  isKassaPortalRole,
  isKassaPortalRouteGroup,
  resolveKassaBridgeRole,
} from '@/lib/kassa/portal-cashier-bridge';
import { prisma as kassaPrisma } from '@/lib/kassa/prisma';
import {
  listKitchenStaffAccounts,
  updateKitchenStaffAccount,
} from '@/lib/kitchen/db-kitchen-staff';
import {
  listLaboratoryStaffAccounts,
  updateLaboratoryStaffAccount,
} from '@/lib/laboratory-staff/db-lab-staff';
import {
  listNurseStaffAccounts,
  updateNurseStaffAccount,
} from '@/lib/nurses/db-nurses';
import {
  listPharmacistStaffAccounts,
  updatePharmacistStaffAccount,
} from '@/lib/pharmacists/db-pharmacists';
import {
  listReceptionStaffAccounts,
  updateReceptionStaffAccount,
} from '@/lib/reception/db-reception-staff';
import {
  readClinicResource,
  writeClinicResource,
} from '@/lib/server/clinic-resource-service';
import { getDefaultClinicId } from '@/lib/server/default-clinic';

export type KadrlarCredentialsInput = {
  employeeId: string;
  staffKind: KadrlarStaffKind;
  /** Kadrlar ro‘yxatidagi rol kaliti (call-markaz xodimini ma’muriy hisobdan ajratish uchun) */
  roleKey: string;
  /** Ro‘yxatda ko‘rsatilgan joriy login — ma’muriy hisobni id topilmasa shu orqali qidiramiz */
  currentLogin: string;
  login: string;
  /** Bo‘sh bo‘lsa parol o‘zgarmaydi */
  password?: string;
};

export class CredentialsValidationError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.name = 'CredentialsValidationError';
    this.status = status;
  }
}

function normalizeLogin(raw: string): string {
  return raw.trim().toLowerCase();
}

function validateLoginFormat(login: string): void {
  if (login.length < 2 || login.length > 100) {
    throw new CredentialsValidationError('Login 2–100 belgidan iborat bo‘lsin');
  }
  if (/\s/.test(login)) {
    throw new CredentialsValidationError('Loginda bo‘sh joy bo‘lmasligi kerak');
  }
  if (isReservedSuperAdminLogin(login)) {
    throw new CredentialsValidationError('Bu login band', 409);
  }
}

function validatePassword(password: string, login: string): void {
  const weak = passwordPolicyError(password, login);
  if (weak) throw new CredentialsValidationError(weak);
}

function isActiveStatus(status: string): boolean {
  return String(status || '').toLowerCase().includes('актив');
}

/** Per-kind yangilash funksiyalari "Bu login band" / "Xodim topilmadi" xatolarini tashlaydi. */
function mapStaffError(error: unknown): never {
  const message = error instanceof Error ? error.message : '';
  if (message === 'Bu login band') {
    throw new CredentialsValidationError('Bu login allaqachon band', 409);
  }
  if (message.toLowerCase().includes('topilmadi')) {
    throw new EmployeeNotFoundError();
  }
  if (message && message.startsWith('Parol')) {
    throw new CredentialsValidationError(message);
  }
  throw error;
}

/**
 * Ma’muriy (office) hisob: portal profili + app_users paroli + admins JSON ro‘yxatidagi
 * username + (kassir/buxgalter bo‘lsa) kassa foydalanuvchisi.
 */
async function updateAdminCredentials(
  input: KadrlarCredentialsInput,
  login: string,
  password: string,
): Promise<string> {
  const clinicId = await getDefaultClinicId();
  let profile = await findProfileInClinic(clinicId, input.employeeId, 'admin');
  const currentLoginNorm = normalizeLogin(input.currentLogin);
  if (!profile && currentLoginNorm) {
    profile = await findAdminProfileByLogin(currentLoginNorm);
  }
  if (!profile || profile.clinic_id !== clinicId) {
    throw new EmployeeNotFoundError();
  }

  const prevLogin = normalizeLogin(profile.staff_login || profile.auth_email || '');
  if (isSuperAdminUser(prevLogin, profile.role_label)) {
    throw new CredentialsValidationError(
      'Super administrator hisobini faqat Xavfsizlik markazida o‘zgartirish mumkin',
      403,
    );
  }
  if (isSuperAdminUser(login, profile.role_label)) {
    throw new CredentialsValidationError('Bu login band', 409);
  }

  const loginChanged = login !== prevLogin;
  if (loginChanged && (await adminLoginExists(login, login))) {
    throw new CredentialsValidationError('Bu login allaqachon band', 409);
  }
  if (password) validatePassword(password, login);

  if (password) {
    await updatePortalAuthPassword(profile.user_id, password);
  }
  if (loginChanged) {
    await updatePortalProfile(clinicId, profile.user_id, { staff_login: login });
  }

  // Kassa / buxgalteriya ko‘prigi — update-portal-admin bilan bir xil mantiq
  if (isKassaPortalRole(profile.role_label) || isKassaPortalRouteGroup(profile.admin_route_group)) {
    const kassaRole = resolveKassaBridgeRole({
      roleLabel: profile.role_label,
      routeGroup: profile.admin_route_group,
    });
    if (password) {
      await ensureKassaPortalUser({
        login,
        password,
        fullName: profile.display_name || login,
        role: kassaRole,
      });
    } else if (loginChanged && prevLogin) {
      try {
        await kassaPrisma.user.updateMany({
          where: { login: { equals: prevLogin, mode: 'insensitive' } },
          data: { login },
        });
      } catch {
        /* kassa bazasi ixtiyoriy */
      }
    }
  }

  // Kadrlar ro‘yxati admins JSON resursidagi username ustunini o‘qiydi — sinxronlaymiz.
  if (loginChanged) {
    const raw = await readClinicResource('admins');
    if (Array.isArray(raw)) {
      let touched = false;
      const next = raw.map((item) => {
        if (!item || typeof item !== 'object') return item;
        const row = item as Record<string, unknown>;
        const rowId = typeof row.id === 'string' ? row.id.trim() : '';
        const rowLogin =
          typeof row.username === 'string' ? normalizeLogin(row.username) : '';
        if (rowId === profile.user_id || (rowLogin && rowLogin === prevLogin)) {
          touched = true;
          return { ...row, username: login };
        }
        return item;
      });
      if (touched) await writeClinicResource('admins', next);
    }
  }

  return login;
}

/**
 * Kadrlar → Xodimlar ro‘yxatidan login va/yoki parolni almashtirish.
 * Parol hech qachon qaytarilmaydi va logga yozilmaydi.
 */
export async function updateKadrlarEmployeeCredentials(
  input: KadrlarCredentialsInput,
): Promise<{ login: string }> {
  const id = input.employeeId.trim();
  if (!id) throw new EmployeeNotFoundError();

  const login = normalizeLogin(input.login);
  if (!login) throw new CredentialsValidationError('Login kiriting');
  validateLoginFormat(login);

  const password = (input.password ?? '').trim();
  if (password) validatePassword(password, login);

  const roleKey = normalizeKadrlarRoleKey(input.roleKey || '');
  const kind: KadrlarStaffKind | 'call_center' =
    input.staffKind === 'office' && roleKey === 'call_center' ?
      'call_center'
    : input.staffKind;

  try {
    switch (kind) {
      case 'doctor': {
        const row = (await listDoctorStaffAccounts()).find((r) => r.id === id);
        if (!row) throw new EmployeeNotFoundError();
        const saved = await updateDoctorStaffAccount({
          id,
          fullName: row.fullName,
          specialty: row.specialty,
          department: row.department,
          contact: row.contact || undefined,
          code: row.code || undefined,
          roomNumber: row.roomNumber || undefined,
          degree: row.degree || undefined,
          position: row.position || undefined,
          login,
          password: password || undefined,
          isActive: isActiveStatus(row.status),
        });
        return { login: saved.login };
      }
      case 'nurse': {
        const row = (await listNurseStaffAccounts()).find((r) => r.id === id);
        if (!row) throw new EmployeeNotFoundError();
        const saved = await updateNurseStaffAccount({
          id,
          fullName: row.fullName,
          specialty: row.specialty,
          department: row.department,
          contact: row.contact,
          login,
          password: password || undefined,
          isActive: row.isActive,
          staffRole: row.staffRole,
        });
        return { login: saved.login };
      }
      case 'laboratory': {
        const row = (await listLaboratoryStaffAccounts()).find((r) => r.id === id);
        if (!row) throw new EmployeeNotFoundError();
        const saved = await updateLaboratoryStaffAccount({
          id,
          fullName: row.fullName,
          specialty: row.specialty,
          department: row.department,
          login,
          password: password || undefined,
          isActive: row.isActive,
        });
        return { login: saved.login };
      }
      case 'pharmacist': {
        const row = (await listPharmacistStaffAccounts()).find((r) => r.id === id);
        if (!row) throw new EmployeeNotFoundError();
        const saved = await updatePharmacistStaffAccount({
          id,
          fullName: row.fullName,
          specialty: row.specialty,
          department: row.department,
          login,
          password: password || undefined,
          isActive: isActiveStatus(row.status),
        });
        return { login: saved.login };
      }
      case 'kitchen': {
        const row = (await listKitchenStaffAccounts()).find((r) => r.id === id);
        if (!row) throw new EmployeeNotFoundError();
        const saved = await updateKitchenStaffAccount({
          id,
          fullName: row.fullName,
          specialty: row.specialty,
          department: row.department,
          login,
          password: password || undefined,
          isActive: row.isActive,
        });
        return { login: saved.login };
      }
      case 'reception': {
        const row = (await listReceptionStaffAccounts()).find((r) => r.id === id);
        if (!row) throw new EmployeeNotFoundError();
        const saved = await updateReceptionStaffAccount({
          id,
          fullName: row.shortName,
          roleName: row.roleName,
          department: row.department,
          login,
          password: password || undefined,
          email: row.email || undefined,
        });
        return { login: saved.username };
      }
      case 'call_center': {
        const row = (await listCallCenterStaffAccounts()).find((r) => r.id === id);
        if (!row) throw new EmployeeNotFoundError();
        const saved = await updateCallCenterStaffAccount({
          id,
          fullName: row.fullName,
          roleName: row.roleName,
          department: row.department,
          login,
          password: password || undefined,
          phone: row.phone || undefined,
        });
        return { login: saved.login };
      }
      case 'office':
        return { login: await updateAdminCredentials(input, login, password) };
    }
  } catch (error) {
    if (
      error instanceof CredentialsValidationError ||
      error instanceof EmployeeNotFoundError
    ) {
      throw error;
    }
    mapStaffError(error);
  }
  throw new EmployeeNotFoundError();
}
