import { NextRequest, NextResponse } from "next/server";
import { requireSession } from "@/lib/kassa/auth";
import {
  activeBranchKey,
  getReceiptPaperSetting,
  receiptAddressFor,
  setReceiptAddressSetting,
  setReceiptPaperSetting,
} from "@/lib/kassa/receipt-paper";
import {
  DEFAULT_RECEIPT_PAPER_WIDTH,
  parseReceiptPaperWidth,
} from "@/lib/kassa/receipt-paper-shared";
import { activeBranchName } from "@/lib/kassa/active-branch";
import { kassaErrorResponse } from "@/lib/kassa/errors";

const MAX_ADDRESS_LENGTH = 200;

/** Joriy filial uchun chek sozlamasi: qog'oz kengligi (58 / 80 mm) va manzil. Faqat kassa admin. */
export async function GET() {
  const session = await requireSession(["ADMIN"]);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const key = activeBranchKey();
  const [setting, branchName, address] = await Promise.all([
    getReceiptPaperSetting(key),
    activeBranchName(),
    receiptAddressFor(key),
  ]);
  return NextResponse.json({
    branchKey: key,
    branchName,
    address,
    paperWidth: setting,
    effectivePaperWidth: setting ?? DEFAULT_RECEIPT_PAPER_WIDTH,
    defaultPaperWidth: DEFAULT_RECEIPT_PAPER_WIDTH,
  });
}

export async function PUT(request: NextRequest) {
  const session = await requireSession(["ADMIN"]);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const body = (await request.json().catch(() => ({}))) as { paperWidth?: unknown; address?: unknown };
    const key = activeBranchKey();
    if (body.address !== undefined) {
      if (typeof body.address !== "string" || body.address.trim().length > MAX_ADDRESS_LENGTH) {
        return NextResponse.json(
          { error: `Manzil ${MAX_ADDRESS_LENGTH} belgidan oshmasligi kerak` },
          { status: 400 },
        );
      }
      await setReceiptAddressSetting(key, body.address.trim() || null);
      return NextResponse.json({ success: true, branchKey: key, address: await receiptAddressFor(key) });
    }
    const raw = body.paperWidth;
    const width = raw === null || raw === undefined || raw === "" ? null : parseReceiptPaperWidth(raw);
    if (raw !== null && raw !== undefined && raw !== "" && width === null) {
      return NextResponse.json({ error: "Qog'oz kengligi 58 yoki 80 bo'lishi kerak" }, { status: 400 });
    }
    await setReceiptPaperSetting(key, width);
    return NextResponse.json({
      success: true,
      branchKey: key,
      paperWidth: width,
      effectivePaperWidth: width ?? DEFAULT_RECEIPT_PAPER_WIDTH,
    });
  } catch (error) {
    return kassaErrorResponse(
      error,
      "Chek sozlamasini saqlab bo'lmadi",
      "PUT /api/kassa/admin/receipt-settings failed",
      500,
    );
  }
}
