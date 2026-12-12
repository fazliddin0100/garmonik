import { NextRequest, NextResponse } from 'next/server';
import { requireSuperadminApiSession } from '@/lib/server/require-superadmin-api';
import { publicErrorMessage } from '@/lib/server/public-error';
import { isKadrlarRoleKey, normalizeKadrlarRoleKey } from '@/lib/kadrlar/roles';
import { sendTelegramMessage } from '@/lib/telegram/bot';
import { approvedMessage } from '@/lib/telegram/messages';
import { assignMember, listPendingAndMembers, rejectPending } from '@/lib/telegram/store';

export const runtime = 'nodejs';

/** Telegram kutish ro'yxati va tasdiqlangan a'zolar (faqat superadmin). */
export async function GET(request: NextRequest) {
  const session = await requireSuperadminApiSession(request);
  if (!session) return NextResponse.json({ error: 'Ruxsat yo‘q' }, { status: 403 });
  try {
    const data = await listPendingAndMembers();
    return NextResponse.json(data, { headers: { 'cache-control': 'no-store' } });
  } catch (error) {
    return NextResponse.json({ error: publicErrorMessage(error, 'O‘qib bo‘lmadi') }, { status: 500 });
  }
}

/** POST { chatId, fullName, role } — kutish ro'yxatidagi foydalanuvchiga ism va rol belgilaydi. */
export async function POST(request: NextRequest) {
  const session = await requireSuperadminApiSession(request);
  if (!session) return NextResponse.json({ error: 'Ruxsat yo‘q' }, { status: 403 });
  const body = await request.json().catch(() => ({}));
  const chatId = Number(body.chatId);
  const fullName = typeof body.fullName === 'string' ? body.fullName.trim().slice(0, 120) : '';
  const role = typeof body.role === 'string' ? body.role.trim() : '';
  if (!Number.isSafeInteger(chatId) || chatId <= 0) {
    return NextResponse.json({ error: 'Foydalanuvchi noto‘g‘ri' }, { status: 400 });
  }
  if (fullName.length < 3) {
    return NextResponse.json({ error: 'To‘liq ism kiriting' }, { status: 400 });
  }
  // Rol faqat tizimdagi kadrlar ro‘yxatidan olinadi (kassir, buxgalter va boshqalar).
  if (!isKadrlarRoleKey(role)) {
    return NextResponse.json({ error: 'Rol tizim ro‘yxatida yo‘q' }, { status: 400 });
  }
  try {
    await assignMember({ chatId, fullName, role: normalizeKadrlarRoleKey(role), assignedBy: session.login || 'admin' });
    // Xabar yuborilmasa ham tasdiqlash saqlangan bo‘ladi — shuning uchun xato javobga ta’sir qilmaydi.
    try {
      await sendTelegramMessage(chatId, approvedMessage(fullName));
    } catch (error) {
      console.error('telegram approve notify:', error instanceof Error ? error.message : error);
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: publicErrorMessage(error, 'Saqlanmadi') }, { status: 500 });
  }
}

/** DELETE { chatId } — kutish ro'yxatidagi so'rovni rad etadi. */
export async function DELETE(request: NextRequest) {
  const session = await requireSuperadminApiSession(request);
  if (!session) return NextResponse.json({ error: 'Ruxsat yo‘q' }, { status: 403 });
  const body = await request.json().catch(() => ({}));
  const chatId = Number(body.chatId);
  if (!Number.isSafeInteger(chatId) || chatId <= 0) {
    return NextResponse.json({ error: 'Foydalanuvchi noto‘g‘ri' }, { status: 400 });
  }
  try {
    await rejectPending(chatId);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: publicErrorMessage(error, 'O‘chirilmadi') }, { status: 500 });
  }
}
