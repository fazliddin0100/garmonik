import { databaseUrlWithName } from '@/lib/db/database-url';
import { getMainDatabaseUrl } from '@/lib/db/pool';
import { query, queryOne } from '@/lib/db/query';
import {
  enterDatabaseUrl,
  getActiveDatabaseName,
  runWithDatabase,
} from '@/lib/db/request-context';
import { prisma } from '@/lib/kassa/prisma';

export type ClinicBranchRow = {
  id: string;
  name: string;
  database_name: string;
  admin_login: string;
  created_at: string;
};

let tableReady: Promise<void> | null = null;
let listCache: { at: number; rows: ClinicBranchRow[] } | null = null;

async function ensureBranchTable(): Promise<void> {
  if (!tableReady) {
    tableReady = query(
      `create table if not exists public.clinic_branches (
         id uuid primary key default gen_random_uuid(),
         name text not null,
         database_name text not null unique,
         admin_login text not null,
         created_at timestamptz not null default now()
       )`,
    ).then(() => undefined);
  }
  await tableReady;
}

export function invalidateBranchCache(): void {
  listCache = null;
}

export async function listClinicBranches(): Promise<ClinicBranchRow[]> {
  return runWithDatabase(getMainDatabaseUrl(), async () => {
    await ensureBranchTable();
    if (listCache && Date.now() - listCache.at < 15_000) return listCache.rows;
    const result = await query<ClinicBranchRow>(
      `select id, name, database_name, admin_login, created_at
       from public.clinic_branches
       order by created_at desc`,
    );
    listCache = { at: Date.now(), rows: result.rows };
    return result.rows;
  });
}

export async function insertClinicBranch(input: {
  name: string;
  databaseName: string;
  adminLogin: string;
}): Promise<ClinicBranchRow> {
  const row = await runWithDatabase(getMainDatabaseUrl(), async () => {
    await ensureBranchTable();
    const created = await queryOne<ClinicBranchRow>(
      `insert into public.clinic_branches (name, database_name, admin_login)
       values ($1, $2, $3)
       returning id, name, database_name, admin_login, created_at`,
      [input.name, input.databaseName, input.adminLogin],
    );
    if (!created) throw new Error('Filial ro‘yxatga yozilmadi');
    return created;
  });
  invalidateBranchCache();
  return row;
}

async function portalLoginExists(loginNorm: string): Promise<boolean> {
  const row = await queryOne<{ n: number }>(
    `select 1 as n
     from public.portal_user_profiles
     where lower(staff_login) = $1 or lower(auth_email) = $1
     limit 1`,
    [loginNorm],
  );
  return Boolean(row);
}

async function kassaLoginExists(login: string): Promise<boolean> {
  try {
    const user = await prisma.user.findFirst({
      where: { login: { equals: login, mode: 'insensitive' } },
      select: { id: true },
    });
    return Boolean(user);
  } catch {
    return false;
  }
}

export async function loginTakenInAnyDatabase(loginNorm: string): Promise<boolean> {
  const mainUrl = getMainDatabaseUrl();
  const takenOnMain = await runWithDatabase(mainUrl, async () => {
    return (await portalLoginExists(loginNorm)) || (await kassaLoginExists(loginNorm));
  });
  if (takenOnMain) return true;

  const branches = await listClinicBranches();
  for (const branch of branches) {
    const url = databaseUrlWithName(mainUrl, branch.database_name);
    const taken = await runWithDatabase(url, async () => {
      return (await portalLoginExists(loginNorm)) || (await kassaLoginExists(loginNorm));
    });
    if (taken) return true;
  }
  return false;
}

/** Portal login qaysi bazada ekanini topib, joriy so‘rovni shu bazaga ulaydi. */
export async function selectDatabaseForPortalLogin(loginNorm: string): Promise<void> {
  const mainUrl = getMainDatabaseUrl();
  const onMain = await runWithDatabase(mainUrl, () => portalLoginExists(loginNorm));
  if (onMain) {
    enterDatabaseUrl(mainUrl);
    return;
  }

  const branches = await listClinicBranches();
  for (const branch of branches) {
    const url = databaseUrlWithName(mainUrl, branch.database_name);
    const found = await runWithDatabase(url, () => portalLoginExists(loginNorm));
    if (found) {
      enterDatabaseUrl(url);
      return;
    }
  }
  enterDatabaseUrl(mainUrl);
}

/** Kassa login qaysi bazada ekanini topib, joriy so‘rovni shu bazaga ulaydi. */
export async function selectDatabaseForKassaLogin(login: string): Promise<void> {
  const mainUrl = getMainDatabaseUrl();
  const onMain = await runWithDatabase(mainUrl, () => kassaLoginExists(login));
  if (onMain) {
    enterDatabaseUrl(mainUrl);
    return;
  }

  const branches = await listClinicBranches();
  for (const branch of branches) {
    const url = databaseUrlWithName(mainUrl, branch.database_name);
    const found = await runWithDatabase(url, () => kassaLoginExists(login));
    if (found) {
      enterDatabaseUrl(url);
      return;
    }
  }
  enterDatabaseUrl(mainUrl);
}

/** JWT dagi filial bazasini joriy so‘rovga ulaydi. Noma’lum nom asosiy bazada qoladi. */
export async function bindSessionDatabase(databaseName: string | undefined): Promise<void> {
  const mainUrl = getMainDatabaseUrl();
  if (!databaseName) {
    enterDatabaseUrl(mainUrl);
    return;
  }
  const branches = await listClinicBranches();
  const known = branches.some((branch) => branch.database_name === databaseName);
  if (!known) {
    enterDatabaseUrl(mainUrl);
    return;
  }
  enterDatabaseUrl(databaseUrlWithName(mainUrl, databaseName));
}

export function stampDatabaseName<T extends { databaseName?: string }>(session: T): T {
  const databaseName = getActiveDatabaseName();
  if (!databaseName) return session;
  return { ...session, databaseName };
}
