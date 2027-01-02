export const PLATFORM_LABELS: Record<string, string> = {
  CASH: "Naqt pul",
  HUMO: "Humo",
  VISA: "Visa",
  UZCARD: "UzCard",
  TERMINAL: "Terminal",
  CLICK: "Click",
  PAYME: "Payme",
  CUSTOM: "Boshqa",
};

export const PERIOD_OPTIONS = [
  { value: "day", label: "Kunlik" },
  { value: "month", label: "Oylik" },
  { value: "half_year", label: "Yarim yillik" },
  { value: "year", label: "Yillik" },
] as const;

export const MONTH_NAMES = [
  "Yanvar",
  "Fevral",
  "Mart",
  "Aprel",
  "May",
  "Iyun",
  "Iyul",
  "Avgust",
  "Sentyabr",
  "Oktyabr",
  "Noyabr",
  "Dekabr",
];

/**
 * «Oylik», «Yarim yillik», «Yillik» hisobot uchun API `date` (YYYY-MM-DD).
 * month — 1–12; yarim yillikda shu oy qaysi yarim yilga tushishi olinadi.
 */
export function reportRefDate(period: string, year: number, month: number) {
  const m = period === "year" ? 1 : period === "half_year" ? (month <= 6 ? 1 : 7) : month;
  return `${year}-${String(m).padStart(2, "0")}-01`;
}

/** «2026-yil», «2026-yil, Dekabr», «2026-yil, 2-yarim yillik» */
export function reportPeriodTitle(period: string, year: number, month: number) {
  if (period === "month") return `${year}-yil, ${MONTH_NAMES[month - 1]}`;
  if (period === "half_year") return `${year}-yil, ${month <= 6 ? 1 : 2}-yarim yillik`;
  return `${year}-yil`;
}
