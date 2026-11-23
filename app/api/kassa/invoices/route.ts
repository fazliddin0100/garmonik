import { NextRequest, NextResponse } from "next/server";
import { requireSession, logAudit } from "@/lib/kassa/auth";
import {
  getDayRangeFromDateString,
  getMonthRangeFromString,
  getYearRangeFromString,
} from "@/lib/kassa/date";
import type { Prisma } from ".prisma/kassa-client";
import { getAddonService } from "@/lib/kassa/addon-service";
import {
  chargePaymentGateway,
  computeCashChange,
  computeInvoiceStatus,
  handleFailureAfterCharge,
  type GatewayChargeResult,
} from "@/lib/kassa/invoice-payments";
import { kassaErrorResponse } from "@/lib/kassa/errors";
import { resolveKassaPatientForInvoice } from "@/lib/kassa/patient-bridge";
import { markPatientAfterKassaPayment } from "@/lib/kassa/payment-queue";
import { syncInpatientRoomPaymentAfterInvoice } from "@/lib/inpatient/mark-room-payment";
import { prisma } from "@/lib/kassa/prisma";
import { z } from "zod";

/** Bitta qo'shimcha (custom) xizmatning maksimal narxi, so'm. */
const MAX_CUSTOM_UNIT_PRICE = 100_000_000;
/** Bir qatordagi maksimal miqdor. */
const MAX_ITEM_QUANTITY = 1000;
/** ADMIN bo'lmagan kassir beradigan maksimal chegirma (subtotal ulushi). */
const CASHIER_MAX_DISCOUNT_RATIO = 0.3;
/** Decimal(12,2) ustuniga sig'adigan maksimal summa. */
const MAX_INVOICE_AMOUNT = 9_999_999_999;

const catalogItemSchema = z.object({
  type: z.literal("catalog"),
  serviceId: z.string(),
  quantity: z.number().int().min(1).max(MAX_ITEM_QUANTITY),
});

const customItemSchema = z.object({
  type: z.literal("custom"),
  customName: z.string().trim().min(2).max(200),
  customPrice: z.number().positive().max(MAX_CUSTOM_UNIT_PRICE),
  quantity: z.number().int().min(1).max(MAX_ITEM_QUANTITY),
});

const itemSchema = z.discriminatedUnion("type", [catalogItemSchema, customItemSchema]);

const schema = z.object({
  patientName: z.string().min(2),
  patientPhone: z.string().optional(),
  kassaPatientId: z.string().optional(),
  garmonikPatientId: z.string().uuid().optional(),
  referralNote: z.string().optional(),
  paymentTypeId: z.string(),
  discount: z.number().min(0).max(MAX_INVOICE_AMOUNT).default(0),
  amountPaid: z.number().min(0).max(MAX_INVOICE_AMOUNT),
  isPartialPayment: z.boolean().optional().default(false),
  items: z.array(itemSchema).min(1).max(200),
});

export async function GET(request: NextRequest) {
  const session = await requireSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const limit = Math.min(parseInt(searchParams.get("limit") || "100", 10), 500);
  const date = searchParams.get("date");
  const month = searchParams.get("month");
  const year = searchParams.get("year");
  const search = searchParams.get("search")?.trim();

  const where: Prisma.InvoiceWhereInput = {};

  if (date) {
    const { start, end } = getDayRangeFromDateString(date);
    where.createdAt = { gte: start, lte: end };
  } else if (month) {
    const { start, end } = getMonthRangeFromString(month);
    where.createdAt = { gte: start, lte: end };
  } else if (year) {
    const { start, end } = getYearRangeFromString(year);
    where.createdAt = { gte: start, lte: end };
  }

  if (search) {
    where.patient = {
      fullName: { contains: search, mode: "insensitive" },
    };
  }

  const invoices = await prisma.invoice.findMany({
    where,
    include: {
      patient: true,
      paymentType: true,
      cashier: { select: { fullName: true } },
      items: { include: { service: true } },
      payments: {
        orderBy: { createdAt: "asc" },
        include: { paymentType: true },
      },
    },
    orderBy: { createdAt: "desc" },
    take: limit,
  });

  return NextResponse.json(invoices);
}

