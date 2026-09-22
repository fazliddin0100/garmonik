import pg from 'pg';
import { getSslConfigForDatabaseUrl } from './connection';
import { getDatabaseUrl } from './env';
import { getActiveDatabaseUrl } from './request-context';

const globalForPg = globalThis as unknown as { pgPools?: Map<string, pg.Pool> };

function poolMap(): Map<string, pg.Pool> {
  if (!globalForPg.pgPools) globalForPg.pgPools = new Map();
  return globalForPg.pgPools;
}

export function getPoolForUrl(connectionString: string): pg.Pool {
  const pools = poolMap();
  const existing = pools.get(connectionString);
  if (existing) return existing;
  const pool = new pg.Pool({
    connectionString,
    ssl: getSslConfigForDatabaseUrl(connectionString),
    max: 10,
  });
  pools.set(connectionString, pool);
  return pool;
}

export function getPool(): pg.Pool {
  return getPoolForUrl(getActiveDatabaseUrl());
}

export async function closePool(): Promise<void> {
  const pools = poolMap();
  await Promise.all([...pools.values()].map((pool) => pool.end()));
  pools.clear();
}

export function getMainDatabaseUrl(): string {
  return getDatabaseUrl();
}
