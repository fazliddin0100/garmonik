/**
 * Mijozning haqiqiy IP manzili.
 *
 * Nginx `X-Real-IP $remote_addr` ni o'zi yozadi — mijoz uni soxtalashtira olmaydi.
 * `X-Forwarded-For` ning BIRINCHI qiymatini esa mijozning o'zi yuborishi mumkin
 * (`$proxy_add_x_forwarded_for` uni saqlab qoladi), shuning uchun undan foydalanilmaydi:
 * aks holda login cheklovi, IP-blok va xavfsizlik jurnali chetlab o'tiladi.
 * `X-Real-IP` bo'lmasa — XFF ning OXIRGI qiymati (uni proksi qo'shgan).
 */
export function clientIpFromHeaders(headers: Headers): string {
  const real = headers.get('x-real-ip')?.trim();
  if (real) return real.slice(0, 64);
  const xff = headers.get('x-forwarded-for');
  if (xff) {
    const parts = xff
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const last = parts[parts.length - 1];
    if (last) return last.slice(0, 64);
  }
  return '';
}

/**
 * Oddiy sirpanuvchi oynali so'rov cheklovchi (bitta Node jarayoni ichida).
 * Xotira cheksiz o'smasligi uchun eskirgan yozuvlar vaqti-vaqti bilan tozalanadi.
 */
export function createRateLimiter(opts: { windowMs: number; max: number; maxKeys?: number }) {
  const buckets = new Map<string, { count: number; resetAt: number }>();
  const maxKeys = opts.maxKeys ?? 20_000;

  function prune(now: number) {
    for (const [k, b] of buckets) if (b.resetAt <= now) buckets.delete(k);
    // Hammasini birdan o'chirish o'rniga — eng eski yozuvlar (Map tartibi = qo'shilish tartibi).
    for (const k of buckets.keys()) {
      if (buckets.size <= maxKeys * 0.8) break;
      buckets.delete(k);
    }
  }

  return function allow(key: string): boolean {
    const now = Date.now();
    if (buckets.size > maxKeys) prune(now);
    const bucket = buckets.get(key);
    if (!bucket || bucket.resetAt <= now) {
      buckets.set(key, { count: 1, resetAt: now + opts.windowMs });
      return true;
    }
    if (bucket.count >= opts.max) return false;
    bucket.count++;
    return true;
  };
}
