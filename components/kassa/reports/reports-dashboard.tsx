"use client";

import { useBranchName } from "@/components/kassa/branch-name";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/kassa/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/kassa/ui/select";
import {
  ArrowDownRight,
  ArrowUpRight,
  Building2,
  Calendar,
  CheckCircle2,
  CreditCard,
  FileDown,
  FileSpreadsheet,
  HandCoins,
  Percent,
  PieChart as PieChartIcon,
  RefreshCw,
  Search,
  Sparkles,
  Stethoscope,
  TrendingDown,
  TrendingUp,
  UserRound,
  Users,
  Wallet,
} from "lucide-react";
import { Button } from "@/components/kassa/ui/button";
import { getFullClinicTitle } from "@/lib/kassa/receipt-branding";
import { formatPaidByMethodLabel } from "@/lib/kassa/paid-by-method";
import { exportReportExcel, exportReportPdf } from "@/lib/kassa/export-report";
import { cn, formatDate, formatMoney } from "@/lib/kassa/utils";
import { chartMoneyFormatter } from "@/lib/kassa/chart-formatters";
import { formatUzDateRangeLabel, getLocalDateString } from "@/lib/kassa/date";
import {
  MONTH_NAMES,
  PERIOD_OPTIONS,
  PLATFORM_LABELS,
  reportPeriodTitle,
  reportRefDate,
} from "./report-utils";
import { ReportDayCalendar } from "./report-day-calendar";
import {
  ReconciliationPanel,
  type CashReconciliation,
  type InvoiceLedger,
} from "./reconciliation-panel";
import {
  IncomePaymentsTable,
  PaymentMethodCards,
  ReportCategoryPicker,
  type ReportCategoryId,
} from "./report-category-picker";

const CHART_COLORS = [
  "#16982f", // emerald
  "#3b82f6", // blue
  "#0099b5", // violet
  "#c08f25", // amber
  "#ec4899", // pink
  "#0099b5", // cyan
  "#66758a", // slate
];

type ExpenseReport = {
  total: number;
  totalCommitted?: number;
  totalPaid?: number;
  transactionCount?: number;
  averagePayment?: number;
  byPlatform?: Record<string, { total: number; count: number }>;
  openDebt?: { count: number; total: number };
  paymentHistory?: Array<{
    id: string;
    amount: number;
    createdAt: string;
    payeeName?: string | null;
    category: string;
    categoryDetail?: string | null;
    paymentTypeName: string;
    createdByName: string;
  }>;
  categoryBreakdown: Array<{ name: string; amount: number }>;
  expenses: Array<{
    id: string;
    category: string;
    categoryDetail?: string | null;
    amount: { toString(): string };
    description?: string | null;
    date: string;
    createdBy: { fullName: string };
  }>;
};

