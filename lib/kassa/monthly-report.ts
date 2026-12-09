import type { Prisma } from ".prisma/kassa-client";
import { getMonthRangeFromString } from "./date";
import { getDebtStats } from "./debts";
import { getExpenseDebtStats } from "./expense-debts";
import { prisma } from "./prisma";
import {
  getCashierComparison,
  getDailySeries,
  getExpenseDailySeries,
  getExpenseReport,
  getInvoiceLedger,
  getRevenueReport,
  mergeFinancialSeries,
} from "./reports";

/**
 * Oylik moliyaviy hisobot (muzlatilgan nusxa). Oy yopilganda bir marta tuziladi va
 * kassa.period_closes.report ga saqlanadi — PDF har doim shu raqamlardan chiqadi.
 */
export type MonthlyReport = {
  version: 1;
  month: string;
  periodStart: string;
  periodEnd: string;
  generatedAt: string;
  closedBy: string | null;
  revenue: {
    gross: number;
    refunds: number;
    corrections: number;
    net: number;
    paymentCount: number;
    refundCount: number;
    correctionCount: number;
    newInvoicePayments: number;
    debtCollections: number;
    balanced: boolean;
    byPlatform: Array<{ platform: string; total: number; count: number }>;
    cash: number;
    nonCash: number;
  };
  invoices: {
    count: number;
    billed: number;
    paidInPeriod: number;
    paidAfter: number;
    openDebt: number;
    cancelledDebt: number;
    averageInvoice: number;
    byStatus: { paid: number; partiallyPaid: number; unpaid: number; cancelled: number; refunded: number };
  };
  services: Array<{ name: string; total: number }>;
  expenses: {
    paid: number;
    committed: number;
    paymentCount: number;
    categories: Array<{ name: string; amount: number }>;
    byPlatform: Array<{ platform: string; total: number; count: number }>;
  };
  result: { profit: number };
  debtsAtClose: {
    patientDebt: number;
    patientDebtors: number;
    patientOpenInvoices: number;
    supplierDebt: number;
    supplierOpenExpenses: number;
  };
  cashiers: Array<{ name: string; invoices: number; payments: number; refunds: number; net: number }>;
  daily: Array<{ date: string; income: number; expense: number; balance: number }>;
};

const round = (n: number) => Math.round(n * 100) / 100;

function platformRows(byPlatform: Record<string, { total: number; count: number }>) {
  return Object.entries(byPlatform)
    .filter(([, v]) => v.count > 0 || Math.abs(v.total) >= 0.01)
    .map(([platform, v]) => ({ platform, total: round(v.total), count: v.count }))
    .sort((a, b) => b.total - a.total);
}

export async function buildMonthlyReport(month: string, closedBy: string | null): Promise<MonthlyReport> {
  const { start, end } = getMonthRangeFromString(month);

  const [revenue, ledger, expenses, cashiers, daily, expenseDaily, debts, supplierDebts] =
    await Promise.all([
      getRevenueReport({ start, end }),
      getInvoiceLedger({ start, end }),
      getExpenseReport(start, end),
      getCashierComparison(start, end),
      getDailySeries(start, end),
      getExpenseDailySeries(start, end),
      getDebtStats(),
      getExpenseDebtStats(),
    ]);

  // Xizmatlar bo'yicha tushum — topServices 10 tagacha; qolgani «Boshqa xizmatlar»
  const services = revenue.topServices.map((s) => ({ name: s.name, total: round(s.total) }));
  const listed = services.reduce((sum, s) => sum + s.total, 0);
  const rest = round(revenue.grandTotal - listed);
  if (Math.abs(rest) >= 1) services.push({ name: "Boshqa xizmatlar va tuzatishlar", total: rest });

  const cash = round(revenue.byPlatform.CASH?.total ?? 0);
  const r = revenue.reconciliation;

  return {
    version: 1,
    month,
    periodStart: start.toISOString(),
    periodEnd: end.toISOString(),
    generatedAt: new Date().toISOString(),
    closedBy,
    revenue: {
      gross: revenue.grossTotal,
      refunds: revenue.refundTotal,
      corrections: r.corrections.total,
      net: revenue.grandTotal,
      paymentCount: revenue.transactionCount,
      refundCount: r.refunds.count,
      correctionCount: r.corrections.count,
      newInvoicePayments: r.newInvoicePayments.total,
      debtCollections: r.debtCollections.total,
      balanced: r.balanced,
      byPlatform: platformRows(revenue.byPlatform),
      cash,
      nonCash: round(revenue.grandTotal - cash),
    },
    invoices: {
      count: ledger.count,
      billed: ledger.billed,
      paidInPeriod: ledger.paidInPeriod,
      paidAfter: ledger.paidAfter,
      openDebt: ledger.openDebt,
      cancelledDebt: ledger.cancelledDebt,
      averageInvoice: ledger.averageInvoice,
      byStatus: ledger.byStatus,
    },
    services,
    expenses: {
      paid: expenses.totalPaid,
      committed: expenses.totalCommitted,
      paymentCount: expenses.transactionCount,
      categories: expenses.categoryBreakdown.map((c) => ({ name: c.name, amount: round(c.amount) })),
      byPlatform: platformRows(expenses.byPlatform),
    },
    result: { profit: round(revenue.grandTotal - expenses.totalPaid) },
    debtsAtClose: {
      patientDebt: round(debts.totalDebt),
      patientDebtors: debts.debtorCount,
      patientOpenInvoices: debts.openInvoiceCount,
      supplierDebt: round(supplierDebts.totalDebt),
      supplierOpenExpenses: supplierDebts.openExpenseCount,
    },
    cashiers: cashiers.map((c) => ({
      name: c.cashierName,
      invoices: c.invoiceCount,
      payments: c.count,
      refunds: c.refundCount,
      net: c.total,
    })),
    daily: mergeFinancialSeries(daily, expenseDaily).map((d) => ({
      date: d.date,
      income: round(d.kirim),
      expense: round(d.chiqim),
      balance: round(d.foyda),
    })),
  };
}

/** Yopilgan oy hisoboti: saqlangan nusxa; eski (hisobotsiz yopilgan) oy uchun — bir marta tuzib saqlanadi. */
export async function getClosedMonthReport(month: string): Promise<MonthlyReport | null> {
  const row = await prisma.periodClose.findUnique({
    where: { month },
    include: { closedBy: { select: { fullName: true } } },
  });
  if (!row) return null;
  if (row.report) return row.report as unknown as MonthlyReport;

  const report = await buildMonthlyReport(month, row.closedBy.fullName);
  await prisma.periodClose.update({
    where: { month },
    data: { report: report as unknown as Prisma.InputJsonValue },
  });
  return report;
}

export async function saveMonthlyReport(month: string, report: MonthlyReport) {
  await prisma.periodClose.update({
    where: { month },
    data: { report: report as unknown as Prisma.InputJsonValue },
  });
}
