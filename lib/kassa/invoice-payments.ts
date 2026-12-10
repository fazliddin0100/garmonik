import { GatewayChargedNotSavedError, KassaUserError } from "./errors";
import type { InvoiceStatus, PaymentPlatform, PaymentType, Prisma } from ".prisma/kassa-client";
import { processGatewayPayment, requiresPaymentGateway } from "./payment-gateway";
import { prisma } from "./prisma";
import { toNumber } from "./utils";

export type PaymentInput = {
  paymentTypeId: string;
  amount: number;
  changeAmount?: number;
};

export async function resolvePaymentType(paymentTypeId: string) {
  const paymentType = await prisma.paymentType.findUnique({
    where: { id: paymentTypeId },
  });
  if (!paymentType) {
    throw new KassaUserError("To'lov turi topilmadi");
  }
  return paymentType;
}

export type GatewayChargeResult = {
  /** true — terminal orqali pul haqiqatan yechildi */
  charged: boolean;
  reference: string;
  transactionId?: string;
};

export async function chargePaymentGateway(params: {
  paymentType: PaymentType;
  amount: number;
  reference: string;
  description: string;
}): Promise<GatewayChargeResult> {
  if (!requiresPaymentGateway(params.paymentType.platform)) {
    return { charged: false, reference: params.reference };
  }

  if (!params.paymentType.gatewayHost?.trim()) {
    return { charged: false, reference: params.reference };
  }

  const gatewayResult = await processGatewayPayment({
    host: params.paymentType.gatewayHost,
    port: params.paymentType.gatewayPort,
    path: params.paymentType.gatewayPath,
    platform: params.paymentType.platform,
    amount: params.amount,
    reference: params.reference,
    description: params.description,
  });

  if (!gatewayResult.success) {
    throw new KassaUserError(
      gatewayResult.error || "To'lov terminali orqali to'lov amalga oshmadi"
    );
  }

  return {
    charged: true,
    reference: params.reference,
    transactionId: gatewayResult.transactionId,
  };
}

/**
 * Karta orqali pul yechilgandan keyin bazaga yozish muvaffaqiyatsiz bo'lsa chaqiriladi:
 * xavfsizlik/audit hodisasini yozadi va xodimga aniq xabar beruvchi xatoni qaytaradi.
 * Agar to'lov yechilmagan bo'lsa, asl xatoni o'zgartirmasdan qaytaradi.
 */
export async function handleFailureAfterCharge(params: {
  charge: GatewayChargeResult | null;
  error: unknown;
  userId: string;
  amount: number;
  paymentTypeId: string;
  invoiceId?: string;
  context: string;
}): Promise<unknown> {
  if (!params.charge?.charged) {
    return params.error;
  }

  const details = {
    event: "GATEWAY_CHARGED_NOT_SAVED",
    context: params.context,
    gatewayReference: params.charge.reference,
    transactionId: params.charge.transactionId,
    amount: params.amount,
    paymentTypeId: params.paymentTypeId,
    invoiceId: params.invoiceId,
    error:
      params.error instanceof Error
        ? `${params.error.name}: ${params.error.message}`.slice(0, 1000)
        : String(params.error).slice(0, 1000),
  };

  console.error("[SECURITY] Gateway charged but DB write failed:", details, params.error);

  try {
    await prisma.auditLog.create({
      data: {
        userId: params.userId,
        action: "SECURITY_GATEWAY_CHARGED_NOT_SAVED",
        entity: params.invoiceId ? "invoice" : "payment_gateway",
        entityId: params.invoiceId ?? params.charge.reference,
        details: JSON.stringify(details),
      },
    });
  } catch (auditError) {
    console.error("[SECURITY] Failed to write audit log for charged payment:", auditError);
  }

  return new GatewayChargedNotSavedError({
    reference: params.charge.reference,
    transactionId: params.charge.transactionId,
    amount: params.amount,
  });
}

export function computeCashChange(
  paymentType: PaymentType,
  amount: number,
  dueAmount: number,
  allowOverpay: boolean
) {
  if (paymentType.platform !== "CASH") {
    return 0;
  }
  if (allowOverpay) {
    return Math.max(0, amount - dueAmount);
  }
  return 0;
}

export function computeInvoiceStatus(
  total: number,
  amountPaid: number
): InvoiceStatus {
  if (amountPaid >= total) {
    return "PAID";
  }
  if (total > 0) {
    return "PARTIALLY_PAID";
  }
  return "PENDING";
}

