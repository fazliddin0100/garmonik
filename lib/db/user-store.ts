import type { UserStoreName } from '@/lib/user-store/names';
import { readClinicResourcePayload, upsertClinicResourcePayload } from './clinic-json-resources';
import { query } from './query';

const storeKey = (userId: string, name: UserStoreName) => `user:${userId}:${name}`;

export async function readUserStore(
  clinicId: string,
  userId: string,
  name: UserStoreName,
): Promise<unknown | null> {
  return readClinicResourcePayload(clinicId, storeKey(userId, name));
}

export async function writeUserStore(
  clinicId: string,
  userId: string,
  name: UserStoreName,
  payload: unknown,
): Promise<void> {
  if (payload === null || payload === undefined) {
    await query(`delete from public.clinic_json_resources where clinic_id = $1 and key = $2`, [
      clinicId,
      storeKey(userId, name),
    ]);
    return;
  }
  await upsertClinicResourcePayload(clinicId, storeKey(userId, name), payload);
}
