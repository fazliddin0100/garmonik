import 'server-only';
import { getDebtorsGrouped } from '@/lib/kassa/debts';
import {
  getCashierComparison,
  getDailySeries,
  getDateRange,
  getExpenseDailySeries,
  getExpenseReport,
  getRevenueReport,
  mergeFinancialSeries,
} from '@/lib/kassa/reports';
import type { ChiefPeriod } from './overview';
import { safe } from './access';

/* Buxgalter oynasi: bitta filial kassasining batafsil hisobotlari (FAQAT O'QISH).
   Kassa admin (/kassa-admin) ishlatadigan funksiyalarning aynan o'zi. */

const PLATFORM_LABEL: Record<string, string> = {
  CASH: 'Naqd', HUMO: 'Humo', VISA: 'Visa', UZCARD: 'Uzcard', TERMINAL: 'Terminal', CLICK: 'Click', PAYME: 'Payme', CUSTOM: 'Boshqa',
};
const iso = (d: unknown) => (d instanceof Date ? d.toISOString() : String(d ?? ''));
const n = (v: unknown) => (Number.isFinite(Number(v)) ? Number(v) : 0);

export type BranchFinance = {
  revenue: {
    grandTotal: number; grossTotal: number; refundTotal: number; transactionCount: number; averagePayment: number; invoices: number;
    byPlatform: { platform: string; label: string; total: number; count: number }[];
    topServices: { name: string; count: number; total: number }[];
  } | null;
  expenses: {
    total: number; totalCommitted: number; transactionCount: number;
    categories: { name: string; amount: number }[];
    recent: { id: string; amount: number; createdAt: string; payeeName: string; category: string; paymentTypeName: string; createdByName: string }[];
  } | null;
  debtors: { count: number; totalDebt: number; top: { patientId: string; fullName: string; phone: string | null; totalAmount: number; paidAmount: number; balanceDue: number; invoices: number }[] } | null;
  cashiers: { cashierId: string; cashierName: string; total: number; count: number }[] | null;
  daily: { date: string; kirim: number; chiqim: number; foyda: number }[] | null;
  notes: string[];
};

export async function branchFinance(period: ChiefPeriod): Promise<BranchFinance> {
  const { start, end } = getDateRange(period);
  const notes: string[] = [];
  const note = (l: string, e?: string) => { if (e) notes.push(`${l}: ${e}`); };

  const revenue = await safe(async () => {
    const r = await getRevenueReport({ start, end });
    return {
      grandTotal: n(r.grandTotal), grossTotal: n(r.grossTotal), refundTotal: n(r.refundTotal),
      transactionCount: n(r.transactionCount), averagePayment: n(r.averagePayment), invoices: n(r.invoices),
      byPlatform: Object.entries(r.byPlatform as Record<string, { total: number; count: number }>)
        .map(([platform, v]) => ({ platform, label: PLATFORM_LABEL[platform] ?? platform, total: n(v.total), count: n(v.count) }))
        .filter((x) => x.total > 0 || x.count > 0)
        .sort((a, b) => b.total - a.total),
      topServices: (r.topServices ?? []).map((s: { name: string; count: number; total: number }) => ({ name: s.name, count: n(s.count), total: n(s.total) })),
    };
  });
  note('Tushum', revenue.error);

  const expenses = await safe(async () => {
    const e = await getExpenseReport(start, end);
    const hist = (e.paymentHistory ?? []) as Array<Record<string, unknown>>;
    return {
      total: n(e.total), totalCommitted: n(e.totalCommitted), transactionCount: n(e.transactionCount),
      categories: (e.categoryBreakdown ?? []).map((c: { name: string; amount: number }) => ({ name: c.name, amount: n(c.amount) })),
      recent: hist
        .slice()
        .sort((a, b) => new Date(iso(b.createdAt)).getTime() - new Date(iso(a.createdAt)).getTime())
        .slice(0, 30)
        .map((p) => ({
          id: String(p.id ?? ''), amount: n(p.amount), createdAt: iso(p.createdAt), payeeName: String(p.payeeName ?? ''),
          category: String(p.categoryDetail || p.category || ''), paymentTypeName: String(p.paymentTypeName ?? ''), createdByName: String(p.createdByName ?? ''),
        })),
    };
  });
  note('Xarajatlar', expenses.error);

  const debtors = await safe(async () => {
    const list = await getDebtorsGrouped();
    const rows = list.map((d) => ({
      patientId: d.patientId, fullName: d.fullName, phone: d.phone ?? null,
      totalAmount: n(d.totalAmount), paidAmount: n(d.paidAmount), balanceDue: n(d.balanceDue), invoices: d.invoices.length,
    })).sort((a, b) => b.balanceDue - a.balanceDue);
    return { count: rows.length, totalDebt: rows.reduce((s, r) => s + r.balanceDue, 0), top: rows.slice(0, 50) };
  });
  note('Qarzdorlar', debtors.error);

  const cashiers = await safe(async () =>
    (await getCashierComparison(start, end)).map((c) => ({ cashierId: c.cashierId, cashierName: c.cashierName, total: n(c.total), count: n(c.count) }))
      .sort((a, b) => b.total - a.total),
  );
  note('Kassirlar', cashiers.error);

  const daily = await safe(async () => mergeFinancialSeries(await getDailySeries(start, end), await getExpenseDailySeries(start, end)));
  note('Kunlik grafik', daily.error);

  return { revenue: revenue.value, expenses: expenses.value, debtors: debtors.value, cashiers: cashiers.value, daily: daily.value, notes };
}
