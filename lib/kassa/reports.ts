import { Prisma } from ".prisma/kassa-client";
import { prisma } from "./prisma";
import { getInvoiceItemLabel } from "./custom-service";
import { openPatientDebtWhere } from "./debts";
import {
  allocatePaymentToServices,
  sumPaymentsByPlatform,
} from "./invoice-payments";
import {
  CLINIC_TIMEZONE,
  getDayRangeForDate,
  getDayRangeFromDateString,
  getLocalDateString,
} from "./date";
import { toNumber } from "./utils";

/*
 * Pul hisobi bank tamoyillari bo'yicha:
 *  - Summalar tiyinda (butun son) qo'shiladi — suzuvchi nuqta xatosi to'planmaydi.
 *  - Hujjat (chek) va tranzaksiya (to'lov) alohida sanaladi.
 *  - Kassa bo'yicha sverka: yangi cheklar to'lovi + eski qarz undiruvi − qaytarish = sof kirim.
 */
const toTiyin = (value: Parameters<typeof toNumber>[0]) => Math.round(toNumber(value) * 100);
const fromTiyin = (tiyin: number) => tiyin / 100;

/** Toshkent vaqti bo'yicha soat (0–23) — server qaysi zonada ishlashidan qat'i nazar. */
const clinicHourFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: CLINIC_TIMEZONE,
  hour: "2-digit",
  hourCycle: "h23",
});
function getClinicHour(date: Date) {
  return Number(clinicHourFormatter.format(date)) % 24;
}

function getServiceReportKey(item: {
  serviceId: string;
  customLabel?: string | null;
}) {
  const custom = item.customLabel?.trim();
  return custom ? `custom:${custom.toLowerCase()}` : item.serviceId;
}

export type ServicePayer = {
  patientName: string;
  amount: number;
  invoiceNumber: number;
  paidAt: string;
  paymentMethod: string;
};

export type IncomePaymentRow = {
  id: string;
  patientName: string;
  amount: number;
  paymentMethod: string;
  platform: string;
  paidAt: string;
  invoiceNumber: number;
  servicesSummary: string;
};

export type ServiceRevenueRow = {
  name: string;
  count: number;
  total: number;
  isCustom: boolean;
  payers: ServicePayer[];
};

export type ServiceRefundRow = {
  name: string;
  count: number;
  total: number;
  refunds: Array<{
    patientName: string;
    amount: number;
    invoiceNumber: number;
    refundedAt: string;
    paymentMethod: string;
  }>;
};

export type ReportPeriod = "day" | "month" | "half_year" | "year";

export function getDateRange(
  period: ReportPeriod,
  refDate = new Date(),
  dayDateStr?: string
) {
  if (period === "day") {
    if (dayDateStr) return getDayRangeFromDateString(dayDateStr);
    return getDayRangeForDate(refDate);
  }

  const dateStr = getLocalDateString(refDate);
  const [year, month] = dateStr.split("-").map(Number);

  const end = new Date(`${dateStr}T23:59:59.999+05:00`);
  let start = new Date(`${dateStr}T00:00:00+05:00`);

  if (period === "month") {
    start = new Date(`${year}-${String(month).padStart(2, "0")}-01T00:00:00+05:00`);
    const lastDay = new Date(year, month, 0).getDate();
    end.setTime(new Date(`${year}-${String(month).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}T23:59:59.999+05:00`).getTime());
    return { start, end };
  }

  if (period === "half_year") {
    const halfStartMonth = month <= 6 ? 1 : 7;
    const halfEndMonth = month <= 6 ? 6 : 12;
    const halfEndDay = new Date(year, halfEndMonth, 0).getDate();
    start = new Date(`${year}-${String(halfStartMonth).padStart(2, "0")}-01T00:00:00+05:00`);
    end.setTime(
      new Date(`${year}-${String(halfEndMonth).padStart(2, "0")}-${String(halfEndDay).padStart(2, "0")}T23:59:59.999+05:00`).getTime()
    );
    return { start, end };
  }

  start = new Date(`${year}-01-01T00:00:00+05:00`);
  end.setTime(new Date(`${year}-12-31T23:59:59.999+05:00`).getTime());
  return { start, end };
}

