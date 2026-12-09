"use client";

import { AlertTriangle, CheckCircle2, FileText, Scale } from "lucide-react";
import { cn, formatMoney } from "@/lib/kassa/utils";

export type InvoiceLedger = {
  count: number;
  byStatus: {
    paid: number;
    partiallyPaid: number;
    unpaid: number;
    cancelled: number;
    refunded: number;
  };
  billed: number;
  paidInPeriod: number;
  paidAfter: number;
  openDebt: number;
  cancelledDebt: number;
  otherClosed: number;
  averageInvoice: number;
  integrityIssues?: number[];
};

export type CashReconciliation = {
  newInvoicePayments: { total: number; count: number };
  debtCollections: { total: number; count: number };
  refunds: { total: number; count: number };
  corrections?: { total: number; count: number };
  net: number;
  control?: number;
  balanced: boolean;
};

function Line({
  label,
  hint,
  amount,
  count,
  unit,
  sign,
  strong,
  tone,
}: {
  label: string;
  hint?: string;
  amount: number;
  count?: number;
  unit?: string;
  sign?: "+" | "−" | "=";
  strong?: boolean;
  tone?: "rose" | "emerald" | "slate";
}) {
  return (
    <div
      className={cn(
        "flex items-start justify-between gap-3 py-2",
        strong && "border-t border-slate-200 pt-2.5"
      )}
    >
      <div className="min-w-0">
        <p className={cn("text-xs text-slate-700", strong && "font-bold text-slate-900")}>
          {sign ? <span className="mr-1.5 inline-block w-3 text-slate-400">{sign}</span> : null}
          {label}
        </p>
        {hint ? <p className="ml-[18px] text-[10px] text-muted-foreground">{hint}</p> : null}
      </div>
      <div className="shrink-0 text-right">
        <p
          className={cn(
            "text-xs font-semibold tabular-nums text-slate-900",
            strong && "text-sm font-black",
            tone === "rose" && "text-rose-700",
            tone === "emerald" && "text-emerald-700"
          )}
        >
          {formatMoney(amount)}
        </p>
        {count != null ? (
          <p className="text-[10px] text-muted-foreground tabular-nums">
            {count} ta {unit ?? "to'lov"}
          </p>
        ) : null}
      </div>
    </div>
  );
}

/**
 * Bank uslubidagi sverka: kassa oboroti (to'lovlar) va hujjatlar reyestri (cheklar) alohida.
 * Har ikkala jadval o'z-o'zini tekshiradi — qo'lda yuritilgan hisob bilan qatorma-qator solishtirish mumkin.
 */
