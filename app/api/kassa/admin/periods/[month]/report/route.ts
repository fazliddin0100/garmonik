import { NextRequest, NextResponse } from "next/server";
import { requireSession } from "@/lib/kassa/auth";
import { getClosedMonthReport } from "@/lib/kassa/monthly-report";
import { kassaErrorResponse } from "@/lib/kassa/errors";

export const dynamic = "force-dynamic";

/** Yopilgan oyning muzlatilgan oylik hisoboti (PDF shundan tuziladi). */
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ month: string }> }
) {
  const session = await requireSession(["ADMIN"]);
  if (!session) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const { month } = await params;
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
    return NextResponse.json({ error: "Oy noto'g'ri" }, { status: 400 });
  }
  try {
    const report = await getClosedMonthReport(month);
    if (!report) {
      return NextResponse.json(
        { error: "Hisobot faqat yopilgan oy uchun tuziladi. Avval oyni yoping." },
        { status: 404 }
      );
    }
    return NextResponse.json({ report });
  } catch (e) {
    return kassaErrorResponse(e, "Hisobot tuzilmadi", "GET /api/kassa/admin/periods/[month]/report failed");
  }
}
