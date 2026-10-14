"use client";

import { useMemo, useState } from "react";
import {
  CreditCard,
  HandCoins,
  LayoutGrid,
  Stethoscope,
  TrendingDown,
  TrendingUp,
  Receipt,
  User,
  Search,
  ArrowUpRight,
  ArrowDownRight,
  Wallet,
} from "lucide-react";
import { formatDate, cn, formatMoney } from "@/lib/kassa/utils";

export type ReportCategoryId =
  | "overview"
  | "income"
  | "expense"
  | "debt"
  | "payments"
  | "services";

type CategoryDef = {
  id: ReportCategoryId;
  label: string;
  description: string;
  icon: typeof TrendingUp;
  badgeColor: string;
};

export const REPORT_CATEGORIES: CategoryDef[] = [
  {
    id: "overview",
    label: "Umumiy ko'rinish",
    description: "Kirim, chiqim va sof foyda",
    icon: LayoutGrid,
    badgeColor: "bg-violet-100 text-violet-700 border-violet-200",
  },
  {
    id: "income",
    label: "Kirim (tushum)",
    description: "To'lovlar va cheklar",
    icon: TrendingUp,
    badgeColor: "bg-emerald-100 text-emerald-800 border-emerald-200",
  },
  {
    id: "expense",
    label: "Chiqim (xarajat)",
    description: "Xarajat toifalari",
    icon: TrendingDown,
    badgeColor: "bg-amber-100 text-amber-800 border-amber-200",
  },
  {
    id: "debt",
    label: "Qarzdorlik",
    description: "Bemorlar qarzlari",
    icon: HandCoins,
    badgeColor: "bg-rose-100 text-rose-800 border-rose-200",
  },
  {
    id: "payments",
    label: "To'lov turlari",
    description: "Naqd, karta va onlayn",
    icon: CreditCard,
    badgeColor: "bg-blue-100 text-blue-800 border-blue-200",
  },
  {
    id: "services",
    label: "Xizmatlar",
    description: "Top va qaytarilganlar",
    icon: Stethoscope,
    badgeColor: "bg-indigo-100 text-indigo-800 border-indigo-200",
  },
];

type ReportCategoryPickerProps = {
  active: ReportCategoryId;
  onChange: (id: ReportCategoryId) => void;
  summaries: Record<ReportCategoryId, string>;
};

