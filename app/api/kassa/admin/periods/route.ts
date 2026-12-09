import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireSession, logAudit } from "@/lib/kassa/auth";
import { closeMonth, listPeriods, reopenMonth } from "@/lib/kassa/period-close";
import { buildMonthlyReport, saveMonthlyReport, type MonthlyReport } from "@/lib/kassa/monthly-report";
import { kassaErrorResponse } from "@/lib/kassa/errors";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await requireSession(["ADMIN"]);
  if (!session) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  try {
    return NextResponse.json({ periods: await listPeriods() });
  } catch (e) {
    return kassaErrorResponse(e, "Oylar yuklanmadi", "GET /api/kassa/admin/periods failed");
  }
}

const schema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("close"),
    month: z.string(),
    note: z.string().max(500).optional(),
  }),
  z.object({
    action: z.literal("reopen"),
    month: z.string(),
    note: z.string().trim().min(3, "Qayta ochish sababini yozing").max(500),
  }),
]);

export async function POST(request: NextRequest) {
  const session = await requireSession(["ADMIN"]);
  if (!session) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  try {
    const body = schema.parse(await request.json());
    let report: MonthlyReport | null = null;
    if (body.action === "close") {
      await closeMonth(body.month, session.id, body.note);
      // Yopilish paytidagi raqamlar muzlatiladi — keyingi PDF lar aynan shu nusxadan chiqadi.
      report = await buildMonthlyReport(body.month, session.fullName);
      await saveMonthlyReport(body.month, report);
      await logAudit(
        session.id,
        "ADMIN_CLOSE_PERIOD",
        "period",
        body.month,
        undefined,
        JSON.stringify({ month: body.month, note: body.note?.trim() || null })
      );
    } else {
      const previous = await reopenMonth(body.month);
      await logAudit(
        session.id,
        "ADMIN_REOPEN_PERIOD",
        "period",
        body.month,
        undefined,
        JSON.stringify({
          month: body.month,
          reason: body.note,
          wasClosedAt: previous.closedAt,
          wasClosedById: previous.closedById,
        })
      );
    }
    return NextResponse.json({ periods: await listPeriods(), report });
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json(
        { error: e.issues[0]?.message || "Noto'g'ri ma'lumot" },
        { status: 400 }
      );
    }
    return kassaErrorResponse(e, "Saqlashda xatolik", "POST /api/kassa/admin/periods failed");
  }
}
