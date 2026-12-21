import { getInvoiceItemLabel } from "./custom-service";
import { appendLogoToEscPos, getReceiptLogoEscPos } from "./receipt-logo-escpos";
import { CLINIC_ADDRESS, getBranchName, getClinicAddress, getClinicName } from "./receipt-branding";
import { isNarrowCharWidth } from "./receipt-paper-shared";
import { formatDate, formatDateCompact, formatMoney, toNumber } from "./utils";

export type ReceiptPrintInvoice = {
  invoiceNumber: number;
  createdAt: string | Date;
  subtotal: number | { toString(): string };
  discount: number | { toString(): string };
  total: number | { toString(): string };
  amountPaid: number | { toString(): string };
  changeAmount: number | { toString(): string };
  balanceDue?: number | { toString(): string } | null;
  referralNote?: string | null;
  patient: { fullName: string; phone?: string | null };
  cashier: { fullName: string };
  paymentType: { name: string };
  items: Array<{
    quantity: number;
    unitPrice: number | { toString(): string };
    subtotal: number | { toString(): string };
    customLabel?: string | null;
    service: { name: string };
  }>;
  payments?: Array<{
    amount: number | { toString(): string };
    createdAt: string | Date;
    paymentType: { name: string };
  }>;
};

const ESC = 0x1b;
const GS = 0x1d;

