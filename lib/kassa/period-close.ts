import { KassaUserError } from "./errors";
import { getLocalDateString } from "./date";
import { prisma } from "./prisma";

/**
 * Buxgalteriya oyini yopish (C variant):
 *  - Ochiq oy: tuzatish asl to'lov sanasiga yoziladi (o'sha oy hisobotida ko'rinadi).
 *  - Yopilgan oy: kassa yozuvlari o'zgarmaydi — tuzatish bugungi sanaga yoziladi,
 *    chek/xarajat hujjatini o'zgartirish taqiqlanadi.
 */

/** Toshkent vaqti bo'yicha YYYY-MM */
export function monthOf(date: Date) {
  return getLocalDateString(date).slice(0, 7);
}

export async function isMonthClosed(month: string) {
  const row = await prisma.periodClose.findUnique({ where: { month } });
  return Boolean(row);
}

/** Tuzatish yozuvining buxgalteriya sanasi. */
export async function accountingDateFor(originalDate: Date) {
  const closed = await isMonthClosed(monthOf(originalDate));
  return { date: closed ? new Date() : originalDate, closedMonth: closed };
}

function formatMonth(month: string) {
  const [y, m] = month.split("-").map(Number);
  return new Intl.DateTimeFormat("uz-UZ", { month: "long", year: "numeric" }).format(
    new Date(Date.UTC(y, m - 1, 15))
  );
}

export async function assertMonthOpen(date: Date, what: string) {
  const month = monthOf(date);
  if (await isMonthClosed(month)) {
    throw new KassaUserError(
      `${formatMonth(month)} yopilgan — ${what} o'zgartirib bo'lmaydi. Kerak bo'lsa, avval oyni qayta oching.`,
      409
    );
  }
}

const MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/;

export async function closeMonth(month: string, userId: string, note?: string) {
  if (!MONTH_RE.test(month)) throw new KassaUserError("Oy noto'g'ri (YYYY-MM)");
  const current = monthOf(new Date());
  if (month >= current) {
    throw new KassaUserError("Faqat tugagan oyni yopish mumkin");
  }
  if (await isMonthClosed(month)) {
    throw new KassaUserError("Bu oy allaqachon yopilgan");
  }
  return prisma.periodClose.create({
    data: { month, closedById: userId, note: note?.trim() || null },
  });
}

export async function reopenMonth(month: string) {
  if (!MONTH_RE.test(month)) throw new KassaUserError("Oy noto'g'ri (YYYY-MM)");
  const row = await prisma.periodClose.findUnique({ where: { month } });
  if (!row) throw new KassaUserError("Bu oy yopilmagan");
  await prisma.periodClose.delete({ where: { month } });
  return row;
}

/** Oxirgi 12 oy holati (joriy oy — ochiq, yopib bo'lmaydi). */
export async function listPeriods() {
  const current = monthOf(new Date());
  const [cy, cm] = current.split("-").map(Number);
  const months: string[] = [];
  for (let i = 0; i < 12; i++) {
    const d = new Date(Date.UTC(cy, cm - 1 - i, 1));
    months.push(`${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`);
  }
  const rows = await prisma.periodClose.findMany({
    where: { month: { in: months } },
    include: { closedBy: { select: { fullName: true } } },
  });
  const byMonth = new Map(rows.map((r) => [r.month, r]));
  return months.map((month) => {
    const r = byMonth.get(month);
    return {
      month,
      label: formatMonth(month),
      isCurrent: month === current,
      closed: Boolean(r),
      closedAt: r?.closedAt ?? null,
      closedBy: r?.closedBy.fullName ?? null,
      note: r?.note ?? null,
    };
  });
}
