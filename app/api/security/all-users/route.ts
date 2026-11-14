import { listAllUsersAcrossBranches } from '@/lib/security/all-users';
import { requireSuperadminApiSession } from '@/lib/server/require-superadmin-api';
import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';

/** Barcha bazalardagi (asosiy + filiallar) foydalanuvchilar ro‘yxati, filial nomi bilan. */
export async function GET(request: NextRequest) {
  const session = await requireSuperadminApiSession(request);
  if (!session) {
    return NextResponse.json({ error: 'Ruxsat yo‘q' }, { status: 403 });
  }

  try {
    return NextResponse.json(await listAllUsersAcrossBranches());
  } catch (error) {
    console.error('all users:', error instanceof Error ? error.message : error);
    return NextResponse.json(
      { error: 'Foydalanuvchilar ro‘yxatini olishda xatolik' },
      { status: 500 },
    );
  }
}