async function getLegacyRefundAdjustment(start: Date, end: Date) {
  const logs = await prisma.auditLog.findMany({
    where: {
      action: "ADMIN_REFUND_INVOICE",
      createdAt: { gte: start, lte: end },
    },
  });

  let adjustment = 0;

  for (const log of logs) {
    if (!log.entityId) continue;

    let refundAmount = 0;
    try {
      const parsed = JSON.parse(log.details || "{}") as { refundAmount?: number };
      refundAmount = Number(parsed.refundAmount) || 0;
    } catch {
      continue;
    }
    if (refundAmount <= 0) continue;

    const negativePayment = await prisma.invoicePayment.findFirst({
      where: {
        invoiceId: log.entityId,
        kind: "REFUND",
        createdAt: { gte: new Date(log.createdAt.getTime() - 60_000) },
      },
    });
    if (negativePayment) continue;

    const [positiveSum, invoice] = await Promise.all([
      prisma.invoicePayment.aggregate({
        where: { invoiceId: log.entityId, kind: { not: "REFUND" } },
        _sum: { amount: true },
      }),
      prisma.invoice.findUnique({
        where: { id: log.entityId },
        select: { amountPaid: true },
      }),
    ]);

    if (!invoice) continue;

    const positiveTotal = toNumber(positiveSum._sum.amount ?? 0);
    const amountPaid = toNumber(invoice.amountPaid);
    const unreflected = positiveTotal - amountPaid;
    if (unreflected > 0) {
      adjustment += Math.min(refundAmount, unreflected);
    }
  }

  return adjustment;
}

