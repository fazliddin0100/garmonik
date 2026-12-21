import 'server-only';

type SendOptions = {
  /** Xabar ostidagi tugmalar (Telegram inline_keyboard). */
  inlineKeyboard?: { text: string; callbackData: string }[][];
};

function botUrl(method: string): string {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  if (!token) throw new Error('TELEGRAM_BOT_TOKEN sozlanmagan');
  return `https://api.telegram.org/bot${token}/${method}`;
}

/** Xabar yuboradi va Telegram message_id ni qaytaradi (yuborilmasa null). */
export async function sendTelegramMessageWithId(
  chatId: number | string, text: string, options?: SendOptions,
): Promise<number | null> {
  const replyMarkup = options?.inlineKeyboard
    ? {
        inline_keyboard: options.inlineKeyboard.map((row) =>
          row.map((b) => ({ text: b.text, callback_data: b.callbackData })),
        ),
      }
    : undefined;
  const res = await fetch(botUrl('sendMessage'), {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      chat_id: chatId,
      text,
      disable_web_page_preview: true,
      ...(replyMarkup ? { reply_markup: replyMarkup } : {}),
    }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) {
    console.error('telegram sendMessage failed:', res.status);
    return null;
  }
  const j = (await res.json().catch(() => ({}))) as { result?: { message_id?: number } };
  return j.result?.message_id ?? 0;
}

/** Xabar yuboradi (true/false). */
export async function sendTelegramMessage(chatId: number | string, text: string, options?: SendOptions): Promise<boolean> {
  return (await sendTelegramMessageWithId(chatId, text, options)) !== null;
}

/** Telegram file_id bo‘yicha yuklab olish havolasini oladi (getFile). Havola bir soat amal qiladi. */
export async function getTelegramFileUrl(fileId: string): Promise<string | null> {
  const j = (await fetch(botUrl('getFile'), {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ file_id: fileId }),
    signal: AbortSignal.timeout(10_000),
  }).then((r) => r.json())) as { ok?: boolean; result?: { file_path?: string } };
  const path = j.ok ? j.result?.file_path : undefined;
  if (!path) return null;
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  return `https://api.telegram.org/file/bot${token}/${path}`;
}

/** Tugma bosilganini Telegram ga tasdiqlaydi (foydalanuvchi ekranidagi «yuklanmoqda» belgisini yo‘qotadi). */
export async function answerCallbackQuery(callbackQueryId: string, text: string): Promise<void> {
  await fetch(botUrl('answerCallbackQuery'), {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ callback_query_id: callbackQueryId, text }),
    signal: AbortSignal.timeout(10_000),
  }).catch(() => undefined);
}

/** Telegram: «Telefon raqamimni yuborish» tugmasi (request_contact). */
export function contactKeyboard() {
  return {
    keyboard: [[{ text: '📱 Telefon raqamimni yuborish', request_contact: true }]],
    resize_keyboard: true,
    one_time_keyboard: true,
  };
}

/** Matn va ixtiyoriy reply_markup (klaviatura) bilan xabar yuboradi. */
export async function sendWithMarkup(chatId: number | string, text: string, replyMarkup: unknown): Promise<boolean> {
  const res = await fetch(botUrl('sendMessage'), {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ chat_id: chatId, text, reply_markup: replyMarkup }),
    signal: AbortSignal.timeout(10_000),
  });
  return res.ok;
}

/** Юборилган хабар матнини ўзгартиради (тугмаларни олиб ташлаш учун ҳам). Хатода false. */
export async function editTelegramMessage(chatId: number | string, messageId: number, text: string): Promise<boolean> {
  try {
    const res = await fetch(botUrl('editMessageText'), {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, message_id: messageId, text }),
      signal: AbortSignal.timeout(10_000),
    });
    return res.ok;
  } catch {
    return false;
  }
}

/** Хабар остидаги тугмаларни олиб ташлайди. */
export async function clearTelegramKeyboard(chatId: number | string, messageId: number): Promise<void> {
  try {
    await fetch(botUrl('editMessageReplyMarkup'), {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, message_id: messageId, reply_markup: { inline_keyboard: [] } }),
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    /* муҳим эмас */
  }
}
