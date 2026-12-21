import 'server-only';
import { sendTelegramMessageWithId } from '@/lib/telegram/bot';

/** Жамоа — Telegram'га юбориш ёрдамчилари (Garmonik ботининг ўзи, parse_mode йўқ). */
export type Kb = { text: string; callbackData: string }[][];

export const taskKb = (taskId: string): Kb => [[
  { text: '✅ Ҳа', callbackData: `jt:${taskId}:DONE` },
  { text: '🟡 Қисман', callbackData: `jt:${taskId}:PARTIAL` },
  { text: '❌ Йўқ', callbackData: `jt:${taskId}:NOT_DONE` },
]];
export const issueKb = (issueId: string): Kb => [[
  { text: '✅ Ҳал қилдим', callbackData: `ji:${issueId}:ok` },
  { text: '⏳ Яна 1 кун', callbackData: `ji:${issueId}:more` },
  { text: '🆘 Директорга', callbackData: `ji:${issueId}:dir` },
]];
export const promiseKb = (promiseId: string): Kb => [[
  { text: '✅ Бажарилди', callbackData: `jp:${promiseId}:KEPT` },
  { text: '❌ Йўқ', callbackData: `jp:${promiseId}:BROKEN` },
]];
export const confirmKb = (token: string): Kb => [[
  { text: '✅ Тўғри', callbackData: `jc:${token}:yes` },
  { text: '✏️ Нотўғри', callbackData: `jc:${token}:no` },
]];

/** Хабар юборади; chatId йўқ бўлса ёки хато бўлса null. */
export async function sendTo(chatId: number | null | undefined, text: string, kb?: Kb): Promise<number | null> {
  if (!chatId) return null;
  try {
    return await sendTelegramMessageWithId(chatId, text, kb ? { inlineKeyboard: kb } : undefined);
  } catch (e) {
    console.warn('jamoa send:', (e as Error).message);
    return null;
  }
}

export const pause = (ms = 40) => new Promise((r) => setTimeout(r, ms));
