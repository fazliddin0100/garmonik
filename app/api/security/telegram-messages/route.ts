import { NextRequest, NextResponse } from 'next/server';
import { requireSuperadminApiSession } from '@/lib/server/require-superadmin-api';
import { publicErrorMessage } from '@/lib/server/public-error';
import { listUserMessages, markUserMessageRead } from '@/lib/telegram/store';

export const runtime = 'nodejs';

/** GET — cheklangan foydalanuvchilar qoldirgan xabarlar (faqat superadmin). */
export async function GET(request: NextRequest) {
  const session = await requireSuperadminApiSession(request);
  if (!session) return NextResponse.json({ error: 'Ruxsat yo‘q' }, { status: 403 });
  try {
    const messages = await listUserMessages();
    return NextResponse.json({ messages }, { headers: { 'cache-control': 'no-store' } });
  } catch (error) {
    return NextResponse.json({ error: publicErrorMessage(error, 'O‘qib bo‘lmadi') }, { status: 500 });
  }
}

/** POST { id } — xabarni o‘qildi deb belgilaydi (faqat superadmin). */
export async function POST(request: NextRequest) {
  const session = await requireSuperadminApiSession(request);
  if (!session) return NextResponse.json({ error: 'Ruxsat yo‘q' }, { status: 403 });
  const body = await request.json().catch(() => ({}));
  const id = Number(body.id);
  if (!Number.isSafeInteger(id) || id <= 0) {
    return NextResponse.json({ error: 'Xabar noto‘g‘ri' }, { status: 400 });
  }
  try {
    await markUserMessageRead(id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: publicErrorMessage(error, 'Saqlanmadi') }, { status: 500 });
  }
}