export function ReportsDashboard() {
  const [period, setPeriod] = useState("day");
  const [rangeFrom, setRangeFrom] = useState(getLocalDateString);
  const [rangeTo, setRangeTo] = useState(getLocalDateString);
  // «Oylik / Yarim yillik / Yillik» uchun tanlangan yil va oy (o'tgan yillar ham ochiladi)
  const [selYear, setSelYear] = useState(() => Number(getLocalDateString().slice(0, 4)));
  const [selMonth, setSelMonth] = useState(() => Number(getLocalDateString().slice(5, 7)));
  const requestSeq = useRef(0);
  const [calendarMonth, setCalendarMonth] = useState(() =>
    getLocalDateString().slice(0, 7)
  );
  const [data, setData] = useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = useState(true);
  const [activityDates, setActivityDates] = useState<Set<string>>(new Set());
  const [activeCategory, setActiveCategory] = useState<ReportCategoryId>("overview");

  const branchName = useBranchName();
  const fullClinicTitle = getFullClinicTitle();

  const loadReport = useCallback(() => {
    // Yil tez almashtirilsa, kechikkan eski javob yangisining ustiga yozilmasin
    const seq = ++requestSeq.current;
    setLoading(true);
    const params = new URLSearchParams({ period });
    if (period === "day") {
      params.set("from", rangeFrom);
      params.set("to", rangeTo);
    } else {
      params.set("date", reportRefDate(period, selYear, selMonth));
    }

    fetch(`/api/kassa/reports?${params.toString()}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((json) => {
        if (seq === requestSeq.current) setData(json);
      })
      .catch(() => {
        if (seq === requestSeq.current) setData(null);
      })
      .finally(() => {
        if (seq === requestSeq.current) setLoading(false);
      });
  }, [period, rangeFrom, rangeTo, selYear, selMonth]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      loadReport();
    }, 0);

    const handleFocus = () => {
      loadReport();
    };

    window.addEventListener("focus", handleFocus);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("focus", handleFocus);
    };
  }, [loadReport]);

  useEffect(() => {
    if (period !== "day") return;

    fetch(`/api/kassa/reports?period=month&date=${calendarMonth}-01`, { cache: "no-store" })
      .then((r) => r.json())
      .then((monthData) => {
        const series =
          (monthData.financialSeries as Array<{
            date: string;
            kirim: number;
            chiqim: number;
          }>) ?? [];
        setActivityDates(
          new Set(
            series
              .filter((row) => row.kirim > 0 || row.chiqim > 0)
              .map((row) => row.date)
          )
        );
      })
      .catch(() => setActivityDates(new Set()));
  }, [period, calendarMonth]);

  const periodDescription = useMemo(() => {
    if (period === "day") {
      return formatUzDateRangeLabel(rangeFrom, rangeTo);
    }
    return reportPeriodTitle(period, selYear, selMonth);
  }, [period, rangeFrom, rangeTo, selYear, selMonth]);

  const yearOptions = useMemo(() => {
    const y = Number(getLocalDateString().slice(0, 4));
    return Array.from({ length: 6 }, (_, i) => y - i);
  }, []);

  const handleViewMonthChange = useCallback((monthKey: string) => {
    setCalendarMonth(monthKey);
  }, []);

  // Tezkor sana tanlash tugmalari (Quick date presets)
  const setQuickRange = (preset: "today" | "yesterday" | "last7" | "thisMonth") => {
    const today = new Date();
    const todayStr = getLocalDateString(today);

    if (preset === "today") {
      setRangeFrom(todayStr);
      setRangeTo(todayStr);
    } else if (preset === "yesterday") {
      const yest = new Date(today.getTime() - 86400000);
      const yestStr = getLocalDateString(yest);
      setRangeFrom(yestStr);
      setRangeTo(yestStr);
    } else if (preset === "last7") {
      const past7 = new Date(today.getTime() - 6 * 86400000);
      setRangeFrom(getLocalDateString(past7));
      setRangeTo(todayStr);
    } else if (preset === "thisMonth") {
      const ym = todayStr.slice(0, 7);
      setRangeFrom(`${ym}-01`);
      setRangeTo(todayStr);
    }
  };

  if (loading && !data) {
    return (
      <div className="flex h-96 flex-col items-center justify-center gap-3">
        <RefreshCw className="h-8 w-8 animate-spin text-violet-600" />
        <p className="text-sm font-medium text-slate-600">Hisobotlar tahlil qilinmoqda...</p>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50/60 p-8 text-center">
        <p className="text-sm font-semibold text-rose-800">Hisobot yuklanmadi</p>
        <p className="text-xs text-rose-600 mt-1">Aloqa uzildi yoki xatolik yuz berdi. Iltimos qayta urinib ko&apos;ring.</p>
        <Button variant="outline" size="sm" onClick={loadReport} className="mt-4">
          Qayta yuklash
        </Button>
      </div>
    );
  }

  const revenue = data.revenue as {
    reconciliation?: CashReconciliation;
    grandTotal: number;
    grossTotal?: number;
    refundTotal?: number;
    transactionCount: number;
    averagePayment: number;
    byPlatform: Record<string, { total: number; count: number }>;
    topServices: Array<{
      name: string;
      count: number;
      total: number;
      payers?: Array<{
        patientName: string;
        amount: number;
        invoiceNumber: number;
        paidAt: string;
        paymentMethod: string;
      }>;
    }>;
    customServices: Array<{ name: string; count: number; total: number }>;
    refundedServices?: Array<{
      name: string;
      count: number;
      total: number;
      refunds?: Array<{
        patientName: string;
        amount: number;
        invoiceNumber: number;
        refundedAt: string;
        paymentMethod: string;
      }>;
    }>;
    incomePayments?: Array<{
      id: string;
      patientName: string;
      amount: number;
      paymentMethod: string;
      platform: string;
      paidAt: string;
      invoiceNumber: number;
      servicesSummary: string;
    }>;
  };

  const expenses = (data.expenses as ExpenseReport) || {
    total: 0,
    categoryBreakdown: [],
    expenses: [],
  };

  const periodDebt =
    (data.periodDebt as { openInvoiceCount: number; totalDebt: number } | undefined) ??
    { openInvoiceCount: 0, totalDebt: 0 };

  const profit =
    (data.profit as number | undefined) ??
    revenue.grandTotal - expenses.total;

  const profitMargin = revenue.grandTotal > 0
    ? Math.round((profit / revenue.grandTotal) * 100)
    : 0;

  const incomePayments = revenue.incomePayments ?? [];

  const incomePieData = Object.entries(revenue.byPlatform)
    .filter(([, v]) => v.total > 0)
    .map(([name, v]) => ({
      name: PLATFORM_LABELS[name] || name,
      value: v.total,
    }));

  const expensePieData = expenses.categoryBreakdown.map((c) => ({
    name: c.name,
    value: c.amount,
  }));

  const financialSeries =
    (data.financialSeries as Array<{
      date: string;
      kirim: number;
      chiqim: number;
      foyda: number;
    }>) || [];

  const hourly = (data.hourly as Array<{ hour: string; count: number }>) || [];
  const cashiers =
    (data.cashiers as Array<{
      cashierName: string;
      total: number;
      count: number;
      refundCount?: number;
      correctionCount?: number;
      invoiceCount?: number;
    }>) || [];
  const ledger = data.invoiceLedger as InvoiceLedger | undefined;

  const incomePlatforms = Object.entries(revenue.byPlatform).filter(([, v]) => v.count > 0);

  const expensePlatforms = Object.entries(expenses.byPlatform ?? {}).filter(
    ([, v]) => v.count > 0
  );

  const debts = data.debts as
    | {
        stats: {
          totalPatients: number;
          debtorCount: number;
          openInvoiceCount: number;
          totalDebt: number;
          totalBilled: number;
          totalPaid: number;
        };
        debtors: Array<{
          patientId: string;
          fullName: string;
          phone: string | null;
          totalAmount: number;
          paidAmount: number;
          balanceDue: number;
          paidByMethod?: Array<{ method: string; amount: number }>;
        }>;
      }
    | undefined;

  const expenseByPlatform = expenses.byPlatform ?? {};

  const paymentMethodCount = new Set([
    ...Object.keys(revenue.byPlatform).filter((k) => (revenue.byPlatform[k]?.count ?? 0) > 0),
    ...Object.keys(expenseByPlatform).filter((k) => (expenseByPlatform[k]?.count ?? 0) > 0),
  ]).size;

  const servicesCount =
    revenue.topServices.length +
    (revenue.customServices?.length ?? 0) +
    (revenue.refundedServices?.length ?? 0);

  const totalDebtAmount =
    (debts?.stats.totalDebt ?? 0) + periodDebt.totalDebt;

  const categorySummaries: Record<ReportCategoryId, string> = {
    overview: formatMoney(profit),
    income: formatMoney(revenue.grandTotal),
    expense: formatMoney(expenses.total),
    debt: formatMoney(totalDebtAmount),
    payments: `${paymentMethodCount} ta usul`,
    services: `${servicesCount} ta`,
  };

  const isOverview = activeCategory === "overview";
  const isIncome = activeCategory === "income";
  const isExpense = activeCategory === "expense";
  const isDebt = activeCategory === "debt";
  const isPayments = activeCategory === "payments";
  const isServices = activeCategory === "services";

  return (
    <div className="space-y-6 pb-12">
      {/* ─── 1. ZAMONAVIY EXECUTIVE HEADER BAR ───────────────────────────── */}
      <div className="flex flex-col gap-4 rounded-3xl border border-slate-200/80 bg-white/95 p-5 shadow-xs backdrop-blur-md lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
              Moliyaviy hisobotlar
            </h1>
            {branchName && (
              <span className="inline-flex items-center gap-1 rounded-full border border-violet-200 bg-violet-50 px-2.5 py-0.5 text-xs font-semibold text-violet-700">
                <Building2 className="h-3 w-3" />
                {branchName}
              </span>
            )}
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
              Jonli tahlil
            </span>
          </div>

          <p className="mt-1 flex items-center gap-2 text-xs text-slate-500">
            <span>Davr: <strong className="text-slate-700">{periodDescription}</strong></span>
            <span>·</span>
            <span>Klinika moliya oqimi va hisob-kitoblari</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Quick presets for day mode */}
          {period === "day" && (
            <div className="hidden items-center gap-1 rounded-xl border border-slate-200 bg-slate-50/80 p-1 sm:flex">
              <button
                type="button"
                onClick={() => setQuickRange("today")}
                className="rounded-lg px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-white hover:shadow-xs transition-all"
              >
                Bugun
              </button>
              <button
                type="button"
                onClick={() => setQuickRange("yesterday")}
                className="rounded-lg px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-white hover:shadow-xs transition-all"
              >
                Kecha
              </button>
              <button
                type="button"
                onClick={() => setQuickRange("last7")}
                className="rounded-lg px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-white hover:shadow-xs transition-all"
              >
                7 kun
              </button>
              <button
                type="button"
                onClick={() => setQuickRange("thisMonth")}
                className="rounded-lg px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-white hover:shadow-xs transition-all"
              >
                Bu oy
              </button>
            </div>
          )}

          {/* Period selector dropdown */}
          <Select
            value={period}
            onValueChange={(v) => {
              setPeriod(v);
              if (v === "day") {
                const today = getLocalDateString();
                setRangeFrom(today);
                setRangeTo(today);
              }
            }}
          >
            <SelectTrigger className="w-36 rounded-xl border-slate-200 bg-white font-medium shadow-xs">
              <Calendar className="mr-2 h-4 w-4 text-slate-500" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PERIOD_OPTIONS.map((p) => (
                <SelectItem key={p.value} value={p.value} className="text-xs">
                  {p.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {period !== "day" && (
            <Select value={String(selYear)} onValueChange={(v) => setSelYear(Number(v))}>
              <SelectTrigger
                aria-label="Yil"
                className="w-28 rounded-xl border-slate-200 bg-white font-medium shadow-xs"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {yearOptions.map((y) => (
                  <SelectItem key={y} value={String(y)} className="text-xs">
                    {y}-yil
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}

          {period === "month" && (
            <Select value={String(selMonth)} onValueChange={(v) => setSelMonth(Number(v))}>
              <SelectTrigger
                aria-label="Oy"
                className="w-32 rounded-xl border-slate-200 bg-white font-medium shadow-xs"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {MONTH_NAMES.map((name, i) => (
                  <SelectItem key={name} value={String(i + 1)} className="text-xs">
                    {name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}

          {period === "half_year" && (
            <Select
              value={selMonth <= 6 ? "1" : "2"}
              onValueChange={(v) => setSelMonth(v === "1" ? 1 : 7)}
            >
              <SelectTrigger
                aria-label="Yarim yil"
                className="w-36 rounded-xl border-slate-200 bg-white font-medium shadow-xs"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="1" className="text-xs">1-yarim yil</SelectItem>
                <SelectItem value="2" className="text-xs">2-yarim yil</SelectItem>
              </SelectContent>
            </Select>
          )}

          {/* Export buttons */}
          <div className="flex items-center gap-1.5">
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                exportReportExcel(
                  data as Parameters<typeof exportReportExcel>[0],
                  fullClinicTitle
                )
              }
              className="rounded-xl border-emerald-200 bg-emerald-50/50 text-emerald-800 hover:bg-emerald-100 hover:text-emerald-900 transition-all font-semibold"
            >
              <FileSpreadsheet className="mr-1.5 h-3.5 w-3.5 text-emerald-600" />
              Excel
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                exportReportPdf(
                  data as Parameters<typeof exportReportPdf>[0],
                  fullClinicTitle
                )
              }
              className="rounded-xl border-rose-200 bg-rose-50/50 text-rose-800 hover:bg-rose-100 hover:text-rose-900 transition-all font-semibold"
            >
              <FileDown className="mr-1.5 h-3.5 w-3.5 text-rose-600" />
              PDF
            </Button>
          </div>
        </div>
      </div>

      {/* ─── 2. EXECUTIVE FINANCIAL KPI HERO CARDS (COMPACT) ─────────────── */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {/* Kirim (Tushum) */}
        <div className="flex items-center gap-3 rounded-2xl border border-emerald-200/80 bg-gradient-to-br from-emerald-50/60 to-white px-3.5 py-2.5 shadow-xs transition-all hover:shadow-sm">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-xs">
            <TrendingUp className="h-4 w-4" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-1">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 truncate">
                Kirim
              </span>
              <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-100/70 rounded px-1.5 py-0.2">
                {revenue.transactionCount} ta to&apos;lov
              </span>
            </div>
            <p className="text-base font-bold text-slate-900 tabular-nums leading-tight truncate">
              {formatMoney(revenue.grandTotal)}
            </p>
          </div>
        </div>

        {/* Chiqim (Xarajat) */}
        <div className="flex items-center gap-3 rounded-2xl border border-amber-200/80 bg-gradient-to-br from-amber-50/60 to-white px-3.5 py-2.5 shadow-xs transition-all hover:shadow-sm">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500 text-white shadow-xs">
            <TrendingDown className="h-4 w-4" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-1">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 truncate">
                Chiqim
              </span>
              <span className="text-[10px] font-semibold text-amber-800 bg-amber-100/70 rounded px-1.5 py-0.2">
                {expenses.transactionCount ?? 0} ta
              </span>
            </div>
            <p className="text-base font-bold text-slate-900 tabular-nums leading-tight truncate">
              {formatMoney(expenses.total)}
            </p>
          </div>
        </div>

        {/* Sof foyda */}
        <div className={cn(
          "flex items-center gap-3 rounded-2xl border px-3.5 py-2.5 shadow-xs transition-all hover:shadow-sm",
          profit >= 0
            ? "border-violet-200/80 bg-gradient-to-br from-violet-50/60 to-white"
            : "border-rose-200/80 bg-gradient-to-br from-rose-50/60 to-white"
        )}>
          <span className={cn(
            "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white shadow-xs",
            profit >= 0 ? "bg-violet-600" : "bg-rose-600"
          )}>
            <Wallet className="h-4 w-4" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-1">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 truncate">
                Sof Foyda
              </span>
              <span className={cn(
                "text-[10px] font-bold rounded px-1.5 py-0.2",
                profit >= 0 ? "text-violet-800 bg-violet-100/70" : "text-rose-800 bg-rose-100/70"
              )}>
                {profitMargin >= 0 ? `+${profitMargin}%` : `${profitMargin}%`}
              </span>
            </div>
            <p className={cn(
              "text-base font-bold tracking-tight tabular-nums leading-tight truncate",
              profit >= 0 ? "text-violet-950" : "text-rose-700"
            )}>
              {formatMoney(profit)}
            </p>
          </div>
        </div>

        {/* Davr qarzdorligi */}
        <div className="flex items-center gap-3 rounded-2xl border border-rose-200/80 bg-gradient-to-br from-rose-50/60 to-white px-3.5 py-2.5 shadow-xs transition-all hover:shadow-sm">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-500 text-white shadow-xs">
            <HandCoins className="h-4 w-4" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-1">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 truncate">
                Qarzdorlik
              </span>
              <span className="text-[10px] font-semibold text-rose-800 bg-rose-100/70 rounded px-1.5 py-0.2">
                {periodDebt.openInvoiceCount} ta ochiq
              </span>
            </div>
            <p className="text-base font-bold text-slate-900 tabular-nums leading-tight truncate">
              {formatMoney(periodDebt.totalDebt)}
            </p>
          </div>
        </div>
      </div>

      {/* ─── 3. KUNLIK KALENDAR VA QISQA XULOSA (COMPACT DAY MODE) ────────── */}
      {period === "day" && (
        <div className="grid gap-3.5 lg:grid-cols-[minmax(260px,300px)_1fr]">
          <ReportDayCalendar
            mode="range"
            selected={rangeFrom}
            rangeTo={rangeTo}
            onRangeChange={(from, to) => {
              setRangeFrom(from);
              setRangeTo(to);
            }}
            activityDates={activityDates}
            onViewMonthChange={handleViewMonthChange}
            hint="Birinchi va oxirgi kunni tanlang."
            activityHint="— faollik bor"
          />

          <div className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
            <div>
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <div>
                  <h3 className="font-bold text-slate-900 text-xs sm:text-sm">
                    {periodDescription}
                  </h3>
                  <p className="text-[10px] text-muted-foreground">
                    Oraliq bo&apos;yicha moliyaviy muvozanat
                  </p>
                </div>
                <span className="rounded-full bg-violet-50 px-2 py-0.5 text-[10px] font-bold text-violet-700 border border-violet-100">
                  {rangeFrom === rangeTo ? "1 kunlik" : "Oraliq"}
                </span>
              </div>

              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                <div className="rounded-xl border border-emerald-100 bg-emerald-50/30 p-2.5">
                  <div className="flex items-center justify-between text-[11px] text-emerald-800 font-medium">
                    <span>Kirim (tushum)</span>
                    <TrendingUp className="h-3 w-3 text-emerald-600" />
                  </div>
                  <p className="mt-1 text-sm font-bold text-slate-900 tabular-nums">
                    {formatMoney(revenue.grandTotal)}
                  </p>
                  <p className="text-[10px] text-emerald-700/80 font-medium">
                    {ledger ? `${ledger.count} ta chek · ` : ""}
                    {revenue.transactionCount} ta to&apos;lov
                  </p>
                </div>

                <div className="rounded-xl border border-amber-100 bg-amber-50/30 p-2.5">
                  <div className="flex items-center justify-between text-[11px] text-amber-800 font-medium">
                    <span>Chiqim (xarajat)</span>
                    <TrendingDown className="h-3 w-3 text-amber-600" />
                  </div>
                  <p className="mt-1 text-sm font-bold text-slate-900 tabular-nums">
                    {formatMoney(expenses.total)}
                  </p>
                  <p className="text-[10px] text-amber-700/80 font-medium">
                    {expenses.transactionCount ?? 0} ta to&apos;lov
                  </p>
                </div>

                <div className="rounded-xl border border-violet-100 bg-violet-50/30 p-2.5">
                  <div className="flex items-center justify-between text-[11px] text-violet-800 font-medium">
                    <span>Sof foyda qoldig&apos;i</span>
                    <Wallet className="h-3 w-3 text-violet-600" />
                  </div>
                  <p className="mt-1 text-sm font-bold text-slate-900 tabular-nums">
                    {formatMoney(profit)}
                  </p>
                  <p className="text-[10px] text-violet-700/80 font-medium">
                    Marja: {profitMargin}%
                  </p>
                </div>

                <div className="rounded-xl border border-rose-100 bg-rose-50/30 p-2.5">
                  <div className="flex items-center justify-between text-[11px] text-rose-800 font-medium">
                    <span>Davr qarzdorligi</span>
                    <HandCoins className="h-3 w-3 text-rose-600" />
                  </div>
                  <p className="mt-1 text-sm font-bold text-slate-900 tabular-nums">
                    {formatMoney(periodDebt.totalDebt)}
                  </p>
                  <p className="text-[10px] text-rose-700/80 font-medium">
                    {periodDebt.openInvoiceCount} ta ochiq
                  </p>
                </div>
              </div>
            </div>

            {(revenue.refundTotal ?? 0) > 0 && (
              <div className="mt-2.5 flex items-center justify-between rounded-lg border border-rose-200 bg-rose-50/60 p-2 text-[11px]">
                <span className="font-medium text-rose-800">
                  Qaytarilgan pullar:
                </span>
                <span className="font-bold text-rose-700 tabular-nums">
                  -{formatMoney(revenue.refundTotal!)}
                </span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ─── 4. SEGMENTED CATEGORY NAV TABS ─────────────────────────────── */}
      <ReportCategoryPicker
        active={activeCategory}
        onChange={setActiveCategory}
        summaries={categorySummaries}
      />

      {loading && (
        <div className="flex items-center gap-2 text-xs font-medium text-violet-600 animate-pulse">
          <RefreshCw className="h-3.5 w-3.5 animate-spin" />
          Hisobot ma&apos;lumotlari yangilanmoqda...
        </div>
      )}

      {/* ─── 5. TAB 1: UMUMIY KO'RINISH (OVERVIEW) ───────────────────────── */}
      {isOverview && (
        <div className="space-y-6">
          <ReconciliationPanel
            ledger={ledger}
            reconciliation={revenue.reconciliation}
            grandTotal={revenue.grandTotal}
          />

          {/* Kirim va Chiqim Dinamikasi (Katta zamonaviy moliyaviy grafik) */}
          <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between pb-4 border-b border-slate-100">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Kirim va chiqim pul oqimi dinamikasi
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Davr bo&apos;yicha kunlik kirim, chiqim va sof foyda harakati
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-4 text-xs font-medium">
                <span className="flex items-center gap-1.5 text-slate-700">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 shadow-xs" />
                  Kirim (tushum)
                </span>
                <span className="flex items-center gap-1.5 text-slate-700">
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-500 shadow-xs" />
                  Chiqim (xarajat)
                </span>
                <span className="flex items-center gap-1.5 text-slate-700">
                  <span className="h-2.5 w-2.5 rounded-full bg-violet-600 shadow-xs" />
                  Sof foyda
                </span>
              </div>
            </div>

            <div className="h-80 pt-5">
              {financialSeries.length === 0 ? (
                <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
                  Tanlangan davr uchun dinamika ma&apos;lumoti yo&apos;q
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={financialSeries} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="kirimGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#16982f" stopOpacity={0.25} />
                        <stop offset="95%" stopColor="#16982f" stopOpacity={0.0} />
                      </linearGradient>
                      <linearGradient id="chiqimGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#c08f25" stopOpacity={0.25} />
                        <stop offset="95%" stopColor="#c08f25" stopOpacity={0.0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#edf1f6" />
                    <XAxis
                      dataKey="date"
                      tick={{ fontSize: 11, fill: "#66758a" }}
                      tickLine={false}
                      axisLine={{ stroke: "#dde3eb" }}
                    />
                    <YAxis
                      tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`}
                      tick={{ fontSize: 11, fill: "#66758a" }}
                      tickLine={false}
                      axisLine={false}
                    />
                    <Tooltip
                      formatter={chartMoneyFormatter}
                      contentStyle={{
                        borderRadius: "16px",
                        border: "1px solid #dde3eb",
                        boxShadow: "0 10px 25px -5px rgba(0,0,0,0.08)",
                        padding: "12px 16px",
                        fontSize: "12px",
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="kirim"
                      name="Kirim"
                      stroke="#16982f"
                      strokeWidth={2.5}
                      fillOpacity={1}
                      fill="url(#kirimGradient)"
                    />
                    <Area
                      type="monotone"
                      dataKey="chiqim"
                      name="Chiqim"
                      stroke="#c08f25"
                      strokeWidth={2}
                      fillOpacity={1}
                      fill="url(#chiqimGradient)"
                    />
                    <Line
                      type="monotone"
                      dataKey="foyda"
                      name="Sof foyda"
                      stroke="#0099b5"
                      strokeWidth={2}
                      dot={false}
                      strokeDasharray="4 4"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          {/* Donut Grafiklar: Kirim to'lov turlari va Chiqim toifalari */}
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Kirim - To'lov turlari */}
            <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs">
              <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">Kirim — To&apos;lov turlari</h3>
                  <p className="text-xs text-muted-foreground mt-0.5">Mablag&apos; kelib tushgan manbalar</p>
                </div>
                <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-800 border border-emerald-100">
                  {formatMoney(revenue.grandTotal)}
                </span>
              </div>

              <div className="mt-4 grid sm:grid-cols-[180px_1fr] items-center gap-6">
                <div className="h-48 w-full relative flex items-center justify-center">
                  {incomePieData.length === 0 ? (
                    <p className="text-xs text-muted-foreground">Kirim ma&apos;lumoti yo&apos;q</p>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={incomePieData}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          innerRadius={50}
                          outerRadius={75}
                          paddingAngle={3}
                        >
                          {incomePieData.map((_, i) => (
                            <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip formatter={chartMoneyFormatter} />
                      </PieChart>
                    </ResponsiveContainer>
                  )}
                </div>

                <div className="space-y-2.5 max-h-52 overflow-y-auto pr-1">
                  {incomePlatforms.map(([platform, v], i) => {
                    const share = revenue.grandTotal > 0
                      ? Math.round((v.total / revenue.grandTotal) * 100)
                      : 0;

                    return (
                      <div key={platform} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="flex items-center gap-2 font-medium text-slate-800">
                            <span
                              className="h-2.5 w-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: CHART_COLORS[i % CHART_COLORS.length] }}
                            />
                            {PLATFORM_LABELS[platform] || platform}
                          </span>
                          <span className="font-bold text-slate-900 tabular-nums">
                            {formatMoney(v.total)}{" "}
                            <span className="text-slate-400 font-normal">({share}%)</span>
                          </span>
                        </div>
                        <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-300"
                            style={{
                              width: `${share}%`,
                              backgroundColor: CHART_COLORS[i % CHART_COLORS.length],
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Chiqim - Kategoriyalar */}
            <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs">
              <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">Chiqim — Xarajat toifalari</h3>
                  <p className="text-xs text-muted-foreground mt-0.5">Xarajatlarning yo&apos;nalishlari</p>
                </div>
                <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-800 border border-amber-100">
                  {formatMoney(expenses.total)}
                </span>
              </div>

              <div className="mt-4 grid sm:grid-cols-[180px_1fr] items-center gap-6">
                <div className="h-48 w-full relative flex items-center justify-center">
                  {expensePieData.length === 0 ? (
                    <p className="text-xs text-muted-foreground">Chiqim ma&apos;lumoti yo&apos;q</p>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={expensePieData}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          innerRadius={50}
                          outerRadius={75}
                          paddingAngle={3}
                        >
                          {expensePieData.map((_, i) => (
                            <Cell
                              key={i}
                              fill={CHART_COLORS[(i + 3) % CHART_COLORS.length]}
                            />
                          ))}
                        </Pie>
                        <Tooltip formatter={chartMoneyFormatter} />
                      </PieChart>
                    </ResponsiveContainer>
                  )}
                </div>

                <div className="space-y-2.5 max-h-52 overflow-y-auto pr-1">
                  {expenses.categoryBreakdown.length === 0 ? (
                    <p className="text-xs text-muted-foreground">Chiqim yo&apos;q</p>
                  ) : (
                    expenses.categoryBreakdown.map((c, i) => {
                      const share = expenses.total > 0
                        ? Math.round((c.amount / expenses.total) * 100)
                        : 0;

                      return (
                        <div key={c.name} className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="flex items-center gap-2 font-medium text-slate-800 truncate max-w-[150px]" title={c.name}>
                              <span
                                className="h-2.5 w-2.5 rounded-full shrink-0"
                                style={{
                                  backgroundColor: CHART_COLORS[(i + 3) % CHART_COLORS.length],
                                }}
                              />
                              {c.name}
                            </span>
                            <span className="font-bold text-slate-900 tabular-nums">
                              {formatMoney(c.amount)}{" "}
                              <span className="text-slate-400 font-normal">({share}%)</span>
                            </span>
                          </div>
                          <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className="h-full rounded-full transition-all duration-300"
                              style={{
                                width: `${share}%`,
                                backgroundColor: CHART_COLORS[(i + 3) % CHART_COLORS.length],
                              }}
                            />
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Top Xizmatlar va Kassirlar natijalari */}
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Top Xizmatlar */}
            <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs">
              <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">Eng daromadli xizmatlar</h3>
                  <p className="text-xs text-muted-foreground mt-0.5">Klinikaga eng ko&apos;p tushum keltirganlar</p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveCategory("services")}
                  className="text-xs font-semibold text-violet-600 hover:text-violet-800 hover:underline"
                >
                  Barchasi ({revenue.topServices.length}) →
                </button>
              </div>

              <div className="mt-4 space-y-3.5">
                {revenue.topServices.length === 0 ? (
                  <p className="text-xs text-muted-foreground py-6 text-center">
                    Xizmatlar to&apos;g&apos;risida ma&apos;lumot mavjud emas
                  </p>
                ) : (
                  revenue.topServices.slice(0, 5).map((s, idx) => {
                    const maxVal = revenue.topServices[0]?.total || 1;
                    const pct = Math.round((s.total / maxVal) * 100);

                    return (
                      <div key={s.name} className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <div className="flex items-center gap-2">
                            <span className="flex h-5 w-5 items-center justify-center rounded-md bg-slate-100 text-[10px] font-bold text-slate-700">
                              #{idx + 1}
                            </span>
                            <span className="font-semibold text-slate-900 truncate max-w-[200px]" title={s.name}>
                              {s.name}
                            </span>
                          </div>
                          <span className="font-bold text-slate-900 tabular-nums">
                            {formatMoney(s.total)}{" "}
                            <span className="text-xs text-muted-foreground font-normal">({s.count} ta)</span>
                          </span>
                        </div>
                        <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-violet-500 to-indigo-600 rounded-full transition-all duration-300"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Kassirlar reytingi */}
            <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs">
              <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">Kassirlar faoliyati va tushumi</h3>
                  <p className="text-xs text-muted-foreground mt-0.5">Xodimlar bo&apos;yicha qabul qilingan to&apos;lovlar</p>
                </div>
                <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                  {cashiers.length} ta xodim
                </span>
              </div>

              <div className="mt-4 space-y-2.5">
                {cashiers.length === 0 ? (
                  <p className="text-xs text-muted-foreground py-6 text-center">
                    Kassirlar to&apos;lov qabul qilmagan
                  </p>
                ) : (
                  cashiers.map((c) => {
                    const initials = c.cashierName
                      .split(" ")
                      .map((w) => w[0])
                      .slice(0, 2)
                      .join("")
                      .toUpperCase();

                    return (
                      <div
                        key={c.cashierName}
                        className="flex items-center justify-between p-3 rounded-2xl border border-slate-100 bg-slate-50/60 hover:bg-slate-100/60 transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-600 text-white font-bold text-xs shadow-xs">
                            {initials || "K"}
                          </div>
                          <div>
                            <p className="text-xs font-bold text-slate-900">{c.cashierName}</p>
                            <p className="text-[11px] text-muted-foreground">
                              {c.invoiceCount != null ? `${c.invoiceCount} ta chek berdi · ` : ""}
                              {c.count} ta to&apos;lov
                              {c.refundCount ? ` · ${c.refundCount} ta qaytarish` : ""}
                              {c.correctionCount ? ` · ${c.correctionCount} ta tuzatish` : ""}
                            </p>
                          </div>
                        </div>

                        <span className="text-sm font-black text-emerald-700 tabular-nums">
                          {formatMoney(c.total)}
                        </span>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          {/* Bandlik soatlari */}
          {hourly.length > 0 && (
            <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs">
              <div className="pb-4 border-b border-slate-100">
                <h3 className="font-bold text-slate-900 text-sm">Kun davomida mijozlar bandligi (soatlar)</h3>
                <p className="text-xs text-muted-foreground mt-0.5">Kassaga eng ko&apos;p murojaat qilingan vaqt oralig&apos;i</p>
              </div>
              <div className="h-64 pt-5">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={hourly} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#edf1f6" />
                    <XAxis dataKey="hour" tick={{ fontSize: 10, fill: "#66758a" }} tickLine={false} />
                    <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: "#66758a" }} />
                    <Tooltip
                      contentStyle={{
                        borderRadius: "12px",
                        border: "1px solid #dde3eb",
                        boxShadow: "0 4px 12px rgba(0,0,0,0.05)",
                      }}
                    />
                    <Bar dataKey="count" fill="#0099b5" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ─── 6. TAB 2: KIRIM BO'LIMI (INCOME) ─────────────────────────────── */}
      {isIncome && (
        <div className="space-y-6">
          <div className="rounded-3xl border border-emerald-200/80 bg-gradient-to-br from-emerald-50/50 via-white to-white p-6 shadow-xs">
            <div className="flex items-center justify-between pb-4 border-b border-emerald-100">
              <div>
                <h3 className="text-base font-bold text-slate-900">Kirim — to&apos;liq tushum tahlili</h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Barcha to&apos;lov turlari va qabul qilingan pullar
                </p>
              </div>
              <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-black text-emerald-800">
                {formatMoney(revenue.grandTotal)}
              </span>
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-emerald-100 bg-white p-4 shadow-xs">
                <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Jami sof kirim</p>
                <p className="mt-1.5 text-xl font-black text-emerald-700 tabular-nums">
                  {formatMoney(revenue.grandTotal)}
                </p>
              </div>

              <div className="rounded-2xl border border-rose-100 bg-white p-4 shadow-xs">
                <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Qaytarilgan pullar</p>
                <p className="mt-1.5 text-xl font-black text-rose-700 tabular-nums">
                  {formatMoney(revenue.refundTotal ?? 0)}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-xs">
                <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Cheklar / to&apos;lovlar</p>
                <p className="mt-1.5 text-xl font-black text-slate-900 tabular-nums">
                  {ledger ? `${ledger.count} ta chek` : `${revenue.transactionCount} ta to'lov`}
                </p>
                {ledger ? (
                  <p className="text-[11px] text-muted-foreground tabular-nums">
                    {revenue.transactionCount} ta to&apos;lov
                  </p>
                ) : null}
              </div>

              <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-xs">
                <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">O&apos;rtacha chek summasi</p>
                <p className="mt-1.5 text-xl font-black text-slate-900 tabular-nums">
                  {formatMoney(ledger ? ledger.averageInvoice : revenue.averagePayment)}
                </p>
              </div>
            </div>

            <div className="mt-6">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
                To&apos;lov usullari bo&apos;yicha taqsimot
              </p>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {incomePlatforms.map(([platform, v]) => (
                  <div
                    key={platform}
                    className="flex items-center justify-between p-3.5 rounded-2xl border border-slate-200/80 bg-white shadow-xs"
                  >
                    <span className="font-semibold text-slate-700 text-xs">
                      {PLATFORM_LABELS[platform] || platform}
                    </span>
                    <span className="font-bold text-slate-900 tabular-nums text-xs">
                      {formatMoney(v.total)}{" "}
                      <span className="text-[10px] text-muted-foreground font-normal">({v.count})</span>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <IncomePaymentsTable payments={incomePayments} title="Kirim to'lovlari ro'yxati" />
        </div>
      )}

      {/* ─── 7. TAB 3: CHIQIM BO'LIMI (EXPENSE) ──────────────────────────── */}
      {isExpense && (
        <div className="space-y-6">
          <div className="rounded-3xl border border-amber-200/80 bg-gradient-to-br from-amber-50/50 via-white to-white p-6 shadow-xs">
            <div className="flex items-center justify-between pb-4 border-b border-amber-100">
              <div>
                <h3 className="text-base font-bold text-slate-900">Chiqim — to&apos;liq xarajat tahlili</h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Klinika operatsion xarajatlari va ta&apos;minotchilar hisobi
                </p>
              </div>
              <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-black text-amber-900">
                {formatMoney(expenses.total)}
              </span>
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-amber-100 bg-white p-4 shadow-xs">
                <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Haqiqiy chiqim</p>
                <p className="mt-1.5 text-xl font-black text-amber-700 tabular-nums">
                  {formatMoney(expenses.total)}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-xs">
                <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Xarajatlar soni</p>
                <p className="mt-1.5 text-xl font-black text-slate-900 tabular-nums">
                  {expenses.transactionCount ?? 0} ta
                </p>
              </div>

              <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-xs">
                <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Jami majburiyat</p>
                <p className="mt-1.5 text-xl font-black text-slate-900 tabular-nums">
                  {formatMoney(expenses.totalCommitted ?? expenses.total)}
                </p>
              </div>

              <div className="rounded-2xl border border-rose-100 bg-white p-4 shadow-xs">
                <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Ochiq xarajat qarzi</p>
                <p className="mt-1.5 text-xl font-black text-rose-700 tabular-nums">
                  {formatMoney(expenses.openDebt?.total ?? 0)}
                </p>
              </div>
            </div>

            <div className="mt-6">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
                Xarajat toifalari
              </p>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {expenses.categoryBreakdown.map((c) => (
                  <div
                    key={c.name}
                    className="flex items-center justify-between p-3.5 rounded-2xl border border-slate-200/80 bg-white shadow-xs"
                  >
                    <span className="font-semibold text-slate-800 text-xs truncate max-w-[180px]" title={c.name}>
                      {c.name}
                    </span>
                    <span className="font-bold text-amber-800 tabular-nums text-xs">
                      {formatMoney(c.amount)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Chiqim to'lovlari tarixi */}
          {expenses.paymentHistory && expenses.paymentHistory.length > 0 && (
            <div className="rounded-3xl border border-slate-200/80 bg-white shadow-xs overflow-hidden">
              <div className="p-4 border-b border-slate-100 bg-slate-50/50">
                <h3 className="text-sm font-bold text-slate-900">Chiqim to&apos;lovlari jurnali</h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Xarajatlar bo&apos;yicha amalga oshirilgan to&apos;lovlar ro&apos;yxati
                </p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 bg-slate-50/30 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      <th className="py-3 px-4">Xarajat / Ta&apos;minotchi</th>
                      <th className="py-3 px-4">Toifa</th>
                      <th className="py-3 px-4">Sana</th>
                      <th className="py-3 px-4">To&apos;lov turi</th>
                      <th className="py-3 px-4">Mas&apos;ul</th>
                      <th className="py-3 px-4 text-right">Summa</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {expenses.paymentHistory.map((p) => (
                      <tr key={p.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3 px-4 font-semibold text-slate-900">
                          {p.payeeName || p.category}
                        </td>
                        <td className="py-3 px-4 text-slate-600">
                          {p.category} {p.categoryDetail ? `(${p.categoryDetail})` : ""}
                        </td>
                        <td className="py-3 px-4 text-slate-500 whitespace-nowrap">
                          {formatDate(p.createdAt)}
                        </td>
                        <td className="py-3 px-4">
                          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-medium text-slate-700">
                            {p.paymentTypeName}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-slate-500">{p.createdByName}</td>
                        <td className="py-3 px-4 text-right font-bold text-amber-800 tabular-nums text-sm">
                          {formatMoney(p.amount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ─── 8. TAB 4: QARZDORLIK BO'LIMI (DEBT) ─────────────────────────── */}
      {isDebt && (
        <div className="space-y-6">
          <div className="rounded-3xl border border-rose-200/80 bg-gradient-to-br from-rose-50/50 via-white to-white p-6 shadow-xs">
            <div className="flex items-center justify-between pb-4 border-b border-rose-100">
              <div>
                <h3 className="text-base font-bold text-slate-900">Davr qarzdorligi xulosasi</h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Bemorlarning davr ichidagi va umumiy qarzlari
                </p>
              </div>
              <span className="rounded-full bg-rose-100 px-3 py-1 text-xs font-black text-rose-800">
                {formatMoney(totalDebtAmount)}
              </span>
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-3">
              <div className="rounded-2xl border border-rose-100 bg-white p-4 shadow-xs">
                <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Davrdagi ochiq qarz</p>
                <p className="mt-1.5 text-xl font-black text-rose-700 tabular-nums">
                  {formatMoney(periodDebt.totalDebt)}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-xs">
                <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Davrdagi ochiq cheklar</p>
                <p className="mt-1.5 text-xl font-black text-slate-900 tabular-nums">
                  {periodDebt.openInvoiceCount} ta chek
                </p>
              </div>

              <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-xs">
                <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Barcha qarzdorlik</p>
                <p className="mt-1.5 text-xl font-black text-rose-800 tabular-nums">
                  {formatMoney(totalDebtAmount)}
                </p>
              </div>
            </div>
          </div>

          {debts && <DebtsReportSection debts={debts} />}
        </div>
      )}

      {/* ─── 9. TAB 5: TO'LOV TURLARI (PAYMENTS) ─────────────────────────── */}
      {isPayments && (
        <div className="space-y-6">
          <PaymentMethodCards
            revenueByPlatform={revenue.byPlatform}
            expenseByPlatform={expenseByPlatform}
            platformLabels={PLATFORM_LABELS}
            incomePayments={incomePayments}
          />
          <IncomePaymentsTable
            payments={incomePayments}
            title="Barcha to'lovlar — usullar kesimida"
          />
        </div>
      )}

      {/* ─── 10. TAB 6: XIZMATLAR (SERVICES) ────────────────────────────── */}
      {isServices && (
        <div className="space-y-6">
          {/* Top-10 Xizmatlar */}
          <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div>
                <h3 className="text-base font-bold text-slate-900">Top-10 xizmatlar (kirim)</h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Eng ko&apos;p buyurtma qilingan xizmatlar va ulardan tushgan mablag&apos;
                </p>
              </div>
              <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700 border border-indigo-100">
                {revenue.topServices.length} ta xizmat
              </span>
            </div>

            <div className="mt-4 divide-y divide-slate-100">
              {revenue.topServices.length === 0 ? (
                <p className="py-8 text-center text-xs text-muted-foreground">Xizmatlar mavjud emas</p>
              ) : (
                revenue.topServices.map((s, i) => (
                  <div key={s.name} className="py-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-50 text-xs font-bold text-indigo-700">
                          #{i + 1}
                        </span>
                        <div>
                          <p className="font-bold text-slate-900 text-sm">{s.name}</p>
                          <p className="text-[11px] text-muted-foreground">{s.count} ta ko&apos;rik / xizmat</p>
                        </div>
                      </div>
                      <span className="text-base font-black text-slate-900 tabular-nums">
                        {formatMoney(s.total)}
                      </span>
                    </div>

                    {s.payers && s.payers.length > 0 && (
                      <div className="mt-3 overflow-x-auto rounded-xl border border-slate-100 bg-slate-50/50">
                        <table className="w-full min-w-[500px] text-xs">
                          <thead>
                            <tr className="border-b border-slate-200/60 bg-white text-left text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                              <th className="py-2 px-3">Bemor</th>
                              <th className="py-2 px-3">Chek</th>
                              <th className="py-2 px-3">Sana</th>
                              <th className="py-2 px-3">To&apos;lov turi</th>
                              <th className="py-2 px-3 text-right">Summa</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {s.payers.map((payer, payerIndex) => (
                              <tr key={`${payer.invoiceNumber}-${payer.paidAt}-${payerIndex}`}>
                                <td className="py-2 px-3 font-semibold text-slate-800">
                                  {payer.patientName}
                                </td>
                                <td className="py-2 px-3 text-muted-foreground">
                                  #{payer.invoiceNumber}
                                </td>
                                <td className="py-2 px-3 text-muted-foreground">
                                  {formatDate(payer.paidAt)}
                                </td>
                                <td className="py-2 px-3 text-slate-700">
                                  {payer.paymentMethod}
                                </td>
                                <td className="py-2 px-3 text-right font-bold text-emerald-700 tabular-nums">
                                  {formatMoney(payer.amount)}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Qo'shimcha xizmatlar */}
          {revenue.customServices?.length > 0 && (
            <div className="rounded-3xl border border-violet-200/80 bg-white p-6 shadow-xs">
              <div className="pb-3 border-b border-slate-100">
                <h3 className="text-sm font-bold text-violet-900">
                  Ro&apos;yxatda yo&apos;q xizmatlar (qo&apos;shimcha kirim)
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Kassir tomonidan erkin narxda kiritilgan qo&apos;shimcha xizmatlar
                </p>
              </div>
              <div className="mt-3 divide-y divide-slate-100">
                {revenue.customServices.map((s) => (
                  <div key={s.name} className="flex items-center justify-between py-2.5 text-xs">
                    <span className="font-semibold text-slate-800">
                      {s.name} <span className="font-normal text-muted-foreground">({s.count} ta)</span>
                    </span>
                    <span className="font-bold text-violet-700 tabular-nums">{formatMoney(s.total)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Qaytarilgan to'lovlar */}
          {(revenue.refundedServices?.length ?? 0) > 0 && (
            <div className="rounded-3xl border border-rose-200/80 bg-white p-6 shadow-xs">
              <div className="pb-3 border-b border-rose-100">
                <h3 className="text-sm font-bold text-rose-900">
                  Qaytarilgan pullar (xizmatlar kesimida)
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Davr ichida bemorga qaytarilgan mablag&apos;lar
                </p>
              </div>
              <div className="mt-4 divide-y divide-rose-100">
                {revenue.refundedServices!.map((s) => (
                  <div key={s.name} className="py-3.5">
                    <div className="flex items-center justify-between text-xs">
                      <div>
                        <p className="font-bold text-slate-900">{s.name}</p>
                        <p className="text-[11px] text-muted-foreground">{s.count} ta qaytarish</p>
                      </div>
                      <span className="font-bold text-rose-700 tabular-nums text-sm">
                        -{formatMoney(s.total)}
                      </span>
                    </div>

                    {s.refunds && s.refunds.length > 0 && (
                      <div className="mt-2.5 overflow-x-auto rounded-xl border border-rose-100 bg-rose-50/40">
                        <table className="w-full min-w-[500px] text-xs">
                          <thead>
                            <tr className="border-b border-rose-100 bg-white text-left text-[10px] font-semibold uppercase tracking-wider text-rose-800">
                              <th className="py-2 px-3">Bemor</th>
                              <th className="py-2 px-3">Chek</th>
                              <th className="py-2 px-3">Sana</th>
                              <th className="py-2 px-3">To&apos;lov usuli</th>
                              <th className="py-2 px-3 text-right">Qaytarildi</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-rose-100">
                            {s.refunds.map((refund, rIdx) => (
                              <tr key={`${refund.invoiceNumber}-${refund.refundedAt}-${rIdx}`}>
                                <td className="py-2 px-3 font-semibold text-slate-900">
                                  {refund.patientName}
                                </td>
                                <td className="py-2 px-3 text-muted-foreground">
                                  #{refund.invoiceNumber}
                                </td>
                                <td className="py-2 px-3 text-muted-foreground">
                                  {formatDate(refund.refundedAt)}
                                </td>
                                <td className="py-2 px-3 text-slate-700">
                                  {refund.paymentMethod}
                                </td>
                                <td className="py-2 px-3 text-right font-bold text-rose-700 tabular-nums">
                                  -{formatMoney(refund.amount)}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function DebtsReportSection({
  debts,
}: {
  debts: {
    stats: {
      totalPatients: number;
      debtorCount: number;
      openInvoiceCount: number;
      totalDebt: number;
    };
    debtors: Array<{
      patientId: string;
      fullName: string;
      phone: string | null;
      totalAmount: number;
      paidAmount: number;
      balanceDue: number;
      paidByMethod?: Array<{ method: string; amount: number }>;
    }>;
  };
}) {
  const [search, setSearch] = useState("");

  const filteredDebtors = useMemo(() => {
    if (!search.trim()) return debts.debtors;
    const q = search.toLowerCase();
    return debts.debtors.filter(
      (d) =>
        d.fullName.toLowerCase().includes(q) ||
        (d.phone && d.phone.toLowerCase().includes(q))
    );
  }, [debts.debtors, search]);

  return (
    <div className="rounded-3xl border border-rose-200/80 bg-white shadow-xs overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 p-5 border-b border-rose-100 bg-rose-50/40">
        <div>
          <h3 className="font-bold text-slate-900 text-sm">Bemorlar qarzdorligi ro&apos;yxati</h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Jami: <strong className="text-slate-800">{debts.stats.debtorCount}</strong> nafar qarzdor bemor
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <input
            type="text"
            placeholder="Bemor ismi yoki telefon..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
          />
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] text-xs">
          <thead>
            <tr className="border-b border-slate-100 bg-slate-50/40 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <th className="py-3 px-4">Bemor</th>
              <th className="py-3 px-4">Telefon</th>
              <th className="py-3 px-4 text-right">Hisoblangan</th>
              <th className="py-3 px-4 text-right">To&apos;langan</th>
              <th className="py-3 px-4">To&apos;lov usuli</th>
              <th className="py-3 px-4 text-right">Qarz qoldig&apos;i</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredDebtors.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-8 text-center text-muted-foreground">
                  Hozircha qarzdorlar yo&apos;q
                </td>
              </tr>
            ) : (
              filteredDebtors.map((d) => (
                <tr key={d.patientId} className="hover:bg-rose-50/30 transition-colors">
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2 font-semibold text-slate-900">
                      <div className="flex h-7 w-7 items-center justify-center rounded-full bg-rose-100 text-rose-700 font-bold text-[10px]">
                        <UserRound className="h-3.5 w-3.5" />
                      </div>
                      {d.fullName}
                    </div>
                  </td>
                  <td className="py-3 px-4 text-slate-500 font-mono text-[11px]">
                    {d.phone || "—"}
                  </td>
                  <td className="py-3 px-4 text-right tabular-nums text-slate-700">
                    {formatMoney(d.totalAmount)}
                  </td>
                  <td className="py-3 px-4 text-right tabular-nums font-semibold text-emerald-700">
                    {formatMoney(d.paidAmount)}
                  </td>
                  <td className="py-3 px-4 text-slate-600">
                    {formatPaidByMethodLabel(d.paidByMethod ?? [])}
                  </td>
                  <td className="py-3 px-4 text-right font-black text-rose-700 tabular-nums text-sm">
                    {formatMoney(d.balanceDue)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
