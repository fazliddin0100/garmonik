import { NextRequest, NextResponse } from "next/server";
import { requireSession, logAudit } from "@/lib/kassa/auth";
import {
  correctInvoiceAmounts,
  correctInvoicePaymentAmount,
  listIncomeCorrections,
} from "@/lib/kassa/admin-corrections";
import { kassaErrorResponse, KassaUserError } from "@/lib/kassa/errors";
import { prisma } from "@/lib/kassa/prisma";
import { toNumber } from "@/lib/kassa/utils";
import { z } from "zod";

function invoiceAmounts(invoice: {
  subtotal: { toString(): string };
  discount: { toString(): string };
  total: { toString(): string };
  amountPaid: { toString(): string };
  balanceDue: { toString(): string };
  status: string;
}) {
  return {
    subtotal: toNumber(invoice.subtotal),
    discount: toNumber(invoice.discount),
    total: toNumber(invoice.total),
    amountPaid: toNumber(invoice.amountPaid),
    balanceDue: toNumber(invoice.balanceDue),
    status: invoice.status,
  };
}

export async function GET(request: NextRequest) {
  const session = await requireSession(["ADMIN"]);
  if (!session) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const data = await listIncomeCorrections({
    date: searchParams.get("date") || undefined,
    from: searchParams.get("from") || undefined,
    to: searchParams.get("to") || undefined,
    month: searchParams.get("month") || undefined,
    search: searchParams.get("search") || undefined,
  });

  return NextResponse.json(data);
}

const paymentSchema = z.object({
  type: z.literal("payment"),
  paymentId: z.string(),
  amount: z.number().min(0),
});

const invoiceSchema = z.object({
  type: z.literal("invoice"),
  invoiceId: z.string(),
  total: z.number().positive().optional(),
  discount: z.number().min(0).optional(),
  amountPaid: z.number().min(0).optional(),
});

const patchSchema = z.discriminatedUnion("type", [paymentSchema, invoiceSchema]);

export async function PATCH(request: NextRequest) {
  const session = await requireSession(["ADMIN"]);
  if (!session) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = patchSchema.parse(await request.json());

    if (body.type === "payment") {
      const oldPayment = await prisma.invoicePayment.findUnique({
        where: { id: body.paymentId },
        include: { invoice: true },
      });
      if (!oldPayment) {
        throw new KassaUserError("To'lov topilmadi", 404);
      }
      const invoice = await correctInvoicePaymentAmount(body.paymentId, body.amount);
      await logAudit(
        session.id,
        "ADMIN_CORRECT_INCOME_PAYMENT",
        "invoice_payment",
        body.paymentId,
        undefined,
        JSON.stringify({
          invoiceId: oldPayment.invoiceId,
          invoiceNumber: invoice.invoiceNumber,
          old: {
            paymentAmount: toNumber(oldPayment.amount),
            invoice: invoiceAmounts(oldPayment.invoice),
          },
          new: {
            paymentAmount: body.amount,
            invoice: invoiceAmounts(invoice),
          },
        })
      );
      return NextResponse.json(invoice);
    }

    const oldInvoice = await prisma.invoice.findUnique({ where: { id: body.invoiceId } });
    if (!oldInvoice) {
      throw new KassaUserError("Chek topilmadi", 404);
    }

    const invoice = await correctInvoiceAmounts(body.invoiceId, {
      total: body.total,
      discount: body.discount,
      amountPaid: body.amountPaid,
    });
    await logAudit(
      session.id,
      "ADMIN_CORRECT_INVOICE",
      "invoice",
      body.invoiceId,
      undefined,
      JSON.stringify({
        invoiceNumber: invoice.invoiceNumber,
        requested: {
          total: body.total,
          discount: body.discount,
          amountPaid: body.amountPaid,
        },
        old: invoiceAmounts(oldInvoice),
        new: invoiceAmounts(invoice),
      })
    );
    return NextResponse.json(invoice);
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json({ error: "Noto'g'ri ma'lumot" }, { status: 400 });
    }
    return kassaErrorResponse(e, "Saqlashda xatolik", "PATCH /api/kassa/admin/corrections/income failed");
  }
}