export async function getRevenueReport(params: {
  start: Date;
  end: Date;
  cashierId?: string;
}) {
  const paymentWhere: Prisma.InvoicePaymentWhereInput = {
    createdAt: { gte: params.start, lte: params.end },
  };
  if (params.cashierId) paymentWhere.cashierId = params.cashierId;

  const payments = await prisma.invoicePayment.findMany({
    where: paymentWhere,
    include: {
      paymentType: true,
      invoice: {
        include: {
          patient: true,
          items: { include: { service: true } },
        },
      },
    },
  });

  const byPlatform = sumPaymentsByPlatform(payments);

  // Tiyinda yig'iladi; javobda so'mga qaytariladi.
  let grandTiyin = 0;
  let grossTiyin = 0;
  let refundTiyin = 0;
  // Sverka: kirim manbalari bo'yicha
  let newInvoiceTiyin = 0;
  let newInvoiceCount = 0;
  let debtCollectionTiyin = 0;
  let debtCollectionCount = 0;
  let refundCount = 0;
  let correctionTiyin = 0;
  let correctionCount = 0;
  const incomeServices: Record<string, ServiceRevenueRow> = {};
  const refundServices: Record<string, ServiceRefundRow> = {};

  for (const payment of payments) {
    const paymentAmount = toNumber(payment.amount);
    const paymentTiyin = toTiyin(payment.amount);
    grandTiyin += paymentTiyin;
    const isCorrection = payment.kind === "CORRECTION";
    const isRefundRow = payment.kind === "REFUND";
    if (isCorrection) {
      // Storno: tuzatish summasi (±) — alohida sverka qatori
      correctionTiyin += paymentTiyin;
      correctionCount += 1;
    } else if (!isRefundRow && paymentTiyin > 0) {
      grossTiyin += paymentTiyin;
      if (payment.invoice.createdAt < params.start) {
        debtCollectionTiyin += paymentTiyin;
        debtCollectionCount += 1;
      } else {
        newInvoiceTiyin += paymentTiyin;
        newInvoiceCount += 1;
      }
    } else if (isRefundRow) {
      refundTiyin += Math.abs(paymentTiyin);
      refundCount += 1;
    }

    const inv = payment.invoice;
    const invTotal = toNumber(inv.total);
    const isRefund = isRefundRow;
    const allocationBase = isRefund ? Math.abs(paymentAmount) : paymentAmount;
    const allocations = allocatePaymentToServices(inv.items, invTotal, allocationBase);

    inv.items.forEach((item, index) => {
      const allocated = allocations[index];
      if (allocated === 0) return;

      const key = getServiceReportKey(item);
      const name = getInvoiceItemLabel(item);

      if (isRefund) {
        if (!refundServices[key]) {
          refundServices[key] = { name, count: 0, total: 0, refunds: [] };
        }
        refundServices[key].total += allocated;
        refundServices[key].count += 1;
        refundServices[key].refunds.push({
          patientName: inv.patient.fullName,
          amount: allocated,
          invoiceNumber: inv.invoiceNumber,
          refundedAt: payment.createdAt.toISOString(),
          paymentMethod: payment.paymentType.name,
        });
        return;
      }

      if (isCorrection) {
        // Tuzatish xizmat tushumini ± o'zgartiradi, alohida to'lovchi emas
        if (incomeServices[key]) incomeServices[key].total += allocated;
        else
          incomeServices[key] = {
            name,
            count: 0,
            total: allocated,
            isCustom: Boolean(item.customLabel?.trim()),
            payers: [],
          };
        return;
      }

      if (!incomeServices[key]) {
        incomeServices[key] = {
          name,
          count: 0,
          total: 0,
          isCustom: Boolean(item.customLabel?.trim()),
          payers: [],
        };
      }
      incomeServices[key].total += allocated;
      incomeServices[key].payers.push({
        patientName: inv.patient.fullName,
        amount: allocated,
        invoiceNumber: inv.invoiceNumber,
        paidAt: payment.createdAt.toISOString(),
        paymentMethod: payment.paymentType.name,
      });
      if (allocated >= toNumber(item.subtotal) * 0.99) {
        incomeServices[key].count += item.quantity;
      }
    });
  }

  const legacyRefundAdjustment = await getLegacyRefundAdjustment(
    params.start,
    params.end
  );
  const legacyRefundTiyin = Math.round(legacyRefundAdjustment * 100);
  if (legacyRefundTiyin > 0) {
    grandTiyin -= legacyRefundTiyin;
    refundTiyin += legacyRefundTiyin;
  }

  const grandTotal = fromTiyin(grandTiyin);
  const grossTotal = fromTiyin(grossTiyin);
  const refundTotal = fromTiyin(refundTiyin);

  // Kassa sverkasi (bank «oborot vedomosti» kabi): har bir so'm bitta manbaga tushadi.
  const reconciliationTiyin =
    newInvoiceTiyin + debtCollectionTiyin + correctionTiyin - refundTiyin;
  // Mustaqil nazorat: baza o'zi hisoblagan yig'indi bilan solishtiriladi.
  const controlSum = await prisma.invoicePayment.aggregate({
    where: paymentWhere,
    _sum: { amount: true },
  });
  const controlTiyin = toTiyin(controlSum._sum.amount ?? 0) - legacyRefundTiyin;
  const reconciliation = {
    newInvoicePayments: { total: fromTiyin(newInvoiceTiyin), count: newInvoiceCount },
    debtCollections: { total: fromTiyin(debtCollectionTiyin), count: debtCollectionCount },
    refunds: { total: refundTotal, count: refundCount },
    corrections: { total: fromTiyin(correctionTiyin), count: correctionCount },
    net: fromTiyin(reconciliationTiyin),
    control: fromTiyin(controlTiyin),
    balanced: reconciliationTiyin === grandTiyin && controlTiyin === grandTiyin,
  };

  const topServices = Object.entries(incomeServices)
    .map(([key, service]) => ({
      ...service,
      total: service.total - (refundServices[key]?.total ?? 0),
      payers: [...service.payers].sort((a, b) => b.amount - a.amount),
    }))
    .filter((service) => service.total > 0)
    .sort((a, b) => b.total - a.total)
    .slice(0, 10);

  const refundedServices = Object.values(refundServices)
    .map((service) => ({
      ...service,
      refunds: [...service.refunds].sort((a, b) => b.amount - a.amount),
    }))
    .filter((service) => service.total > 0)
    .sort((a, b) => b.total - a.total);

  const customServices = Object.entries(incomeServices)
    .filter(([key, service]) => {
      if (!service.isCustom) return false;
      const net = service.total - (refundServices[key]?.total ?? 0);
      return net > 0;
    })
    .map(([key, service]) => ({
      ...service,
      total: service.total - (refundServices[key]?.total ?? 0),
    }))
    .sort((a, b) => b.total - a.total);

  const isOriginalPayment = (payment: (typeof payments)[number]) =>
    payment.kind === "PAYMENT" && toNumber(payment.amount) > 0;
  const transactionCount = payments.filter(isOriginalPayment).length;
  const averagePayment =
    transactionCount > 0 ? grossTotal / transactionCount : 0;

  const invoiceIds = new Set(
    payments.filter(isOriginalPayment).map((payment) => payment.invoiceId)
  );

  // Asl to'lovlar + tuzatishlar (±) — ro'yxat yig'indisi kirimga teng (qaytarishlarsiz)
  const incomePayments: IncomePaymentRow[] = payments
    .filter((payment) => isOriginalPayment(payment) || payment.kind === "CORRECTION")
    .map((payment) => ({
      id: payment.id,
      patientName: payment.invoice.patient.fullName,
      amount: toNumber(payment.amount),
      paymentMethod:
        payment.kind === "CORRECTION"
          ? `Tuzatish${payment.reason ? `: ${payment.reason}` : ""}`
          : payment.paymentType.name,
      platform: payment.paymentType.platform,
      paidAt: payment.createdAt.toISOString(),
      invoiceNumber: payment.invoice.invoiceNumber,
      servicesSummary: payment.invoice.items
        .map((item) => getInvoiceItemLabel(item))
        .join(", "),
    }))
    .sort((a, b) => new Date(b.paidAt).getTime() - new Date(a.paidAt).getTime());

  return {
    byPlatform,
    grossTotal,
    refundTotal,
    grandTotal,
    transactionCount,
    averagePayment,
    topServices,
    refundedServices,
    customServices,
    incomePayments,
    /** Davrda to'lov kelib tushgan noyob cheklar soni */
    invoices: invoiceIds.size,
    refundCount,
    reconciliation,
  };
}

