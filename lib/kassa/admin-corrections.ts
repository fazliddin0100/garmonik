import { KassaUserError } from "./errors";
import { computeExpenseStatus } from "./expense-payments";
import { computeInvoiceStatus, lockInvoiceRow } from "./invoice-payments";
import { getDateRangeFromStrings, getDayRangeFromDateString, getMonthRangeFromString, parseClinicDateString } from "./date";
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
    invoice.payments.some((p) => toNumber(p.amount) < 0) ||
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

export async function correctInvoicePaymentAmount(
  paymentId: string,
  amount: number
) {
  if (amount < 0) {
    throw new KassaUserError("Summa manfiy bo'lishi mumkin emas");
  }

  const payment = await prisma.invoicePayment.findUnique({
    where: { id: paymentId },
  });

  if (!payment) {
    throw new KassaUserError("To'lov topilmadi");
  }

  await prisma.invoicePayment.update({
    where: { id: paymentId },
    data: { amount },
  });

  return syncInvoiceFinancials(payment.invoiceId);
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

export async function correctExpenseAmount(expenseId: string, amount: number) {
  if (amount <= 0) {
    throw new KassaUserError("Xarajat summasi 0 dan katta bo'lishi kerak");
  }

  const expense = await prisma.expense.findUnique({ where: { id: expenseId } });
  if (!expense) {
    throw new KassaUserError("Xarajat topilmadi");
  }

  await prisma.expense.update({
    where: { id: expenseId },
    data: { amount },
  });

  return syncExpenseFinancials(expenseId);
}

export async function correctExpensePaymentAmount(
  paymentId: string,
  amount: number
) {
  if (amount < 0) {
    throw new KassaUserError("Summa manfiy bo'lishi mumkin emas");
  }

  const payment = await prisma.expensePayment.findUnique({
    where: { id: paymentId },
  });

  if (!payment) {
    throw new KassaUserError("To'lov topilmadi");
  }

  await prisma.expensePayment.update({
    where: { id: paymentId },
    data: { amount },
  });

  return syncExpenseFinancials(payment.expenseId);
}

export async function correctExpensePaidAmount(
  expenseId: string,
  amountPaid: number
) {
  if (amountPaid < 0) {
    throw new KassaUserError("To'langan summa manfiy bo'lishi mumkin emas");
  }

  const expense = await prisma.expense.findUnique({
    where: { id: expenseId },
    include: { payments: true },
  });

  if (!expense) {
    throw new KassaUserError("Xarajat topilmadi");
  }

  if (expense.payments.length === 1) {
    await prisma.expensePayment.update({
      where: { id: expense.payments[0].id },
      data: { amount: amountPaid },
    });
  } else if (expense.payments.length > 1) {
    throw new KassaUserError(
      "Bir nechta to'lov bor. Har bir to'lovni alohida tahrirlang"
    );
  } else {
    await prisma.expense.update({
      where: { id: expenseId },
      data: { amountPaid },
    });
  }

  return syncExpenseFinancials(expenseId);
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
  }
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

  const expense = await prisma.expense.findUnique({
    where: { id: expenseId },
    include: { payments: true },
  });

  if (!expense) {
    throw new KassaUserError("Xarajat topilmadi");
  }

  await prisma.expense.update({
    where: { id: expenseId },
    data: {
      category: data.category,
      categoryDetail:
        data.category === OTHER_EXPENSE_CATEGORY
          ? data.categoryDetail?.trim() || null
          : null,
      amount: data.amount,
      date: parseClinicDateString(data.date),
      description: data.description?.trim() || null,
      payeeName: data.payeeName?.trim() || null,
    },
  });

  if (expense.payments.length === 1) {
    await prisma.expensePayment.update({
      where: { id: expense.payments[0].id },
      data: { amount: data.amountPaid },
    });
  } else if (expense.payments.length > 1) {
    const currentPaid = expense.payments.reduce(
      (sum, payment) => sum + toNumber(payment.amount),
      0
    );
    if (Math.abs(currentPaid - data.amountPaid) > 0.01) {
      throw new KassaUserError(
        "Bir nechta to'lov bor. To'langan summani alohida to'lovlar orqali tahrirlang"
      );
    }
  } else if (expense.payments.length === 0) {
    await prisma.expense.update({
      where: { id: expenseId },
      data: { amountPaid: data.amountPaid },
    });
  }

  return syncExpenseFinancials(expenseId);
}

export async function listIncomeCorrections(params: {
  date?: string;
  from?: string;
  to?: string;
  month?: string;
  search?: string;
}) {
  const where: {
    createdAt?: { gte: Date; lte: Date };
    invoice?: { patient: { fullName: { contains: string; mode: "insensitive" } } };
  } = {};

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

  const payments = await prisma.invoicePayment.findMany({
    where,
    include: {
      paymentType: { select: { name: true } },
      cashier: { select: { fullName: true } },
      invoice: {
        include: {
          patient: { select: { fullName: true } },
        },
      },
    },
    orderBy: { createdAt: "desc" },
    take: 200,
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

    const matchedPayment = params.paymentId
      ? invoice.payments.find((item) => item.id === params.paymentId)
      : invoice.payments.find((item) => toNumber(item.amount) > 0) ?? invoice.payments[0];

    if (params.paymentId) {
      if (!matchedPayment) {
        throw new KassaUserError("To'lov topilmadi");
      }
      const paymentAmount = toNumber(matchedPayment.amount);
      if (paymentAmount <= 0) {
        throw new KassaUserError("Bu yozuvdan qaytarib bo'lmaydi");
      }
      if (refundAmount > paymentAmount + 0.001) {
        throw new KassaUserError("Bu to'lovdan ko'p qaytarib bo'lmaydi");
      }
    }

    // Qaytarish yozuvlari asl to'lovga bog'lanmagan, shuning uchun to'lov turi
    // bo'yicha hisoblaymiz: shu turdagi to'lovlar minus shu turdagi oldingi qaytarishlar.
    if (matchedPayment) {
      const sameType = invoice.payments.filter(
        (p) => p.paymentTypeId === matchedPayment.paymentTypeId
      );
      const paidByType = sameType
        .filter((p) => toNumber(p.amount) > 0)
        .reduce((sum, p) => sum + toNumber(p.amount), 0);
      const refundedByType = sameType
        .filter((p) => toNumber(p.amount) < 0)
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