export function ReportCategoryPicker({
  active,
  onChange,
  summaries,
}: ReportCategoryPickerProps) {
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-slate-100/70 p-1.5 shadow-xs backdrop-blur-xs">
      <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:grid-cols-6">
        {REPORT_CATEGORIES.map((cat) => {
          const Icon = cat.icon;
          const isActive = active === cat.id;

          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => onChange(cat.id)}
              className={cn(
                "group relative flex flex-col items-start rounded-xl p-3 text-left transition-all duration-200",
                isActive
                  ? "bg-white text-slate-900 shadow-md shadow-slate-200/60 ring-1 ring-slate-900/5 font-semibold"
                  : "text-slate-600 hover:bg-white/60 hover:text-slate-900"
              )}
            >
              <div className="flex w-full items-center justify-between gap-1 mb-2">
                <span
                  className={cn(
                    "flex h-8 w-8 items-center justify-center rounded-lg transition-transform duration-200 group-hover:scale-105",
                    isActive
                      ? "bg-violet-600 text-white shadow-xs"
                      : "bg-slate-200/70 text-slate-600 group-hover:bg-slate-200"
                  )}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <span
                  className={cn(
                    "rounded-md border px-1.5 py-0.5 text-[10px] font-bold tabular-nums",
                    cat.badgeColor
                  )}
                >
                  {summaries[cat.id]}
                </span>
              </div>

              <span className="text-xs font-semibold leading-tight line-clamp-1">
                {cat.label}
              </span>
              <span className="mt-0.5 text-[10px] text-slate-500 font-normal line-clamp-1">
                {cat.description}
              </span>

              {isActive && (
                <span className="absolute bottom-0 left-3 right-3 h-0.5 bg-violet-600 rounded-full" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function PaymentMethodCards({
  revenueByPlatform,
  expenseByPlatform,
  platformLabels,
  incomePayments = [],
}: {
  revenueByPlatform: Record<string, { total: number; count: number }>;
  expenseByPlatform: Record<string, { total: number; count: number }>;
  platformLabels: Record<string, string>;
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
}) {
  const [search, setSearch] = useState("");

  const platforms = useMemo(() => {
    return Array.from(
      new Set([...Object.keys(revenueByPlatform), ...Object.keys(expenseByPlatform)])
    ).filter((p) => {
      const inc = revenueByPlatform[p];
      const exp = expenseByPlatform[p];
      return (inc?.count ?? 0) > 0 || (exp?.count ?? 0) > 0;
    });
  }, [revenueByPlatform, expenseByPlatform]);

  if (platforms.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/50 p-12 text-center">
        <CreditCard className="mx-auto h-8 w-8 text-slate-400 mb-2" />
        <p className="text-sm font-medium text-slate-700">To&apos;lov ma&apos;lumotlari topilmadi</p>
        <p className="text-xs text-muted-foreground mt-1">Tanlangan davrda tranzaksiyalar mavjud emas</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {platforms.map((platform) => {
          const income = revenueByPlatform[platform];
          const expense = expenseByPlatform[platform];
          const label = platformLabels[platform] || platform;
          const incTotal = income?.total ?? 0;
          const expTotal = expense?.total ?? 0;
          const net = incTotal - expTotal;
          const platformPayers = incomePayments.filter((p) => p.platform === platform);

          return (
            <div
              key={platform}
              className="group flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition-all duration-200 hover:shadow-md hover:border-slate-300"
            >
              <div>
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600 ring-1 ring-blue-500/10">
                      <CreditCard className="h-5 w-5" />
                    </span>
                    <div>
                      <p className="font-semibold text-slate-900 text-sm leading-tight">{label}</p>
                      <p className="text-[11px] text-muted-foreground mt-0.5">
                        {(income?.count ?? 0) + (expense?.count ?? 0)} ta amaliyot
                      </p>
                    </div>
                  </div>

                  <span
                    className={cn(
                      "inline-flex items-center gap-0.5 rounded-full px-2.5 py-1 text-xs font-bold tabular-nums",
                      net >= 0
                        ? "bg-emerald-50 text-emerald-700 border border-emerald-200/70"
                        : "bg-rose-50 text-rose-700 border border-rose-200/70"
                    )}
                  >
                    {net >= 0 ? "+" : ""}
                    {formatMoney(net)}
                  </span>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-xl bg-emerald-50/50 p-2.5 border border-emerald-100/60">
                    <div className="flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                      <ArrowUpRight className="h-3 w-3" /> Kirim
                    </div>
                    <p className="mt-1 font-bold text-slate-900 tabular-nums text-sm">
                      {formatMoney(incTotal)}
                    </p>
                    <p className="text-[10px] text-emerald-600/80 font-medium">{income?.count ?? 0} ta chek</p>
                  </div>

                  <div className="rounded-xl bg-amber-50/50 p-2.5 border border-amber-100/60">
                    <div className="flex items-center gap-1 text-[11px] font-medium text-amber-700">
                      <ArrowDownRight className="h-3 w-3" /> Chiqim
                    </div>
                    <p className="mt-1 font-bold text-slate-900 tabular-nums text-sm">
                      {formatMoney(expTotal)}
                    </p>
                    <p className="text-[10px] text-amber-600/80 font-medium">{expense?.count ?? 0} ta to&apos;lov</p>
                  </div>
                </div>
              </div>

              {platformPayers.length > 0 && (
                <div className="mt-3.5 pt-3 border-t border-slate-100">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
                    So&apos;nggi to&apos;lovlar ({platformPayers.length})
                  </p>
                  <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                    {platformPayers.slice(0, 4).map((p) => (
                      <div
                        key={p.id}
                        className="flex items-center justify-between text-xs p-1.5 rounded-lg bg-slate-50/80 hover:bg-slate-100/70 transition-colors"
                      >
                        <div className="min-w-0 pr-2">
                          <p className="font-medium text-slate-800 truncate">{p.patientName}</p>
                          <p className="text-[10px] text-muted-foreground truncate">
                            #{p.invoiceNumber} · {p.servicesSummary || "Xizmat"}
                          </p>
                        </div>
                        <span className="shrink-0 font-bold text-emerald-700 tabular-nums">
                          {formatMoney(p.amount)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

type IncomePaymentItem = {
  id: string;
  patientName: string;
  amount: number;
  paymentMethod: string;
  platform: string;
  paidAt: string;
  invoiceNumber: number;
  servicesSummary: string;
};

export function IncomePaymentsTable({
  payments,
  title = "Barcha to'lovlar jurnali",
}: {
  payments: IncomePaymentItem[];
  title?: string;
}) {
  const [filterText, setFilterText] = useState("");

  const filtered = useMemo(() => {
    if (!filterText.trim()) return payments;
    const q = filterText.toLowerCase();
    return payments.filter(
      (p) =>
        p.patientName.toLowerCase().includes(q) ||
        p.paymentMethod.toLowerCase().includes(q) ||
        String(p.invoiceNumber).includes(q) ||
        p.servicesSummary?.toLowerCase().includes(q)
    );
  }, [payments, filterText]);

  if (payments.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-8 text-center text-sm text-muted-foreground">
        <Receipt className="mx-auto h-8 w-8 text-slate-400 mb-2" />
        Tanlangan davrda kirim to&apos;lovlari yo&apos;q
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white shadow-xs overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 border-b border-slate-100 bg-slate-50/50">
        <div>
          <h3 className="text-sm font-bold text-slate-900">{title}</h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Jami: <span className="font-semibold text-slate-800">{payments.length}</span> ta qabul qilingan to&apos;lov
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <input
            type="text"
            placeholder="Bemor yoki chek № qidirish..."
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500"
          />
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-xs">
          <thead>
            <tr className="border-b border-slate-100 bg-slate-50/30 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <th className="py-3 px-4">Bemor</th>
              <th className="py-3 px-4">Xizmatlar</th>
              <th className="py-3 px-4">To&apos;lov turi</th>
              <th className="py-3 px-4">Sana va vaqt</th>
              <th className="py-3 px-4 text-right">Summa</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-8 text-center text-muted-foreground">
                  Qidiruv bo&apos;yicha to&apos;lov topilmadi
                </td>
              </tr>
            ) : (
              filtered.map((p) => {
                const initials = p.patientName
                  .split(" ")
                  .map((w) => w[0])
                  .filter(Boolean)
                  .slice(0, 2)
                  .join("")
                  .toUpperCase();

                return (
                  <tr key={p.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-violet-100 text-violet-700 font-bold text-[11px]">
                          {initials || "B"}
                        </div>
                        <div>
                          <p className="font-semibold text-slate-900">{p.patientName}</p>
                          <span className="inline-flex items-center gap-1 text-[10px] text-muted-foreground font-mono">
                            <Receipt className="h-2.5 w-2.5" /> Chek #{p.invoiceNumber}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-slate-600 max-w-xs truncate" title={p.servicesSummary}>
                      {p.servicesSummary || "—"}
                    </td>
                    <td className="py-3 px-4">
                      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-700 border border-slate-200">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                        {p.paymentMethod}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-500 whitespace-nowrap">
                      {formatDate(p.paidAt)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <span className="font-bold text-emerald-700 text-sm tabular-nums">
                        {formatMoney(p.amount)}
                      </span>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