/**
 * Hujjatlar (cheklar) reyestri — davrda BERILGAN cheklar, to'langan-to'lanmaganidan qat'i nazar
 * (hisoblash usuli / accrual). Kassa tushumidan (to'lovlardan) alohida yuritiladi.
 *
 * Har bir chek summasi to'liq taqsimlanadi:
 *   Hisoblangan = Shu davrda to'langan + Davrdan keyin to'langan + Ochiq qarz
 *               + Bekor qilingan qarz + Boshqa yopilgan (qaytarish/tuzatish)
 */
export async function getInvoiceLedger(params: {
  start: Date;
  end: Date;
  cashierId?: string;
}) {
  const where: Prisma.InvoiceWhereInput = {
    createdAt: { gte: params.start, lte: params.end },
  };
  if (params.cashierId) where.cashierId = params.cashierId;

  const invoices = await prisma.invoice.findMany({
    where,
    select: {
      invoiceNumber: true,
      total: true,
      amountPaid: true,
      balanceDue: true,
      status: true,
      payments: { select: { amount: true, createdAt: true, kind: true } },
    },
  });

  let billed = 0;
  let paidInPeriod = 0;
  let paidAfter = 0;
  let openDebt = 0;
  let cancelledDebt = 0;
  let otherClosed = 0;
  /** Chekdagi «to'langan» maydoni to'lovlar yig'indisiga mos kelmaydigan cheklar */
  const integrityIssues: number[] = [];
  const byStatus = {
    paid: 0,
    partiallyPaid: 0,
    unpaid: 0,
    cancelled: 0,
    refunded: 0,
  };

  for (const inv of invoices) {
    const total = toTiyin(inv.total);
    billed += total;

    let positive = 0;
    let positiveInPeriod = 0;
    for (const p of inv.payments) {
      // To'langan = asl to'lovlar + tuzatishlar (±); qaytarish alohida (yopilgan qism)
      if (p.kind === "REFUND") continue;
      const t = toTiyin(p.amount);
      positive += t;
      if (p.createdAt <= params.end) positiveInPeriod += t;
    }
    paidInPeriod += positiveInPeriod;

    if (inv.payments.length > 0) {
      const net = inv.payments.reduce((sum, p) => sum + toTiyin(p.amount), 0);
      if (net !== toTiyin(inv.amountPaid)) integrityIssues.push(inv.invoiceNumber);
    }
    paidAfter += positive - positiveInPeriod;

    const remainder = total - positive;
    if (inv.status === "PARTIALLY_PAID" || inv.status === "PENDING") {
      const due = toTiyin(inv.balanceDue);
      openDebt += due;
      otherClosed += remainder - due;
    } else if (inv.status === "CANCELLED") {
      cancelledDebt += remainder;
    } else {
      otherClosed += remainder;
    }

    if (inv.status === "CANCELLED") byStatus.cancelled += 1;
    else if (inv.status === "REFUNDED") byStatus.refunded += 1;
    else if (inv.status === "PAID") byStatus.paid += 1;
    else if (positive === 0) byStatus.unpaid += 1;
    else byStatus.partiallyPaid += 1;
  }

  const count = invoices.length;
  return {
    count,
    byStatus,
    billed: fromTiyin(billed),
    paidInPeriod: fromTiyin(paidInPeriod),
    paidAfter: fromTiyin(paidAfter),
    openDebt: fromTiyin(openDebt),
    cancelledDebt: fromTiyin(cancelledDebt),
    otherClosed: fromTiyin(otherClosed),
    averageInvoice: count > 0 ? fromTiyin(Math.round(billed / count)) : 0,
    integrityIssues: integrityIssues.sort((a, b) => a - b),
  };
}

