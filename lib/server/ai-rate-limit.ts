import { createRateLimiter } from '@/lib/server/client-ip';

/**
 * AI so'rovlari pullik — bitta hisobdan cheksiz chaqirishning (o'g'irlangan sessiya, skript)
 * oldini olish uchun: har bir foydalanuvchiga soatiga 120 ta so'rov.
 */
const allow = createRateLimiter({ windowMs: 60 * 60 * 1000, max: 120 });

export function allowAiRequest(userId: string): boolean {
  return allow(userId);
}
