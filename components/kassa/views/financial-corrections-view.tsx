"use client";

import { useBranchName } from "@/components/kassa/branch-name";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowDownRight,
  ArrowUpRight,
  Building2,
  Calendar,
  CheckCircle2,
  CreditCard,
  PencilLine,
  Receipt,
  RefreshCw,
  Search,
  TrendingDown,
  TrendingUp,
  UserRound,
  Wallet,
  X,
} from "lucide-react";
import { Button } from "@/components/kassa/ui/button";
import { Input } from "@/components/kassa/ui/input";
import { Label } from "@/components/kassa/ui/label";
import { Badge } from "@/components/kassa/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/kassa/ui/select";
import { ReportDayCalendar } from "@/components/kassa/reports/report-day-calendar";
import { PeriodClosePanel } from "@/components/kassa/views/period-close-panel";
import {
  EXPENSE_CATEGORIES,
  OTHER_EXPENSE_CATEGORY,
  getExpenseCategoryLabel,
} from "@/lib/kassa/expenses";
import { formatUzDateRangeLabel, getLocalDateString } from "@/lib/kassa/date";
import { cn, formatDate, formatMoney, parseApiJson, toNumber } from "@/lib/kassa/utils";

type CorrectionEntry = {
  id: string;
  delta: number;
  reason: string | null;
  accountingDate: string;
  createdByName?: string | null;
};

type CorrectionResult = {
  previousAmount: number;
  newAmount: number;
  delta: number;
  accountingDate: string;
  closedMonth: boolean;
};

function correctionMessage(base: string, c?: CorrectionResult | null) {
  if (!c) return base;
  const sign = c.delta > 0 ? "+" : "−";
  const when = c.closedMonth
    ? `oy yopilgani uchun bugungi sanaga (${formatDate(c.accountingDate)}) yozildi`
    : `asl to'lov sanasiga (${formatDate(c.accountingDate)}) yozildi`;
  return `${base}: ${formatMoney(c.previousAmount)} → ${formatMoney(c.newAmount)} (storno ${sign}${formatMoney(Math.abs(c.delta))}, ${when})`;
}

function CorrectionHistory({ entries }: { entries?: CorrectionEntry[] }) {
  if (!entries || entries.length === 0) return null;
  return (
    <div className="mt-1 space-y-0.5 text-right">
      {entries.map((c) => (
        <p key={c.id} className="text-[10px] text-amber-700" title={c.reason ?? undefined}>
          Tuzatish {c.delta > 0 ? "+" : "−"}
          {formatMoney(Math.abs(c.delta))} · {formatDate(c.accountingDate)}
          {c.createdByName ? ` · ${c.createdByName}` : ""}
        </p>
      ))}
    </div>
  );
}

type IncomePayment = {
  id: string;
  amount: { toString(): string };
  originalAmount?: number;
  corrections?: CorrectionEntry[];
  createdAt: string;
  paymentType: { name: string };
  cashier: { fullName: string };
  invoice: {
    id: string;
    invoiceNumber: number;
    total: { toString(): string };
    amountPaid: { toString(): string };
    balanceDue: { toString(): string };
    patient: { fullName: string };
  };
};

type IncomeInvoice = {
  id: string;
  invoiceNumber: number;
  total: { toString(): string };
  amountPaid: { toString(): string };
  balanceDue: { toString(): string };
  createdAt: string;
  patient: { fullName: string };
  cashier: { fullName: string };
  paymentType: { name: string };
};

type ExpenseRow = {
  id: string;
  category: string;
  categoryDetail?: string | null;
  amount: { toString(): string };
  amountPaid: { toString(): string };
  balanceDue: { toString(): string };
  payeeName?: string | null;
  description?: string | null;
  date: string;
  createdBy: { fullName: string };
  payments?: Array<{
    id: string;
    amount: { toString(): string };
    originalAmount?: number;
    corrections?: CorrectionEntry[];
    createdBy: { fullName: string };
    paymentType: { name: string };
  }>;
};

type Tab = "income" | "expense";

function expenseDateKey(date: string) {
  return date.slice(0, 10);
}