export async function getDailySeries(
  start: Date,
  end: Date,
  cashierId?: string
) {
  const where: Prisma.InvoicePaymentWhereInput = {
    createdAt: { gte: start, lte: end },
  };
  if (cashierId) where.cashierId = cashierId;

  const payments = await prisma.invoicePayment.findMany({
    where,
    select: { amount: true, createdAt: true },
    orderBy: { createdAt: "asc" },
  });

  const map = new Map<string, number>();
  for (const payment of payments) {
    const key = getLocalDateString(payment.createdAt);
    map.set(key, (map.get(key) ?? 0) + toTiyin(payment.amount));
  }

  return Array.from(map.entries()).map(([date, revenue]) => ({
    date,
    revenue: fromTiyin(revenue),
  }));
}

export async function getHourlyBusyStats(start: Date, end: Date) {
  const payments = await prisma.invoicePayment.findMany({
    where: {
      createdAt: { gte: start, lte: end },
    },
    select: { createdAt: true },
  });

  const hours = Array.from({ length: 24 }, (_, h) => ({
    hour: `${h.toString().padStart(2, "0")}:00`,
    count: 0,
  }));

  for (const payment of payments) {
    hours[getClinicHour(payment.createdAt)].count += 1;
  }

  return hours;
}

export async function getCashierComparison(start: Date, end: Date) {
  const [payments, issued] = await Promise.all([
    prisma.invoicePayment.findMany({
      where: { createdAt: { gte: start, lte: end } },
      select: { cashierId: true, amount: true, kind: true },
    }),
    prisma.invoice.groupBy({
      by: ["cashierId"],
      where: { createdAt: { gte: start, lte: end } },
      _count: true,
    }),
  ]);

  type Row = {
    net: number;
    payments: number;
    refunds: number;
    corrections: number;
    issued: number;
  };
  const rows = new Map<string, Row>();
  const row = (id: string) => {
    let r = rows.get(id);
    if (!r) {
      r = { net: 0, payments: 0, refunds: 0, corrections: 0, issued: 0 };
      rows.set(id, r);
    }
    return r;
  };

  for (const p of payments) {
    const t = toTiyin(p.amount);
    const r = row(p.cashierId);
    r.net += t;
    if (p.kind === "REFUND") r.refunds += 1;
    else if (p.kind === "CORRECTION") r.corrections += 1;
    else if (t > 0) r.payments += 1;
  }
  for (const g of issued) {
    row(g.cashierId).issued = g._count;
  }

  const cashiers = await prisma.user.findMany({
    where: { id: { in: Array.from(rows.keys()) } },
    select: { id: true, fullName: true },
  });
  const nameMap = Object.fromEntries(cashiers.map((c) => [c.id, c.fullName]));

  return Array.from(rows.entries())
    .map(([cashierId, r]) => ({
      cashierId,
      cashierName: nameMap[cashierId] ?? "Noma'lum",
      total: fromTiyin(r.net),
      /** Musbat to'lovlar (tranzaksiyalar) soni */
      count: r.payments,
      refundCount: r.refunds,
      /** Buxgalter shu kassir to'lovlariga kiritgan tuzatishlar soni */
      correctionCount: r.corrections,
      /** Shu kassir davrda bergan cheklar soni */
      invoiceCount: r.issued,
    }))
    .sort((a, b) => b.total - a.total);
}