export async function recordInvoicePayment(params: {
  invoiceId: string;
  cashierId: string;
  paymentType: PaymentType;
  amount: number;
  changeAmount?: number;
  createdAt?: Date;
}) {
  return prisma.invoicePayment.create({
    data: {
      invoiceId: params.invoiceId,
      cashierId: params.cashierId,
      paymentTypeId: params.paymentType.id,
      amount: params.amount,
      changeAmount: params.changeAmount ?? 0,
      ...(params.createdAt ? { createdAt: params.createdAt } : {}),
    },
    include: {
      paymentType: true,
      cashier: { select: { fullName: true } },
    },
  });
}

/**
 * Chek qatorini tranzaksiya oxirigacha qulflaydi (SELECT ... FOR UPDATE),
 * shunda parallel to'lov/qaytarish so'rovlari bir xil eski qiymatni o'qimaydi.
 */
export async function lockInvoiceRow(tx: Prisma.TransactionClient, invoiceId: string) {
  const rows = await tx.$queryRaw<Array<{ id: string }>>`
    SELECT id FROM "kassa"."invoices" WHERE id = ${invoiceId} FOR UPDATE
  `;
  if (rows.length === 0) {
    throw new KassaUserError("Chek topilmadi", 404);
  }
}

const paidInvoiceInclude = {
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

function assertInvoiceHasDebt(invoice: { status: InvoiceStatus; balanceDue: unknown }) {
  if (invoice.status !== "PARTIALLY_PAID") {
    throw new KassaUserError("Bu chek uchun qarz qolmagan");
  }
  const balanceDue = toNumber(invoice.balanceDue as { toString(): string });
  if (balanceDue <= 0) {
    throw new KassaUserError("Bu chek uchun qarz qolmagan");
  }
  return balanceDue;
}

export async function applyInvoicePayment(params: {
  invoiceId: string;
  cashierId: string;
  payment: PaymentInput;
  patientName: string;
  note?: string;
}) {
  // 1) Dastlabki tekshiruv (terminalni bekorga chaqirmaslik uchun)
  const invoice = await prisma.invoice.findUnique({
    where: { id: params.invoiceId },
    include: { patient: true },
  });

  if (!invoice) {
    throw new KassaUserError("Chek topilmadi", 404);
  }

  const initialBalanceDue = assertInvoiceHasDebt(invoice);

  const paymentType = await resolvePaymentType(params.payment.paymentTypeId);
  const isCash = paymentType.platform === "CASH";
  const allowOverpay = isCash;
  const paymentAmount = params.payment.amount;

  if (paymentAmount <= 0) {
    throw new KassaUserError("To'lov summasi 0 dan katta bo'lishi kerak");
  }

  if (!allowOverpay && paymentAmount > initialBalanceDue) {
    throw new KassaUserError(
      `Maksimal to'lov: ${initialBalanceDue.toLocaleString("uz-UZ")} so'm`
    );
  }

  const chargedAmount = allowOverpay
    ? Math.min(paymentAmount, initialBalanceDue)
    : paymentAmount;

  // 2) Karta terminali (agar kerak bo'lsa) — tranzaksiyadan oldin
  const charge = await chargePaymentGateway({
    paymentType,
    amount: chargedAmount,
    reference: `INV-PAY-${Date.now()}-${params.cashierId.slice(-6)}`,
    description: invoice.patient.fullName || params.patientName,
  });

  // 3) Qulflangan qatorda qayta tekshirib yozish
  try {
    return await prisma.$transaction(async (tx) => {
      await lockInvoiceRow(tx, params.invoiceId);

      const locked = await tx.invoice.findUniqueOrThrow({
        where: { id: params.invoiceId },
      });
      const balanceDue = assertInvoiceHasDebt(locked);

      let appliedAmount: number;
      if (charge.charged) {
        // Terminal aynan chargedAmount yechgan — undan ortiq qarz bo'lmasa, rad etamiz
        if (chargedAmount > balanceDue + 0.001) {
          throw new KassaUserError(
            `Qarz o'zgargan. Maksimal to'lov: ${balanceDue.toLocaleString("uz-UZ")} so'm`,
            409
          );
        }
        appliedAmount = chargedAmount;
      } else if (allowOverpay) {
        appliedAmount = Math.min(paymentAmount, balanceDue);
      } else {
        if (paymentAmount > balanceDue + 0.001) {
          throw new KassaUserError(
            `Maksimal to'lov: ${balanceDue.toLocaleString("uz-UZ")} so'm`,
            409
          );
        }
        appliedAmount = paymentAmount;
      }

      const changeAmount = computeCashChange(
        paymentType,
        paymentAmount,
        balanceDue,
        allowOverpay
      );

      const previousPaid = toNumber(locked.amountPaid);
      const total = toNumber(locked.total);
      const newAmountPaid = previousPaid + appliedAmount;
      const newBalanceDue = Math.max(0, total - newAmountPaid);
      const status = computeInvoiceStatus(total, newAmountPaid);
      const trimmedNote = params.note?.trim();
      const referralNote = trimmedNote
        ? [locked.referralNote, `Qarz to'lovi: ${trimmedNote}`].filter(Boolean).join(" | ")
        : locked.referralNote;

      const paymentRecord = await tx.invoicePayment.create({
        data: {
          invoiceId: locked.id,
          cashierId: params.cashierId,
          paymentTypeId: paymentType.id,
          amount: appliedAmount,
          changeAmount,
        },
        include: {
          paymentType: true,
          cashier: { select: { fullName: true } },
        },
      });

      const updatedInvoice = await tx.invoice.update({
        where: { id: locked.id },
        data: {
          amountPaid: newAmountPaid,
          balanceDue: newBalanceDue,
          status,
          paymentTypeId: previousPaid === 0 ? paymentType.id : locked.paymentTypeId,
          changeAmount: isCash ? changeAmount : 0,
          referralNote,
        },
        include: paidInvoiceInclude,
      });

      return { paymentRecord, invoice: updatedInvoice };
    });
  } catch (error) {
    throw await handleFailureAfterCharge({
      charge,
      error,
      userId: params.cashierId,
      amount: chargedAmount,
      paymentTypeId: paymentType.id,
      invoiceId: params.invoiceId,
      context: "applyInvoicePayment",
    });
  }
}

/**
 * To'lov summasini xizmatlar bo'yicha taqsimlaydi.
 * Ulush bazasi — xizmatlar yig'indisi (chegirmadan oldingi). Chegirma bor chekda
 * chek jami (total) bilan bo'linsa, ulushlar yig'indisi to'lovdan oshib ketardi.
 * Shu sababli ulushlar yig'indisi doim paymentAmount ga teng bo'ladi.
 */
export function allocatePaymentToServices(
  items: Array<{ subtotal: { toString(): string } }>,
  paymentAmount: number
) {
  const subtotalTiyin = items.reduce(
    (sum, item) => sum + Math.round(toNumber(item.subtotal) * 100),
    0
  );
  if (subtotalTiyin <= 0) {
    return items.map(() => 0);
  }

  return items.map((item) => {
    const itemTiyin = Math.round(toNumber(item.subtotal) * 100);
    return paymentAmount * (itemTiyin / subtotalTiyin);
  });
}

export function sumPaymentsByPlatform(
  payments: Array<{
    amount: { toString(): string };
    paymentType: { platform: PaymentPlatform };
    kind?: string;
  }>
) {
  const byPlatform: Record<PaymentPlatform, { total: number; count: number }> = {
    CASH: { total: 0, count: 0 },
    HUMO: { total: 0, count: 0 },
    VISA: { total: 0, count: 0 },
    UZCARD: { total: 0, count: 0 },
    TERMINAL: { total: 0, count: 0 },
    CLICK: { total: 0, count: 0 },
    PAYME: { total: 0, count: 0 },
    CUSTOM: { total: 0, count: 0 },
  };

  // Tiyinda (butun son) yig'iladi — suzuvchi nuqta xatosi to'planmasin.
  const tiyin: Partial<Record<PaymentPlatform, number>> = {};
  for (const payment of payments) {
    const platform = payment.paymentType.platform;
    const amountTiyin = Math.round(toNumber(payment.amount) * 100);
    tiyin[platform] = (tiyin[platform] ?? 0) + amountTiyin;
    // Son — faqat asl to'lovlar (tuzatish/qaytarish summaga kiradi, songa emas)
    if (amountTiyin > 0 && (payment.kind ?? "PAYMENT") === "PAYMENT") {
      byPlatform[platform].count += 1;
    }
  }
  for (const [platform, value] of Object.entries(tiyin) as Array<[PaymentPlatform, number]>) {
    byPlatform[platform].total = value / 100;
  }

  return byPlatform;
}