function normalizeText(text: string) {
  return text
    .replace(/[ʻʼ`‘’]/g, "'")
    .replace(/№/g, "No.")
    .replace(/[–—]/g, "-")
    .replace(/[«»“”]/g, '"')
    .replace(/[^\x09\x0a\x0d\x20-\x7E]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function padLine(text: string, width: number, align: "left" | "center" | "right" = "left") {
  const value = normalizeText(text);
  if (value.length >= width) return value.slice(0, width);
  const pad = width - value.length;
  if (align === "center") {
    const left = Math.floor(pad / 2);
    return `${" ".repeat(left)}${value}`;
  }
  if (align === "right") return `${" ".repeat(pad)}${value}`;
  return value;
}

function row(label: string, value: string, width: number) {
  const left = normalizeText(label);
  const right = normalizeText(value);
  if (left.length + right.length + 1 > width) {
    const maxLeft = Math.max(3, width - right.length - 1);
    const shortLeft = left.slice(0, maxLeft);
    return `${shortLeft} ${right}`;
  }
  const space = Math.max(1, width - left.length - right.length);
  return `${left}${" ".repeat(space)}${right}`;
}

function separator(width: number, char = "-") {
  return char.repeat(width);
}

function wrapText(text: string, width: number) {
  const words = normalizeText(text).split(/\s+/);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (next.length <= width) {
      current = next;
      continue;
    }
    if (current) lines.push(current);
    current = word.length > width ? word.slice(0, width) : word;
  }
  if (current) lines.push(current);
  return lines.length > 0 ? lines : [""];
}

/**
 * 58 mm (32 belgi) uchun qator: "Yorliq: qiymat" chap-o'ng tekislangan.
 * Sig'masa — yorliq alohida qatorda, qiymat keyingi qatorda o'ngga tekislanadi (so'z o'rtasidan sinmaydi).
 */
function rowNarrow(label: string, value: string, width: number): string[] {
  const left = normalizeText(`${label}:`);
  const right = normalizeText(value);
  if (left.length + right.length + 1 <= width) {
    return [`${left}${" ".repeat(width - left.length - right.length)}${right}`];
  }
  const lines = [left];
  for (const part of wrapText(right, width)) lines.push(padLine(part, width, "right"));
  return lines;
}

/** "Nurmuhammedova Dilshoda" → "Nurmuhammedova D." (uzun ism bitta qatorga sig'ishi uchun). */
function shortenPersonName(fullName: string, maxLen: number): string {
  const name = normalizeText(fullName);
  if (name.length <= maxLen) return name;
  const parts = name.split(" ").filter(Boolean);
  if (parts.length < 2) return name;
  const [surname, ...rest] = parts;
  const initials = rest.map((w) => `${w[0].toUpperCase()}.`).join("");
  const short = `${surname} ${initials}`;
  return short.length <= maxLen ? short : name;
}

/** Faqat raqam: "50 000 so'm" → "50 000" */
function formatAmountPlain(amount: number): string {
  return normalizeText(formatMoney(amount)).replace(/\s*so'm$/i, "");
}

function feedDots(chunks: Buffer[], dots: number) {
  let remaining = Math.max(0, Math.round(dots));
  while (remaining > 0) {
    const step = Math.min(remaining, 255);
    chunks.push(Buffer.from([ESC, 0x4a, step]));
    remaining -= step;
  }
}

function getThermalQrValue(invoice: ReceiptPrintInvoice) {
  const createdAt =
    typeof invoice.createdAt === "string"
      ? invoice.createdAt
      : invoice.createdAt.toISOString();
  return `CHK${invoice.invoiceNumber};${toNumber(invoice.total)};${createdAt.slice(0, 10)}`;
}

function appendQrCode(data: string, moduleSize = 4) {
  const size = Math.min(16, Math.max(1, moduleSize));
  const payload = Buffer.from(data, "utf8");
  const storeLen = payload.length + 3;
  const pL = storeLen & 0xff;
  const pH = (storeLen >> 8) & 0xff;

  return Buffer.concat([
    Buffer.from([GS, 0x28, 0x6b, 0x04, 0x00, 0x31, 0x41, 0x32, 0x00]),
    Buffer.from([GS, 0x28, 0x6b, 0x03, 0x00, 0x31, 0x43, size]),
    Buffer.from([GS, 0x28, 0x6b, 0x03, 0x00, 0x31, 0x45, 0x30]),
    Buffer.from([GS, 0x28, 0x6b, pL, pH, 0x31, 0x50, 0x30]),
    payload,
    Buffer.from([GS, 0x28, 0x6b, 0x03, 0x00, 0x31, 0x51, 0x30]),
  ]);
}

export async function buildReceiptEscPos(
  invoice: ReceiptPrintInvoice,
  options?: { width?: number; clinicName?: string; branchName?: string; clinicAddress?: string }
) {
  const width = options?.width ?? 40;
  // 58 mm qog'oz (32 belgi) — tor format; 80 mm (40 belgi) — avvalgi format aynan saqlanadi
  const narrow = isNarrowCharWidth(width);
  const clinicName = options?.clinicName || getClinicName();
  const branchName = options?.branchName ?? getBranchName();
  const clinicAddress = options?.clinicAddress ?? getClinicAddress();
  const logoRaster = await getReceiptLogoEscPos(width);
  const chunks: Buffer[] = [];

  const pushText = (text: string) => {
    chunks.push(Buffer.from(`${text}\n`, "ascii"));
  };

  const align = (mode: 0 | 1 | 2) => {
    chunks.push(Buffer.from([ESC, 0x61, mode]));
  };

  const bold = (on: boolean) => {
    chunks.push(Buffer.from([ESC, 0x45, on ? 1 : 0]));
  };

  chunks.push(Buffer.from([ESC, 0x40]));
  chunks.push(Buffer.from([ESC, 0x74, 0x10]));

  appendLogoToEscPos(chunks, logoRaster);

  align(1);
  bold(true);
  pushText(padLine(clinicName.toUpperCase(), width, "center"));
  bold(false);
  if (branchName) {
    pushText(padLine(branchName.toUpperCase(), width, "center"));
  }
  if (clinicAddress) {
    for (const line of wrapText(clinicAddress, width)) {
      pushText(padLine(line, width, "center"));
    }
  }
  pushText(padLine("Kvitansiya / Chek", width, "center"));
  align(0);
  pushText(separator(width));

  if (narrow) {
    // 58 mm: "Yorliq: qiymat", qisqa sana, uzun ism qisqartiriladi yoki keyingi qatorga o'tadi
    const pushRows = (lines: string[]) => lines.forEach((line) => pushText(line));
    pushRows(rowNarrow("Chek No.", String(invoice.invoiceNumber), width));
    pushRows(rowNarrow("Sana", formatDateCompact(invoice.createdAt), width));
    pushRows(rowNarrow("Kassir", shortenPersonName(invoice.cashier.fullName, width - "Kassir: ".length), width));
    pushRows(rowNarrow("Bemor", invoice.patient.fullName, width));
    if (invoice.patient.phone) pushRows(rowNarrow("Tel", invoice.patient.phone, width));
  } else {
    pushText(row("Chek No.", String(invoice.invoiceNumber), width));
    pushText(row("Sana", formatDate(invoice.createdAt), width));
    pushText(row("Kassir", invoice.cashier.fullName, width));
    pushText(row("Bemor", invoice.patient.fullName, width));
    if (invoice.patient.phone) pushText(row("Tel", invoice.patient.phone, width));
  }
  if (invoice.referralNote) {
    for (const line of wrapText(`Yo'nalish: ${invoice.referralNote}`, width)) {
      pushText(line);
    }
  }

  pushText(separator(width));
  bold(true);
  pushText("Xizmatlar:");
  bold(false);

  for (const item of invoice.items) {
    for (const line of wrapText(getInvoiceItemLabel(item), width)) {
      pushText(line);
    }
    if (narrow) {
      // "1 x 50 000 = 50 000 so'm" — o'ngga tekislangan, summa sinmaydi
      const line = `${item.quantity} x ${formatAmountPlain(toNumber(item.unitPrice))} = ${formatMoney(toNumber(item.subtotal))}`;
      if (normalizeText(line).length <= width) {
        pushText(padLine(line, width, "right"));
      } else {
        pushText(`${item.quantity} x ${formatAmountPlain(toNumber(item.unitPrice))} =`);
        pushText(padLine(formatMoney(toNumber(item.subtotal)), width, "right"));
      }
    } else {
      pushText(
        row(
          `${item.quantity} x ${formatMoney(toNumber(item.unitPrice))}`,
          formatMoney(toNumber(item.subtotal)),
          width
        )
      );
    }
  }

  pushText(separator(width));
  // 58 mm da "Yorliq: qiymat" ko'rinishi va sig'masa qiymat keyingi qatorga; 80 mm da avvalgidek
  const pushRow = (label: string, value: string) => {
    if (narrow) rowNarrow(label, value, width).forEach((line) => pushText(line));
    else pushText(row(label, value, width));
  };
  pushRow("Jami", formatMoney(toNumber(invoice.subtotal)));
  if (toNumber(invoice.discount) > 0) {
    pushRow("Chegirma", `-${formatMoney(toNumber(invoice.discount))}`);
  }
  bold(true);
  pushRow("TO'LOV", formatMoney(toNumber(invoice.total)));
  bold(false);
  pushRow("To'lov turi", invoice.paymentType.name);
  pushRow("Berildi", formatMoney(toNumber(invoice.amountPaid)));
  if (toNumber(invoice.balanceDue ?? 0) > 0) {
    bold(true);
    pushRow("QARZ (qoldiq)", formatMoney(toNumber(invoice.balanceDue!)));
    bold(false);
  }
  if (toNumber(invoice.changeAmount) > 0) {
    pushRow("Qaytim", formatMoney(toNumber(invoice.changeAmount)));
  }

  align(1);
  pushText("");
  pushText("Rahmat! Sog'ligingiz uchun!");
  pushText("");

  align(1);
  const qrValue = getThermalQrValue(invoice);
  const qrModuleSize = width <= 36 ? 3 : 5;
  chunks.push(appendQrCode(qrValue, qrModuleSize));
  chunks.push(Buffer.from([ESC, 0x64, 4]));
  pushText(`Chek #${invoice.invoiceNumber}`);
  feedDots(chunks, 200);
  chunks.push(Buffer.from([GS, 0x56, 0x00]));

  return Buffer.concat(chunks);
}
