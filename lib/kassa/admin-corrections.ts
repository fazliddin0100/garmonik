import { KassaUserError } from "./errors";
import { computeExpenseStatus } from "./expense-payments";
import { computeInvoiceStatus, lockInvoiceRow } from "./invoice-payments";
import { getDateRangeFromStrings, getDayRangeFromDateString, getMonthRangeFromString, parseClinicDateString } from "./date";
import { accountingDateFor, assertMonthOpen, monthOf } from "./period-close";
import { OTHER_EXPENSE_CATEGORY } from "./expenses";
import { prisma } from "./prisma";
import { toNumber } from "./utils";
import type { InvoiceStatus, Prisma } from ".prisma/kassa-client";

const invoiceInclude = {
  patient: true,
  paymentType: true,
  cashier: { select: { fullName: true } },
  items: { include: { service: true } },
  payments: {
    orderBy: { createdAt: "asc" as const },
    include: {
      paymentType: true,
      cashier: { select: { fullName: true } },
    },
  },
};

const expenseInclude = {
  createdBy: { select: { fullName: true } },
  paymentType: { select: { id: true, name: true, platform: true } },
  payments: {
    orderBy: { createdAt: "asc" as const },
    include: {
      paymentType: { select: { id: true, name: true, platform: true } },
      createdBy: { select: { fullName: true } },
    },
  },
};

export async function syncInvoiceFinancials(invoiceId: string) {
  const invoice = await prisma.invoice.findUnique({
    where: { id: invoiceId },
    include: { payments: true },
  });

  if (!invoice) {
    throw new KassaUserError("Chek topilmadi");
  }

  // Bekor qilingan qarzni qayta tiriltirmaslik
  if (invoice.status === "CANCELLED") {
    return prisma.invoice.findUniqueOrThrow({
      where: { id: invoiceId },
      include: invoiceInclude,
    });
  }

  const total = toNumber(invoice.total);
  const amountPaid =
    invoice.payments.length > 0
      ? invoice.payments.reduce((sum, payment) => sum + toNumber(payment.amount), 0)
      : toNumber(invoice.amountPaid);

  const hasRefund =
    invoice.status === "REFUNDED" ||
    invoice.payments.some((p) => p.kind === "REFUND") ||
    Boolean(invoice.referralNote?.includes("Pul qaytarildi"));

  let balanceDue: number;
  let status: InvoiceStatus;

  if (hasRefund) {
    if (amountPaid <= 0) {
      status = "REFUNDED";
      balanceDue = 0;
    } else {
      // Qisman qaytarilgan chek: bemorga asossiz qarz yuklamaslik
      status = "PAID";
      balanceDue = 0;
    }
  } else {
    balanceDue = Math.max(0, total - amountPaid);
    status = computeInvoiceStatus(total, amountPaid);
  }

  return prisma.invoice.update({
    where: { id: invoiceId },
    data: { amountPaid, balanceDue, status },
    include: invoiceInclude,
  });
}

export async function syncExpenseFinancials(expenseId: string) {
  const expense = await prisma.expense.findUnique({
    where: { id: expenseId },
    include: { payments: true },
  });

  if (!expense) {
    throw new KassaUserError("Xarajat topilmadi");
  }

  const total = toNumber(expense.amount);
  const amountPaid =
    expense.payments.length > 0
      ? expense.payments.reduce((sum, payment) => sum + toNumber(payment.amount), 0)
      : toNumber(expense.amountPaid);
  const balanceDue = Math.max(0, total - amountPaid);
  const status = computeExpenseStatus(total, amountPaid);

  return prisma.expense.update({
    where: { id: expenseId },
    data: { amountPaid, balanceDue, status },
    include: expenseInclude,
  });
}

// ─── Storno (teskari yozuv) tuzatishlari ───────────────────────────────────
// Asl to'lov yozuvi hech qachon o'zgartirilmaydi. Farq alohida CORRECTION yozuvi bo'lib
// qo'shiladi: ochiq oyda — asl to'lov sanasiga, yopilgan oyda — bugungi sanaga.

export type CorrectionMeta = { reason?: string | null; adminId: string };

