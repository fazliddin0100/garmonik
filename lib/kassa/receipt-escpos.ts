import { getInvoiceItemLabel } from "./custom-service";
import { appendLogoToEscPos, getReceiptLogoEscPos } from "./receipt-logo-escpos";
import { getBranchName, getClinicAddress, getClinicName } from "./receipt-branding";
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

const CYRILLIC: Record<string, string> = {
  а: "a", б: "b", в: "v", г: "g", ғ: "g'", д: "d", е: "e", ё: "yo", ж: "j", з: "z", и: "i", й: "y",
  к: "k", қ: "q", л: "l", м: "m", н: "n", о: "o", ў: "o'", п: "p", р: "r", с: "s", т: "t", у: "u",
  ф: "f", х: "x", ҳ: "h", ц: "ts", ч: "ch", ш: "sh", щ: "sh", ъ: "'", ы: "i", ь: "", э: "e", ю: "yu", я: "ya",
};

/** Printerga faqat ASCII boradi — kirillcha matn bo'sh chiqmasligi uchun lotinchaga o'giriladi. */
function cyrillicToLatin(text: string) {
  return text.replace(/[\u0400-\u04FF]/g, (ch, index: number) => {
    const lower = ch.toLowerCase();
    const wordStart = index === 0 || !/[\p{L}'ʼ’]/u.test(text[index - 1]);
    const latin = lower === "е" && wordStart ? "ye" : CYRILLIC[lower];
    if (latin === undefined) return ch;
    if (ch === lower) return latin;
    const next = text[index + 1] ?? "";
    const capsWord = next !== next.toLowerCase();
    return capsWord ? latin.toUpperCase() : latin.charAt(0).toUpperCase() + latin.slice(1);
  });
}

function normalizeText(text: string) {
  return cyrillicToLatin(text)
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

/**
 * "Yorliq ... qiymat" qatori. Sig'sa — bitta qator; sig'masa yorliq alohida qatorda,
 * qiymat keyingi qatorda o'ngga tekislanadi. Hech bir qator `width` dan oshmaydi va matn kesilmaydi.
 */
function rowLines(label: string, value: string, width: number): string[] {
  const left = normalizeText(label);
  const right = normalizeText(value);
  if (left.length + right.length + 1 <= width) {
    return [`${left}${" ".repeat(width - left.length - right.length)}${right}`];
  }
  return [...wrapText(left, width), ...wrapText(right, width).map((part) => padLine(part, width, "right"))];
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
    // Qatordan uzun so'z kesib tashlanmaydi — bo'laklab keyingi qatorlarga o'tadi
    current = word;
    while (current.length > width) {
      lines.push(current.slice(0, width));
      current = current.slice(width);
    }
  }
  if (current) lines.push(current);
  return lines.length > 0 ? lines : [""];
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
  // Tor qog'oz: Font A aniq tanlanadi (384 nuqta / 12 = 32 belgi), printerning o'z standartiga qaram emas
  if (narrow) chunks.push(Buffer.from([ESC, 0x4d, 0x00]));

  appendLogoToEscPos(chunks, logoRaster);

  align(1);
  bold(true);
  const pushCentered = (text: string) => {
    for (const line of wrapText(text, width)) pushText(padLine(line, width, "center"));
  };
  pushCentered(clinicName.toUpperCase());
  bold(false);
  if (branchName) pushCentered(branchName.toUpperCase());
  if (clinicAddress) pushCentered(clinicAddress);
  pushText(padLine("Kvitansiya / Chek", width, "center"));
  align(0);
  pushText(separator(width));

  // Tor qog'ozda "Yorliq: qiymat" va qisqa sana; keng qog'ozda avvalgi ko'rinish
  const pushRow = (label: string, value: string) => {
    for (const line of rowLines(narrow ? `${label}:` : label, value, width)) pushText(line);
  };
  pushRow("Chek No.", String(invoice.invoiceNumber));
  pushRow("Sana", narrow ? formatDateCompact(invoice.createdAt) : formatDate(invoice.createdAt));
  pushRow("Kassir", shortenPersonName(invoice.cashier.fullName, width - "Kassir: ".length + (narrow ? 0 : 1)));
  pushRow("Bemor", invoice.patient.fullName);
  if (invoice.patient.phone) pushRow("Tel", invoice.patient.phone);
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
      pushRow(
        `${item.quantity} x ${formatMoney(toNumber(item.unitPrice))}`,
        formatMoney(toNumber(item.subtotal))
      );
    }
  }

  pushText(separator(width));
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
  for (const line of wrapText("Rahmat! Sog'ligingiz uchun!", width)) pushText(line);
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
