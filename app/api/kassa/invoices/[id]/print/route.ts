import { NextRequest, NextResponse } from "next/server";
import { requireSession } from "@/lib/kassa/auth";
import { buildReceiptEscPos } from "@/lib/kassa/receipt-escpos";
import { getInvoiceForReceipt } from "@/lib/kassa/invoice-receipt";
import { getReceiptPrinterConfig } from "@/lib/kassa/receipt-print-config";
import { sendEscPosToNetworkPrinter } from "@/lib/kassa/receipt-printer";
import { getClinicName } from "@/lib/kassa/receipt-branding";
import { kassaErrorResponse } from "@/lib/kassa/errors";

function resolveReceiptWidth(
  searchParams: URLSearchParams,
  configuredWidth: number,
  configuredPrinter: string
): number {
  const widthParam = searchParams.get("width");
  if (widthParam) {
    const parsed = parseInt(widthParam, 10);
    if (!isNaN(parsed) && parsed >= 24 && parsed <= 64) {
      return parsed;
    }
  }

  const printerParam = searchParams.get("printer") || configuredPrinter;
  if (printerParam) {
    const p = printerParam.toLowerCase();
    if (p.includes("58") || p.includes("e200") || p.includes("zj-58") || p.includes("pos58")) {
      return 32;
    }
    if (p.includes("80") || p.includes("xp-80") || p.includes("pos80")) {
      return 40;
    }
  }

  return configuredWidth || 40;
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

  const config = getReceiptPrinterConfig();
  const searchParams = request.nextUrl.searchParams;
  const effectiveWidth = resolveReceiptWidth(searchParams, config.width, config.printerName);

  const buffer = await buildReceiptEscPos(invoice, {
    width: effectiveWidth,
    clinicName: getClinicName(),
  });

  return NextResponse.json({
    data: buffer.toString("base64"),
    bytes: buffer.length,
    width: effectiveWidth,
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
    const searchParams = request.nextUrl.searchParams;
    const effectiveWidth = resolveReceiptWidth(searchParams, config.width, config.printerName);

    const buffer = await buildReceiptEscPos(invoice, {
      width: effectiveWidth,
      clinicName: getClinicName(),
    });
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
      width: effectiveWidth,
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
