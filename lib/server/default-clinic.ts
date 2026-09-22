import { getMainDatabaseUrl } from '@/lib/db/pool';
import { queryOne } from '@/lib/db/query';
import { getActiveDatabaseUrl } from '@/lib/db/request-context';

const cacheByUrl = new Map<string, string>();

/** Joriy baza (asosiy yoki filial) dagi birinchi klinika. */
export async function getDefaultClinicId(): Promise<string> {
  const url = getActiveDatabaseUrl();
  const cached = cacheByUrl.get(url);
  if (cached) return cached;

  if (url === getMainDatabaseUrl()) {
    const fromEnv = process.env.DEFAULT_CLINIC_ID?.trim();
    if (fromEnv) {
      cacheByUrl.set(url, fromEnv);
      return fromEnv;
    }
  }

  const data = await queryOne<{ id: string }>(
    `select id from public.clinics order by created_at asc limit 1`,
  );
  if (!data?.id) {
    throw new Error(
      'Klinika topilmadi. `npm run db:migrate` va `npm run db:seed` ni bajaring.',
    );
  }
  cacheByUrl.set(url, data.id);
  return data.id;
}

/** Eski nom (Mongo ObjectId o‘rniga uuid string) */
export async function getDefaultClinicObjectId(): Promise<string> {
  return getDefaultClinicId();
}
