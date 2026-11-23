import { passwordPolicyError } from '@/lib/auth/password-policy';
import {
  createPortalAuthUser,
  deletePortalAuthUser,
  updatePortalAuthPassword,
} from '@/lib/auth/portal-session';
import {
  findPortalLoginByCredential,
  insertPortalProfile,
  updatePortalProfile,
  type PortalProfileRow,
} from '@/lib/db/portal-profiles';
import { query, queryOne } from '@/lib/db/query';
import {
  readClinicResourcePayload,
  upsertClinicResourcePayload,
} from '@/lib/db/clinic-json-resources';
import { getDefaultClinicId } from '@/lib/server/default-clinic';
import { staffAuthEmail } from '@/lib/staff-portal/auth-email';
import { fetchClinicResource, saveClinicResource } from '@/lib/clinic-data/client';
import type { AdminUser } from '@/lib/admins/types';

const PROFILE_COLUMNS = `
  user_id, clinic_id, account_kind, auth_email, admin_route_group,
  staff_role, display_name, role_label, staff_login, legacy_external_id,
  department, is_active, phone, created_at
`;

export type CallCenterStaffMember = {
  id: string;
  fullName: string;
  roleName: string;
  department: string;
  login: string;
  phone: string;
  status: string;
  createdAt?: string;
};

export type CallCenterStaffInput = {
  id?: string;
  fullName: string;
  roleName?: string;
  department?: string;
  login: string;
  password?: string;
  phone?: string;
};

function rowFromProfile(profile: PortalProfileRow): CallCenterStaffMember {
  return {
    id: profile.legacy_external_id || profile.user_id,
    fullName: profile.display_name,
    roleName: profile.role_label?.trim() || 'Call-markaz',
    department: profile.department?.trim() || 'Call-markaz',
    login: (profile.staff_login || profile.auth_email).toLowerCase(),
    phone: profile.phone?.trim() || '',
    status: profile.is_active ? 'Faol' : 'Nofaol',
    createdAt: profile.created_at,
  };
}

export async function listCallCenterStaffAccounts(): Promise<CallCenterStaffMember[]> {
  const clinicId = await getDefaultClinicId();
  const result = await query<PortalProfileRow>(
    `select ${PROFILE_COLUMNS}
     from public.portal_user_profiles
     where clinic_id = $1
       and (
         admin_route_group = 'call_center'
         or staff_role = 'call_center'
         or lower(role_label) like '%call%'
         or lower(role_label) like '%operator%'
       )
     order by created_at desc`,
    [clinicId],
  );

  const list = result.rows.map(rowFromProfile);

  // Check clinic JSON resources fallback
  try {
    const rawAdmins = (await readClinicResourcePayload(clinicId, 'admins')) as AdminUser[] | null;
    if (Array.isArray(rawAdmins)) {
      for (const a of rawAdmins) {
        const rName = (a.roleName || '').toLowerCase();
        if (rName.includes('call') || rName.includes('operator')) {
          const lKey = a.username.toLowerCase();
          if (!list.some((it) => it.login.toLowerCase() === lKey)) {
            list.push({
              id: a.id,
              fullName: `${a.firstName || ''} ${a.lastName || ''} ${a.fatherName || ''}`.trim() || a.username,
              roleName: a.roleName || 'Call-markaz',
              department: ((a as unknown as Record<string, unknown>).department as string) || 'Call-markaz',
              login: lKey,
              phone: a.phone || '',
              status: 'Faol',
            });
          }
        }
      }
    }
  } catch {
    /* ignore fallback error */
  }

  return list;
}

export async function createCallCenterStaffAccount(
  input: CallCenterStaffInput,
): Promise<CallCenterStaffMember> {
  const login = input.login.trim().toLowerCase();
  const password = input.password?.trim() ?? '';
  if (!input.fullName.trim() || !login) {
    throw new Error('F.I.Sh va login majburiy');
  }
  {
    const weak = passwordPolicyError(password, login);
    if (weak) throw new Error(weak);
  }

  const taken = await findPortalLoginByCredential(login);
  if (taken) throw new Error('Bu login band');

  const clinicId = await getDefaultClinicId();
  const id = input.id?.trim() || crypto.randomUUID();
  const email = staffAuthEmail(login);
  const created = await createPortalAuthUser({ email, password });

  const department = input.department?.trim() || 'Call-markaz';
  const roleLabel = input.roleName?.trim() || 'Call-markaz';

  await insertPortalProfile({
    user_id: created.id,
    clinic_id: clinicId,
    account_kind: 'admin',
    auth_email: email,
    admin_route_group: 'call_center',
    staff_role: 'call_center',
    display_name: input.fullName.trim(),
    role_label: roleLabel,
    staff_login: login,
    legacy_external_id: id,
    department: department,
    phone: input.phone?.trim() || null,
    is_active: true,
  });

  return {
    id,
    fullName: input.fullName.trim(),
    roleName: roleLabel,
    department,
    login,
    phone: input.phone?.trim() || '',
    status: 'Faol',
    createdAt: new Date().toISOString(),
  };
}

export async function updateCallCenterStaffAccount(
  input: CallCenterStaffInput & { id: string },
): Promise<CallCenterStaffMember> {
  const login = input.login.trim().toLowerCase();
  if (!input.fullName.trim() || !login) {
    throw new Error('F.I.Sh va login majburiy');
  }

  const clinicId = await getDefaultClinicId();
  const profile = await queryOne<PortalProfileRow>(
    `select ${PROFILE_COLUMNS}
     from public.portal_user_profiles
     where clinic_id = $1 and (user_id = $2 or legacy_external_id = $2)
     limit 1`,
    [clinicId, input.id],
  );

  if (!profile) {
    throw new Error('Call-markaz xodimi topilmadi');
  }

  const currentLogin = (profile.staff_login || profile.auth_email).toLowerCase();
  if (login !== currentLogin) {
    const taken = await findPortalLoginByCredential(login);
    if (taken && taken.user_id !== profile.user_id) {
      throw new Error('Bu login band');
    }
  }

  const department = input.department?.trim() || profile.department || 'Call-markaz';
  const roleLabel = input.roleName?.trim() || profile.role_label || 'Call-markaz';

  await updatePortalProfile(clinicId, profile.user_id, {
    display_name: input.fullName.trim(),
    role_label: roleLabel,
    staff_login: login,
    auth_email: staffAuthEmail(login),
    phone: input.phone?.trim() || profile.phone,
    department,
    is_active: true,
    admin_route_group: 'call_center',
    staff_role: 'call_center',
  });

  const password = input.password?.trim();
  if (password) {
    {
      const weak = passwordPolicyError(password, login);
      if (weak) throw new Error(weak);
    }
    await updatePortalAuthPassword(profile.user_id, password);
  }

  return {
    id: input.id,
    fullName: input.fullName.trim(),
    roleName: roleLabel,
    department,
    login,
    phone: input.phone?.trim() || profile.phone || '',
    status: 'Faol',
  };
}

export async function deleteCallCenterStaffAccount(id: string): Promise<void> {
  const clinicId = await getDefaultClinicId();
  const profile = await queryOne<PortalProfileRow>(
    `select user_id
     from public.portal_user_profiles
     where clinic_id = $1 and (user_id = $2 or legacy_external_id = $2)
     limit 1`,
    [clinicId, id],
  );
  if (profile) {
    await deletePortalAuthUser(profile.user_id);
  }
}
