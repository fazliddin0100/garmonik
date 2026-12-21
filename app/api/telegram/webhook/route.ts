import { timingSafeEqual } from 'node:crypto';
import { NextResponse, after, type NextRequest } from 'next/server';
import { runSubmissionCheck } from '@/lib/telegram/submission-check';
import { handleJamoaUpdate } from '@/lib/jamoa/bot';
import { answerCallbackQuery, contactKeyboard, sendTelegramMessage, sendWithMarkup } from '@/lib/telegram/bot';
import {
  addTaskSubmission, addUserMessage, clearReportSession, consumeLinkCode, countMessagesSinceBlock, savePhone,
  findTaskForSubmission, getLinkCategory, getMemberStatus, getReportSession, markBroadcastAcked,
  saveReportSession, setMemberStatus, touchPendingUser,
} from '@/lib/telegram/store';
import {
  AUTO_STOPPED_MESSAGE, BLOCKED_HINT, BLOCKED_MESSAGE_LIMIT, LINK_BAD_CODE, LINK_HELP, LINK_OK, NO_TASK_MESSAGE,
  PENDING_OK, RECEIVED_MESSAGE, STOPPED_MESSAGE, SUSPENDED_MESSAGE, SUBMISSION_OK,
} from '@/lib/telegram/messages';
import {
  FORM_CANCELLED, FORM_FILE_WHILE_OPEN, FORM_INVALID_COUNT, FORM_INVALID_MONEY, formBody, formFor,
  formQuestionText, formStartText, parseStep, stepsFor,
} from '@/lib/telegram/forms';

export const runtime = 'nodejs';

type TgFile = { file_id?: string; file_name?: string; mime_type?: string; file_size?: number };

type TgUpdate = {
  callback_query?: {
    id?: string;
    data?: string;
    from?: { id?: number };
  };
  message?: {
    message_id?: number;
    chat?: { id?: number; type?: string };
    text?: string;
    caption?: string;
    document?: TgFile;
    photo?: (TgFile & { file_size?: number })[];
    reply_to_message?: { message_id?: number };
    contact?: { phone_number?: string; user_id?: number };
    from?: { id?: number; first_name?: string; last_name?: string; username?: string };
  };
};

