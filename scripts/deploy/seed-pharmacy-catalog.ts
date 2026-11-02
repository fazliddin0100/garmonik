/**
 * Deploy paytida mavjud klinikalarga dori katalogini bir marta qo‘shadi.
 * Keyingi ishga tushirishlarda qo‘lda o‘chirilgan dorilar qayta tiklanmaydi.
 */

import { config } from 'dotenv';

config({ path: '.env.local' });
config({ path: '.env' });

import { closePool, query } from '@/lib/db';
import { ensureImportedPharmacyCatalog } from '@/lib/pharmacy/ensure-imported-catalog';

async function main(): Promise<void> {
  if (!process.env.DATABASE_URL?.trim()) {
    console.log('[pharmacy-seed] DATABASE_URL yo‘q — o‘tkazildi');
    return;
  }

  const clinics = await query<{ id: string }>(
    'select id from public.clinics order by created_at asc',
  );
  for (const clinic of clinics.rows) {
    await ensureImportedPharmacyCatalog(clinic.id);
  }
  console.log(`[pharmacy-seed] Tekshirildi: ${clinics.rowCount ?? 0} ta klinika`);
}

main()
  .catch((error) => {
    console.error('[pharmacy-seed]', error);
    process.exitCode = 1;
  })
  .finally(() => closePool());
