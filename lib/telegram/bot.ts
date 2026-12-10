import 'server-only';

/** Telegram Bot API ga xabar yuboradi. Token .env dagi TELEGRAM_BOT_TOKEN dan olinadi. */
export async function sendTelegramMessage(chatId: number | string, text: string): Promise<boolean> {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  if (!token) throw new Error('TELEGRAM_BOT_TOKEN sozlanmagan');
  const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ chat_id: chatId, text, disable_web_page_preview: true }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) {
    console.error('telegram sendMessage failed:', res.status);
    return false;
  }
  return true;
}
