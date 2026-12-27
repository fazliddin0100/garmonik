import { NextRequest, NextResponse } from "next/server";
import { requireSession } from "@/lib/kassa/auth";
import { buildReceiptEscPos } from "@/lib/kassa/receipt-escpos";
import { getInvoiceForReceipt } from "@/lib/kassa/invoice-receipt";
import { getReceiptPrinterConfig } from "@/lib/kassa/receipt-print-config";
import { sendEscPosToNetworkPrinter } from "@/lib/kassa/receipt-printer";
import { getClinicName } from "@/lib/kassa/receipt-branding";
import { kassaErrorResponse } from "@/lib/kassa/errors";
import { activeBranchName } from "@/lib/kassa/active-branch";
import { activeBranchKey, getReceiptPaperSetting, receiptAddressFor } from "@/lib/kassa/receipt-paper";
import { resolveReceiptCharWidth } from "@/lib/kassa/receipt-paper-shared";

/** Joriy filial uchun chek: qog'oz kengligi, filial nomi va manzili shu sessiya filialidan olinadi. */
async function buildBranchReceipt(
  invoice: NonNullable<Awaited<ReturnType<typeof getInvoiceForReceipt>>>,
  searchParams: URLSearchParams
) {
  const config = getReceiptPrinterConfig();
  const key = activeBranchKey();
  const [branchPaper, branchName, clinicAddress] = await Promise.all([
    getReceiptPaperSetting(key),
    activeBranchName(),
    receiptAddressFor(key),
  ]);
  const width = resolveReceiptCharWidth({
    branchPaper,
    agentWidth: searchParams.get("width"),
    agentPrinter: searchParams.get("printer"),
    configuredPrinter: config.printerName,
    configuredWidth: config.width,
  });
  const buffer = await buildReceiptEscPos(invoice, {
    width,
    clinicName: getClinicName(),
    branchName,
    clinicAddress,
  });
  return { buffer, width };
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await requireSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const invoice = await getInvoiceForReceipt(id);
  if (!invoice) {
    return NextResponse.json({ error: "Chek topilmadi" }, { status: 404 });
  }

  const { buffer, width } = await buildBranchReceipt(invoice, request.nextUrl.searchParams);

  return NextResponse.json({
    data: buffer.toString("base64"),
    bytes: buffer.length,
    width,
  });
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await requireSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const invoice = await getInvoiceForReceipt(id);
  if (!invoice) {
    return NextResponse.json({ error: "Chek topilmadi" }, { status: 404 });
  }

  const config = getReceiptPrinterConfig();
  if (!config.enabled) {
    return NextResponse.json(
      {
        error: "Termal printer o'chirilgan (RECEIPT_PRINTER_ENABLED=false).",
      },
      { status: 503 }
    );
  }

  if (!config.serverPrintEnabled) {
    return NextResponse.json(
      {
        error:
          "Server orqali chop etish o'chirilgan. Printer ulangan kompyuterda print agent ishga tushiring (kassa-print-agent.bat).",
      },
      { status: 503 }
    );
  }

  try {
    const { buffer, width } = await buildBranchReceipt(invoice, request.nextUrl.searchParams);
    const result = await sendEscPosToNetworkPrinter(buffer, {
      host: config.host,
      port: config.port,
      printerName: config.printerName,
    });

    return NextResponse.json({
      success: true,
      message: "Chek printerga yuborildi",
      printer: result.target,
      mode: result.mode,
      width,
    });
  } catch (error) {
    return kassaErrorResponse(
      error,
      "Printerga yuborib bo'lmadi. Printer yoqilganini va ulanganini tekshiring.",
      "POST /api/kassa/invoices/[id]/print failed",
      502
    );
  }
}