export type CorrectionResult = {
  previousAmount: number;
  newAmount: number;
  delta: number;
  accountingDate: string;
  closedMonth: boolean;
};

const tiyin = (value: { toString(): string } | number) => Math.round(toNumber(value) * 100);

function requireReason(reason?: string | null) {
  const r = reason?.trim();
  if (!r || r.length < 3) {
    throw new KassaUserError("Tuzatish sababini yozing (kamida 3 belgi)");
  }
  return r.slice(0, 500);
}

/**
 * Ko'rsatish uchun: tuzatish (CORRECTION) yozuvlarini asl to'lovga qo'shib, samarali summani beradi.
 * Asl yozuvlar bazada o'zgarmaydi — bu faqat ro'yxatdagi ko'rinish.
 */
export function foldPaymentCorrections<
  T extends {
    id: string;
    amount: { toString(): string } | number;
    kind: string;
    correctsPaymentId: string | null;
    reason?: string | null;
    createdAt: Date;
  },
>(payments: T[]) {
  const byOriginal = new Map<string, T[]>();
  for (const p of payments) {
    if (p.kind === "CORRECTION" && p.correctsPaymentId) {
      const list = byOriginal.get(p.correctsPaymentId) ?? [];
      list.push(p);
      byOriginal.set(p.correctsPaymentId, list);
    }
  }
  return payments
    .filter((p) => !(p.kind === "CORRECTION" && p.correctsPaymentId))
    .map((p) => {
      const corrections = byOriginal.get(p.id) ?? [];
      const effective =
        tiyin(p.amount) + corrections.reduce((sum, c) => sum + tiyin(c.amount), 0);
      return {
        ...p,
        originalAmount: toNumber(p.amount),
        amount: effective / 100,
        corrections: corrections.map((c) => ({
          id: c.id,
          delta: toNumber(c.amount),
          reason: c.reason ?? null,
          accountingDate: c.createdAt,
        })),
      };
    });
}

export async function correctInvoicePaymentAmount(
  paymentId: string,
  amount: number,
  meta: CorrectionMeta
) {
  if (!(amount >= 0)) {
    throw new KassaUserError("Summa manfiy bo'lishi mumkin emas");
  }
  const reason = requireReason(meta.reason);

  const head = await prisma.invoicePayment.findUnique({ where: { id: paymentId } });
  if (!head) {
    throw new KassaUserError("To'lov topilmadi");
  }
  if (head.kind !== "PAYMENT") {
    throw new KassaUserError("Faqat asl to'lovni tuzatish mumkin (qaytarish yoki tuzatish yozuvi emas)");
  }
  const { date, closedMonth } = await accountingDateFor(head.createdAt);

  const result = await prisma.$transaction(async (tx) => {
    await lockInvoiceRow(tx, head.invoiceId);
    const corrections = await tx.invoicePayment.findMany({
      where: { correctsPaymentId: paymentId, kind: "CORRECTION" },
      select: { amount: true },
    });
    const effective = tiyin(head.amount) + corrections.reduce((s, c) => s + tiyin(c.amount), 0);
    const delta = Math.round(amount * 100) - effective;
    if (delta === 0) {
      throw new KassaUserError("Summa o'zgarmadi");
    }
    await tx.invoicePayment.create({
      data: {
        invoiceId: head.invoiceId,
        cashierId: head.cashierId,
        paymentTypeId: head.paymentTypeId,
        amount: delta / 100,
        kind: "CORRECTION",
        correctsPaymentId: head.id,
        reason,
        createdById: meta.adminId,
        createdAt: date,
      },
    });
    return {
      previousAmount: effective / 100,
      newAmount: amount,
      delta: delta / 100,
      accountingDate: date.toISOString(),
      closedMonth,
    } satisfies CorrectionResult;
  });

  const invoice = await syncInvoiceFinancials(head.invoiceId);
  return { invoice, correction: result };
}

