import { PAYMENT_BRANCH_IDS, PAYMENT_METHODS, type PaymentMethod } from './constants';
import { PaymentError, type PaymentFilter } from './repository';
import { parsePeriod, resolveRange } from './period';

/** URL query parametrlarini tekshirib, filtrga aylantiradi. Xato bo'lsa PaymentError(400). */
export function parseFilter(sp: URLSearchParams): PaymentFilter {
  const period = parsePeriod(sp.get('period'));
  if (!period) throw new PaymentError(400, 'period: day | week | month | custom bo‘lsin');

  const range = resolveRange(period, sp.get('from'), sp.get('to'));
  if (!range) throw new PaymentError(400, 'Sana oralig‘i noto‘g‘ri (from ≤ to, YYYY-MM-DD, ≤ 370 kun)');

  const branch = sp.get('branch')?.trim() || null;
  if (branch && branch !== 'all' && !PAYMENT_BRANCH_IDS.includes(branch)) {
    throw new PaymentError(400, 'Filial noto‘g‘ri');
  }

  const methodRaw = sp.get('method')?.trim() || null;
  if (methodRaw && !(PAYMENT_METHODS as readonly string[]).includes(methodRaw)) {
    throw new PaymentError(400, 'Usul noto‘g‘ri');
  }

  const q = sp.get('q')?.trim().slice(0, 100) || null;
  const category = sp.get('category')?.trim().slice(0, 100) || null;

  return {
    from: range.from,
    to: range.to,
    branchId: branch && branch !== 'all' ? branch : null,
    category,
    method: (methodRaw as PaymentMethod | null) ?? null,
    q,
  };
}

export function parsePaging(sp: URLSearchParams): { limit: number; offset: number } {
  const limit = Number(sp.get('limit') ?? 50);
  const offset = Number(sp.get('offset') ?? 0);
  if (!Number.isInteger(limit) || limit < 1) throw new PaymentError(400, 'limit noto‘g‘ri');
  if (!Number.isInteger(offset) || offset < 0) throw new PaymentError(400, 'offset noto‘g‘ri');
  return { limit, offset };
}