function secretMatches(provided: string, expected: string): boolean {
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * Telegram webhook. Telegram har bir yangilanishni shu yerga yuboradi.
 * Himoya: `x-telegram-bot-api-secret-token` sarlavhasi TELEGRAM_WEBHOOK_SECRET ga teng bo'lishi shart.
 * Faqat «/start KOD» xabarlarini qayta ishlaydi; boshqa xabarlarga yordam matnini yuboradi.
 */
export async function POST(request: NextRequest) {
  const expected = process.env.TELEGRAM_WEBHOOK_SECRET?.trim();
  const provided = request.headers.get('x-telegram-bot-api-secret-token') ?? '';
  if (!expected || !secretMatches(provided, expected)) {
    return NextResponse.json({ error: 'Ruxsat yo‘q' }, { status: 403 });
  }

  let update: TgUpdate;
  try {
    update = (await request.json()) as TgUpdate;
  } catch {
    return NextResponse.json({ ok: true });
  }

  // Жамоа (бош шифокор жамоаси) боти: чат Жамоа ходимига уланган бўлса — шу ерда қайта ишланади.
  try {
    if (await handleJamoaUpdate(update)) return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('jamoa bot:', error instanceof Error ? error.message : error);
  }

  // Xodim xabar ostidagi «Qabul qildim» tugmasini bosdi.
  const cb = update.callback_query;
  if (cb?.id) {
    const m = /^ack:(\d+)$/.exec(cb.data ?? '');
    const userChatId = cb.from?.id;
    // Avval tugmani darhol tasdiqlaymiz: aks holda Telegram ekranida «yuklanmoqda» belgisi qotib qoladi.
    await answerCallbackQuery(cb.id, m && userChatId ? 'Rahmat, qabul qilindi ✅' : '');
    try {
      if (m && userChatId) {
        await markBroadcastAcked(Number(m[1]), userChatId);
      }
    } catch (error) {
      console.error('telegram callback:', error instanceof Error ? error.message : error);
    }
    return NextResponse.json({ ok: true });
  }

  const chat = update.message?.chat;
  const text = update.message?.text?.trim() ?? '';
  // Telegram qayta urinmasligi uchun doim 200 qaytaramiz.
  if (!chat?.id || chat.type !== 'private') return NextResponse.json({ ok: true });

  try {
    // Xodim «Telefon raqamimni yuborish» tugmasini bosdi: faqat o‘zining raqamini qabul qilamiz.
    const contact = update.message?.contact;
    if (contact) {
      const senderId = update.message?.from?.id;
      if (!contact.phone_number || contact.user_id !== senderId) {
        await sendTelegramMessage(chat.id, 'Faqat o‘zingizning telefon raqamingizni yuboring (📱 tugmasi orqali).');
        return NextResponse.json({ ok: true });
      }
      await savePhone(chat.id, contact.phone_number);
      await sendWithMarkup(chat.id, '✅ Telefon raqamingiz saqlandi. Rahmat!', { remove_keyboard: true });
      return NextResponse.json({ ok: true });
    }

    // Vaqtincha cheklangan foydalanuvchi hech qanday amalni bajara olmaydi.
    const status = await getMemberStatus(chat.id);
    if (status !== 'active') {
      const notice = `${status === 'stopped' ? STOPPED_MESSAGE : SUSPENDED_MESSAGE}\n\n${BLOCKED_HINT}`;
      // Buyruq bo‘lmagan oddiy matn — administratorga yetkaziladi.
      if (text && !text.startsWith('/')) {
        // Bloklangandan keyin ruxsat etilgan xabarlar soni tugasa, foydalanuvchi avtomatik to‘xtatiladi.
        // Ma'lumotlari saqlanadi, administrator uni «Tiklash» orqali qaytarishi mumkin.
        const sent = await countMessagesSinceBlock(chat.id);
        if (sent >= BLOCKED_MESSAGE_LIMIT) {
          // Limit tugagan: xabar saqlanmaydi, faqat to‘xtatish matni yuboriladi.
          if (status !== 'stopped') await setMemberStatus(chat.id, 'stopped', 'avtomatik: spam limiti');
          await sendTelegramMessage(chat.id, AUTO_STOPPED_MESSAGE);
          return NextResponse.json({ ok: true });
        }
        const from = update.message?.from;
        const senderName = [from?.first_name, from?.last_name].filter(Boolean).join(' ');
        await addUserMessage(chat.id, senderName, from?.username ?? '', text);
        await sendTelegramMessage(chat.id, RECEIVED_MESSAGE);
      } else {
        await sendTelegramMessage(chat.id, notice);
      }
      return NextResponse.json({ ok: true });
    }
    // Xodim topshiriqqa javobi: matn, Word/PDF/Excel fayl yoki rasm (buyruq bo‘lmasa).
    const msg = update.message;
    const bodyText = (msg?.text ?? msg?.caption ?? '').trim();
    const hasFile = Boolean(msg?.document || (msg?.photo?.length ?? 0) > 0);

    // Davom etayotgan qat’iy forma: xabar savolga javob sifatida qabul qilinadi.
    const sess = await getReportSession(chat.id);
    if (sess) {
      if (text === '/bekor') {
        await clearReportSession(chat.id);
        await sendTelegramMessage(chat.id, FORM_CANCELLED);
        return NextResponse.json({ ok: true });
      }
      if (hasFile) {
        await sendTelegramMessage(chat.id, FORM_FILE_WHILE_OPEN);
        return NextResponse.json({ ok: true });
      }
      const steps = stepsFor(sess.kind);
      if (steps && text && !text.startsWith('/')) {
        const step = steps[sess.step];
        const value = parseStep(step, text);
        if (value === null) {
          await sendTelegramMessage(chat.id, step.kind === 'money' ? FORM_INVALID_MONEY : FORM_INVALID_COUNT);
          return NextResponse.json({ ok: true });
        }
        const data = { ...sess.data, [step.key]: value };
        const next = sess.step + 1;
        if (next < steps.length) {
          await saveReportSession(chat.id, { ...sess, step: next, data });
          await sendTelegramMessage(chat.id, formQuestionText(steps, next));
          return NextResponse.json({ ok: true });
        }
        // Barcha savollar tugadi: forma bitta topshiriq javobi sifatida saqlanadi.
        const from = msg?.from;
        const userName = [from?.first_name, from?.last_name].filter(Boolean).join(' ') || from?.username || '';
        const submissionId = await addTaskSubmission({
          broadcastId: sess.broadcastId, chatId: chat.id, userName, kind: 'text', body: formBody(steps, data), form: data,
        });
        await clearReportSession(chat.id);
        await sendTelegramMessage(chat.id, SUBMISSION_OK);
        if (process.env.ANTHROPIC_API_KEY?.trim()) {
          after(() =>
            runSubmissionCheck(submissionId, 'avtomatik').catch((error) =>
              console.error('auto submission check:', error instanceof Error ? error.message : error),
            ),
          );
        }
        return NextResponse.json({ ok: true });
      }
    }

    if (msg && (hasFile || (bodyText && !bodyText.startsWith('/')))) {
      const taskId = await findTaskForSubmission(chat.id, msg.reply_to_message?.message_id ?? null);
      if (!taskId) {
        await sendTelegramMessage(chat.id, hasFile ? NO_TASK_MESSAGE : LINK_HELP);
        return NextResponse.json({ ok: true });
      }
      // Kassir matnli javobi qat’iy forma orqali yuboriladi: birinchi xabardan keyin savollar boshlanadi.
      const form = hasFile ? null : formFor((await getLinkCategory(chat.id)) ?? '');
      if (form) {
        await saveReportSession(chat.id, { broadcastId: taskId, kind: form.kind, step: 0, data: {} });
        await sendTelegramMessage(chat.id, formStartText(form.steps));
        return NextResponse.json({ ok: true });
      }
      const from = msg.from;
      const userName = [from?.first_name, from?.last_name].filter(Boolean).join(' ') || from?.username || '';
      let kind: 'text' | 'document' | 'photo' = 'text';
      let fileId: string | null = null;
      let fileName = '';
      let mimeType = '';
      let fileSize: number | null = null;
      if (msg.document) {
        kind = 'document';
        fileId = msg.document.file_id ?? null;
        fileName = msg.document.file_name ?? 'fayl';
        mimeType = msg.document.mime_type ?? '';
        fileSize = msg.document.file_size ?? null;
      } else if (msg.photo?.length) {
        const largest = msg.photo[msg.photo.length - 1];
        kind = 'photo';
        fileId = largest.file_id ?? null;
        fileName = 'rasm.jpg';
        mimeType = 'image/jpeg';
        fileSize = largest.file_size ?? null;
      }
      const submissionId = await addTaskSubmission({
        broadcastId: taskId, chatId: chat.id, userName, kind, body: bodyText, fileId, fileName, mimeType, fileSize,
      });
      await sendTelegramMessage(chat.id, SUBMISSION_OK);
      // AI tekshiruvi javob qaytgandan keyin fonda ishlaydi (Telegram ni kutdirmaydi).
      if (process.env.ANTHROPIC_API_KEY?.trim()) {
        after(() =>
          runSubmissionCheck(submissionId, 'avtomatik').catch((error) =>
            console.error('auto submission check:', error instanceof Error ? error.message : error),
          ),
        );
      }
      return NextResponse.json({ ok: true });
    }

    const match = /^\/start(?:@\w+)?\s+(\d{6})$/.exec(text);
    if (match) {
      const linked = await consumeLinkCode(match[1], chat.id);
      if (linked) await sendWithMarkup(chat.id, LINK_OK, contactKeyboard());
      else await sendTelegramMessage(chat.id, LINK_BAD_CODE);
    } else if (/^\/start(?:@\w+)?$/.test(text)) {
      // Kodsiz /start — foydalanuvchi kutish ro'yxatiga tushadi, admin Security Center da tasdiqlaydi.
      const from = update.message?.from;
      const tgName = [from?.first_name, from?.last_name].filter(Boolean).join(' ');
      const isNew = await touchPendingUser(chat.id, tgName, from?.username ?? '');
      await sendWithMarkup(chat.id, PENDING_OK, contactKeyboard());
      // Birinchi marta kirgan foydalanuvchi haqida adminlarga xabar. Takroriy /start spam qilmaydi.
      if (isNew) {
        const adminIds = (process.env.TELEGRAM_ADMIN_CHAT_IDS ?? '')
          .split(',')
          .map((x) => x.trim())
          .filter((x) => /^\d+$/.test(x));
        const text =
          `🆕 Yangi foydalanuvchi botga kirdi\n` +
          `Ism: ${tgName || '—'}\n` +
          `Username: ${from?.username ? '@' + from.username : '—'}\n` +
          `Chat ID: ${chat.id}\n\n` +
          `Security Center → Kutilayotganlar bo‘limida tasdiqlang.`;
        for (const id of adminIds) {
          await sendTelegramMessage(Number(id), text);
        }
      }
    } else {
      await sendTelegramMessage(chat.id, LINK_HELP);
    }
  } catch (error) {
    console.error('telegram webhook:', error instanceof Error ? error.message : error);
  }
  return NextResponse.json({ ok: true });
}