export async function correctInvoiceAmounts(
  invoiceId: string,
  data: { total?: number; discount?: number; amountPaid?: number }
) {
  const invoice = await prisma.invoice.findUnique({
    where: { id: invoiceId },
    include: { payments: true },
  });

  if (!invoice) {
    throw new KassaUserError("Chek topilmadi");
  }

  // Chek hujjati (summa/chegirma) — faqat ochiq oyda o'zgaradi.
  await assertMonthOpen(invoice.createdAt, "chek summasini");

  const update: {
    total?: number;
    discount?: number;
    subtotal?: number;
    amountPaid?: number;
  } = {};

  if (data.total != null) {
    if (data.total <= 0) {
      throw new KassaUserError("Jami summa 0 dan katta bo'lishi kerak");
    }
    const discount = data.discount ?? toNumber(invoice.discount);
    update.total = data.total;
    update.discount = discount;
    update.subtotal = data.total + discount;
  } else if (data.discount != null) {
    if (data.discount < 0) {
      throw new KassaUserError("Chegirma manfiy bo'lishi mumkin emas");
    }
    const currentSubtotal =
      toNumber(invoice.subtotal) > 0
        ? toNumber(invoice.subtotal)
        : toNumber(invoice.total) + toNumber(invoice.discount);
    update.discount = data.discount;
    update.subtotal = currentSubtotal;
    update.total = Math.max(0, currentSubtotal - data.discount);
  }

  if (data.amountPaid != null) {
    if (data.amountPaid < 0) {
      throw new KassaUserError("To'langan summa manfiy bo'lishi mumkin emas");
    }
    if (invoice.payments.length > 0) {
      throw new KassaUserError(
        "Bu chekda alohida to'lovlar bor. Avval to'lov summasini tahrirlang"
      );
    }
    update.amountPaid = data.amountPaid;
  }

  if (Object.keys(update).length === 0) {
    throw new KassaUserError("O'zgartirish uchun kamida bitta summa kiriting");
  }

  await prisma.invoice.update({
    where: { id: invoiceId },
    data: update,
  });

  return syncInvoiceFinancials(invoiceId);
}

/** Xarajat to'lovi uchun storno yozuvi (tranzaksiya ichida). */
async function createExpenseCorrection(
  tx: Prisma.TransactionClient,
  paymentId: string,
  amount: number,
  meta: { reason: string; adminId: string }
): Promise<CorrectionResult> {
  const head = await tx.expensePayment.findUnique({ where: { id: paymentId } });
  if (!head) {
    throw new KassaUserError("To'lov topilmadi");
  }
  if (head.kind !== "PAYMENT") {
    throw new KassaUserError("Faqat asl to'lovni tuzatish mumkin");
  }
  const corrections = await tx.expensePayment.findMany({
    where: { correctsPaymentId: paymentId, kind: "CORRECTION" },
    select: { amount: true },
  });
  const effective = tiyin(head.amount) + corrections.reduce((s, c) => s + tiyin(c.amount), 0);
  const delta = Math.round(amount * 100) - effective;
  if (delta === 0) {
    throw new KassaUserError("Summa o'zgarmadi");
  }
  const closed = await tx.periodClose.findUnique({ where: { month: monthOf(head.createdAt) } });
  const date = closed ? new Date() : head.createdAt;
  await tx.expensePayment.create({
    data: {
      expenseId: head.expenseId,
      createdById: head.createdById,
      paymentTypeId: head.paymentTypeId,
      amount: delta / 100,
      kind: "CORRECTION",
      correctsPaymentId: head.id,
      reason: meta.reason,
      correctedById: meta.adminId,
      createdAt: date,
    },
  });
  return {
    previousAmount: effective / 100,
    newAmount: amount,
    delta: delta / 100,
    accountingDate: date.toISOString(),
    closedMonth: Boolean(closed),
  };
}

export async function correctExpensePaymentAmount(
  paymentId: string,
  amount: number,
  meta: CorrectionMeta
) {
  if (!(amount >= 0)) {
    throw new KassaUserError("Summa manfiy bo'lishi mumkin emas");
  }
  const reason = requireReason(meta.reason);
  const payment = await prisma.expensePayment.findUnique({ where: { id: paymentId } });
  if (!payment) {
    throw new KassaUserError("To'lov topilmadi");
  }

  const correction = await prisma.$transaction((tx) =>
    createExpenseCorrection(tx, paymentId, amount, { reason, adminId: meta.adminId })
  );
  const expense = await syncExpenseFinancials(payment.expenseId);
  return { expense, correction };
}

