import { NextResponse, type NextRequest } from 'next/server';
import { getVerifiedSessionFromRequest } from '@/lib/auth/request-session';
import { isChiefSession } from '@/lib/chief/role';
import { getTashxisContext } from '@/lib/gormonik-tashxis/access';
import { sendTelegramMessageWithId } from '@/lib/telegram/bot';
import {
  addBroadcastRecipients, createBroadcast, listBroadcasts, listLinkedRecipients, type BroadcastRecipientResult,
} from '@/lib/telegram/store';

export const runtime = 'nodejs';

const MAX_LENGTH = 2000;
const MAX_RECIPIENTS = 200;

/** Bosh shifokor (yoki tahrirlash huquqi bor shifokor) uchun ruxsat. Kunlik hisobotlar bilan bir xil qoida. */
async function canBroadcast(request: NextRequest) {
  const s = await getVerifiedSessionFromRequest(request);
  const editor = (await getTashxisContext(request))?.canEdit ?? false;
  return Boolean(s && (editor || isChiefSession(s)));
}

/**
 * GET: botga ulangan faol foydalanuvchilar ro‘yxati.
 * GET ?history=1: yuborilgan xabarlar tarixi (har bir xodimga yetganmi).
 */
export async function GET(request: NextRequest) {
  if (!(await canBroadcast(request))) {
    return NextResponse.json({ error: 'Faqat bosh shifokor uchun', code: 'permission_denied' }, { status: 403 });
  }
  if (request.nextUrl.searchParams.get('history') === '1') {
    try {
      return NextResponse.json({ broadcasts: await listBroadcasts(50) }, { headers: { 'cache-control': 'no-store' } });
    } catch (error) {
      console.error('broadcast history:', error instanceof Error ? error.message : error);
      return NextResponse.json({ error: 'Server xatosi' }, { status: 500 });
    }
  }
  try {
    const recipients = await listLinkedRecipients();
    return NextResponse.json({ recipients }, { headers: { 'cache-control': 'no-store' } });
  } catch (error) {
    console.error('broadcast recipients:', error instanceof Error ? error.message : error);
    return NextResponse.json({ error: 'Server xatosi' }, { status: 500 });
  }
}

/**
 * POST { chatIds: number[], body: string }
 * Tanlangan foydalanuvchilarga botdan xabar yuboradi. Natija: { sent, failed }.
 */
export async function POST(request: NextRequest) {
  const s = await getVerifiedSessionFromRequest(request);
  if (!(await canBroadcast(request))) {
    return NextResponse.json({ error: 'Faqat bosh shifokor uchun', code: 'permission_denied' }, { status: 403 });
  }
  const payload = (await request.json().catch(() => ({}))) as { chatIds?: unknown; body?: unknown; target?: unknown };
  const text = typeof payload.body === 'string' ? payload.body.trim() : '';
  if (text.length < 1 || text.length > MAX_LENGTH) {
    return NextResponse.json({ error: `Xabar 1 dan ${MAX_LENGTH} belgigacha bo‘lishi kerak` }, { status: 400 });
  }
  const chatIds = Array.isArray(payload.chatIds)
    ? [...new Set(payload.chatIds.map(Number).filter((n) => Number.isSafeInteger(n) && n !== 0))]
    : [];
  if (chatIds.length === 0) {
    return NextResponse.json({ error: 'Kamida bitta qabul qiluvchi tanlang' }, { status: 400 });
  }
  if (chatIds.length > MAX_RECIPIENTS) {
    return NextResponse.json({ error: `Bir martada ${MAX_RECIPIENTS} tagacha qabul qiluvchi` }, { status: 400 });
  }

  // Faqat hozir botga ulangan va faol foydalanuvchilarga yuboriladi (qo‘lda yuborilgan chat_id lar tekshiriladi).
  const recipients = await listLinkedRecipients();
  const byId = new Map(recipients.map((r) => [r.chatId, r]));
  const targets = chatIds.filter((id) => byId.has(id));

  // Tarix yozuvi avval yaratiladi: xodim bosadigan «Qabul qildim» tugmasi shu id ni ishlatadi.
  const sentBy = s && 'displayName' in s ? String(s.displayName || s.login || '') : '';
  const target = typeof payload.target === 'string' ? payload.target.slice(0, 40) : 'selected';
  let broadcastId: number | null = null;
  try {
    broadcastId = await createBroadcast({ sentBy, target, body: text });
  } catch (error) {
    console.error('broadcast create:', error instanceof Error ? error.message : error);
  }

  const message = `📢 Bosh shifokor xabari:\n\n${text}`;
  const results: BroadcastRecipientResult[] = [];
  for (const chatId of targets) {
    let messageId: number | null = null;
    try {
      messageId = await sendTelegramMessageWithId(chatId, message, {
        inlineKeyboard: broadcastId ? [[{ text: '✅ Qabul qildim', callbackData: `ack:${broadcastId}` }]] : undefined,
      });
    } catch (error) {
      console.error('broadcast send:', error instanceof Error ? error.message : error);
    }
    results.push({
      chatId, userName: byId.get(chatId)?.userName ?? '', delivered: messageId !== null, messageId,
    });
  }
  const sent = results.filter((r) => r.delivered).length;

  if (broadcastId) {
    try {
      await addBroadcastRecipients(broadcastId, results);
    } catch (error) {
      console.error('broadcast recipients:', error instanceof Error ? error.message : error);
    }
  }

  return NextResponse.json({ ok: true, sent, failed: targets.length - sent, skipped: chatIds.length - targets.length });
}