export async function POST(request: NextRequest) {
  const session = await requireSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const data = schema.parse(body);

    const catalogIds = data.items
      .filter((i): i is z.infer<typeof catalogItemSchema> => i.type === "catalog")
      .map((i) => i.serviceId);

    const services =
      catalogIds.length > 0
        ? await prisma.service.findMany({
            where: { id: { in: catalogIds }, isActive: true },
          })
        : [];

    if (services.length !== catalogIds.length) {
      return NextResponse.json({ error: "Xizmat topilmadi" }, { status: 400 });
    }

    const serviceMap = Object.fromEntries(services.map((s) => [s.id, s]));
    const addonService = data.items.some((i) => i.type === "custom")
      ? await getAddonService()
      : null;

    let subtotal = 0;
    const lineItems: Array<{
      serviceId: string;
      customLabel?: string;
      quantity: number;
      unitPrice: number;
      subtotal: number;
    }> = [];

    for (const item of data.items) {
      if (item.type === "custom") {
        if (!addonService) {
          return NextResponse.json({ error: "Qo'shimcha xizmat saqlanmadi" }, { status: 400 });
        }
        const unitPrice = item.customPrice;
        const lineSubtotal = unitPrice * item.quantity;
        subtotal += lineSubtotal;
        lineItems.push({
          serviceId: addonService.id,
          customLabel: item.customName.trim(),
          quantity: item.quantity,
          unitPrice,
          subtotal: lineSubtotal,
        });
        continue;
      }

      const service = serviceMap[item.serviceId];
      const unitPrice = parseFloat(service.price.toString());
      const lineSubtotal = unitPrice * item.quantity;
      subtotal += lineSubtotal;
      lineItems.push({
        serviceId: item.serviceId,
        quantity: item.quantity,
        unitPrice,
        subtotal: lineSubtotal,
      });
    }

    // Pul summalarini tiyingacha yaxlitlaymiz (float xatolarini kamaytirish)
    subtotal = Math.round(subtotal * 100) / 100;
    const discount = Math.round(data.discount * 100) / 100;

    if (subtotal > MAX_INVOICE_AMOUNT) {
      return NextResponse.json({ error: "Chek summasi juda katta" }, { status: 400 });
    }

    if (discount > subtotal) {
      return NextResponse.json(
        { error: "Chegirma jami summadan oshmasligi kerak" },
        { status: 400 }
      );
    }

    if (session.role !== "ADMIN" && discount > subtotal * CASHIER_MAX_DISCOUNT_RATIO) {
      return NextResponse.json(
        {
          error: `Kassir chegirmasi ${Math.round(
            CASHIER_MAX_DISCOUNT_RATIO * 100
          )}% dan oshmasligi kerak. Kattaroq chegirma uchun administratorga murojaat qiling.`,
        },
        { status: 403 }
      );
    }

    const total = Math.max(0, subtotal - discount);

    const paymentType = await prisma.paymentType.findUnique({
      where: { id: data.paymentTypeId },
    });

    if (!paymentType) {
      return NextResponse.json({ error: "To'lov turi topilmadi" }, { status: 400 });
    }

    const isCash = paymentType.platform === "CASH";
    const isPartial = data.isPartialPayment;
    const paymentAmount = isPartial
      ? data.amountPaid
      : isCash
        ? data.amountPaid || total
        : total;

    if (total <= 0) {
      return NextResponse.json({ error: "Jami summa 0 bo'lishi mumkin emas" }, { status: 400 });
    }

    if (isPartial) {
      if (paymentAmount < 0 || paymentAmount >= total) {
        return NextResponse.json(
          {
            error:
              "Qisman to'lov summasi 0 bo'lishi mumkin, lekin jami summadan kichik bo'lishi kerak",
          },
          { status: 400 }
        );
      }
    } else if (isCash && paymentAmount < total) {
      return NextResponse.json(
        {
          error:
            "Naqt pul yetarli emas. Qisman to'lov uchun «Qisman to'lov» rejimini yoqing.",
        },
        { status: 400 }
      );
    }

    const changeAmount = computeCashChange(paymentType, paymentAmount, total, !isPartial);
    const appliedAmount = isPartial ? paymentAmount : Math.min(paymentAmount, total);
    const balanceDue = Math.max(0, total - appliedAmount);
    const status = computeInvoiceStatus(total, appliedAmount);

    // Bemorni terminaldan oldin aniqlaymiz: pul yechilgandan keyin xato chiqish ehtimoli kamayadi
    const patient = await resolveKassaPatientForInvoice({
      kassaPatientId: data.kassaPatientId,
      garmonikPatientId: data.garmonikPatientId,
      patientName: data.patientName,
      patientPhone: data.patientPhone,
    });

    const charge: GatewayChargeResult | null =
      appliedAmount > 0
        ? await chargePaymentGateway({
            paymentType,
            amount: appliedAmount,
            reference: `INV-${Date.now()}-${session.id.slice(-6)}`,
            description: data.patientName,
          })
        : null;

    let invoiceWithPayments;
    try {
      invoiceWithPayments = await prisma.$transaction(async (tx) => {
        const created = await tx.invoice.create({
          data: {
            patientId: patient.id,
            cashierId: session.id,
            paymentTypeId: data.paymentTypeId,
            subtotal,
            discount,
            total,
            amountPaid: appliedAmount,
            balanceDue,
            changeAmount,
            referralNote: data.referralNote,
            status,
            items: { create: lineItems },
          },
        });

        if (appliedAmount > 0) {
          await tx.invoicePayment.create({
            data: {
              invoiceId: created.id,
              cashierId: session.id,
              paymentTypeId: paymentType.id,
              amount: appliedAmount,
              changeAmount,
            },
          });
        }

        return tx.invoice.findUniqueOrThrow({
          where: { id: created.id },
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
      });
    } catch (txError) {
      throw await handleFailureAfterCharge({
        charge,
        error: txError,
        userId: session.id,
        amount: appliedAmount,
        paymentTypeId: paymentType.id,
        context: "createInvoice",
      });
    }

    const invoice = invoiceWithPayments;

    const customItems = data.items
      .filter((i): i is z.infer<typeof customItemSchema> => i.type === "custom")
      .map((i) => ({ name: i.customName, price: i.customPrice, quantity: i.quantity }));

    try {
      await logAudit(
        session.id,
        "INVOICE_CREATED",
        "invoice",
        invoice.id,
        undefined,
        JSON.stringify({
          patientName: data.patientName,
          invoiceNumber: invoice.invoiceNumber,
          subtotal,
          discount,
          total,
          amountPaid: appliedAmount,
          isPartial,
          role: session.role,
          ...(customItems.length > 0 ? { customItems } : {}),
          ...(charge?.charged
            ? { gatewayReference: charge.reference, transactionId: charge.transactionId }
            : {}),
        })
      );
    } catch (auditError) {
      // Chek allaqachon saqlangan — audit xatosi to'lovni bekor qilmasligi kerak
      console.error("Invoice audit log failed:", auditError);
    }

    if (data.garmonikPatientId) {
      try {
        await syncInpatientRoomPaymentAfterInvoice(data.garmonikPatientId, invoice.id);
        await markPatientAfterKassaPayment(data.garmonikPatientId);
      } catch (queueError) {
        console.error("queue status update failed:", queueError);
      }
    } else if (patient.garmonikPatientId) {
      try {
        await syncInpatientRoomPaymentAfterInvoice(patient.garmonikPatientId, invoice.id);
        await markPatientAfterKassaPayment(patient.garmonikPatientId);
      } catch (queueError) {
        console.error("queue status update failed:", queueError);
      }
    }

    return NextResponse.json(invoiceWithPayments, { status: 201 });
  } catch (e) {
    if (e instanceof z.ZodError) {
      const first = e.issues[0];
      const field = first?.path.join(".") || "";
      return NextResponse.json(
        { error: field ? `${field}: noto'g'ri ma'lumot` : "Ma'lumotlar noto'g'ri kiritilgan" },
        { status: 400 }
      );
    }

    return kassaErrorResponse(e, "To'lov saqlanmadi", "Invoice POST error");
  }
}