export function FinancialCorrectionsView({ isActive = true }: { isActive?: boolean }) {
  const [tab, setTab] = useState<Tab>("income");
  const [rangeFrom, setRangeFrom] = useState(getLocalDateString());
  const [rangeTo, setRangeTo] = useState(getLocalDateString());
  const [calendarMonth, setCalendarMonth] = useState(() =>
    getLocalDateString().slice(0, 7)
  );
  const [activityDates, setActivityDates] = useState<Set<string>>(new Set());
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [incomePayments, setIncomePayments] = useState<IncomePayment[]>([]);
  const [incomeInvoices, setIncomeInvoices] = useState<IncomeInvoice[]>([]);
  const [expenses, setExpenses] = useState<ExpenseRow[]>([]);

  const [editingIncomePayment, setEditingIncomePayment] = useState<IncomePayment | null>(null);
  const [editingIncomeInvoice, setEditingIncomeInvoice] = useState<IncomeInvoice | null>(null);
  const [editingExpense, setEditingExpense] = useState<ExpenseRow | null>(null);
  const [editingExpensePaymentId, setEditingExpensePaymentId] = useState<string | null>(null);

  const [amountInput, setAmountInput] = useState("");
  const [totalInput, setTotalInput] = useState("");
  const [paidInput, setPaidInput] = useState("");
  const [editCategory, setEditCategory] = useState<string>(EXPENSE_CATEGORIES[0]);
  const [editCategoryDetail, setEditCategoryDetail] = useState("");
  const [editDate, setEditDate] = useState(getLocalDateString());
  const [editDescription, setEditDescription] = useState("");
  const [editPayeeName, setEditPayeeName] = useState("");
  const [saving, setSaving] = useState(false);
  const [reasonInput, setReasonInput] = useState("");

  const branchName = useBranchName();

  const isOtherCategory = editCategory === OTHER_EXPENSE_CATEGORY;
  const editTotal = parseFloat(totalInput || "0");
  const editPaid = parseFloat(paidInput || "0");
  const editWillHaveDebt =
    editTotal > 0 && editPaid > 0 && editPaid < editTotal;
  const editMultiplePayments =
    (editingExpense?.payments?.length ?? 0) > 1;

  const categoryOptions = useMemo(() => {
    if (
      editCategory &&
      !EXPENSE_CATEGORIES.includes(editCategory as (typeof EXPENSE_CATEGORIES)[number])
    ) {
      return [editCategory, ...EXPENSE_CATEGORIES];
    }
    return [...EXPENSE_CATEGORIES];
  }, [editCategory]);

  const loadIncome = useCallback(() => {
    const params = new URLSearchParams({ from: rangeFrom, to: rangeTo });
    if (search.trim()) params.set("search", search.trim());

    return fetch(`/api/kassa/admin/corrections/income?${params}`, { cache: "no-store" })
      .then(async (r) => {
        const data = await parseApiJson<{ error?: string; payments?: IncomePayment[]; invoicesWithoutPayments?: IncomeInvoice[] }>(r);
        if (!r.ok) throw new Error(data.error || "Kirimlar yuklanmadi");
        setIncomePayments(data.payments || []);
        setIncomeInvoices(data.invoicesWithoutPayments || []);
      });
  }, [rangeFrom, rangeTo, search]);

  const loadExpenses = useCallback(() => {
    const params = new URLSearchParams({ from: rangeFrom, to: rangeTo });
    return fetch(`/api/kassa/expenses?${params}`, { cache: "no-store" })
      .then(async (r) => {
        const data = await parseApiJson<{ error?: string; expenses?: ExpenseRow[] }>(r);
        if (!r.ok) throw new Error(data.error || "Xarajatlar yuklanmadi");
        setExpenses(data.expenses || []);
      });
  }, [rangeFrom, rangeTo]);

  const load = useCallback(() => {
    if (!isActive) return;
    setLoading(true);
    setError("");
    const task = tab === "income" ? loadIncome() : loadExpenses();
    task.catch((e: Error) => setError(e.message)).finally(() => setLoading(false));
  }, [isActive, tab, loadIncome, loadExpenses]);

  useEffect(() => {
    load();
  }, [load]);

  const handleViewMonthChange = useCallback((monthKey: string) => {
    setCalendarMonth(monthKey);
  }, []);

  useEffect(() => {
    if (!isActive) return;

    if (tab === "expense") {
      fetch(`/api/kassa/expenses?month=${calendarMonth}`, { cache: "no-store" })
        .then(async (r) => {
          const data = await parseApiJson<{ expenses?: ExpenseRow[] }>(r);
          if (!r.ok) {
            setActivityDates(new Set());
            return;
          }
          const dates = new Set<string>(
            (data.expenses || []).map((e) => expenseDateKey(e.date))
          );
          setActivityDates(dates);
        })
        .catch(() => setActivityDates(new Set()));
      return;
    }

    fetch(`/api/kassa/admin/corrections/income?month=${calendarMonth}`, { cache: "no-store" })
      .then(async (r) => {
        const data = await parseApiJson<{
          payments?: Array<{ createdAt: string }>;
          invoicesWithoutPayments?: Array<{ createdAt: string }>;
        }>(r);
        if (!r.ok) {
          setActivityDates(new Set());
          return;
        }
        const dates = new Set<string>();
        for (const payment of data.payments || []) {
          dates.add(getLocalDateString(new Date(payment.createdAt)));
        }
        for (const invoice of data.invoicesWithoutPayments || []) {
          dates.add(getLocalDateString(new Date(invoice.createdAt)));
        }
        setActivityDates(dates);
      })
      .catch(() => setActivityDates(new Set()));
  }, [isActive, tab, calendarMonth]);

  const selectedPeriodLabel = useMemo(
    () => formatUzDateRangeLabel(rangeFrom, rangeTo),
    [rangeFrom, rangeTo]
  );

  const calendarConfig = useMemo(
    () =>
      tab === "expense"
        ? {
            hint: "Oraliqdagi xarajatlarni tuzatish",
            activityHint: "— xarajat bor",
            activityDotClassName: "bg-amber-500",
          }
        : {
            hint: "Oraliqdagi kirimlarni tuzatish",
            activityHint: "— kirim bor",
            activityDotClassName: "bg-emerald-500",
          },
    [tab]
  );

  const setQuickRange = (preset: "today" | "yesterday" | "last7") => {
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
    }
  };

  function resetEditor() {
    setEditingIncomePayment(null);
    setEditingIncomeInvoice(null);
    setEditingExpense(null);
    setEditingExpensePaymentId(null);
    setAmountInput("");
    setTotalInput("");
    setPaidInput("");
    setEditCategory(EXPENSE_CATEGORIES[0]);
    setEditCategoryDetail("");
    setEditDate(getLocalDateString());
    setEditDescription("");
    setEditPayeeName("");
    setError("");
    setSuccess("");
    setReasonInput("");
  }

  function openExpenseEditor(expense: ExpenseRow) {
    setEditingExpense(expense);
    setEditingExpensePaymentId(null);
    setEditingIncomePayment(null);
    setEditingIncomeInvoice(null);
    setEditCategory(expense.category);
    setEditCategoryDetail(expense.categoryDetail || "");
    setTotalInput(String(toNumber(expense.amount)));
    setPaidInput(String(toNumber(expense.amountPaid)));
    setEditDate(expenseDateKey(expense.date));
    setEditDescription(expense.description || "");
    setEditPayeeName(expense.payeeName || "");
    setError("");
    setSuccess("");
  }

  async function saveIncomePayment() {
    if (!editingIncomePayment) return;
    const amount = parseFloat(amountInput);
    if (Number.isNaN(amount) || amount < 0) {
      setError("To'g'ri summa kiriting");
      return;
    }
    if (reasonInput.trim().length < 3) {
      setError("Tuzatish sababini yozing (kamida 3 belgi)");
      return;
    }

    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/kassa/admin/corrections/income", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "payment",
          paymentId: editingIncomePayment.id,
          amount,
          reason: reasonInput.trim(),
        }),
      });
      const data = await parseApiJson<{ error?: string; correction?: CorrectionResult }>(res);
      if (!res.ok) throw new Error(data.error || "Saqlanmadi");
      setSuccess(correctionMessage("Kirim to'lovi tuzatildi", data.correction));
      resetEditor();
      await loadIncome();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Saqlanmadi");
    } finally {
      setSaving(false);
    }
  }

  async function saveIncomeInvoice() {
    if (!editingIncomeInvoice) return;
    const total = totalInput ? parseFloat(totalInput) : undefined;
    const amountPaid = paidInput ? parseFloat(paidInput) : undefined;
    if (
      (total != null && (Number.isNaN(total) || total <= 0)) ||
      (amountPaid != null && (Number.isNaN(amountPaid) || amountPaid < 0))
    ) {
      setError("To'g'ri summalar kiriting");
      return;
    }
    if (total == null && amountPaid == null) {
      setError("Kamida bitta summani kiriting");
      return;
    }

    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/kassa/admin/corrections/income", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "invoice",
          invoiceId: editingIncomeInvoice.id,
          total,
          amountPaid,
        }),
      });
      const data = await parseApiJson<{ error?: string }>(res);
      if (!res.ok) throw new Error(data.error || "Saqlanmadi");
      setSuccess("Chek summasi muvaffaqiyatli yangilandi");
      resetEditor();
      await loadIncome();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Saqlanmadi");
    } finally {
      setSaving(false);
    }
  }

  async function saveExpense() {
    if (!editingExpense) return;

    if (isOtherCategory && !editCategoryDetail.trim()) {
      setError("Boshqa xarajat turini kiriting");
      return;
    }
    if (Number.isNaN(editTotal) || editTotal <= 0) {
      setError("Jami summa 0 dan katta bo'lishi kerak");
      return;
    }
    if (Number.isNaN(editPaid) || editPaid < 0) {
      setError("To'langan summa noto'g'ri");
      return;
    }
    if (editPaid > editTotal) {
      setError("To'langan summa jami xarajatdan oshmasligi kerak");
      return;
    }
    if (editWillHaveDebt && !editPayeeName.trim()) {
      setError("Qisman to'lov uchun kimga qarz ekanligini kiriting");
      return;
    }
    if (reasonInput.trim().length < 3) {
      setError("Tuzatish sababini yozing (kamida 3 belgi)");
      return;
    }

    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/kassa/admin/corrections/expense", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "expense",
          expenseId: editingExpense.id,
          category: editCategory,
          categoryDetail: isOtherCategory ? editCategoryDetail.trim() : null,
          amount: editTotal,
          amountPaid: editPaid,
          date: editDate,
          description: editDescription.trim() || null,
          payeeName: editWillHaveDebt ? editPayeeName.trim() : null,
          reason: reasonInput.trim(),
        }),
      });
      const data = await parseApiJson<{ error?: string; correction?: CorrectionResult | null }>(res);
      if (!res.ok) throw new Error(data.error || "Saqlanmadi");
      setSuccess(correctionMessage("Xarajat yangilandi", data.correction));
      resetEditor();
      await loadExpenses();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Saqlanmadi");
    } finally {
      setSaving(false);
    }
  }

  async function saveExpensePayment() {
    if (!editingExpense || !editingExpensePaymentId) return;
    const amount = parseFloat(amountInput);
    if (Number.isNaN(amount) || amount < 0) {
      setError("To'g'ri summa kiriting");
      return;
    }
    if (reasonInput.trim().length < 3) {
      setError("Tuzatish sababini yozing (kamida 3 belgi)");
      return;
    }

    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/kassa/admin/corrections/expense", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "payment",
          paymentId: editingExpensePaymentId,
          amount,
          reason: reasonInput.trim(),
        }),
      });
      const data = await parseApiJson<{ error?: string; correction?: CorrectionResult }>(res);
      if (!res.ok) throw new Error(data.error || "Saqlanmadi");
      setSuccess(correctionMessage("Xarajat to'lovi tuzatildi", data.correction));
      resetEditor();
      await loadExpenses();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Saqlanmadi");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5 pb-12">
      {/* ─── 1. ZAMONAVIY HEADER VA TABLAR ──────────────────────────────── */}
      <div className="flex flex-col gap-4 rounded-3xl border border-slate-200/80 bg-white/95 p-5 shadow-xs backdrop-blur-md sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
              Summa tuzatish
            </h1>
            {branchName && (
              <span className="inline-flex items-center gap-1 rounded-full border border-violet-200 bg-violet-50 px-2.5 py-0.5 text-xs font-semibold text-violet-700">
                <Building2 className="h-3 w-3" />
                {branchName}
              </span>
            )}
            <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
              <PencilLine className="h-3 w-3 text-violet-600" />
              Audit & Boshqaruv
            </span>
          </div>

          <p className="mt-1 text-xs text-slate-500">
            Kassir xato kiritgan kirim yoki chiqim summalarini administrator tomonidan to&apos;g&apos;rilash
          </p>
        </div>

        {/* Kirim / Chiqim Segmented Switcher */}
        <div className="inline-flex rounded-2xl border border-slate-200 bg-slate-100/80 p-1 shadow-xs">
          <button
            type="button"
            onClick={() => {
              setTab("income");
              resetEditor();
            }}
            className={cn(
              "flex items-center gap-1.5 rounded-xl px-4 py-1.5 text-xs font-bold transition-all",
              tab === "income"
                ? "bg-white text-emerald-800 shadow-sm shadow-slate-200"
                : "text-slate-600 hover:text-slate-900"
            )}
          >
            <TrendingUp className="h-3.5 w-3.5 text-emerald-600" />
            Kirimlar ({incomePayments.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setTab("expense");
              resetEditor();
            }}
            className={cn(
              "flex items-center gap-1.5 rounded-xl px-4 py-1.5 text-xs font-bold transition-all",
              tab === "expense"
                ? "bg-white text-amber-900 shadow-sm shadow-slate-200"
                : "text-slate-600 hover:text-slate-900"
            )}
          >
            <TrendingDown className="h-3.5 w-3.5 text-amber-600" />
            Chiqimlar ({expenses.length})
          </button>
        </div>
      </div>

      {/* Xabarlar (Alerts) */}
      {error && (
        <div className="flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50/80 px-4 py-3 text-xs font-semibold text-rose-800 animate-fade-in shadow-xs">
          <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
          <span>{error}</span>
          <button type="button" onClick={() => setError("")} className="ml-auto text-rose-500 hover:text-rose-700">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {success && (
        <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50/80 px-4 py-3 text-xs font-semibold text-emerald-800 animate-fade-in shadow-xs">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>{success}</span>
          <button type="button" onClick={() => setSuccess("")} className="ml-auto text-emerald-500 hover:text-emerald-700">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      <PeriodClosePanel />

      {/* ─── 2. ASOSIY ISH MAYDONI: KALENDAR VA RO'YXAT ──────────────────── */}
      <div className="grid gap-4 lg:grid-cols-[minmax(260px,300px)_1fr]">
        {/* Chap panel: Kalendar va Qidiruv */}
        <div className="space-y-3">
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
            hint={calendarConfig.hint}
            activityHint={calendarConfig.activityHint}
            activityDotClassName={calendarConfig.activityDotClassName}
          />

          {/* Tezkor sana tugmalari */}
          <div className="flex items-center justify-between gap-1 rounded-2xl border border-slate-200/80 bg-white p-2 text-xs shadow-xs">
            <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider pl-1">Tezkor:</span>
            <div className="flex gap-1">
              <button
                type="button"
                onClick={() => setQuickRange("today")}
                className="rounded-lg px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100 transition-colors"
              >
                Bugun
              </button>
              <button
                type="button"
                onClick={() => setQuickRange("yesterday")}
                className="rounded-lg px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100 transition-colors"
              >
                Kecha
              </button>
              <button
                type="button"
                onClick={() => setQuickRange("last7")}
                className="rounded-lg px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100 transition-colors"
              >
                7 kun
              </button>
            </div>
          </div>

          {/* Kirim rejimida bemor qidirish */}
          {tab === "income" && (
            <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs space-y-1.5">
              <Label className="text-xs font-semibold text-slate-700">Bemor yoki chek qidirish</Label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                <Input
                  className="pl-8 text-xs rounded-xl h-9"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Ism familiya..."
                />
              </div>
            </div>
          )}
        </div>

        {/* O'ng panel: Tanlangan davr ma'lumotlari va Tahrirlash formasi */}
        <div className="space-y-4">
          <div className="flex items-center justify-between rounded-2xl border border-slate-200/80 bg-white px-4 py-2.5 shadow-xs">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-violet-600" />
              <span className="text-xs font-bold text-slate-800">{selectedPeriodLabel}</span>
            </div>
            <span className="text-[11px] font-semibold text-slate-500">
              {tab === "income" ? `${incomePayments.length} ta to'lov` : `${expenses.length} ta xarajat`}
            </span>
          </div>

          {/* TAB 1: KIRIM (INCOME) REJIMI */}
          {tab === "income" ? (
            <div className="grid gap-4 xl:grid-cols-[1.3fr_1fr]">
              {/* Kirim to'lovlari ro'yxati */}
              <div className="rounded-3xl border border-slate-200/80 bg-white p-4 shadow-xs space-y-3">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                  <h3 className="text-sm font-bold text-slate-900">Kirim to&apos;lovlari</h3>
                  <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                    To&apos;langan
                  </span>
                </div>

                <div className="space-y-2 max-h-[600px] overflow-y-auto pr-1">
                  {loading ? (
                    <div className="py-12 text-center text-xs text-muted-foreground flex items-center justify-center gap-2">
                      <RefreshCw className="h-4 w-4 animate-spin text-violet-600" />
                      Yuklanmoqda...
                    </div>
                  ) : incomePayments.length === 0 ? (
                    <div className="py-12 text-center text-xs text-muted-foreground">
                      Tanlangan davrda kirim to&apos;lovi mavjud emas
                    </div>
                  ) : (
                    incomePayments.map((payment) => {
                      const isEditing = editingIncomePayment?.id === payment.id;
                      const initials = payment.invoice.patient.fullName
                        .split(" ")
                        .map((w) => w[0])
                        .slice(0, 2)
                        .join("")
                        .toUpperCase();

                      return (
                        <div
                          key={payment.id}
                          className={cn(
                            "flex items-center justify-between gap-3 rounded-2xl border p-3 text-xs transition-all",
                            isEditing
                              ? "border-violet-400 bg-violet-50/50 shadow-xs ring-1 ring-violet-400"
                              : "border-slate-100 bg-slate-50/50 hover:bg-white hover:border-slate-200 hover:shadow-xs"
                          )}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-700 font-bold text-[11px]">
                              {initials || "B"}
                            </div>
                            <div className="min-w-0">
                              <p className="font-bold text-slate-900 truncate">
                                {payment.invoice.patient.fullName}
                              </p>
                              <p className="text-[10px] text-muted-foreground mt-0.5">
                                Chek #{payment.invoice.invoiceNumber} · {payment.paymentType.name} · {formatDate(payment.createdAt)}
                              </p>
                              <p className="text-[10px] text-slate-500">
                                Kassir: {payment.cashier.fullName}
                              </p>
                            </div>
                          </div>

                          <div className="flex flex-col items-end gap-1.5 shrink-0">
                            <span className="font-black text-emerald-700 tabular-nums text-sm">
                              {payment.originalAmount != null &&
                              Math.abs(payment.originalAmount - toNumber(payment.amount)) >= 0.01 ? (
                                <span className="mr-1.5 text-[11px] font-semibold text-slate-400 line-through">
                                  {formatMoney(payment.originalAmount)}
                                </span>
                              ) : null}
                              {formatMoney(payment.amount)}
                            </span>
                            <CorrectionHistory entries={payment.corrections} />
                            <Button
                              type="button"
                              size="sm"
                              variant={isEditing ? "default" : "outline"}
                              className={cn(
                                "h-7 px-2.5 text-[11px] rounded-lg",
                                isEditing ? "bg-violet-600 text-white" : "border-slate-200 text-slate-700"
                              )}
                              onClick={() => {
                                setEditingIncomePayment(payment);
                                setEditingIncomeInvoice(null);
                                setAmountInput(String(toNumber(payment.amount)));
                                setError("");
                                setSuccess("");
                              }}
                            >
                              <PencilLine className="mr-1 h-3 w-3" />
                              Tuzatish
                            </Button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* O'ng tomon: To'lovsiz cheklar va Tahrirlash formasi */}
              <div className="space-y-4">
                {/* To'lovsiz cheklar */}
                <div className="rounded-3xl border border-slate-200/80 bg-white p-4 shadow-xs space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                    <h3 className="text-sm font-bold text-slate-900">To&apos;lovsiz cheklar</h3>
                    <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-800">
                      Ochiq qarz
                    </span>
                  </div>

                  <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                    {incomeInvoices.length === 0 ? (
                      <p className="py-6 text-center text-xs text-muted-foreground">To&apos;lovsiz cheklar yo&apos;q</p>
                    ) : (
                      incomeInvoices.map((invoice) => {
                        const isEditing = editingIncomeInvoice?.id === invoice.id;
                        return (
                          <div
                            key={invoice.id}
                            className={cn(
                              "flex items-center justify-between gap-2 rounded-2xl border p-3 text-xs transition-all",
                              isEditing
                                ? "border-violet-400 bg-violet-50/50 shadow-xs"
                                : "border-slate-100 bg-slate-50/40"
                            )}
                          >
                            <div className="min-w-0">
                              <p className="font-semibold text-slate-900 truncate">{invoice.patient.fullName}</p>
                              <p className="text-[10px] text-muted-foreground">
                                Chek #{invoice.invoiceNumber} · Jami: {formatMoney(invoice.total)}
                              </p>
                              <span className="inline-block mt-1 rounded bg-rose-100/70 px-1.5 py-0.2 text-[10px] font-bold text-rose-700">
                                Qarz: {formatMoney(invoice.balanceDue)}
                              </span>
                            </div>

                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              className="h-7 px-2.5 text-[11px] rounded-lg shrink-0"
                              onClick={() => {
                                setEditingIncomeInvoice(invoice);
                                setEditingIncomePayment(null);
                                setTotalInput(String(toNumber(invoice.total)));
                                setPaidInput(String(toNumber(invoice.amountPaid)));
                                setError("");
                                setSuccess("");
                              }}
                            >
                              Tuzatish
                            </Button>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>

                {/* Tahrirlash Formasi (Kirim) */}
                {(editingIncomePayment || editingIncomeInvoice) && (
                  <div className="rounded-3xl border-2 border-violet-500 bg-white p-5 shadow-lg space-y-4 animate-scale-in">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                      <div className="flex items-center gap-2">
                        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-violet-100 text-violet-700">
                          <PencilLine className="h-4 w-4" />
                        </span>
                        <h4 className="text-sm font-bold text-slate-900">
                          {editingIncomePayment ? "To'lov summasini tuzatish" : "Chek summasini tuzatish"}
                        </h4>
                      </div>
                      <button
                        type="button"
                        onClick={resetEditor}
                        className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>

                    {editingIncomePayment ? (
                      <div className="space-y-3">
                        <div className="rounded-xl bg-slate-50 p-2.5 text-xs text-slate-700 border border-slate-100">
                          <p className="font-bold">{editingIncomePayment.invoice.patient.fullName}</p>
                          <p className="text-[11px] text-muted-foreground mt-0.5">
                            Chek #{editingIncomePayment.invoice.invoiceNumber} · {editingIncomePayment.paymentType.name}
                          </p>
                        </div>

                        <div className="space-y-1.5">
                          <Label className="text-xs font-semibold">Yangi to&apos;lov summasi (UZS) *</Label>
                          <Input
                            type="number"
                            min={0}
                            className="rounded-xl text-sm font-bold h-10"
                            value={amountInput}
                            onChange={(e) => setAmountInput(e.target.value)}
                            placeholder="Summani kiriting..."
                          />
                        </div>

                        <div className="space-y-1.5">
                          <Label className="text-xs font-semibold">Tuzatish sababi *</Label>
                          <Input
                            className="rounded-xl text-xs h-10"
                            value={reasonInput}
                            onChange={(e) => setReasonInput(e.target.value)}
                            placeholder="Masalan: kassir 500 000 o'rniga 50 000 kiritgan"
                            maxLength={500}
                          />
                          <p className="text-[10px] text-muted-foreground">
                            Asl yozuv o&apos;zgarmaydi — farq alohida tuzatish (storno) bo&apos;lib yoziladi.
                          </p>
                        </div>

                        <div className="flex items-center gap-2 pt-2">
                          <Button
                            type="button"
                            onClick={saveIncomePayment}
                            disabled={saving}
                            className="flex-1 rounded-xl bg-violet-600 hover:bg-violet-700 font-semibold"
                          >
                            {saving ? "Saqlanmoqda..." : "Saqlash"}
                          </Button>
                          <Button type="button" variant="outline" onClick={resetEditor} className="rounded-xl">
                            Bekor
                          </Button>
                        </div>
                      </div>
                    ) : editingIncomeInvoice ? (
                      <div className="space-y-3">
                        <div className="rounded-xl bg-slate-50 p-2.5 text-xs text-slate-700 border border-slate-100">
                          <p className="font-bold">{editingIncomeInvoice.patient.fullName}</p>
                          <p className="text-[11px] text-muted-foreground mt-0.5">
                            Chek #{editingIncomeInvoice.invoiceNumber}
                          </p>
                        </div>

                        <div className="space-y-1.5">
                          <Label className="text-xs font-semibold">Jami chek summasi (UZS) *</Label>
                          <Input
                            type="number"
                            min={0}
                            className="rounded-xl text-sm font-bold h-10"
                            value={totalInput}
                            onChange={(e) => setTotalInput(e.target.value)}
                          />
                        </div>

                        <div className="space-y-1.5">
                          <Label className="text-xs font-semibold">To&apos;langan summa (UZS) *</Label>
                          <Input
                            type="number"
                            min={0}
                            className="rounded-xl text-sm font-bold h-10"
                            value={paidInput}
                            onChange={(e) => setPaidInput(e.target.value)}
                          />
                        </div>

                        <div className="flex items-center gap-2 pt-2">
                          <Button
                            type="button"
                            onClick={saveIncomeInvoice}
                            disabled={saving}
                            className="flex-1 rounded-xl bg-violet-600 hover:bg-violet-700 font-semibold"
                          >
                            {saving ? "Saqlanmoqda..." : "Saqlash"}
                          </Button>
                          <Button type="button" variant="outline" onClick={resetEditor} className="rounded-xl">
                            Bekor
                          </Button>
                        </div>
                      </div>
                    ) : null}
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* TAB 2: CHIQIM (EXPENSE) REJIMI */
            <div className="grid gap-4 xl:grid-cols-[1.3fr_1fr]">
              {/* Xarajatlar ro'yxati */}
              <div className="rounded-3xl border border-slate-200/80 bg-white p-4 shadow-xs space-y-3">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                  <h3 className="text-sm font-bold text-slate-900">Chiqim xarajatlari</h3>
                  <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                    Operatsion
                  </span>
                </div>

                <div className="space-y-2.5 max-h-[600px] overflow-y-auto pr-1">
                  {loading ? (
                    <div className="py-12 text-center text-xs text-muted-foreground flex items-center justify-center gap-2">
                      <RefreshCw className="h-4 w-4 animate-spin text-violet-600" />
                      Yuklanmoqda...
                    </div>
                  ) : expenses.length === 0 ? (
                    <div className="py-12 text-center text-xs text-muted-foreground">
                      Tanlangan davrda xarajat mavjud emas
                    </div>
                  ) : (
                    expenses.map((expense) => {
                      const isEditing = editingExpense?.id === expense.id && !editingExpensePaymentId;

                      return (
                        <div
                          key={expense.id}
                          className={cn(
                            "rounded-2xl border p-3.5 text-xs transition-all space-y-2",
                            isEditing
                              ? "border-violet-400 bg-violet-50/50 shadow-xs ring-1 ring-violet-400"
                              : "border-slate-100 bg-slate-50/50 hover:bg-white hover:border-slate-200 hover:shadow-xs"
                          )}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <p className="font-bold text-slate-900 text-sm">{getExpenseCategoryLabel(expense)}</p>
                              <p className="text-[10px] text-muted-foreground mt-0.5">
                                {new Date(expense.date).toLocaleDateString("uz-UZ")} · {expense.createdBy.fullName}
                              </p>
                              <p className="text-[11px] font-semibold text-slate-700 mt-1">
                                Jami: {formatMoney(expense.amount)} · <span className="text-emerald-700">To&apos;langan: {formatMoney(expense.amountPaid)}</span>
                              </p>
                              {expense.description && (
                                <p className="text-[10px] text-slate-500 italic mt-0.5">{expense.description}</p>
                              )}
                            </div>

                            <div className="flex flex-col items-end gap-1.5 shrink-0">
                              <span className="font-black text-amber-800 tabular-nums text-sm">
                                {formatMoney(expense.amount)}
                              </span>
                              <Button
                                type="button"
                                size="sm"
                                variant={isEditing ? "default" : "outline"}
                                className={cn(
                                  "h-7 px-2.5 text-[11px] rounded-lg",
                                  isEditing ? "bg-violet-600 text-white" : "border-slate-200 text-slate-700"
                                )}
                                onClick={() => openExpenseEditor(expense)}
                              >
                                <PencilLine className="mr-1 h-3 w-3" />
                                Tahrirlash
                              </Button>
                            </div>
                          </div>

                          {/* Xarajat to'lovlari (payments) */}
                          {expense.payments && expense.payments.length > 0 && (
                            <div className="border-t border-slate-200/60 pt-2 space-y-1">
                              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                                To&apos;lovlar ({expense.payments.length}):
                              </p>
                              {expense.payments.map((payment) => {
                                const isPaymentEditing = editingExpensePaymentId === payment.id;
                                return (
                                  <div
                                    key={payment.id}
                                    className="flex items-center justify-between rounded-xl bg-white p-2 border border-slate-100"
                                  >
                                    <span className="text-[10px] text-slate-600">
                                      {payment.paymentType.name} · {payment.createdBy.fullName}
                                      {payment.corrections && payment.corrections.length > 0 ? (
                                        <span className="ml-1 text-amber-700">
                                          · {payment.corrections.length} ta tuzatish
                                        </span>
                                      ) : null}
                                    </span>
                                    <div className="flex items-center gap-2">
                                      <span className="font-bold text-slate-800 tabular-nums">
                                        {payment.originalAmount != null &&
                                        Math.abs(payment.originalAmount - toNumber(payment.amount)) >= 0.01 ? (
                                          <span className="mr-1 text-[10px] font-semibold text-slate-400 line-through">
                                            {formatMoney(payment.originalAmount)}
                                          </span>
                                        ) : null}
                                        {formatMoney(payment.amount)}
                                      </span>
                                      <Button
                                        type="button"
                                        size="sm"
                                        variant="ghost"
                                        className="h-6 px-2 text-[10px] text-violet-700 hover:bg-violet-50"
                                        onClick={() => {
                                          setEditingExpense(expense);
                                          setEditingExpensePaymentId(payment.id);
                                          setEditingIncomePayment(null);
                                          setEditingIncomeInvoice(null);
                                          setAmountInput(String(toNumber(payment.amount)));
                                          setError("");
                                          setSuccess("");
                                        }}
                                      >
                                        Tuzatish
                                      </Button>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Tahrirlash Formasi (Chiqim) */}
              <div>
                {editingExpense ? (
                  <div className="rounded-3xl border-2 border-violet-500 bg-white p-5 shadow-lg space-y-4 animate-scale-in">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                      <div className="flex items-center gap-2">
                        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-violet-100 text-violet-700">
                          <PencilLine className="h-4 w-4" />
                        </span>
                        <h4 className="text-sm font-bold text-slate-900">
                          {editingExpensePaymentId
                            ? "Xarajat to'lovini tuzatish"
                            : "Xarajatni to'liq tuzatish"}
                        </h4>
                      </div>
                      <button
                        type="button"
                        onClick={resetEditor}
                        className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>

                    {editingExpensePaymentId ? (
                      <div className="space-y-3">
                        <p className="text-xs text-muted-foreground">
                          {getExpenseCategoryLabel(editingExpense)}
                        </p>
                        <div className="space-y-1.5">
                          <Label className="text-xs font-semibold">To&apos;lov summasi (UZS) *</Label>
                          <Input
                            type="number"
                            min={0}
                            className="rounded-xl text-sm font-bold h-10"
                            value={amountInput}
                            onChange={(e) => setAmountInput(e.target.value)}
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs font-semibold">Tuzatish sababi *</Label>
                          <Input
                            className="rounded-xl text-xs h-10"
                            value={reasonInput}
                            onChange={(e) => setReasonInput(e.target.value)}
                            placeholder="Masalan: kassir 500 000 o'rniga 50 000 kiritgan"
                            maxLength={500}
                          />
                          <p className="text-[10px] text-muted-foreground">
                            Asl yozuv o&apos;zgarmaydi — farq alohida tuzatish (storno) bo&apos;lib yoziladi.
                          </p>
                        </div>

                        <div className="flex items-center gap-2 pt-2">
                          <Button
                            type="button"
                            onClick={saveExpensePayment}
                            disabled={saving}
                            className="flex-1 rounded-xl bg-violet-600 hover:bg-violet-700 font-semibold"
                          >
                            {saving ? "Saqlanmoqda..." : "Saqlash"}
                          </Button>
                          <Button type="button" variant="outline" onClick={resetEditor} className="rounded-xl">
                            Bekor
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <div className="space-y-1.5">
                          <Label className="text-xs font-semibold">Kategoriya *</Label>
                          <Select
                            value={editCategory}
                            onValueChange={(value) => {
                              setEditCategory(value);
                              if (value !== OTHER_EXPENSE_CATEGORY) {
                                setEditCategoryDetail("");
                              }
                            }}
                          >
                            <SelectTrigger className="rounded-xl text-xs h-10">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {categoryOptions.map((c) => (
                                <SelectItem key={c} value={c} className="text-xs">
                                  {c}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>

                        {isOtherCategory && (
                          <div className="space-y-1.5">
                            <Label className="text-xs font-semibold">Boshqa xarajat turi *</Label>
                            <Input
                              className="rounded-xl text-xs h-10"
                              value={editCategoryDetail}
                              onChange={(e) => setEditCategoryDetail(e.target.value)}
                              placeholder="Ofis jihozlari, reklama..."
                            />
                          </div>
                        )}

                        <div className="grid gap-2 sm:grid-cols-2">
                          <div className="space-y-1.5">
                            <Label className="text-xs font-semibold">Jami summa *</Label>
                            <Input
                              type="number"
                              min={0}
                              className="rounded-xl text-xs font-bold h-10"
                              value={totalInput}
                              onChange={(e) => setTotalInput(e.target.value)}
                            />
                          </div>
                          <div className="space-y-1.5">
                            <Label className="text-xs font-semibold">To&apos;langan *</Label>
                            <Input
                              type="number"
                              min={0}
                              className="rounded-xl text-xs font-bold h-10"
                              value={paidInput}
                              onChange={(e) => setPaidInput(e.target.value)}
                              disabled={editMultiplePayments}
                            />
                          </div>
                        </div>

                        {(editWillHaveDebt || editPayeeName) && (
                          <div className="space-y-1.5">
                            <Label className="text-xs font-semibold">
                              Kimga qarz? {editWillHaveDebt ? "*" : ""}
                            </Label>
                            <Input
                              className="rounded-xl text-xs h-10"
                              value={editPayeeName}
                              onChange={(e) => setEditPayeeName(e.target.value)}
                              placeholder="Yetkazib beruvchi..."
                              required={editWillHaveDebt}
                            />
                          </div>
                        )}

                        {editWillHaveDebt && (
                          <div className="rounded-xl border border-amber-200 bg-amber-50 p-2.5 text-xs text-amber-900">
                            Qolgan qarz: <strong>{formatMoney(editTotal - editPaid)}</strong>
                          </div>
                        )}

                        <div className="space-y-1.5">
                          <Label className="text-xs font-semibold">Xarajat sanasi *</Label>
                          <Input
                            type="date"
                            className="rounded-xl text-xs h-10"
                            value={editDate}
                            onChange={(e) => setEditDate(e.target.value)}
                          />
                        </div>

                        <div className="space-y-1.5">
                          <Label className="text-xs font-semibold">Izoh</Label>
                          <Input
                            className="rounded-xl text-xs h-10"
                            value={editDescription}
                            onChange={(e) => setEditDescription(e.target.value)}
                            placeholder="Qo'shimcha izoh..."
                          />
                        </div>

                        <div className="space-y-1.5">
                          <Label className="text-xs font-semibold">Tuzatish sababi *</Label>
                          <Input
                            className="rounded-xl text-xs h-10"
                            value={reasonInput}
                            onChange={(e) => setReasonInput(e.target.value)}
                            placeholder="Masalan: kassir 500 000 o'rniga 50 000 kiritgan"
                            maxLength={500}
                          />
                          <p className="text-[10px] text-muted-foreground">
                            Asl yozuv o&apos;zgarmaydi — farq alohida tuzatish (storno) bo&apos;lib yoziladi.
                          </p>
                        </div>

                        <div className="flex items-center gap-2 pt-2">
                          <Button
                            type="button"
                            onClick={saveExpense}
                            disabled={saving}
                            className="flex-1 rounded-xl bg-violet-600 hover:bg-violet-700 font-semibold"
                          >
                            {saving ? "Saqlanmoqda..." : "Saqlash"}
                          </Button>
                          <Button type="button" variant="outline" onClick={resetEditor} className="rounded-xl">
                            Bekor
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="rounded-3xl border border-dashed border-slate-200 bg-slate-50/50 p-8 text-center text-xs text-muted-foreground">
                    <PencilLine className="mx-auto h-7 w-7 text-slate-300 mb-2" />
                    Ro&apos;yxatdan birorta xarajat yoki kirimni tanlang va summasini to&apos;g&apos;rilang
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
