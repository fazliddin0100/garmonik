import { getVerifiedSessionFromRequest } from '@/lib/auth/request-session';
import { NextRequest, NextResponse } from 'next/server';

/**
 * Edge middleware / klient: cookie → Supabase sessiya → profil.
 */
export async function GET(request: NextRequest) {
  const session = await getVerifiedSessionFromRequest(request);
  if (!session) {
    return NextResponse.json({ kind: 'none' as const }, { status: 200 });
  }
  // Ichki maydonlar (databaseName — filial bazasi nomi, clinicId) mijozga qaytarilmaydi.
  const { databaseName: _db, clinicId: _clinic, ...publicFields } = session as typeof session & {
    databaseName?: string;
    clinicId?: string;
  };
  void _db;
  void _clinic;
  return NextResponse.json(publicFields, { status: 200 });
}
