"use client";

import { useCallback, useEffect, useState } from "react";
import { FileDown, Lock, LockOpen, RefreshCw } from "lucide-react";
import { Button } from "@/components/kassa/ui/button";
import { Input } from "@/components/kassa/ui/input";
import { cn, formatDate, parseApiJson } from "@/lib/kassa/utils";
import type { MonthlyReport } from "@/lib/kassa/monthly-report";

async function downloadPdf(report: MonthlyReport) {
  // jsPDF og'ir — faqat kerak bo'lganda yuklanadi
  const { downloadMonthlyReportPdf } = await import("@/lib/kassa/export-monthly-report-pdf");
  downloadMonthlyReportPdf(report);
}

type Period = {
  month: string;
  label: string;
  isCurrent: boolean;
  closed: boolean;
  closedAt: string | null;
  closedBy: string | null;
  note: string | null;
};

/**
 * Buxgalteriya oyini yopish. Yopilgan oyning kassa yozuvlari o'zgarmaydi:
 * tuzatishlar bugungi sanaga yoziladi, chek/xarajat hujjatlarini tahrirlash taqiqlanadi.
 */
export function PeriodClosePanel({ onChanged }: { onChanged?: () => void }) {
  const [periods, setPeriods] = useState<Period[]>([]);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [reopening, setReopening] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [pdfBusy, setPdfBusy] = useState<string | null>(null);

  async function openReport(month: string) {
    setPdfBusy(month);
    setError("");
    try {
      const res = await fetch(`/api/kassa/admin/periods/${month}/report`, { cache: "no-store" });
      const data = await parseApiJson<{ report?: MonthlyReport; error?: string }>(res);
      if (!res.ok || !data.report) throw new Error(data.error || "Hisobot tuzilmadi");
      await downloadPdf(data.report);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Hisobot tuzilmadi");
    } finally {
      setPdfBusy(null);
    }
  }

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/kassa/admin/periods", { cache: "no-store" });
      const data = await parseApiJson<{ periods?: Period[]; error?: string }>(res);
      if (!res.ok) throw new Error(data.error || "Oylar yuklanmadi");
      setPeriods(data.periods ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Oylar yuklanmadi");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function submit(month: string, action: "close" | "reopen") {
    if (action === "close") {
      const label = periods.find((p) => p.month === month)?.label ?? month;
      if (
        !window.confirm(
          `${label} yopilsinmi?\n\nYopilgandan keyin bu oyning kassa hisoboti o'zgarmaydi: tuzatishlar bugungi sanaga yoziladi, chek va xarajatlarni tahrirlab bo'lmaydi.\n\nYopilgach, oylik hisobot PDF shaklida avtomatik yuklab olinadi.`
        )
      ) {
        return;
      }
    }
    if (action === "reopen" && reason.trim().length < 3) {
      setError("Qayta ochish sababini yozing");
      return;
    }
    setBusy(month);
    setError("");
    try {
      const res = await fetch("/api/kassa/admin/periods", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          action === "close" ? { action, month } : { action, month, note: reason.trim() }
        ),
      });
      const data = await parseApiJson<{
        periods?: Period[];
        report?: MonthlyReport | null;
        error?: string;
      }>(res);
      if (!res.ok) throw new Error(data.error || "Saqlanmadi");
      setPeriods(data.periods ?? []);
      setReopening(null);
      setReason("");
      onChanged?.();
      if (action === "close" && data.report) {
        await downloadPdf(data.report);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Saqlanmadi");
    } finally {
      setBusy(null);
    }
  }

  // Oxirgi yopilmagan tugagan oy — eng muhim harakat
  const firstOpenPast = [...periods].reverse().find((p) => !p.isCurrent && !p.closed);

  return (
    <div className="rounded-3xl border border-slate-200/80 bg-white p-4 shadow-xs">
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-2.5">
        <div>
          <h3 className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
            <Lock className="h-4 w-4 text-violet-600" /> Oyni yopish
          </h3>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            Ochiq oyda tuzatish asl sanaga yoziladi. Yopilgan oy hisoboti o&apos;zgarmaydi —
            tuzatish bugungi sanaga tushadi.
          </p>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-7 px-2"
          onClick={() => void load()}
          disabled={loading}
          aria-label="Yangilash"
        >
          <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} />
        </Button>
      </div>

      {error ? (
        <p className="mt-2 rounded-xl bg-rose-50 p-2 text-[11px] text-rose-700">{error}</p>
      ) : null}

      <div className="mt-2 grid gap-1.5 sm:grid-cols-2 xl:grid-cols-3">
        {periods.map((p) => (
          <div
            key={p.month}
            className={cn(
              "rounded-xl border p-2.5 text-xs",
              p.closed
                ? "border-slate-200 bg-slate-50"
                : p.isCurrent
                  ? "border-emerald-100 bg-emerald-50/40"
                  : "border-amber-200 bg-amber-50/50",
              firstOpenPast?.month === p.month && "ring-2 ring-amber-300"
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold capitalize text-slate-900">{p.label}</span>
              {p.closed ? (
                <span className="flex items-center gap-1 text-[10px] font-bold text-slate-600">
                  <Lock className="h-3 w-3" /> Yopilgan
                </span>
              ) : p.isCurrent ? (
                <span className="text-[10px] font-bold text-emerald-700">Joriy oy</span>
              ) : (
                <span className="flex items-center gap-1 text-[10px] font-bold text-amber-700">
                  <LockOpen className="h-3 w-3" /> Ochiq
                </span>
              )}
            </div>

            {p.closed ? (
              <>
                <p className="mt-1 text-[10px] text-muted-foreground">
                  {p.closedBy} · {p.closedAt ? formatDate(p.closedAt) : ""}
                </p>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="mt-1.5 h-7 w-full rounded-lg border-violet-200 text-[11px] text-violet-700"
                  disabled={pdfBusy === p.month}
                  onClick={() => void openReport(p.month)}
                >
                  <FileDown className="mr-1 h-3.5 w-3.5" />
                  {pdfBusy === p.month ? "Tayyorlanmoqda…" : "Oylik hisobot (PDF)"}
                </Button>
              </>
            ) : null}

            {!p.isCurrent ? (
              p.closed ? (
                reopening === p.month ? (
                  <div className="mt-2 space-y-1.5">
                    <Input
                      className="h-8 rounded-lg text-[11px]"
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      placeholder="Qayta ochish sababi"
                      maxLength={500}
                    />
                    <div className="flex gap-1.5">
                      <Button
                        type="button"
                        size="sm"
                        className="h-7 flex-1 rounded-lg bg-amber-600 text-[11px] hover:bg-amber-700"
                        disabled={busy === p.month}
                        onClick={() => void submit(p.month, "reopen")}
                      >
                        Qayta ochish
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="h-7 rounded-lg text-[11px]"
                        onClick={() => {
                          setReopening(null);
                          setReason("");
                        }}
                      >
                        Bekor
                      </Button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    className="mt-1.5 text-[10px] font-semibold text-slate-500 underline-offset-2 hover:underline"
                    onClick={() => {
                      setReopening(p.month);
                      setReason("");
                      setError("");
                    }}
                  >
                    Qayta ochish…
                  </button>
                )
              ) : (
                <Button
                  type="button"
                  size="sm"
                  className="mt-2 h-7 w-full rounded-lg bg-violet-600 text-[11px] hover:bg-violet-700"
                  disabled={busy === p.month}
                  onClick={() => void submit(p.month, "close")}
                >
                  {busy === p.month ? "Yopilmoqda…" : "Oyni yopish"}
                </Button>
              )
            ) : null}
          </div>
        ))}
      </div>
    </div>
  );
}
