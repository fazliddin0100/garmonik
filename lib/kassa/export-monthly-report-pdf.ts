import jsPDF from "jspdf";
import autoTable, { type RowInput } from "jspdf-autotable";
import { PLATFORM_LABELS } from "@/components/kassa/reports/report-utils";
import { getBranchName, getClinicAddress, getClinicName } from "./receipt-branding";
import type { MonthlyReport } from "./monthly-report";

/**
 * Oylik moliyaviy hisobot — soliq va boshqa davlat organlariga taqdim etish uchun rasmiy
 * ko'rinishdagi PDF. Raqamlar oy yopilgan paytdagi muzlatilgan nusxadan olinadi.
 *
 * Ixtiyoriy rekvizitlar (.env):
 *   NEXT_PUBLIC_CLINIC_STIR        — STIR (INN)
 *   NEXT_PUBLIC_CLINIC_DIRECTOR    — rahbar F.I.Sh.
 *   NEXT_PUBLIC_CLINIC_ACCOUNTANT  — bosh buxgalter F.I.Sh.
 * Berilmasa, hujjatda qo'lda to'ldirish uchun bo'sh chiziq qoladi.
 */

const MONTHS = [
  "yanvar", "fevral", "mart", "aprel", "may", "iyun",
  "iyul", "avgust", "sentabr", "oktabr", "noyabr", "dekabr",
];

type Doc = jsPDF & { lastAutoTable: { finalY: number } };

const BLUE: [number, number, number] = [30, 64, 120];
const GREY: [number, number, number] = [90, 90, 90];
const MARGIN = 15;