export function ReconciliationPanel({
  ledger,
  reconciliation,
  grandTotal,
}: {
  ledger?: InvoiceLedger;
  reconciliation?: CashReconciliation;
  grandTotal: number;
}) {
  if (!ledger || !reconciliation) return null;

  const s = ledger.byStatus;

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs">
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet-100 text-violet-700">
              <FileText className="h-4 w-4" />
            </span>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Cheklar reyestri</h3>
              <p className="text-[11px] text-muted-foreground">
                Davrda berilgan cheklar — to&apos;langan-to&apos;lanmaganidan qat&apos;i nazar
              </p>
            </div>
          </div>
          <span className="rounded-full bg-violet-50 px-2.5 py-1 text-xs font-black text-violet-700 tabular-nums">
            {ledger.count} ta chek
          </span>
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5 text-[10px] font-semibold">
          <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-emerald-700">To&apos;liq to&apos;langan: {s.paid}</span>
          <span className="rounded-md bg-amber-50 px-2 py-0.5 text-amber-700">Qisman: {s.partiallyPaid}</span>
          <span className="rounded-md bg-rose-50 px-2 py-0.5 text-rose-700">To&apos;liq qarzga: {s.unpaid}</span>
          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-slate-600">Qarzi bekor: {s.cancelled}</span>
          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-slate-600">Qaytarilgan: {s.refunded}</span>
        </div>

        <div className="mt-2 divide-y divide-slate-50">
          <Line label="Hisoblangan (cheklar summasi)" amount={ledger.billed} strong={false} />
          <Line sign="=" label="Shu davrda to'langan" amount={ledger.paidInPeriod} tone="emerald" />
          <Line sign="+" label="Davrdan keyin to'langan" amount={ledger.paidAfter} />
          <Line sign="+" label="Ochiq qarz qoldig'i" amount={ledger.openDebt} tone="rose" />
          <Line sign="+" label="Bekor qilingan qarz" amount={ledger.cancelledDebt} />
          {Math.abs(ledger.otherClosed) >= 0.01 ? (
            <Line
              sign="+"
              label="Qaytarish / tuzatish bilan yopilgan"
              amount={ledger.otherClosed}
            />
          ) : null}
          <Line label="O'rtacha chek summasi" amount={ledger.averageInvoice} strong />
        </div>

        {ledger.integrityIssues && ledger.integrityIssues.length > 0 ? (
          <p className="mt-3 flex gap-1.5 rounded-xl bg-amber-50 p-2.5 text-[11px] text-amber-800">
            <AlertTriangle className="mt-px h-3.5 w-3.5 shrink-0" />
            <span>
              {ledger.integrityIssues.length} ta chekda «to&apos;langan» summa to&apos;lovlar
              yig&apos;indisiga mos emas: №{ledger.integrityIssues.slice(0, 15).join(", №")}
              {ledger.integrityIssues.length > 15 ? " …" : ""}. Summa tuzatish bo&apos;limida
              tekshiring.
            </span>
          </p>
        ) : null}
      </div>

      <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs">
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
              <Scale className="h-4 w-4" />
            </span>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Kassa sverkasi</h3>
              <p className="text-[11px] text-muted-foreground">
                Davrda kassaga haqiqatan kelib tushgan pul — manbalar bo&apos;yicha
              </p>
            </div>
          </div>
          {reconciliation.balanced ? (
            <span className="flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
              <CheckCircle2 className="h-3.5 w-3.5" /> Mos
            </span>
          ) : (
            <span className="flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-1 text-[11px] font-bold text-rose-700">
              <AlertTriangle className="h-3.5 w-3.5" /> Farq bor
            </span>
          )}
        </div>

        <div className="mt-2 divide-y divide-slate-50">
          <Line
            sign="+"
            label="Shu davr cheklari bo'yicha to'lov"
            hint="Davr ichida berilgan cheklar uchun olingan pul"
            amount={reconciliation.newInvoicePayments.total}
            count={reconciliation.newInvoicePayments.count}
          />
          <Line
            sign="+"
            label="Oldingi qarzlar undiruvi"
            hint="Davrdan oldin berilgan cheklar qarzi to'landi"
            amount={reconciliation.debtCollections.total}
            count={reconciliation.debtCollections.count}
          />
          {reconciliation.corrections && reconciliation.corrections.count > 0 ? (
            <Line
              sign={reconciliation.corrections.total < 0 ? "−" : "+"}
              label="Buxgalter tuzatishlari (storno)"
              hint="Xato kiritilgan summalar — asl yozuv o'zgarmagan, farq alohida yozilgan"
              amount={Math.abs(reconciliation.corrections.total)}
              count={reconciliation.corrections.count}
              unit="tuzatish"
              tone={reconciliation.corrections.total < 0 ? "rose" : undefined}
            />
          ) : null}
          <Line
            sign="−"
            label="Bemorlarga qaytarilgan pul"
            amount={reconciliation.refunds.total}
            count={reconciliation.refunds.count}
            unit="qaytarish"
            tone="rose"
          />
          <Line sign="=" label="Sof kirim (sverka)" amount={reconciliation.net} strong tone="emerald" />
        </div>

        {!reconciliation.balanced ? (
          <p className="mt-3 rounded-xl bg-rose-50 p-2.5 text-[11px] text-rose-700">
            Sverka mos kelmadi: hisobot {formatMoney(grandTotal)}, baza nazorati{" "}
            {formatMoney(reconciliation.control ?? 0)}. Hisobot yuklanayotganda yangi to&apos;lov
            yozilgan bo&apos;lishi mumkin — qayta yuklang; farq qolsa Harakatlar jurnalini tekshiring.
          </p>
        ) : (
          <p className="mt-3 text-[10px] text-muted-foreground">
            Qo&apos;lda hisob bilan solishtirganda: cheklar soni chap jadvaldan, kassadagi pul shu
            jadvaldan olinadi. Bir chek qarzi bir necha marta to&apos;lansa — bu yerda har biri
            alohida to&apos;lov sifatida sanaladi.
          </p>
        )}
      </div>
    </div>
  );
}