export async function correctExpenseDetails(
  expenseId: string,
  data: {
    category: string;
    categoryDetail?: string | null;
    amount: number;
    amountPaid: number;
    date: string;
    description?: string | null;
    payeeName?: string | null;
  },
  meta: CorrectionMeta
) {
  if (data.amount <= 0) {
    throw new KassaUserError("Xarajat summasi 0 dan katta bo'lishi kerak");
  }
  if (data.amountPaid < 0) {
    throw new KassaUserError("To'langan summa manfiy bo'lishi mumkin emas");
  }
  if (data.amountPaid > data.amount) {
    throw new KassaUserError("To'langan summa jami xarajatdan oshmasligi kerak");
  }
  if (data.category === OTHER_EXPENSE_CATEGORY && !data.categoryDetail?.trim()) {
    throw new KassaUserError("Boshqa xarajat turini kiriting");
  }

  const hasDebt = data.amountPaid > 0 && data.amountPaid < data.amount;
  if (hasDebt && !data.payeeName?.trim()) {
    throw new KassaUserError("Qisman to'lov uchun kimga qarz ekanligini kiriting");
  }
  const reason = requireReason(meta.reason);

  const expense = await prisma.expense.findUnique({
    where: { id: expenseId },
    include: { payments: true },
  });

  if (!expense) {
    throw new KassaUserError("Xarajat topilmadi");
  }

  const newDate = parseClinicDateString(data.date);
  const categoryDetail =
    data.category === OTHER_EXPENSE_CATEGORY ? data.categoryDetail?.trim() || null : null;
  const docChanged =
    expense.category !== data.category ||
    (expense.categoryDetail ?? null) !== categoryDetail ||
    tiyin(expense.amount) !== Math.round(data.amount * 100) ||
    expense.date.getTime() !== newDate.getTime() ||
    (expense.description ?? null) !== (data.description?.trim() || null) ||
    (expense.payeeName ?? null) !== (data.payeeName?.trim() || null);

  // Xarajat hujjati faqat ochiq oyda o'zgaradi (eski va yangi sana ikkalasi ham).
  if (docChanged) {
    await assertMonthOpen(expense.date, "xarajat ma'lumotini");
    await assertMonthOpen(newDate, "xarajatni bu sanaga");
  }

  const originals = expense.payments.filter((p) => p.kind !== "CORRECTION");
  const currentPaid = expense.payments.reduce((sum, p) => sum + tiyin(p.amount), 0);
  const paidChanged =
    expense.payments.length > 0
      ? currentPaid !== Math.round(data.amountPaid * 100)
      : tiyin(expense.amountPaid) !== Math.round(data.amountPaid * 100);

  if (!docChanged && !paidChanged) {
    throw new KassaUserError("Hech narsa o'zgarmadi");
  }
  if (paidChanged && originals.length > 1) {
    throw new KassaUserError(
      "Bir nechta to'lov bor. To'langan summani alohida to'lovlar orqali tahrirlang"
    );
  }
  if (paidChanged && originals.length === 0) {
    await assertMonthOpen(expense.date, "to'langan summani");
  }

  let correction: CorrectionResult | null = null;
  await prisma.$transaction(async (tx) => {
    if (docChanged) {
      await tx.expense.update({
        where: { id: expenseId },
        data: {
          category: data.category,
          categoryDetail,
          amount: data.amount,
          date: newDate,
          description: data.description?.trim() || null,
          payeeName: data.payeeName?.trim() || null,
        },
      });
    }
    if (paidChanged) {
      if (originals.length === 1) {
        // Bitta asl to'lov: uning samarali summasi = yangi to'langan summa
        correction = await createExpenseCorrection(tx, originals[0].id, data.amountPaid, {
          reason,
          adminId: meta.adminId,
        });
      } else {
        await tx.expense.update({
          where: { id: expenseId },
          data: { amountPaid: data.amountPaid },
        });
      }
    }
  });

  const updated = await syncExpenseFinancials(expenseId);
  return { expense: updated, correction: correction as CorrectionResult | null };
}


