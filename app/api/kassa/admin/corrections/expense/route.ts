import { NextRequest, NextResponse } from "next/server";
import { requireSession, logAudit } from "@/lib/kassa/auth";
import {
  correctExpenseDetails,
  correctExpensePaymentAmount,
} from "@/lib/kassa/admin-corrections";
import { OTHER_EXPENSE_CATEGORY } from "@/lib/kassa/expenses";
import { kassaErrorResponse, KassaUserError } from "@/lib/kassa/errors";
import { prisma } from "@/lib/kassa/prisma";
import { toNumber } from "@/lib/kassa/utils";
import { z } from "zod";

function expenseSnapshot(expense: {
  category: string;
  categoryDetail: string | null;
  amount: { toString(): string };
  amountPaid: { toString(): string };
  balanceDue: { toString(): string };
  status: string;
  date: Date;
  description: string | null;
  payeeName: string | null;
}) {
  return {
    category: expense.category,
    categoryDetail: expense.categoryDetail,
    amount: toNumber(expense.amount),
    amountPaid: toNumber(expense.amountPaid),
    balanceDue: toNumber(expense.balanceDue),
    status: expense.status,
    date: expense.date.toISOString(),
    description: expense.description,
    payeeName: expense.payeeName,
  };
}

export const dynamic = "force-dynamic";

const expenseSchema = z
  .object({
    type: z.literal("expense"),
    expenseId: z.string(),
    category: z.string().min(1),
    categoryDetail: z.string().optional().nullable(),
    amount: z.number().positive(),
    amountPaid: z.number().min(0),
    date: z.string().min(1),
    description: z.string().optional().nullable(),
    payeeName: z.string().optional().nullable(),
    reason: z.string().trim().min(3, "Tuzatish sababini yozing").max(500),
  })
  .superRefine((data, ctx) => {
    if (data.category === OTHER_EXPENSE_CATEGORY && !data.categoryDetail?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Boshqa xarajat turini kiriting",
        path: ["categoryDetail"],
      });
    }
    if (
      data.amountPaid > 0 &&
      data.amountPaid < data.amount &&
      !data.payeeName?.trim()
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Qisman to'lov uchun kimga qarz ekanligini kiriting",
        path: ["payeeName"],
      });
    }
  });

const paymentSchema = z.object({
  type: z.literal("payment"),
  paymentId: z.string(),
  amount: z.number().min(0),
  reason: z.string().trim().min(3, "Tuzatish sababini yozing").max(500),
});

const patchSchema = z.union([expenseSchema, paymentSchema]);

function jsonSafe<T>(value: T) {
  return JSON.parse(JSON.stringify(value));
}

export async function PATCH(request: NextRequest) {
  try {
    const session = await requireSession(["ADMIN"]);
    if (!session) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    let bodyRaw: unknown;
    try {
      bodyRaw = await request.json();
    } catch {
      return NextResponse.json({ error: "So'rov tanasi noto'g'ri" }, { status: 400 });
    }

    const body = patchSchema.parse(bodyRaw);

    if (body.type === "payment") {
      const oldPayment = await prisma.expensePayment.findUnique({
        where: { id: body.paymentId },
        include: { expense: true },
      });
      if (!oldPayment) {
        throw new KassaUserError("To'lov topilmadi", 404);
      }
      const { expense, correction } = await correctExpensePaymentAmount(
        body.paymentId,
        body.amount,
        { reason: body.reason, adminId: session.id }
      );
      await logAudit(
        session.id,
        "ADMIN_CORRECT_EXPENSE_PAYMENT",
        "expense_payment",
        body.paymentId,
        undefined,
        JSON.stringify({
          expenseId: oldPayment.expenseId,
          storno: true,
          reason: body.reason,
          originalPaymentAmount: toNumber(oldPayment.amount),
          accountingDate: correction.accountingDate,
          closedMonth: correction.closedMonth,
          old: {
            paymentAmount: correction.previousAmount,
            expense: expenseSnapshot(oldPayment.expense),
          },
          new: {
            paymentAmount: correction.newAmount,
            delta: correction.delta,
            expense: expenseSnapshot(expense),
          },
        })
      );
      return NextResponse.json(jsonSafe({ ...expense, correction }));
    }

    const oldExpense = await prisma.expense.findUnique({ where: { id: body.expenseId } });
    if (!oldExpense) {
      throw new KassaUserError("Xarajat topilmadi", 404);
    }

    const { expense, correction } = await correctExpenseDetails(body.expenseId, {
      category: body.category,
      categoryDetail: body.categoryDetail,
      amount: body.amount,
      amountPaid: body.amountPaid,
      date: body.date,
      description: body.description,
      payeeName: body.payeeName,
    }, { reason: body.reason, adminId: session.id });

    await logAudit(
      session.id,
      "ADMIN_CORRECT_EXPENSE",
      "expense",
      body.expenseId,
      undefined,
      JSON.stringify({
        reason: body.reason,
        storno: Boolean(correction),
        correction,
        old: expenseSnapshot(oldExpense),
        new: expenseSnapshot(expense),
      })
    );

    return NextResponse.json(jsonSafe({ ...expense, correction }));
  } catch (e) {
    if (e instanceof z.ZodError) {
      const msg = e.issues[0]?.message || "Noto'g'ri ma'lumot";
      return NextResponse.json({ error: msg }, { status: 400 });
    }

    return kassaErrorResponse(e, "Saqlashda xatolik", "PATCH /api/kassa/admin/corrections/expense failed");
  }
}
