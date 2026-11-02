/**
 * Import parsed Gormonik lab prices JSON into lab_price_items.
 * 1) python scripts/parse-gormonik-lab-prices.py
 * 2) npx tsx scripts/import-lab-price-pdf.ts --replace
 */
import { config } from 'dotenv';
import { readFileSync } from 'fs';
import { join } from 'path';
import pg from 'pg';
import { getSslConfigForDatabaseUrl } from '@/lib/db/connection';
import { databaseUrlWithName } from '@/lib/db/database-url';

config({ path: '.env.local' });
config({ path: '.env' });

type CatalogItem = { name: string; price: number; group_name: string; prep: string };

const LAB_SCHEMA_SQL = `
create table if not exists public.lab_price_items (
  id          uuid primary key default gen_random_uuid(),
  clinic_id   uuid not null references public.clinics (id) on delete cascade,
  name        text not null,
  price       numeric(12, 2) not null default 0,
  group_name  text not null default 'Boshqa',
  prep        text not null default '',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists lab_price_items_clinic_id on public.lab_price_items (clinic_id);
create index if not exists lab_price_items_clinic_name on public.lab_price_items (clinic_id, lower(name));
`;

async function importIntoUrl(url: string, label: string, items: CatalogItem[], replace: boolean) {
  const client = new pg.Client({ connectionString: url, ssl: getSslConfigForDatabaseUrl(url) });
  await client.connect();
  try {
    const clinicsExist = await client.query(`select to_regclass('public.clinics') as exists`);
    if (!clinicsExist.rows[0]?.exists) {
      console.log(`skip ${label}: clinics yo‘q`);
      return;
    }
    await client.query(LAB_SCHEMA_SQL);
    const clinics = await client.query<{ id: string; name: string }>(
      `select id, name from public.clinics order by name`,
    );
    for (const clinic of clinics.rows) {
      if (replace) {
        await client.query(`delete from public.lab_price_items where clinic_id = $1`, [clinic.id]);
      }
      let inserted = 0;
      for (const item of items) {
        if (!replace) {
          const existing = await client.query(
            `select 1 from public.lab_price_items
             where clinic_id = $1 and lower(name) = lower($2) limit 1`,
            [clinic.id, item.name],
          );
          if (existing.rowCount) continue;
        }
        await client.query(
          `insert into public.lab_price_items (clinic_id, name, price, group_name, prep)
           values ($1, $2, $3, $4, $5)`,
          [clinic.id, item.name, item.price, item.group_name || 'Boshqa', item.prep || ''],
        );
        inserted += 1;
      }
      console.log(`${label} / ${clinic.name}: +${inserted}`);
    }
  } finally {
    await client.end();
  }
}

async function main() {
  const replace = process.argv.includes('--replace');
  const jsonPath = join(process.cwd(), 'scripts', 'gormonik-lab-prices.json');
  const items = JSON.parse(readFileSync(jsonPath, 'utf8')) as CatalogItem[];
  if (!Array.isArray(items) || !items.length) throw new Error('gormonik-lab-prices.json bo‘sh');

  const mainUrl = process.env.DATABASE_URL?.trim();
  if (!mainUrl) throw new Error('DATABASE_URL topilmadi');

  console.log(`${items.length} ta lab narxi import qilinadi…`);
  const urls: { label: string; url: string }[] = [{ label: 'main', url: mainUrl }];

  const maintNames = ['postgres', 'template1'];
  let maint: pg.Client | null = null;
  for (const name of maintNames) {
    const client = new pg.Client({
      connectionString: databaseUrlWithName(mainUrl, name),
      ssl: getSslConfigForDatabaseUrl(mainUrl),
    });
    try {
      await client.connect();
      maint = client;
      break;
    } catch {
      try { await client.end(); } catch { /* ignore */ }
    }
  }
  if (maint) {
    const dbs = await maint.query<{ datname: string }>(
      `select datname from pg_database
       where datname like 'garmonik_f_%' and datistemplate = false
       order by datname`,
    );
    await maint.end();
    for (const row of dbs.rows) {
      urls.push({ label: row.datname, url: databaseUrlWithName(mainUrl, row.datname) });
    }
  }

  for (const entry of urls) {
    await importIntoUrl(entry.url, entry.label, items, replace);
  }
  console.log('Import tugadi.');
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
