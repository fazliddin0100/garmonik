/**
 * Yetkazuvchi (Ta'minot) akkauntini yaratadi yoki parolini yangilaydi.
 *
 *   npx tsx scripts/ensure-yetkazuvchi.ts
 *
 * Login:  yetkazuvchi
 * Parol:  yetkazuvchi123
 */

import { config } from 'dotenv';
import { randomBytes } from 'crypto';

config({ path: '.env.local' });
config({ path: '.env' });

import { createPortalAuthUser, updatePortalAuthPassword } from '@/lib/auth/portal-session';
import { closePool } from '@/lib/db/pool';
import { queryOne } from '@/lib/db/query';
import { insertPortalProfile } from '@/lib/db/portal-profiles';
import { staffAuthEmail } from '@/lib/staff-portal/auth-email';

const LOGIN = 'yetkazuvchi';
const PASSWORD = process.env.YETKAZUVCHI_PASSWORD || randomBytes(16).toString('hex');
const EMAIL = staffAuthEmail(LOGIN);
const ROLE_LABEL = "Ta'minot va xarid";
const ROUTE_GROUP = 'supply';

type ProfileHit = {
  user_id: string;
  clinic_id: string;
};

async function ensureClinicId(): Promise<string> {
  const existing = await queryOne<{ id: string }>(
    `select id from public.clinics order by created_at asc limit 1`,
  );
  if (existing?.id) return existing.id;

  const created = await queryOne<{ id: string }>(
    `insert into public.clinics (name) values ($1) returning id`,
    ['Garmonik'],
  );
  if (!created?.id) throw new Error('Klinika yaratilmadi');
  return created.id;
}

async function findYetkazuvchi(): Promise<ProfileHit | null> {
  return queryOne<ProfileHit>(
    `select user_id, clinic_id
     from public.portal_user_profiles
     where lower(staff_login) = $1
     limit 1`,
    [LOGIN],
  );
}

async function main(): Promise<void> {
  if (!process.env.DATABASE_URL?.trim()) {
    console.error('DATABASE_URL topilmadi');
    process.exit(1);
  }

  const clinicId = await ensureClinicId();
  const existing = await findYetkazuvchi();

  if (existing) {
    await updatePortalAuthPassword(existing.user_id, PASSWORD);
    await queryOne(
      `update public.portal_user_profiles
       set account_kind = 'admin',
           auth_email = $3,
           staff_login = $4,
           display_name = 'Yetkazuvchi',
           role_label = $5,
           admin_route_group = $6,
           legacy_external_id = coalesce(legacy_external_id, $4),
           is_active = true,
           updated_at = now()
       where user_id = $1 and clinic_id = $2
       returning user_id`,
      [existing.user_id, existing.clinic_id, EMAIL, LOGIN, ROLE_LABEL, ROUTE_GROUP],
    );
    console.log(`Yetkazuvchi yangilandi: login=${LOGIN}`);
    return;
  }

  const user = await createPortalAuthUser({ email: EMAIL, password: PASSWORD });
  await insertPortalProfile({
    user_id: user.id,
    clinic_id: clinicId,
    account_kind: 'admin',
    auth_email: EMAIL,
    staff_login: LOGIN,
    display_name: 'Yetkazuvchi',
    role_label: ROLE_LABEL,
    admin_route_group: ROUTE_GROUP,
    legacy_external_id: LOGIN,
    department: "Ta'minot",
    is_active: true,
  });
  console.log(`Yetkazuvchi yaratildi: login=${LOGIN}`);
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => closePool());
