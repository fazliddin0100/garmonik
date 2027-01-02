import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import { formatMoney } from "./utils";
import { getLocalDateString } from "./date";
import { PLATFORM_LABELS } from "@/components/kassa/reports/report-utils";

type ReportPayload = {
  period: string;
  start: string;
  end: string;
  date?: string | { from: string; to: string };
  invoiceLedger?: { count: number; billed: number; averageInvoice: number };
  revenue: {
    grandTotal: number;
    transactionCount: number;
    averagePayment: number;
    byPlatform: Record<string, { total: number; count: number }>;
    topServices: Array<{ name: string; count: number; total: number }>;
    customServices?: Array<{ name: string; count: number; total: number }>;
    refundedServices?: Array<{ name: string; count: number; total: number }>;
  };
  profit?: number;
  expenses?: {
    total: number;
    categoryBreakdown?: Array<{ name: string; amount: number }>;
  };
  periodDebt?: {
    totalDebt: number;
    openInvoiceCount: number;
  };
};

const PERIOD_TITLES: Record<string, string> = {
  day: "Kunlik",
  month: "Oylik",
  half_year: "Yarim yillik",
  year: "Yillik",
};

/** Davr sanasi — Toshkent vaqtida (UTC da 2026-yil hisoboti «2025-12-31» bo'lib chiqardi) */
export function periodDateLabel(start: string, end: string) {
  const from = getLocalDateString(new Date(start));
  const to = getLocalDateString(new Date(end));
  return from === to ? from : `${from} - ${to}`;
}

