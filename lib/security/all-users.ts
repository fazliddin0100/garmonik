import 'server-only';
import { databaseNameFromUrl, databaseUrlWithName } from '@/lib/db/database-url';
import { getMainDatabaseUrl } from '@/lib/db/pool';
import { query } from '@/lib/db/query';
import { runWithDatabase } from '@/lib/db/request-context';
import { listClinicBranches } from '@/lib/filials/branches';

/** Security Center: barcha bazalardagi (asosiy + filiallar) foydalanuvchilar, filial nomi bilan. */

export type AllUsersKind = 'admin' | 'staff' | 'kassa';

export type AllUsersItem = {
  id: string;
  branch: string;
  kind: AllUsersKind;
  login: string;
  fullName: string;
  role: string;
  isActive: boolean;
  createdAt: string | null;
};

export type AllUsersBranch = { name: string; count: number; error?: string };

type PortalRow = {
  user_id: string;
  account_kind: string;
  login: string | null;
  display_name: string | null;
  role: string | null;
  is_active: boolean | null;
  created_at: Date | string | null;
};

type KassaRow = {
  id: string;
  login: string;
  full_name: string | null;
  role: string | null;
  is_active: boolean | null;
  created_at: Date | string | null;
};

function mainBranchName(): string {
  return (process.env.NEXT_PUBLIC_CLINIC_BRANCH || '').trim() || 'Asosiy baza';
}

function iso(value: Date | string | null): string | null {
  if (!value) return null;
  const d = value instanceof Date ? value : new Date(value);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

/** Joriy (runWithDatabase bilan tanlangan) bazadagi foydalanuvchilar. */
async function listUsersInActiveDatabase(branch: string): Promise<AllUsersItem[]> {
  const portal = await query<PortalRow>(
    `select p.user_id,
            p.account_kind,
            coalesce(nullif(p.staff_login, ''), nullif(p.auth_email, ''), u.email) as login,
            p.display_name,
            case when p.account_kind = 'admin' then p.role_label else p.staff_role end as role,
            p.is_active,
            coalesce(p.created_at, u.created_at) as created_at
     from public.portal_user_profiles p
     left join public.app_users u on u.id = p.user_id
     order by p.created_at desc nulls last`,
  );

  const items: AllUsersItem[] = portal.rows.map((row) => ({
    id: `portal:${row.user_id}`,
    branch,
    kind: row.account_kind === 'admin' ? 'admin' : 'staff',
    login: row.login ?? '',
    fullName: row.display_name ?? '',
    role: row.role ?? '',
    isActive: row.is_active !== false,
    createdAt: iso(row.created_at),
  }));

  // Kassa moduli ayrim bazalarda o‘rnatilmagan bo‘lishi mumkin — u holda faqat portal userlar qaytadi.
  try {
    const kassa = await query<KassaRow>(
      `select id, login, full_name, role::text as role, is_active, created_at
       from kassa.users
       order by created_at desc`,
    );
    for (const row of kassa.rows) {
      items.push({
        id: `kassa:${row.id}`,
        branch,
        kind: 'kassa',
        login: row.login,
        fullName: row.full_name ?? '',
        role: row.role ?? '',
        isActive: row.is_active !== false,
        createdAt: iso(row.created_at),
      });
    }
  } catch {
    /* kassa.users jadvali yo‘q */
  }

  return items;
}

export async function listAllUsersAcrossBranches(): Promise<{
  items: AllUsersItem[];
  branches: AllUsersBranch[];
}> {
  const mainUrl = getMainDatabaseUrl();
  let mainDbName = '';
  try {
    mainDbName = databaseNameFromUrl(mainUrl);
  } catch {
    mainDbName = '';
  }

  const rows = await listClinicBranches();
  const targets: { name: string; url: string }[] = [{ name: mainBranchName(), url: mainUrl }];
  for (const row of rows.slice().reverse()) {
    // Asosiy bazaga ishora qiluvchi yozuv ikki marta sanalmasin.
    if (row.database_name === mainDbName) continue;
    targets.push({
      name: row.name.trim() || row.database_name,
      url: databaseUrlWithName(mainUrl, row.database_name),
    });
  }

  const items: AllUsersItem[] = [];
  const branches: AllUsersBranch[] = [];
  for (const target of targets) {
    try {
      const found = await runWithDatabase(target.url, () => listUsersInActiveDatabase(target.name));
      items.push(...found);
      branches.push({ name: target.name, count: found.length });
    } catch (error) {
      console.error('all-users branch:', target.name, error instanceof Error ? error.message : error);
      branches.push({ name: target.name, count: 0, error: 'Bu filial bazasidan o‘qib bo‘lmadi' });
    }
  }

  return { items, branches };
}