/** Helvetica faqat Lotin-1 ni biladi: o'zbekcha tutuq belgilarini oddiy apostrofga almashtiramiz. */
function t(text: string | null | undefined): string {
  return (text ?? "")
    .replace(/[‘’ʻʼ`]/g, "'")
    .replace(/[–—]/g, "-")
    .replace(/[  ]/g, " ")
    .replace(/[^\x20-\x7E -ÿ]/g, "");
}

/** 1234567.5 -> "1 234 567,50"; butun bo'lsa — kasrsiz. */
function money(n: number): string {
  const neg = n < 0;
  const abs = Math.round(Math.abs(n) * 100) / 100;
  const [int, frac] = abs.toFixed(2).split(".");
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  const body = frac === "00" ? grouped : `${grouped},${frac}`;
  return neg ? `-${body}` : body;
}

function ddmmyyyy(iso: string) {
  const d = new Date(iso);
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Tashkent",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).formatToParts(d);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${get("day")}.${get("month")}.${get("year")}`;
}

function dateTime(iso: string) {
  const d = new Date(iso);
  const time = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Tashkent",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(d);
  return `${ddmmyyyy(iso)} ${time}`;
}

function monthTitle(month: string) {
  const [y, m] = month.split("-").map(Number);
  return `${y}-yil ${MONTHS[m - 1]}`;
}

function platformLabel(p: string) {
  if (p === "CASH") return "Naqd pul";
  return PLATFORM_LABELS[p] ?? p;
}

export function buildMonthlyReportPdf(report: MonthlyReport) {
  const doc = new jsPDF({ unit: "mm", format: "a4" }) as Doc;
  const pageW = doc.internal.pageSize.getWidth();
  const contentW = pageW - MARGIN * 2;
  const docNumber = `MH-${report.month}`;

  const clinic = t(getClinicName() || "Klinika");
  const branch = t(getBranchName());
  const address = t(getClinicAddress());
  const stir = t(process.env.NEXT_PUBLIC_CLINIC_STIR?.trim());
  const director = t(process.env.NEXT_PUBLIC_CLINIC_DIRECTOR?.trim());
  const accountant = t(process.env.NEXT_PUBLIC_CLINIC_ACCOUNTANT?.trim());

  let y = MARGIN;

  // ─── Rekvizitlar ───
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text(branch ? `${clinic} (${branch})` : clinic, MARGIN, y + 4);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(...GREY);
  const req = [
    `STIR (INN): ${stir || "____________________"}`,
    `Manzil: ${address || "______________________________________________"}`,
  ];
  req.forEach((line, i) => doc.text(line, MARGIN, y + 10 + i * 4.5));
  doc.text(`Hujjat No. ${docNumber}`, pageW - MARGIN, y + 4, { align: "right" });
  doc.text(`Tuzilgan: ${dateTime(report.generatedAt)}`, pageW - MARGIN, y + 8.5, { align: "right" });
  doc.setTextColor(0, 0, 0);
  y += 22;
  doc.setDrawColor(...BLUE);
  doc.setLineWidth(0.6);
  doc.line(MARGIN, y, pageW - MARGIN, y);

  // ─── Sarlavha ───
  y += 9;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  doc.text("OYLIK MOLIYAVIY HISOBOT", pageW / 2, y, { align: "center" });
  y += 6;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text(t("kassa operatsiyalari, daromad va xarajatlar to'g'risida"), pageW / 2, y, { align: "center" });
  y += 6;
  doc.setFont("helvetica", "bold");
  doc.text(
    t(`Hisobot davri: ${monthTitle(report.month)} (${ddmmyyyy(report.periodStart)} - ${ddmmyyyy(report.periodEnd)})`),
    pageW / 2,
    y,
    { align: "center" }
  );
  y += 5;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(...GREY);
  doc.text(
    t(`Oy yopilgan: ${dateTime(report.generatedAt)}${report.closedBy ? `, ${report.closedBy}` : ""} · Summalar: so'm (UZS)`),
    pageW / 2,
    y,
    { align: "center" }
  );
  doc.setTextColor(0, 0, 0);
  y += 4;

  const section = (title: string) => {
    let start = doc.lastAutoTable?.finalY ? doc.lastAutoTable.finalY + 8 : y + 6;
    if (start > 265) {
      doc.addPage();
      start = MARGIN + 6;
    }
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10.5);
    doc.setTextColor(...BLUE);
    doc.text(t(title), MARGIN, start);
    doc.setTextColor(0, 0, 0);
    doc.setFont("helvetica", "normal");
    return start + 2.5;
  };

  const table = (
    title: string,
    head: string[],
    body: RowInput[],
    opts: { foot?: RowInput[]; numericCols?: number[]; widths?: Record<number, number> } = {}
  ) => {
    const startY = section(title);
    const numeric = new Set(opts.numericCols ?? head.map((_, i) => i).filter((i) => i > 0));
    const columnStyles: Record<number, { halign: "right" | "left"; cellWidth?: number }> = {};
    head.forEach((_, i) => {
      columnStyles[i] = { halign: numeric.has(i) ? "right" : "left" };
      if (opts.widths?.[i]) columnStyles[i].cellWidth = opts.widths[i];
    });
    autoTable(doc, {
      startY,
      head: [head.map(t)],
      body: body.map((row) =>
        (row as Array<string | number>).map((c) => (typeof c === "string" ? t(c) : c))
      ) as RowInput[],
      foot: opts.foot,
      theme: "grid",
      margin: { left: MARGIN, right: MARGIN, bottom: 18 },
      tableWidth: contentW,
      styles: { font: "helvetica", fontSize: 8.5, cellPadding: 1.6, lineColor: [200, 200, 200], lineWidth: 0.2 },
      headStyles: { fillColor: BLUE, textColor: 255, fontStyle: "bold" },
      footStyles: { fillColor: [235, 239, 246], textColor: 0, fontStyle: "bold" },
      columnStyles,
      didParseCell: (data) => {
        if (data.section === "head" && numeric.has(data.column.index)) {
          data.cell.styles.halign = "right";
        }
        if (data.section === "foot" && numeric.has(data.column.index)) {
          data.cell.styles.halign = "right";
        }
      },
    });
  };

  const r = report.revenue;
  const inv = report.invoices;
  const ex = report.expenses;

  // 1. Asosiy ko'rsatkichlar
  table("1. Asosiy ko'rsatkichlar", ["Ko'rsatkich", "Summa"], [
    ["Yalpi tushum (bemorlardan olingan to'lovlar)", money(r.gross)],
    ["Bemorlarga qaytarilgan mablag'", money(-r.refunds)],
    ["Buxgalter tuzatishlari (storno)", money(r.corrections)],
    ["Sof tushum", money(r.net)],
    ["Xarajatlar (to'langan)", money(-ex.paid)],
  ], {
    foot: [["Moliyaviy natija (sof tushum - xarajatlar)", money(report.result.profit)]],
  });

  // 2. Tushum to'lov usullari bo'yicha
  table(
    "2. Tushum to'lov usullari bo'yicha",
    ["To'lov usuli", "To'lovlar soni", "Summa"],
    r.byPlatform.map((p) => [platformLabel(p.platform), String(p.count), money(p.total)]),
    {
      foot: [
        ["Naqd pul", "", money(r.cash)],
        ["Naqd bo'lmagan (karta, terminal, ilovalar)", "", money(r.nonCash)],
        ["Jami", String(r.paymentCount), money(r.net)],
      ],
    }
  );

  // 3. Kassa sverkasi
  table("3. Kassa sverkasi (tushum manbalari)", ["Manba", "Soni", "Summa"], [
    ["Shu oyda berilgan cheklar bo'yicha to'lovlar", "", money(r.newInvoicePayments)],
    ["Oldingi oylar qarzlarini undirish", "", money(r.debtCollections)],
    ["Buxgalter tuzatishlari (storno)", String(r.correctionCount), money(r.corrections)],
    ["Bemorlarga qaytarish", String(r.refundCount), money(-r.refunds)],
  ], {
    foot: [[`Sof tushum · Sverka: ${r.balanced ? "mos" : "FARQ BOR"}`, "", money(r.net)]],
  });

  // 4. Cheklar reyestri
  table("4. Berilgan cheklar (hisoblangan daromad)", ["Ko'rsatkich", "Qiymat"], [
    ["Berilgan cheklar soni", String(inv.count)],
    ["  shundan: to'liq to'langan", String(inv.byStatus.paid)],
    ["  qisman to'langan", String(inv.byStatus.partiallyPaid)],
    ["  to'liq qarzga berilgan", String(inv.byStatus.unpaid)],
    ["  qarzi bekor qilingan", String(inv.byStatus.cancelled)],
    ["  puli qaytarilgan", String(inv.byStatus.refunded)],
    ["Cheklar summasi (hisoblangan)", money(inv.billed)],
    ["  shu oyda to'langan", money(inv.paidInPeriod)],
    ["  oy tugagach to'langan", money(inv.paidAfter)],
    ["  ochiq qarz qoldig'i", money(inv.openDebt)],
    ["  bekor qilingan qarz", money(inv.cancelledDebt)],
    ["O'rtacha chek summasi", money(inv.averageInvoice)],
  ]);

  // 5. Xizmatlar
  if (report.services.length > 0) {
    table(
      "5. Tushum xizmatlar bo'yicha",
      ["Xizmat", "Summa"],
      report.services.map((s) => [s.name, money(s.total)]),
      { foot: [["Jami", money(report.services.reduce((a, s) => a + s.total, 0))]] }
    );
  }

  // 6. Xarajatlar
  table(
    "6. Xarajatlar toifalar bo'yicha (hisoblangan)",
    ["Toifa", "Summa"],
    ex.categories.length ? ex.categories.map((c) => [c.name, money(c.amount)]) : [["Xarajat yo'q", "0"]],
    {
      foot: [
        ["Jami hisoblangan xarajat", money(ex.committed)],
        ["Shu oyda haqiqatan to'langan", money(ex.paid)],
      ],
    }
  );
  if (ex.byPlatform.length > 0) {
    table(
      "7. Xarajat to'lovlari usullar bo'yicha",
      ["To'lov usuli", "To'lovlar soni", "Summa"],
      ex.byPlatform.map((p) => [platformLabel(p.platform), String(p.count), money(p.total)]),
      { foot: [["Jami", String(ex.paymentCount), money(ex.paid)]] }
    );
  }

  // 8. Qarzlar
  const d = report.debtsAtClose;
  table("8. Debitor va kreditor qarzlar (oy yopilgan sanadagi holat)", ["Ko'rsatkich", "Soni", "Summa"], [
    ["Bemorlarning klinikaga qarzi (debitor)", `${d.patientDebtors} bemor / ${d.patientOpenInvoices} chek`, money(d.patientDebt)],
    ["Klinikaning yetkazib beruvchilarga qarzi (kreditor)", `${d.supplierOpenExpenses} ta xarajat`, money(d.supplierDebt)],
  ]);

  // 9. Kassirlar
  if (report.cashiers.length > 0) {
    table(
      "9. Kassirlar bo'yicha",
      ["Kassir", "Cheklar", "To'lovlar", "Qaytarish", "Sof summa"],
      report.cashiers.map((c) => [c.name, String(c.invoices), String(c.payments), String(c.refunds), money(c.net)])
    );
  }

  // Ilova: kunlik kassa daftari
  const totals = report.daily.reduce(
    (a, row) => ({ income: a.income + row.income, expense: a.expense + row.expense }),
    { income: 0, expense: 0 }
  );
  table(
    "Ilova. Kunlik kassa daftari",
    ["Sana", "Kirim", "Chiqim", "Qoldiq (kirim - chiqim)"],
    report.daily.length
      ? report.daily.map((row) => [ddmmyyyy(`${row.date}T12:00:00+05:00`), money(row.income), money(row.expense), money(row.balance)])
      : [["Harakat yo'q", "0", "0", "0"]],
    { foot: [["Jami", money(totals.income), money(totals.expense), money(totals.income - totals.expense)]] }
  );

  // ─── Imzolar ───
  let sy = doc.lastAutoTable.finalY + 14;
  if (sy > 250) {
    doc.addPage();
    sy = MARGIN + 10;
  }
  doc.setFontSize(10);
  const sign = (role: string, name: string, yy: number) => {
    doc.setFont("helvetica", "bold");
    doc.text(t(role), MARGIN, yy);
    doc.setFont("helvetica", "normal");
    doc.text("_______________", MARGIN + 50, yy);
    doc.text(name ? t(name) : "______________________________", MARGIN + 95, yy);
    doc.setFontSize(7);
    doc.setTextColor(...GREY);
    doc.text("(imzo)", MARGIN + 57, yy + 3.5);
    doc.text("(F.I.Sh.)", MARGIN + 95, yy + 3.5);
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(10);
  };
  sign("Rahbar:", director, sy);
  sign("Bosh buxgalter:", accountant, sy + 12);
  doc.setFont("helvetica", "bold");
  doc.text("M.O'.", MARGIN, sy + 26);

  doc.setFont("helvetica", "italic");
  doc.setFontSize(7.5);
  doc.setTextColor(...GREY);
  const disclaimer = t(
    "Ushbu hisobot klinika kassa tizimi ma'lumotlari asosida avtomatik tuzilgan va oy yopilgan paytdagi holatni aks ettiradi. " +
      "Rasmiy soliq hisobotlari belgilangan shakllarda (my.soliq.uz) topshiriladi; ushbu hujjat ularga asos va tasdiqlovchi ma'lumot sifatida taqdim etiladi."
  );
  doc.text(doc.splitTextToSize(disclaimer, contentW), MARGIN, sy + 36);
  doc.setTextColor(0, 0, 0);

  // ─── Sahifa raqamlari ───
  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(...GREY);
    const ph = doc.internal.pageSize.getHeight();
    doc.text(t(`${clinic} · Hujjat No. ${docNumber} · ${monthTitle(report.month)}`), MARGIN, ph - 8);
    doc.text(`Sahifa ${i} / ${pages}`, pageW - MARGIN, ph - 8, { align: "right" });
    doc.setTextColor(0, 0, 0);
  }

  return doc;
}

export function downloadMonthlyReportPdf(report: MonthlyReport) {
  const doc = buildMonthlyReportPdf(report);
  doc.save(`oylik-hisobot-${report.month}.pdf`);
}