function cleanText(text: string): string {
  if (!text) return "";
  return text.replace(/[\u2018\u2019\u02BB\u02BC`]/g, "'");
}

export function exportReportExcel(data: ReportPayload, clinicName: string) {
  const periodLabel = PERIOD_TITLES[data.period] || data.period || "Kunlik";
  const clinic = clinicName.trim() || "Klinika";
  const title = `${clinic} — ${periodLabel} hisobot`;
  const platforms = Object.entries(data.revenue.byPlatform || {}).filter(([, v]) => v.count > 0);
  const expenseTotal = data.expenses?.total ?? 0;
  const profit = data.profit ?? (data.revenue.grandTotal - expenseTotal);
  const cashRevenue = data.revenue.byPlatform?.CASH?.total ?? 0;
  const cardRevenue = Math.max(0, data.revenue.grandTotal - cashRevenue);
  const debtTotal = data.periodDebt?.totalDebt ?? 0;

  const dateStr =
    typeof data.date === "string"
      ? data.date
      : typeof data.date === "object" && data.date
        ? `${data.date.from} - ${data.date.to}`
        : periodDateLabel(data.start, data.end);

  const summary = [
    ["Ko'rsatkich", "Qiymat"],
    ["Hisobot sanasi", dateStr],
    ["Kassani topshirish (Smena naqd qoldig'i)", cashRevenue],
    ["Karta va ilovalar (Humo/Uzcard/Click/va h.k.)", cardRevenue],
    ["Jami tushum (barcha to'lovlar)", data.revenue.grandTotal],
    ["Chiqim (xarajatlar)", expenseTotal],
    ["Bugungi qarzdorlik", debtTotal],
    ["Sof foyda / zarar", profit],
    ...(data.invoiceLedger
      ? ([
          ["Berilgan cheklar soni", data.invoiceLedger.count],
          ["Cheklar summasi (hisoblangan)", data.invoiceLedger.billed],
          ["O'rtacha chek summasi", data.invoiceLedger.averageInvoice],
        ] as Array<[string, number]>)
      : []),
    ["To'lovlar (tranzaksiyalar) soni", data.revenue.transactionCount],
    ["O'rtacha to'lov", data.revenue.averagePayment],
  ];

  const incomeRows = [
    ["To'lov turi", "Summa (so'm)", "Tranzaksiyalar soni"],
    ...platforms.map(([p, v]) => [PLATFORM_LABELS[p] || p, v.total, v.count]),
  ];

  const expenseRows = [
    ["Kategoriya", "Summa (so'm)"],
    ...(data.expenses?.categoryBreakdown?.map((c) => [c.name, c.amount]) ?? []),
  ];

  const topRows = [
    ["#", "Xizmat nomi", "Miqdor", "Summa (so'm)"],
    ...data.revenue.topServices.map((s, i) => [i + 1, s.name, s.count, s.total]),
  ];

  const refundRows = [
    ["Xizmat nomi", "Qaytarishlar soni", "Qaytarilgan summa (so'm)"],
    ...(data.revenue.refundedServices?.map((s) => [s.name, s.count, s.total]) ?? []),
  ];

  const customRows = [
    ["Xizmat nomi", "Miqdor", "Summa (so'm)"],
    ...(data.revenue.customServices?.map((s) => [s.name, s.count, s.total]) ?? []),
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([[title], [], ...summary]), "Kassa xulosasi");
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(incomeRows), "Kirim turlari");
  if (expenseRows.length > 1) {
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(expenseRows), "Chiqimlar");
  }
  if (topRows.length > 1) {
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(topRows), "Xizmatlar tushumi");
  }
  if (refundRows.length > 1) {
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(refundRows), "Qaytarilgan pullar");
  }
  if (customRows.length > 1) {
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(customRows), "Qo'shimcha xizmatlar");
  }

  const filePrefix = data.period === "day" ? "kunlik-hisobot" : `hisobot-${data.period}`;
  XLSX.writeFile(wb, `${filePrefix}-${dateStr}.xlsx`);
}

export function exportReportPdf(data: ReportPayload, clinicName: string) {
  const doc = new jsPDF();
  const periodLabel = PERIOD_TITLES[data.period] || data.period || "Kunlik";
  const clinic = cleanText(clinicName.trim() || "Klinika");
  const title = `${clinic} — ${periodLabel} hisobot`;
  const expenseTotal = data.expenses?.total ?? 0;
  const profit = data.profit ?? (data.revenue.grandTotal - expenseTotal);
  const cashRevenue = data.revenue.byPlatform?.CASH?.total ?? 0;
  const cardRevenue = Math.max(0, data.revenue.grandTotal - cashRevenue);
  const debtTotal = data.periodDebt?.totalDebt ?? 0;

  const dateStr =
    typeof data.date === "string"
      ? data.date
      : typeof data.date === "object" && data.date
        ? `${data.date.from} — ${data.date.to}`
        : `${new Date(data.start).toLocaleDateString("uz-UZ")} — ${new Date(data.end).toLocaleDateString("uz-UZ")}`;

  doc.setFontSize(14);
  doc.text(title, 14, 18);
  doc.setFontSize(10);
  doc.text(`Sana / Davr: ${dateStr}`, 14, 25);

  autoTable(doc, {
    startY: 30,
    head: [["Ko'rsatkich", "Qiymat"]],
    body: [
      ["Topshiriladigan naqd pul (Smena qoldig'i)", formatMoney(cashRevenue)],
      ["Karta va ilovalar (Humo/Uzcard/Click/va h.k.)", formatMoney(cardRevenue)],
      ["Jami tushum (barcha to'lovlar)", formatMoney(data.revenue.grandTotal)],
      ["Chiqim (bugungi xarajatlar)", formatMoney(expenseTotal)],
      ["Bugungi qarzdorlik", formatMoney(debtTotal)],
      ["Sof foyda / zarar", formatMoney(profit)],
      ...(data.invoiceLedger
        ? [
            ["Berilgan cheklar soni", String(data.invoiceLedger.count)],
            ["Cheklar summasi (hisoblangan)", formatMoney(data.invoiceLedger.billed)],
            ["O'rtacha chek summasi", formatMoney(data.invoiceLedger.averageInvoice)],
          ]
        : []),
      ["To'lovlar (tranzaksiyalar) soni", String(data.revenue.transactionCount)],
      ["O'rtacha to'lov", formatMoney(data.revenue.averagePayment)],
    ],
    theme: "striped",
    headStyles: { fillColor: [14, 165, 233] },
  });

  const platforms = Object.entries(data.revenue.byPlatform || {}).filter(([, v]) => v.count > 0);
  if (platforms.length > 0) {
    autoTable(doc, {
      startY: (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8,
      head: [["To'lov turi", "Summa", "Tranzaksiyalar soni"]],
      body: platforms.map(([p, v]) => [
        cleanText(PLATFORM_LABELS[p] || p),
        formatMoney(v.total),
        String(v.count),
      ]),
      theme: "striped",
      headStyles: { fillColor: [16, 185, 129] },
    });
  }

  if (data.expenses?.categoryBreakdown?.length) {
    autoTable(doc, {
      startY: (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8,
      head: [["Chiqim — kategoriya", "Summa"]],
      body: data.expenses.categoryBreakdown.map((c) => [cleanText(c.name), formatMoney(c.amount)]),
      theme: "striped",
      headStyles: { fillColor: [245, 158, 11] },
    });
  }

  if (data.revenue.topServices.length > 0) {
    autoTable(doc, {
      startY: (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8,
      head: [["#", "Xizmat (kirim)", "Miqdor", "Summa"]],
      body: data.revenue.topServices.map((s, i) => [
        String(i + 1),
        cleanText(s.name),
        String(s.count),
        formatMoney(s.total),
      ]),
      theme: "striped",
      headStyles: { fillColor: [99, 102, 241] },
    });
  }

  if (data.revenue.customServices?.length) {
    autoTable(doc, {
      startY: (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8,
      head: [["Qo'shimcha xizmat", "Miqdor", "Summa"]],
      body: data.revenue.customServices.map((s) => [
        cleanText(s.name),
        String(s.count),
        formatMoney(s.total),
      ]),
      theme: "striped",
      headStyles: { fillColor: [139, 92, 246] },
    });
  }

  if (data.revenue.refundedServices?.length) {
    autoTable(doc, {
      startY: (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8,
      head: [["Xizmat (qaytarilgan)", "Summa"]],
      body: data.revenue.refundedServices.map((s) => [cleanText(s.name), formatMoney(s.total)]),
      theme: "striped",
      headStyles: { fillColor: [239, 68, 68] },
    });
  }

  const filePrefix = data.period === "day" ? "kunlik-hisobot" : `hisobot-${data.period}`;
  const saveDate =
    typeof data.date === "string"
      ? data.date
      : periodDateLabel(data.start, data.end);
  doc.save(`${filePrefix}-${saveDate}.pdf`);
}
