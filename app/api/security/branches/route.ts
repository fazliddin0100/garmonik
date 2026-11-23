import { publicErrorMessage } from '@/lib/server/public-error';
import { listClinicBranches } from '@/lib/filials/branches';
import { provisionClinicBranch } from '@/lib/filials/provision-branch';
import { requireSuperadminApiSession } from '@/lib/server/require-superadmin-api';
import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const maxDuration = 300;

function publicError(error: unknown, fallback: string): string {
  const message = publicErrorMessage(error, fallback);
  return message.replace(/postgres(?:ql)?:\/\/\S+/gi, '[database]').slice(0, 400);
}

export async function GET(request: NextRequest) {
  const session = await requireSuperadminApiSession(request);
  if (!session) {
    return NextResponse.json({ error: 'Ruxsat yo‘q' }, { status: 403 });
  }

  try {
    const rows = await listClinicBranches();
    return NextResponse.json({
      items: rows.map((row) => ({
        id: row.id,
        name: row.name,
        adminLogin: row.admin_login,
        createdAt: row.created_at,
      })),
    });
  } catch (error) {
    console.error('list branches:', error);
    return NextResponse.json(
      { error: publicError(error, 'Filiallarni olishda xatolik') },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  const session = await requireSuperadminApiSession(request);
  if (!session) {
    return NextResponse.json({ error: 'Ruxsat yo‘q' }, { status: 403 });
  }

  try {
    const body = await request.json();
    const name = typeof body.name === 'string' ? body.name : '';
    const adminLogin = typeof body.adminLogin === 'string' ? body.adminLogin : '';
    const adminPassword =
      typeof body.adminPassword === 'string' ? body.adminPassword : '';

    const created = await provisionClinicBranch({
      name,
      adminLogin,
      adminPassword,
    });

    return NextResponse.json({
      ok: true,
      item: {
        id: created.id,
        name: created.name,
        adminLogin: created.admin_login,
        createdAt: created.created_at,
      },
    });
  } catch (error) {
    console.error('create branch:', error);
    const message = publicError(error, 'Filial yaratilmadi');
    const status = /band|bo‘lishi kerak|belgi/.test(message) ? 400 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
