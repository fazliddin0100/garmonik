import { readdirSync, readFileSync } from 'fs';
import { join } from 'path';
import pg from 'pg';
import { getSslConfigForDatabaseUrl } from './connection';

const migrationsDir = join(process.cwd(), 'supabase', 'migrations');

/** Berilgan Postgres URL ga `supabase/migrations` ni qo‘llaydi. */
export async function applyMigrations(url: string): Promise<void> {
  const files = readdirSync(migrationsDir)
    .filter((f) => f.endsWith('.sql'))
    .sort();

  const client = new pg.Client({
    connectionString: url,
    ssl: getSslConfigForDatabaseUrl(url),
  });

  await client.connect();
  try {
    await client.query(`
      create table if not exists public._schema_migrations (
        filename text primary key,
        applied_at timestamptz not null default now()
      );
    `);

    const { rows: applied } = await client.query<{ filename: string }>(
      'select filename from public._schema_migrations',
    );
    const done = new Set(applied.map((r) => r.filename));

    for (const file of files) {
      if (done.has(file)) continue;
      const sql = readFileSync(join(migrationsDir, file), 'utf8');
      await client.query('begin');
      try {
        await client.query(sql);
        await client.query(
          'insert into public._schema_migrations (filename) values ($1)',
          [file],
        );
        await client.query('commit');
      } catch (error) {
        await client.query('rollback');
        const message = error instanceof Error ? error.message : 'migratsiya xatosi';
        throw new Error(`${file}: ${message}`);
      }
    }
  } finally {
    await client.end();
  }
}
