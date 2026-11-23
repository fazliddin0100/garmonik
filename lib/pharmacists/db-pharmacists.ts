import { passwordPolicyError } from '@/lib/auth/password-policy';
import {
  createPortalAuthUser,
  deletePortalAuthUser,
  updatePortalAuthPassword,
} from '@/lib/auth/portal-session';
import {
  findPortalLoginByCredential,
  findStaffProfileByExternalId,
  insertPortalProfile,
  updatePortalProfile,
  type PortalProfileRow,
} from '@/lib/db/portal-profiles';
import { query } from '@/lib/db/query';
import {
  readClinicResourcePayload,
  upsertClinicResourcePayload,
} from '@/lib/db/clinic-json-resources';
import {
  normalizePharmacistRow,
  pharmacistToClinicJson,
  type PharmacistRow,
} from '@/lib/pharmacists/types';
import { getDefaultClinicId } from '@/lib/server/default-clinic';
import { staffAuthEmail } from '@/lib/staff-portal/auth-email';

export type PharmacistStaffInput = {
  id?: string;
  fullName: string;
  specialty: string;
  department?: string;
  login: string;
  password?: string;
  isActive?: boolean;
};

function rowFromProfile(r: PortalProfileRow): PharmacistRow {
  const active = r.is_active;
  return {
    id: r.legacy_external_id || r.user_id,
    code: '',
    fullName: r.display_name,
    specialty: r.role_label?.trim() || 'Farmatsevt',
    degree: '',
    department: r.department?.trim() || '',
    contact: '',
    login: (r.staff_login || r.auth_email).toLowerCase(),
    status: active ? 'Актив' : 'Nofaol',
  };
}

async function syncClinicJsonRow(row: PharmacistRow): Promise<void> {
  const clinicId = await getDefaultClinicId();
  const payload = await readClinicResourcePayload(clinicId, 'pharmacists');
  const existing = Array.isArray(payload) ? payload : [];
  const normalized = existing
    .map(normalizePharmacistRow)
    .filter((x): x is PharmacistRow => x !== null);
  const without = normalized.filter((p) => p.id !== row.id);
  await upsertClinicResourcePayload(clinicId, 'pharmacists', [
    pharmacistToClinicJson(row),
    ...without.map(pharmacistToClinicJson),
  ]);
}

async function removeClinicJsonRow(id: string): Promise<void> {
  const clinicId = await getDefaultClinicId();
  const payload = await readClinicResourcePayload(clinicId, 'pharmacists');
  const existing = Array.isArray(payload) ? payload : [];
  const normalized = existing
    .map(normalizePharmacistRow)
    .filter((x): x is PharmacistRow => x !== null && x.id !== id);
  await upsertClinicResourcePayload(
    clinicId,
    'pharmacists',
    normalized.map(pharmacistToClinicJson),
  );
}

export async function listPharmacistStaffAccounts(): Promise<PharmacistRow[]> {
  const clinicId = await getDefaultClinicId();
  const result = await query<PortalProfileRow>(
    `select user_id, clinic_id, account_kind, auth_email, admin_route_group,
            staff_role, display_name, role_label, staff_login, legacy_external_id,
            department, is_active, created_at
     from public.portal_user_profiles
     where clinic_id = $1
       and account_kind = 'staff'
       and staff_role = 'farmatsevt'
     order by display_name asc`,
    [clinicId],
  );
  return result.rows.map(rowFromProfile);
}

export async function createPharmacistStaffAccount(
  input: PharmacistStaffInput,
): Promise<PharmacistRow> {
  const login = input.login.trim().toLowerCase();
  const password = input.password?.trim() ?? '';
  if (!input.fullName.trim() || !login) {
    throw new Error('F.I.SH va login majburiy');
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

  await insertPortalProfile({
    user_id: created.id,
    clinic_id: clinicId,
    account_kind: 'staff',
    auth_email: email,
    admin_route_group: null,
    staff_role: 'farmatsevt',
    display_name: input.fullName.trim(),
    role_label: input.specialty.trim() || 'Farmatsevt',
    staff_login: login,
    legacy_external_id: id,
    department: (input.department ?? '').trim(),
    is_active: input.isActive ?? true,
  });

  const row: PharmacistRow = {
    id,
    code: '',
    fullName: input.fullName.trim(),
    specialty: input.specialty.trim() || 'Farmatsevt',
    degree: '',
    department: (input.department ?? '').trim(),
    contact: '',
    login,
    status: (input.isActive ?? true) ? 'Актив' : 'Nofaol',
  };
  await syncClinicJsonRow(row);
  return row;
}

export async function updatePharmacistStaffAccount(
  input: PharmacistStaffInput & { id: string },
): Promise<PharmacistRow> {
  const login = input.login.trim().toLowerCase();
  if (!input.fullName.trim() || !login) {
    throw new Error('F.I.SH va login majburiy');
  }

  const profile = await findStaffProfileByExternalId(input.id);
  if (!profile || profile.staff_role !== 'farmatsevt') {
    throw new Error('Xodim topilmadi');
  }

  const currentLogin = (profile.staff_login || profile.auth_email).toLowerCase();
  if (login !== currentLogin) {
    const taken = await findPortalLoginByCredential(login);
    if (taken && taken.user_id !== profile.user_id) {
      throw new Error('Bu login band');
    }
  }

  const clinicId = await getDefaultClinicId();
  await updatePortalProfile(clinicId, profile.user_id, {
    display_name: input.fullName.trim(),
    role_label: input.specialty.trim() || 'Farmatsevt',
    department: (input.department ?? '').trim(),
    staff_login: login,
    auth_email: staffAuthEmail(login),
    is_active: input.isActive ?? true,
  });

  const password = input.password?.trim();
  if (password) {
    {
      const weak = passwordPolicyError(password, login);
      if (weak) throw new Error(weak);
    }
    await updatePortalAuthPassword(profile.user_id, password);
  }

  const row: PharmacistRow = {
    id: input.id,
    code: '',
    fullName: input.fullName.trim(),
    specialty: input.specialty.trim() || 'Farmatsevt',
    degree: '',
    department: (input.department ?? '').trim(),
    contact: '',
    login,
    status: (input.isActive ?? true) ? 'Актив' : 'Nofaol',
  };
  await syncClinicJsonRow(row);
  return row;
}

export async function deletePharmacistStaffAccount(id: string): Promise<void> {
  const profile = await findStaffProfileByExternalId(id);
  if (profile?.staff_role === 'farmatsevt') {
    await deletePortalAuthUser(profile.user_id);
  }
  await removeClinicJsonRow(id);
}
