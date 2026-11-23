/**
 * Asosiy bazada super admin hisobini yaratadi yoki parolini yangilaydi.
 * VPS da `git pull` dan keyin `npm run deploy:setup-db` shu scriptni chaqiradi.
 *
 *   npm run db:ensure-superadmin
 *
 * Garmonik Plus Klinik — Super administrator
 */

import { config } from 'dotenv';
import { randomBytes } from 'crypto';

config({ path: '.env.local' });
config({ path: '.env' });

import { createPortalAuthUser, updatePortalAuthPassword } from '@/lib/auth/portal-session';
import { closePool } from '@/lib/db/pool';
import { insertPortalProfile } from '@/lib/db/portal-profiles';
import { query, queryOne } from '@/lib/db/query';

const LOGIN = 'superadmin';
/**
 * `SUPERADMIN_PASSWORD` berilsa — parol shu qiymatga o'rnatiladi.
 * Berilmasa: mavjud super admin paroliga TEGILMAYDI (har deployda parol yo'qolmasligi uchun);
 * super admin hali yo'q bo'lsa — tasodifiy parol yaratilib, bir marta konsolga chiqariladi.
 */
const ENV_PASSWORD = process.env.SUPERADMIN_PASSWORD?.trim() || '';
const EMAIL = 'superadmin@garmonik.admin.local';
const ROLE_LABEL = 'Super administrator';
const ROUTE_GROUP = 'superadmin';

type ProfileHit = {
  user_id: string;
  clinic_id: string;
  auth_email: string;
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

async function findSuperadmin(): Promise<ProfileHit | null> {
  return queryOne<ProfileHit>(
    `select user_id, clinic_id, auth_email
     from public.portal_user_profiles
     where lower(staff_login) = $1
        or lower(auth_email) = $2
     order by case when lower(staff_login) = $1 then 0 else 1 end
     limit 1`,
    [LOGIN, EMAIL],
  );
}

async function markSuperadmin(profile: ProfileHit): Promise<void> {
  const email = profile.auth_email?.trim() || EMAIL;
  if (ENV_PASSWORD) {
    await updatePortalAuthPassword(profile.user_id, ENV_PASSWORD);
  }
  await query(
    `update public.portal_user_profiles
     set account_kind = 'admin',
         auth_email = $3,
         staff_login = $4,
         display_name = 'Super Admin',
         role_label = $5,
         admin_route_group = $6,
         is_active = true,
         updated_at = now()
     where user_id = $1 and clinic_id = $2`,
    [profile.user_id, profile.clinic_id, email, LOGIN, ROLE_LABEL, ROUTE_GROUP],
  );
}

async function main(): Promise<void> {
  if (!process.env.DATABASE_URL?.trim()) {
    console.error('DATABASE_URL topilmadi');
    process.exit(1);
  }

  const clinicId = await ensureClinicId();
  const existing = await findSuperadmin();

  if (existing) {
    await markSuperadmin(existing);
    console.log(
      ENV_PASSWORD ?
        `Super admin yangilandi: login=${LOGIN} (parol SUPERADMIN_PASSWORD dan)`
      : `Super admin mavjud: login=${LOGIN} (parol o'zgartirilmadi)`,
    );
    return;
  }

  const password = ENV_PASSWORD || randomBytes(12).toString('base64url');
  const user = await createPortalAuthUser({ email: EMAIL, password });
  await insertPortalProfile({
    user_id: user.id,
    clinic_id: clinicId,
    account_kind: 'admin',
    auth_email: EMAIL,
    staff_login: LOGIN,
    display_name: 'Super Admin',
    role_label: ROLE_LABEL,
    admin_route_group: ROUTE_GROUP,
    is_active: true,
  });
  console.log(`Super admin yaratildi: login=${LOGIN}`);
  if (!ENV_PASSWORD) {
    console.log(`  Vaqtinchalik parol: ${password}`);
    console.log("  Kirgandan so'ng parolni almashtiring (yoki .env ga SUPERADMIN_PASSWORD yozib, qayta ishga tushiring).");
  }
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => closePool());