export async function getExpenseReport(start: Date, end: Date) {
  const [expenses, payments, debtStats] = await Promise.all([
    prisma.expense.findMany({
      where: { date: { gte: start, lte: end } },
      include: {
        createdBy: { select: { fullName: true } },
        paymentType: { select: { name: true, platform: true } },
      },
      orderBy: { date: "desc" },
    }),
    prisma.expensePayment.findMany({
      where: { createdAt: { gte: start, lte: end } },
      include: {
        paymentType: { select: { name: true, platform: true } },
        createdBy: { select: { fullName: true } },
        expense: {
          select: {
            category: true,
            categoryDetail: true,
            payeeName: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.expense.aggregate({
      where: { status: "PARTIALLY_PAID" },
      _sum: { balanceDue: true },
      _count: true,
    }),
  ]);

  const byCategory: Record<string, number> = {};
  let totalCommitted = 0;

  for (const e of expenses) {
    const amt = toNumber(e.amount);
    totalCommitted += toTiyin(e.amount);
    const label =
      e.category === "Boshqa" && e.categoryDetail
        ? `Boshqa: ${e.categoryDetail}`
        : e.category;
    byCategory[label] = (byCategory[label] ?? 0) + amt;
  }

  const categoryBreakdown = Object.entries(byCategory)
    .map(([name, amount]) => ({ name, amount }))
    .sort((a, b) => b.amount - a.amount);

  let totalPaidTiyin = 0;
  for (const payment of payments) {
    totalPaidTiyin += toTiyin(payment.amount);
  }
  const totalPaid = fromTiyin(totalPaidTiyin);

  const byPlatform = sumPaymentsByPlatform(payments);
  const transactionCount = payments.filter((p) => p.kind === "PAYMENT").length;
  const averagePayment = transactionCount > 0 ? totalPaid / transactionCount : 0;

  const paymentHistory = payments.map((p) => ({
    id: p.id,
    amount: toNumber(p.amount),
    createdAt: p.createdAt,
    payeeName: p.expense.payeeName,
    category: p.expense.category,
    categoryDetail: p.expense.categoryDetail,
    paymentTypeName: p.paymentType.name,
    createdByName: p.createdBy.fullName,
  }));

  return {
    expenses,
    byCategory,
    categoryBreakdown,
    byPlatform,
    transactionCount,
    averagePayment,
    total: totalPaid,
    totalCommitted: fromTiyin(totalCommitted),
    totalPaid,
    paymentHistory,
    openDebt: {
      count: debtStats._count,
      total: toNumber(debtStats._sum.balanceDue ?? 0),
    },
  };
}

export async function getExpenseDailySeries(start: Date, end: Date) {
  const payments = await prisma.expensePayment.findMany({
    where: { createdAt: { gte: start, lte: end } },
    select: { amount: true, createdAt: true },
    orderBy: { createdAt: "asc" },
  });

  const map = new Map<string, number>();
  for (const payment of payments) {
    const key = getLocalDateString(payment.createdAt);
    map.set(key, (map.get(key) ?? 0) + toTiyin(payment.amount));
  }

  return Array.from(map.entries()).map(([date, expense]) => ({ date, expense: fromTiyin(expense) }));
}

export async function getPeriodDebtSummary(start: Date, end: Date) {
  const debtStats = await prisma.invoice.aggregate({
    where: {
      createdAt: { gte: start, lte: end },
      ...openPatientDebtWhere,
    },
    _sum: { balanceDue: true },
    _count: true,
  });

  return {
    openInvoiceCount: debtStats._count,
    totalDebt: toNumber(debtStats._sum.balanceDue ?? 0),
  };
}

export function mergeFinancialSeries(
  revenueSeries: Array<{ date: string; revenue: number }>,
  expenseSeries: Array<{ date: string; expense: number }>
) {
  const dates = new Set([
    ...revenueSeries.map((d) => d.date),
    ...expenseSeries.map((d) => d.date),
  ]);

  const revenueMap = Object.fromEntries(revenueSeries.map((d) => [d.date, d.revenue]));
  const expenseMap = Object.fromEntries(expenseSeries.map((d) => [d.date, d.expense]));

  return Array.from(dates)
    .sort()
    .map((date) => ({
      date,
      kirim: revenueMap[date] ?? 0,
      chiqim: expenseMap[date] ?? 0,
      foyda: (revenueMap[date] ?? 0) - (expenseMap[date] ?? 0),
    }));
}
