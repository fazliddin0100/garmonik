/** Chek qog'ozi kengligi (mm). Brauzer va server uchun umumiy — `server-only` emas. */
export type ReceiptPaperWidth = 58 | 80;

export const DEFAULT_RECEIPT_PAPER_WIDTH: ReceiptPaperWidth = 80;

/** 80 mm → 40 belgi (hozirgi Buxoro formati), 58 mm → 32 belgi. */
export function charWidthForPaper(paper: ReceiptPaperWidth): number {
  return paper === 58 ? 32 : 40;
}

/** Belgi soni bo'yicha tor (58 mm) format ishlatiladimi. */
export function isNarrowCharWidth(charWidth: number): boolean {
  return charWidth <= 36;
}

export function parseReceiptPaperWidth(value: unknown): ReceiptPaperWidth | null {
  const n = typeof value === "string" ? parseInt(value, 10) : typeof value === "number" ? value : NaN;
  if (n === 58 || n === 80) return n;
  return null;
}

/** Agent aytgan son: 57/58 va 80 — qog'oz mm da, 24..56 va 59..64 — bir qatordagi belgi soni. */
export function charWidthFromAgent(value: string | null | undefined): number | null {
  const n = parseInt(value ?? "", 10);
  if (n === 57 || n === 58) return charWidthForPaper(58);
  if (n === 80) return charWidthForPaper(80);
  return n >= 24 && n <= 64 ? n : null;
}

/** Printer nomidan taxmin: "XP-58" → 32, "XP-80" → 40, noma'lum → null. */
export function charWidthFromPrinterName(name: string | null | undefined): number | null {
  const p = (name ?? "").toLowerCase();
  if (p.includes("58") || p.includes("e200")) return charWidthForPaper(58);
  if (p.includes("80")) return charWidthForPaper(80);
  return null;
}

/**
 * Chekning yakuniy kengligi. Filial sozlamasi ham, kassirning printeri ham ma'lum bo'lsa —
 * torrog'i olinadi: shunda yozuv hech bir printerda qatordan chiqmaydi.
 */
export function resolveReceiptCharWidth(input: {
  branchPaper: ReceiptPaperWidth | null;
  agentWidth?: string | null;
  agentPrinter?: string | null;
  configuredPrinter?: string | null;
  configuredWidth?: number;
}): number {
  const printer = charWidthFromAgent(input.agentWidth) ?? charWidthFromPrinterName(input.agentPrinter);
  const branch = input.branchPaper ? charWidthForPaper(input.branchPaper) : null;
  if (branch && printer) return Math.min(branch, printer);
  return branch ?? printer ?? charWidthFromPrinterName(input.configuredPrinter) ?? (input.configuredWidth || 40);
}
