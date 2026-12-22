import { PAYMENT_TZ } from './constants';

export type PaymentPeriod = 'day' | 'week' | 'month' | 'custom';

export type DateRange = { from: string; to: string };

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const MAX_CUSTOM_SPAN_DAYS = 370;

export function isIsoDate(value: unknown): value is string {
  if (typeof value !== 'string' || !ISO_DATE.test(value)) return false;
  return !Number.isNaN(Date.parse(`${value}T00:00:00Z`));
}

/** Toshkent vaqti bo'yicha bugungi sana (YYYY-MM-DD). */
export function tashkentToday(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: PAYMENT_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function daysBetween(from: string, to: string): number {
  const a = Date.parse(`${from}T00:00:00Z`);
  const b = Date.parse(`${to}T00:00:00Z`);
  return Math.round((b - a) / 86_400_000);
}

/**
 * Davrni hisoblaydi (Toshkent vaqti bo'yicha).
 * - day: bugun; week: dushanba → bugun; month: oyning 1-kuni → bugun; custom: from..to.
 * Xato bo'lsa `null` qaytaradi.
 */
export function resolveRange(
  period: PaymentPeriod,
  from?: string | null,
  to?: string | null,
  now: Date = new Date(),
): DateRange | null {
  const today = tashkentToday(now);

  if (period === 'day') return { from: today, to: today };

  if (period === 'week') {
    const dow = (new Date(`${today}T00:00:00Z`).getUTCDay() + 6) % 7; // dushanba = 0
    return { from: addDays(today, -dow), to: today };
  }

  if (period === 'month') return { from: `${today.slice(0, 8)}01`, to: today };

  if (!isIsoDate(from) || !isIsoDate(to)) return null;
  if (from > to) return null;
  if (daysBetween(from, to) > MAX_CUSTOM_SPAN_DAYS) return null;
  return { from, to };
}

export function parsePeriod(value: string | null | undefined): PaymentPeriod | null {
  if (value === null || value === undefined || value === '') return 'day';
  return value === 'day' || value === 'week' || value === 'month' || value === 'custom' ? value : null;
}
