/**
 * Mijozga qaytariladigan xato matni.
 *
 * Kodimiz o'zi tashlagan tushunarli xabarlar (masalan, «Bu login band», parol siyosati) saqlanadi,
 * lekin PostgreSQL / Prisma / tizim xatolari (jadval, ustun, qiymatlar, ichki manzillar) ko'rsatilmaydi —
 * ular faqat server jurnaliga yoziladi.
 */
export function publicErrorMessage(error: unknown, fallback: string): string {
  if (!(error instanceof Error)) return fallback;
  const e = error as Error & { code?: unknown; severity?: unknown; clientVersion?: unknown };
  // pg: 5 belgili SQLSTATE `code` + `severity`; Prisma: `clientVersion`; Node tizim xatolari: `ECONNREFUSED`…
  if (typeof e.severity === 'string' || e.clientVersion !== undefined) return fallback;
  if (typeof e.code === 'string' && (/^[0-9A-Z]{5}$/.test(e.code) || e.code.startsWith('E'))) {
    return fallback;
  }
  const msg = e.message ?? '';
  if (!msg || msg.length > 300) return fallback;
  if (/relation |column |syntax error|duplicate key|violates|ECONN|ETIMEDOUT|prisma|invalid input syntax/i.test(msg)) {
    return fallback;
  }
  return msg;
}
