import { NextResponse, type NextRequest } from 'next/server';
import { chiefTargets, readChief } from '@/lib/chief/access';

/** Bosh shifokor navbaridagi oynalar: Shifokor (/doctor) va har bir filial /kassa-admin. */
export async function GET(request: NextRequest) {
  const chief = await readChief(request);
  if (!chief) return NextResponse.json({ error: 'Faqat bosh shifokor uchun', code: 'not_granted' }, { status: 403 });
  try {
    return NextResponse.json({ user: { name: chief.displayName, role: chief.roleLabel }, targets: await chiefTargets(chief) });
  } catch (error) {
    console.error('[chief/targets]', error);
    return NextResponse.json({ error: 'Server xatosi' }, { status: 500 });
  }
}
