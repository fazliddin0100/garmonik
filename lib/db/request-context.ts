import { AsyncLocalStorage } from 'node:async_hooks';
import { createRequire } from 'node:module';
import { databaseNameFromUrl } from './database-url';
import { getDatabaseUrl } from './env';

const activeUrl = new AsyncLocalStorage<string>();
const DB_URL = Symbol.for('garmonik.requestDatabaseUrl');

type WorkStore = { getStore?: () => object | undefined };

function requestStore(): Record<symbol, string | undefined> | null {
  try {
    const require = createRequire(`${process.cwd()}/package.json`);
    const mod = require('next/dist/server/app-render/work-unit-async-storage.external') as {
      workUnitAsyncStorage?: WorkStore;
    };
    const store = mod.workUnitAsyncStorage?.getStore?.();
    if (store && typeof store === 'object') {
      return store as Record<symbol, string | undefined>;
    }
  } catch {
    return null;
  }
  return null;
}

export function getActiveDatabaseUrl(): string {
  const fromAls = activeUrl.getStore();
  if (fromAls) return fromAls;
  const marked = requestStore()?.[DB_URL];
  if (marked) return marked;
  return getDatabaseUrl();
}

/** Asosiy bazada `null`. Filial bazasida database nomi. */
export function getActiveDatabaseName(): string | null {
  const active = getActiveDatabaseUrl();
  const main = getDatabaseUrl();
  if (active === main) return null;
  try {
    const activeName = databaseNameFromUrl(active);
    const mainName = databaseNameFromUrl(main);
    return activeName === mainName ? null : activeName;
  } catch {
    return null;
  }
}

export function enterDatabaseUrl(url: string): void {
  const store = requestStore();
  if (store) store[DB_URL] = url;
  activeUrl.enterWith(url);
}

export function runWithDatabase<T>(url: string, fn: () => Promise<T>): Promise<T> {
  const store = requestStore();
  const previous = store?.[DB_URL];
  if (store) store[DB_URL] = url;
  return activeUrl.run(url, async () => {
    try {
      return await fn();
    } finally {
      if (store) store[DB_URL] = previous;
    }
  });
}
