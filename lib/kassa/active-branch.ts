import 'server-only';
import { cookies } from 'next/headers';
import { SESSION_COOKIE_NAME } from '@/lib/auth/session-cookie';
import { verifySessionToken } from '@/lib/auth/session-jwt';
import { listClinicBranches } from '@/lib/filials/branches';
import { getBranchName } from './receipt-branding';

/**
 * Joriy sessiya bazasiga mos filial nomi.
 * Filial bazasi bo'lsa — `clinic_branches` dagi nom, asosiy baza bo'lsa — NEXT_PUBLIC_CLINIC_BRANCH.
 */
export async function activeBranchName(): Promise<string> {
  const fallback = getBranchName();
  try {
    const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value;
    const session = token ? await verifySessionToken(token) : null;
    const db = session?.databaseName;
    if (!db) return fallback;
    const row = (await listClinicBranches()).find((b) => b.database_name === db);
    return row?.name.trim() || fallback;
  } catch {
    return fallback;
  }
}