export async function listIncomeCorrections(params: {
  date?: string;
  from?: string;
  to?: string;
  month?: string;
  search?: string;
}) {
  const where: {
    kind: "PAYMENT";
    createdAt?: { gte: Date; lte: Date };
    invoice?: { patient: { fullName: { contains: string; mode: "insensitive" } } };
  } = { kind: "PAYMENT" };

  if (params.from && params.to) {
    const { start, end } = getDateRangeFromStrings(params.from, params.to);
    where.createdAt = { gte: start, lte: end };
  } else if (params.date) {
    const { start, end } = getDayRangeFromDateString(params.date);
    where.createdAt = { gte: start, lte: end };
  } else if (params.month) {
    const { start, end } = getMonthRangeFromString(params.month);
    where.createdAt = { gte: start, lte: end };
  }

  if (params.search?.trim()) {
    where.invoice = {
      patient: { fullName: { contains: params.search.trim(), mode: "insensitive" } },
    };
  }

  const rawPayments = await prisma.invoicePayment.findMany({
    where,
    include: {
      paymentType: { select: { name: true } },
      cashier: { select: { fullName: true } },
      invoice: {
        include: {
          patient: { select: { fullName: true } },
        },
      },
      corrections: {
        where: { kind: "CORRECTION" },
        orderBy: { recordedAt: "asc" },
        include: { createdBy: { select: { fullName: true } } },
      },
    },
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  // Ko'rsatiladigan summa — asl to'lov + uning barcha tuzatishlari (samarali summa).
  const payments = rawPayments.map(({ corrections, ...p }) => {
    const effective =
      tiyin(p.amount) + corrections.reduce((sum, c) => sum + tiyin(c.amount), 0);
    return {
      ...p,
      originalAmount: toNumber(p.amount),
      amount: effective / 100,
      corrections: corrections.map((c) => ({
        id: c.id,
        delta: toNumber(c.amount),
        reason: c.reason,
        accountingDate: c.createdAt,
        recordedAt: c.recordedAt,
        createdByName: c.createdBy?.fullName ?? null,
      })),
    };
  });

  const invoiceWhere: {
    createdAt?: { gte: Date; lte: Date };
    payments: { none: Record<string, never> };
    patient?: { fullName: { contains: string; mode: "insensitive" } };
  } = {
    payments: { none: {} },
  };

  if (where.createdAt) {
    invoiceWhere.createdAt = where.createdAt;
  }
  if (params.search?.trim()) {
    invoiceWhere.patient = {
      fullName: { contains: params.search.trim(), mode: "insensitive" },
    };
  }

  const invoicesWithoutPayments = await prisma.invoice.findMany({
    where: invoiceWhere,
    include: {
      patient: { select: { fullName: true } },
      cashier: { select: { fullName: true } },
      paymentType: { select: { name: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return { payments, invoicesWithoutPayments };
}

export async function cancelInvoiceDebt(invoiceId: string, note?: string) {
  const invoice = await prisma.invoice.findUnique({
    where: { id: invoiceId },
    include: {
      patient: true,
    },
  });

  if (!invoice) {
    throw new KassaUserError("Chek topilmadi");
  }

  if (invoice.status !== "PARTIALLY_PAID" && invoice.status !== "PENDING") {
    throw new KassaUserError("Faqat ochiq qarzli chekni bekor qilish mumkin");
  }

  const balanceDue = toNumber(invoice.balanceDue);
  if (balanceDue <= 0) {
    throw new KassaUserError("Bu chekda ochiq qarz yo'q");
  }

  const trimmedNote = note?.trim();
  const referralNote = trimmedNote
    ? [invoice.referralNote, `Qarz bekor: ${trimmedNote}`].filter(Boolean).join(" | ")
    : invoice.referralNote;

  return prisma.invoice.update({
    where: { id: invoiceId },
    data: {
      status: "CANCELLED",
      balanceDue: 0,
      referralNote,
    },
    include: {
      patient: true,
      paymentType: true,
      cashier: { select: { fullName: true } },
      items: { include: { service: true } },
      payments: {
        orderBy: { createdAt: "asc" },
        include: {
          paymentType: true,
          cashier: { select: { fullName: true } },
        },
      },
    },
  });
}

const refundableInvoiceInclude = {
  patient: true,
  paymentType: true,
  cashier: { select: { fullName: true } },
  items: { include: { service: true } },
  payments: {
    orderBy: { createdAt: "asc" as const },
    include: {
      paymentType: true,
      cashier: { select: { fullName: true } },
    },
  },
};

export async function listRefundableInvoices(params: {
  date?: string;
  month?: string;
  search?: string;
}) {
  const where: Prisma.InvoiceWhereInput = {
    amountPaid: { gt: 0 },
    status: { in: ["PAID", "PARTIALLY_PAID"] },
  };

  const search = params.search?.trim();

  if (search) {
    const searchNum = parseInt(search, 10);
    const searchConditions: Prisma.InvoiceWhereInput[] = [
      { patient: { fullName: { contains: search, mode: "insensitive" } } },
    ];
    if (!Number.isNaN(searchNum)) {
      searchConditions.push({ invoiceNumber: searchNum });
    }
    where.OR = searchConditions;
  } else {
    if (params.date) {
      const { start, end } = getDayRangeFromDateString(params.date);
      where.createdAt = { gte: start, lte: end };
    } else if (params.month) {
      const { start, end } = getMonthRangeFromString(params.month);
      where.createdAt = { gte: start, lte: end };
    }
  }

  return prisma.invoice.findMany({
    where,
    include: refundableInvoiceInclude,
    orderBy: { createdAt: "desc" },
    take: 200,
  });
}

function resolveStatusAfterRefund(amountPaid: number): InvoiceStatus {
  return amountPaid <= 0 ? "REFUNDED" : "PAID";
}

export async function refundInvoiceAmount(params: {
  invoiceId: string;
  refundAmount: number;
  adminId: string;
  paymentId?: string;
  note?: string;
}) {
  if (!(params.refundAmount > 0)) {
    throw new KassaUserError("Qaytarish summasi 0 dan katta bo'lishi kerak");
  }

  const refundAmount = Math.round(params.refundAmount * 100) / 100;

  // Barcha tekshiruvlar qulflangan chek qatorida, tranzaksiya ichida bajariladi:
  // parallel ikkita qaytarish bir xil "amountPaid" ni o'qiy olmaydi.
  return prisma.$transaction(async (tx) => {
    await lockInvoiceRow(tx, params.invoiceId);

    const invoice = await tx.invoice.findUnique({
      where: { id: params.invoiceId },
      include: {
        patient: true,
        payments: { orderBy: { createdAt: "asc" } },
      },
    });

    if (!invoice) {
      throw new KassaUserError("Chek topilmadi", 404);
    }

    if (invoice.status === "CANCELLED" || invoice.status === "REFUNDED") {
      throw new KassaUserError("Bu chek uchun qaytarish mumkin emas");
    }

    // Haqiqiy to'langan summa: to'lov yozuvlari bo'lsa — ularning yig'indisi
    // (oldingi qaytarishlar manfiy yozuv sifatida hisobga olinadi)
    const amountPaid =
      invoice.payments.length > 0
        ? invoice.payments.reduce((sum, p) => sum + toNumber(p.amount), 0)
        : toNumber(invoice.amountPaid);

    if (amountPaid <= 0) {
      throw new KassaUserError("Qaytarish uchun to'lov topilmadi");
    }

    if (refundAmount > amountPaid + 0.001) {
      throw new KassaUserError(
        `Maksimal qaytarish: ${amountPaid.toLocaleString("uz-UZ")} so'm`,
        409
      );
    }

    const originalPayments = invoice.payments.filter((item) => item.kind === "PAYMENT");
    const matchedPayment = params.paymentId
      ? originalPayments.find((item) => item.id === params.paymentId)
      : originalPayments.find((item) => toNumber(item.amount) > 0) ?? originalPayments[0];

    if (params.paymentId) {
      if (!matchedPayment) {
        throw new KassaUserError("To'lov topilmadi");
      }
      // Shu to'lov bo'yicha qolgan summa: asl + tuzatishlar (storno) − unga bog'langan qaytarishlar
      const linked = invoice.payments.filter((p) => p.correctsPaymentId === matchedPayment.id);
      const paymentAmount =
        toNumber(matchedPayment.amount) +
        linked.reduce((sum, p) => sum + toNumber(p.amount), 0);
      if (paymentAmount <= 0) {
        throw new KassaUserError("Bu to'lovdan qaytariladigan summa qolmagan");
      }
      if (refundAmount > paymentAmount + 0.001) {
        throw new KassaUserError(
          `Bu to'lovdan maksimal qaytarish: ${paymentAmount.toLocaleString("uz-UZ")} so'm`
        );
      }
    }

    // Qaytarish yozuvlari asl to'lovga bog'lanmagan, shuning uchun to'lov turi
    // bo'yicha hisoblaymiz: shu turdagi to'lovlar minus shu turdagi oldingi qaytarishlar.
    if (matchedPayment) {
      const sameType = invoice.payments.filter(
        (p) => p.paymentTypeId === matchedPayment.paymentTypeId
      );
      // To'lov + uning tuzatishlari (storno) — haqiqiy olingan summa
      const paidByType = sameType
        .filter((p) => p.kind !== "REFUND")
        .reduce((sum, p) => sum + toNumber(p.amount), 0);
      const refundedByType = sameType
        .filter((p) => p.kind === "REFUND")
        .reduce((sum, p) => sum - toNumber(p.amount), 0);
      const remainingByType = Math.max(0, paidByType - refundedByType);

      if (refundAmount > remainingByType + 0.001) {
        throw new KassaUserError(
          `Bu to'lov turi bo'yicha maksimal qaytarish: ${remainingByType.toLocaleString(
            "uz-UZ"
          )} so'm (oldingi qaytarishlar hisobga olingan)`,
          409
        );
      }
    }

    const newAmountPaid = Math.max(0, amountPaid - refundAmount);
    const newBalanceDue = 0;
    const status = resolveStatusAfterRefund(newAmountPaid);

    const trimmedNote = params.note?.trim();
    const referralNote = trimmedNote
      ? [
          invoice.referralNote,
          `Pul qaytarildi: ${trimmedNote} (${refundAmount.toLocaleString("uz-UZ")} so'm)`,
        ]
          .filter(Boolean)
          .join(" | ")
      : invoice.referralNote;

    const paymentTypeId =
      (matchedPayment ? matchedPayment.paymentTypeId : undefined) ?? invoice.paymentTypeId;

    if (!paymentTypeId) {
      throw new KassaUserError("To'lov turi topilmadi");
    }

    // Qaytarilgan summa chekni qabul qilgan kassir hisobotidan kamayishi uchun
    // to'lovni asl kassirga bog'laymiz (agar topilmasa, adminId)
    const cashierIdForRefund = matchedPayment?.cashierId || invoice.cashierId || params.adminId;

    await tx.invoicePayment.create({
      data: {
        invoiceId: params.invoiceId,
        cashierId: cashierIdForRefund,
        paymentTypeId,
        amount: -refundAmount,
        changeAmount: 0,
        kind: "REFUND",
        reason: trimmedNote || null,
        createdById: params.adminId,
        correctsPaymentId: matchedPayment?.id ?? null,
      },
    });

    const updated = await tx.invoice.update({
      where: { id: params.invoiceId },
      data: {
        amountPaid: newAmountPaid,
        balanceDue: newBalanceDue,
        status,
        referralNote,
        changeAmount: 0,
      },
      include: refundableInvoiceInclude,
    });

    return {
      invoice: updated,
      audit: {
        previousAmountPaid: amountPaid,
        previousStatus: invoice.status,
        newAmountPaid,
        newStatus: status,
        paymentTypeId,
      },
    };
  });
}
