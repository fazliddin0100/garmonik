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
