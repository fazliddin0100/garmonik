import 'server-only';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { getPool, getMainDatabaseUrl } from '@/lib/db/pool';
import { runWithDatabase } from '@/lib/db/request-context';

/**
 * Gormonik Жамоа — жадваллар фақат АСОСИЙ базада (бош шифокор ҳамма филиални бир жойдан кўради).
 * SQL манбаи: supabase/migrations/20261221120000_jamoa_team.sql. Биринчи сўровда ўзи яратилади.
 */
export const JAMOA_MIGRATION_FILE = '20261221120000_jamoa_team.sql';

let sqlCache: string | null = null;
function migrationSql(): string {
  if (sqlCache) return sqlCache;
  sqlCache = readFileSync(join(process.cwd(), 'supabase', 'migrations', JAMOA_MIGRATION_FILE), 'utf8');
  return sqlCache;
}

let ready = false;

export async function ensureJamoaSchema(): Promise<void> {
  if (ready) return;
  const client = await getPool().connect();
  try {
    const check = await client.query(`select to_regclass('public.jamoa_audit_log') as t`);
    if (check.rows[0]?.t) {
      ready = true;
      return;
    }
    await client.query('begin');
    try {
      await client.query(`select pg_advisory_xact_lock(hashtext('ensure-jamoa-team'))`);
      await client.query(migrationSql());
      await client.query(`
        create table if not exists public._schema_migrations (
          filename text primary key,
          applied_at timestamptz not null default now()
        );
      `);
      await client.query(
        `insert into public._schema_migrations (filename) values ($1) on conflict (filename) do nothing`,
        [JAMOA_MIGRATION_FILE],
      );
      await client.query('commit');
    } catch (error) {
      await client.query('rollback');
      throw error;
    }
    ready = true;
  } finally {
    client.release();
  }
}

/** Жамоа жадваллари билан ишлаш — ҳар доим асосий базада. */
export function onJamoaDb<T>(fn: () => Promise<T>): Promise<T> {
  return runWithDatabase(getMainDatabaseUrl(), async () => {
    await ensureJamoaSchema();
    return fn();
  });
}
