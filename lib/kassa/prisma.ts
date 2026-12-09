import { PrismaClient } from ".prisma/kassa-client";
import { getActiveDatabaseUrl } from "@/lib/db/request-context";
import { ensureKassaLedgerSchema } from "./ensure-ledger-schema";

const globalForPrisma = globalThis as unknown as {
  kassaPrismaByUrl?: Map<string, PrismaClient>;
};

function clients(): Map<string, PrismaClient> {
  if (!globalForPrisma.kassaPrismaByUrl) {
    globalForPrisma.kassaPrismaByUrl = new Map();
  }
  return globalForPrisma.kassaPrismaByUrl;
}

function clientForUrl(url: string): PrismaClient {
  const existing = clients().get(url);
  if (existing) return existing;
  const base = new PrismaClient({
    datasources: { db: { url } },
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });
  // Har bir bazada birinchi so'rovdan oldin storno/oy yopish ustunlari borligiga ishonch hosil qilinadi.
  const client = base.$extends({
    query: {
      async $allOperations({ args, query }) {
        await ensureKassaLedgerSchema(url);
        return query(args);
      },
    },
  }) as unknown as PrismaClient;
  clients().set(url, client);
  return client;
}

/** Joriy so‘rov bazasidagi kassa client. */
export const prisma = new Proxy({} as PrismaClient, {
  get(_target, prop) {
    const client = clientForUrl(getActiveDatabaseUrl());
    const value = Reflect.get(client, prop, client) as unknown;
    return typeof value === "function" ? (value as (...args: unknown[]) => unknown).bind(client) : value;
  },
});
