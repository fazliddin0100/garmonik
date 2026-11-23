import { createRateLimiter } from '@/lib/server/client-ip';

/**
 * AI so'rovlari pullik — bitta hisobdan cheksiz chaqirishning (o'g'irlangan sessiya, skript)
 * oldini olish uchun: har bir foydalanuvchiga soatiga 60 ta va sutkasiga 400 ta so'rov.
 */
const perHour = createRateLimiter({ windowMs: 60 * 60 * 1000, max: 60 });
const perDay = createRateLimiter({ windowMs: 24 * 60 * 60 * 1000, max: 400 });

export function allowAiRequest(userId: string): boolean {
  return perHour(userId) && perDay(userId);
}
