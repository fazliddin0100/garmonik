/**
 * Login / parol-tiklash uchun in-memory urinish cheklovi.
 * Bitta jarayon (PM2/Node) ichida ishlaydi — kassa lockout bilan bir xil siyosat.
 */

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MS = 15 * 60 * 1000;

type Bucket = {
  fails: number;
  lockedUntil: number;
  /** Hisoblash oynasi boshlangan vaqt — 15 daqiqadan eski xatolar unutiladi. */
  windowStart: number;
};

const buckets = new Map<string, Bucket>();

function now(): number {
  return Date.now();
}

function pruneIfStale(key: string, bucket: Bucket): void {
  if (bucket.lockedUntil > 0 && bucket.lockedUntil <= now() && bucket.fails === 0) {
    buckets.delete(key);
  }
}

export type AuthRateLimitResult =
  | { ok: true }
  | { ok: false; retryAfterSec: number; error: string };

function checkBucket(key: string): AuthRateLimitResult {
  const bucket = buckets.get(key);
  if (!bucket) return { ok: true };

  if (bucket.lockedUntil > now()) {
    const retryAfterSec = Math.max(
      1,
      Math.ceil((bucket.lockedUntil - now()) / 1000),
    );
    return {
      ok: false,
      retryAfterSec,
      error: `Ko‘p marta noto‘g‘ri urinish. ${Math.ceil(retryAfterSec / 60)} daqiqadan keyin qayta urinib ko‘ring`,
    };
  }

  if (bucket.lockedUntil > 0 && bucket.lockedUntil <= now()) {
    buckets.delete(key);
  }

  return { ok: true };
}

function recordBucket(key: string, maxFails: number): AuthRateLimitResult {
  const existing = buckets.get(key);
  const bucket: Bucket = existing ?? { fails: 0, lockedUntil: 0, windowStart: now() };

  if (bucket.lockedUntil > now()) {
    const retryAfterSec = Math.max(
      1,
      Math.ceil((bucket.lockedUntil - now()) / 1000),
    );
    return {
      ok: false,
      retryAfterSec,
      error: `Ko‘p marta noto‘g‘ri urinish. ${Math.ceil(retryAfterSec / 60)} daqiqadan keyin qayta urinib ko‘ring`,
    };
  }

  if (now() - bucket.windowStart > LOCKOUT_MS) {
    bucket.fails = 0;
    bucket.windowStart = now();
  }
  bucket.fails += 1;
  if (bucket.fails >= maxFails) {
    bucket.lockedUntil = now() + LOCKOUT_MS;
    bucket.fails = 0;
    buckets.set(key, bucket);
    return {
      ok: false,
      retryAfterSec: Math.ceil(LOCKOUT_MS / 1000),
      error: `Ko‘p marta noto'g'ri urinish. ${Math.ceil(LOCKOUT_MS / 60000)} daqiqaga bloklandi`,
    };
  }

  buckets.set(key, bucket);
  pruneIfStale(key, bucket);
  return { ok: true };
}

/**
 * Kalit: `scope|login|ip`. Har bir noto‘g‘ri urinish uch hisoblagichga yoziladi:
 *  - login + IP — 5 ta;
 *  - faqat IP (har xil loginlarga parol «purkash») — 30 ta;
 *  - faqat login (ko‘p IP dan bitta hisobni terish) — 15 ta.
 */
const IP_MAX_FAILS = 30;
const LOGIN_MAX_FAILS = 15;
const SEP = '|';

function relatedKeys(key: string): { key: string; max: number }[] {
  const parts = key.split(SEP);
  if (parts.length !== 3) return [{ key, max: MAX_FAILED_ATTEMPTS }];
  const [scope, login, ip] = parts;
  return [
    { key, max: MAX_FAILED_ATTEMPTS },
    { key: `${scope}${SEP}*${SEP}${ip}`, max: IP_MAX_FAILS },
    { key: `${scope}${SEP}${login}${SEP}*`, max: LOGIN_MAX_FAILS },
  ];
}

function pruneAll(): void {
  if (buckets.size < 10_000) return;
  const t = now();
  for (const [k, b] of buckets) {
    if (b.lockedUntil <= t && t - b.windowStart > LOCKOUT_MS) buckets.delete(k);
  }
  // Hamma bloklarni birdan o'chirmaymiz (aks holda ko'p IP bilan «tozalab» terish mumkin) —
  // faqat eng eski yozuvlarni olib tashlaymiz; faol bloklar saqlanadi.
  for (const [k, b] of buckets) {
    if (buckets.size <= 40_000) break;
    if (b.lockedUntil <= t) buckets.delete(k);
  }
}

export function checkAuthRateLimit(key: string): AuthRateLimitResult {
  for (const k of relatedKeys(key)) {
    const r = checkBucket(k.key);
    if (!r.ok) return r;
  }
  return { ok: true };
}

/** Noto‘g‘ri urinish — chegaradan keyin 15 daqiqa blok. */
export function recordAuthFailure(key: string): AuthRateLimitResult {
  pruneAll();
  let result: AuthRateLimitResult = { ok: true };
  for (const k of relatedKeys(key)) {
    const r = recordBucket(k.key, k.max);
    if (!r.ok && result.ok) result = r;
  }
  return result;
}

export function clearAuthRateLimit(key: string): void {
  // Faqat login+IP hisoblagichi tozalanadi: muvaffaqiyatli kirish IP/login bo‘yicha
  // umumiy hisoblagichni nolga tushirmasin (aks holda o‘z hisobi bilan «tozalab» terish mumkin).
  buckets.delete(key);
}

export function authRateLimitKey(
  scope: string,
  loginNorm: string,
  ip: string,
): string {
  const clean = (v: string) => v.replaceAll(SEP, '_');
  const login = clean(loginNorm.trim().toLowerCase()) || '-';
  const ipPart = clean(ip.trim()) || 'unknown';
  return `${clean(scope)}${SEP}${login}${SEP}${ipPart}`;
}
