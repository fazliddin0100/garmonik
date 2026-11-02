import { getPool } from '@/lib/db/pool';
import { INITIAL_PHARMACY_PRODUCTS } from '@/lib/pharmacy/initial-data';
import importedPharmacyProducts from '@/lib/pharmacy/imported-products.json';
import type { PharmacyProduct } from '@/lib/pharmacy/types';

const CATALOG_VERSION = '20261102';
const catalog = [
  ...INITIAL_PHARMACY_PRODUCTS,
  ...(importedPharmacyProducts as PharmacyProduct[]),
];

/** Katalogni klinika bazasiga faqat bir marta qo‘shadi; mavjud yozuvni yangilamaydi. */
export async function ensureImportedPharmacyCatalog(
  clinicId: string,
): Promise<void> {
  const client = await getPool().connect();
  const marker = `pharmacy_catalog_${CATALOG_VERSION}_${clinicId}`;

  try {
    await client.query('begin');
    await client.query(
      'select pg_advisory_xact_lock(hashtext($1), hashtext($2))',
      ['pharmacy-import-catalog', clinicId],
    );

    const alreadyApplied = await client.query(
      'select 1 from public._schema_migrations where filename = $1 limit 1',
      [marker],
    );
    if (alreadyApplied.rowCount) {
      await client.query('commit');
      return;
    }

    const resource = await client.query<{ payload: unknown }>(
      `select payload from public.clinic_json_resources
       where clinic_id = $1 and key = 'pharmacy-products'
       for update`,
      [clinicId],
    );
    const current = resource.rows[0]?.payload;
    if (current !== undefined && !Array.isArray(current)) {
      throw new Error('Dorilar katalogi bazada massiv ko‘rinishida emas');
    }

    const products = (Array.isArray(current) ? current : []) as PharmacyProduct[];
    const ids = new Set(products.map((product) => product.id));
    let nextRowNum = products.reduce(
      (max, product) => Math.max(max, Number(product.rowNum) || 0),
      0,
    );
    const missing = catalog
      .filter((product) => !ids.has(product.id))
      .map((product) => ({ ...product, rowNum: ++nextRowNum }));

    if (missing.length > 0 || !resource.rowCount) {
      const merged = [...products, ...missing];
      await client.query(
        `insert into public.clinic_json_resources (clinic_id, key, payload, updated_at)
         values ($1, 'pharmacy-products', $2::jsonb, now())
         on conflict (clinic_id, key)
         do update set payload = excluded.payload, updated_at = excluded.updated_at`,
        [clinicId, JSON.stringify(merged)],
      );
    }

    await client.query(
      'insert into public._schema_migrations (filename) values ($1) on conflict do nothing',
      [marker],
    );
    await client.query('commit');
  } catch (error) {
    await client.query('rollback');
    throw error;
  } finally {
    client.release();
  }
}
