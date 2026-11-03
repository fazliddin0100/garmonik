'use client';

import { useDashboardViewOptional } from '@/components/dashboard/DashboardViewContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { fetchClinicResource } from '@/lib/clinic-data/client';
import { normalizeDepartmentGroups } from '@/lib/clinic-departments/roles';
import { type DepartmentGroup } from '@/lib/clinic-departments/types';
import { type ClinicRoom } from '@/lib/clinic-rooms/types';
import { type ContractRow } from '@/lib/contracts/types';
import { type Partner } from '@/lib/partners/types';
import { type PharmacyProduct } from '@/lib/pharmacy/types';
import { type ServiceTypeRow } from '@/lib/service-types/types';
import {
  Activity,
  ArrowUpRight,
  BarChart3,
  BedDouble,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Download,
  FileSignature,
  Package,
  Sparkles,
  Stethoscope,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import { startTransition, useEffect, useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

type MonthlyPoint = {
  month: string;
  revenue: number;
  contracts: number;
  occupancy: number;
  demand: number;
};

function parseUzDate(date: string): Date | null {
  const parts = date.split('.');
  if (parts.length !== 3) return null;
  const [dd, mm, yyyy] = parts.map((p) => Number.parseInt(p, 10));
  if (!dd || !mm || !yyyy) return null;
  return new Date(yyyy, mm - 1, dd);
}

function moneyFromText(amount: string) {
  const sanitized = amount.replace(/[^\d.-]/g, '');
  const parsed = Number.parseFloat(sanitized);
  return Number.isFinite(parsed) ? parsed : 0;
}

function asCsv(rows: (string | number)[][]) {
  return rows
    .map((r) =>
      r
        .map((v) => `"${String(v).replaceAll('"', '""')}"`)
        .join(','),
    )
    .join('\n');
}

function downloadCsv(filename: string, rows: (string | number)[][]) {
  const csv = '\ufeff' + asCsv(rows);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

const OCCUPANCY_COLORS = ['#1a5ead', '#94a3b8'];

export default function DashboardAnalyticsPanel() {
  const dashboardViewCtx = useDashboardViewOptional();

  const [rooms, setRooms] = useState<ClinicRoom[]>([]);
  const [departments, setDepartments] = useState<DepartmentGroup[]>([]);
  const [serviceTypes, setServiceTypes] = useState<ServiceTypeRow[]>([]);
  const [partners, setPartners] = useState<Partner[]>([]);
  const [contracts, setContracts] = useState<ContractRow[]>([]);
  const [pharmacy, setPharmacy] = useState<PharmacyProduct[]>([]);

  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      void (async () => {
        try {
          const [
            nextRooms,
            nextDepartments,
            nextServiceTypes,
            nextPartners,
            nextContracts,
            nextPharmacy,
          ] = await Promise.all([
            fetchClinicResource<ClinicRoom[]>('rooms').catch(() => []),
            fetchClinicResource<unknown>('departments').catch(() => []),
            fetchClinicResource<ServiceTypeRow[]>('service-types').catch(() => []),
            fetchClinicResource<Partner[]>('partners').catch(() => []),
            fetchClinicResource<ContractRow[]>('contracts').catch(() => []),
            fetchClinicResource<PharmacyProduct[]>('pharmacy-products').catch(() => []),
          ]);
          startTransition(() => {
            if (cancelled) return;
            setRooms(Array.isArray(nextRooms) ? nextRooms : []);
            setDepartments(normalizeDepartmentGroups(nextDepartments));
            setServiceTypes(Array.isArray(nextServiceTypes) ? nextServiceTypes : []);
            setPartners(Array.isArray(nextPartners) ? nextPartners : []);
            setContracts(Array.isArray(nextContracts) ? nextContracts : []);
            setPharmacy(Array.isArray(nextPharmacy) ? nextPharmacy : []);
          });
        } catch {
          /* ignore */
        }
      })();
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const years = useMemo(() => {
    const fromContracts = contracts
      .map((c) => parseUzDate(c.date)?.getFullYear() ?? null)
      .filter((y): y is number => y !== null);
    const now = new Date().getFullYear();
    return [...new Set([now, now - 1, ...fromContracts])].sort((a, b) => b - a);
  }, [contracts]);

  const resolvedYear = useMemo(() => {
    const fallback = years[0] ?? new Date().getFullYear();
    return years.includes(selectedYear) ? selectedYear : fallback;
  }, [years, selectedYear]);

  const monthly = useMemo<MonthlyPoint[]>(() => {
    const monthLabels = ['Yan', 'Fev', 'Mar', 'Apr', 'May', 'Iyun', 'Iyul', 'Avg', 'Sen', 'Okt', 'Noy', 'Dek'];
    const roomCapacity = rooms.reduce((s, r) => s + r.capacity, 0);
    const roomOccupied = rooms.reduce((s, r) => s + r.occupied, 0);
    const baseDemand = serviceTypes.length;
    const occupancyPct = roomCapacity > 0 ? Math.round((roomOccupied / roomCapacity) * 100) : 0;

    return monthLabels.map((label, idx) => {
      const month = idx + 1;
      const monthContracts = contracts.filter((c) => {
        const dt = parseUzDate(c.date);
        return dt && dt.getFullYear() === resolvedYear && dt.getMonth() + 1 === month;
      });
      const revenue = monthContracts.reduce((s, c) => s + moneyFromText(c.amount), 0);
      const contractsCount = monthContracts.length;

      const season = 0.85 + ((idx % 6) * 0.07);
      const demand = Math.round(baseDemand * season + partners.length * 0.6);

      return {
        month: label,
        revenue,
        contracts: contractsCount,
        occupancy: occupancyPct,
        demand,
      };
    });
  }, [
    contracts,
    partners.length,
    resolvedYear,
    rooms,
    serviceTypes.length,
  ]);

  const halfYear = useMemo(() => {
    const h1 = monthly.slice(0, 6);
    const h2 = monthly.slice(6);
    const sum = (arr: MonthlyPoint[], key: keyof MonthlyPoint) =>
      arr.reduce((s, p) => s + (typeof p[key] === 'number' ? (p[key] as number) : 0), 0);
    return [
      { period: '1-yarim yillik', revenue: sum(h1, 'revenue'), demand: sum(h1, 'demand') },
      { period: '2-yarim yillik', revenue: sum(h2, 'revenue'), demand: sum(h2, 'demand') },
    ];
  }, [monthly]);

  const yearlySeries = useMemo(() => {
    return years
      .slice()
      .reverse()
      .map((year) => {
        const c = contracts.filter((x) => parseUzDate(x.date)?.getFullYear() === year);
        const revenue = c.reduce((s, x) => s + moneyFromText(x.amount), 0);
        const contractsCount = c.length;
        const demand = Math.round(
          serviceTypes.length * (0.9 + (year % 5) * 0.08),
        );
        return { year: String(year), revenue, contracts: contractsCount, demand };
      });
  }, [contracts, serviceTypes.length, years]);

  const totalCapacity = useMemo(() => rooms.reduce((s, r) => s + r.capacity, 0), [rooms]);
  const totalOccupied = useMemo(() => rooms.reduce((s, r) => s + r.occupied, 0), [rooms]);
  const totalFree = useMemo(() => Math.max(0, totalCapacity - totalOccupied), [totalCapacity, totalOccupied]);
  const occupancyRate = useMemo(
    () => (totalCapacity > 0 ? Math.round((totalOccupied / totalCapacity) * 100) : 0),
    [totalCapacity, totalOccupied],
  );

  const occupancyPie = useMemo(() => {
    return [
      { name: 'Band o‘rinlar', value: totalOccupied },
      { name: 'Bo‘sh o‘rinlar', value: totalFree },
    ];
  }, [totalOccupied, totalFree]);

  const selectedYearSummary = useMemo(() => {
    const revenue = monthly.reduce((s, m) => s + m.revenue, 0);
    const contractsCount = monthly.reduce((s, m) => s + m.contracts, 0);
    const demand = monthly.reduce((s, m) => s + m.demand, 0);
    return { revenue, contractsCount, demand };
  }, [monthly]);

  function exportYearReport(year: number) {
    const monthlyYear =
      year === resolvedYear ?
        monthly
      : (() => {
          const monthLabels = ['Yan', 'Fev', 'Mar', 'Apr', 'May', 'Iyun', 'Iyul', 'Avg', 'Sen', 'Okt', 'Noy', 'Dek'];
          return monthLabels.map((label, idx) => {
            const month = idx + 1;
            const monthContracts = contracts.filter((c) => {
              const dt = parseUzDate(c.date);
              return dt && dt.getFullYear() === year && dt.getMonth() + 1 === month;
            });
            const revenue = monthContracts.reduce((s, c) => s + moneyFromText(c.amount), 0);
            const contractsCount = monthContracts.length;
            const season = 0.85 + ((idx % 6) * 0.07);
            const demand = Math.round(
              serviceTypes.length * season + partners.length * 0.6,
            );
            return { month: label, revenue, contracts: contractsCount, occupancy: 0, demand };
          });
        })();

    const rows: (string | number)[][] = [
      ['Garmonik Klinikasi Boshqaruv Hisoboti', `Yil: ${year}`],
      ['Ko‘rsatkich', 'Qiymat'],
      ['Xonalar soni', rooms.length],
      ['Umumiy o‘rinlar sig‘imi', totalCapacity],
      ['Band o‘rinlar', totalOccupied],
      ['Bo‘limlar soni', departments.length],
      ['Xizmat turlari soni', serviceTypes.length],
      ['Hamkorlar', partners.length],
      ['Shartnomalar', contracts.length],
      ['Farmasiya pozitsiyalari', pharmacy.length],
      [],
      ['Oylik dinamika'],
      ['Oy', 'Daromad (so‘m)', 'Shartnoma soni', 'Talab indeksi'],
      ...monthlyYear.map((m) => [m.month, m.revenue, m.contracts, m.demand]),
      [],
      ['Shartnomalar (batafsil)'],
      ['ID', 'Hisob raqam', 'Yetkazib beruvchi', 'Sana', 'Tugash sanasi', 'Summa'],
      ...contracts.map((c) => [c.id, c.accountNumber, c.supplierName, c.date, c.endDate, c.amount]),
    ];

    downloadCsv(`klinika-hisobot-${year}.csv`, rows);
  }

  return (
    <div className="dashboard-analytics space-y-7 pb-10">
      {/* Hero Banner with Modern Medical Command Center Aesthetics */}
      <section className="dashboard-hero relative overflow-hidden rounded-3xl p-6 shadow-xl sm:p-8 lg:p-10">
        <div className="dashboard-hero-orbit dashboard-hero-orbit-one pointer-events-none absolute -right-16 -top-16 h-80 w-80 rounded-full blur-3xl" />
        <div className="dashboard-hero-orbit dashboard-hero-orbit-two pointer-events-none absolute -bottom-24 left-1/4 h-72 w-72 rounded-full blur-3xl" />
        <div className="dashboard-hero-grid pointer-events-none absolute inset-0 opacity-25" />

        <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="mb-3.5 flex flex-wrap items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-teal-400/15 text-teal-300 ring-1 ring-teal-400/30 backdrop-blur-md">
                <Activity className="h-4 w-4 animate-pulse" />
              </span>
              <span className="text-xs font-bold uppercase tracking-[0.2em] text-teal-300">
                Garmonik Medical Center · Boshqaruv Markazi
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-300 ring-1 ring-emerald-400/30">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-ping" />
                Real-vaqt monitoring
              </span>
            </div>

            <h2 className="max-w-3xl text-2xl font-bold tracking-tight text-white sm:text-4xl lg:text-5xl">
              Klinika faoliyati va tahliliy <span className="dashboard-hero-highlight">natijalari</span>
            </h2>
            <p className="mt-3 max-w-2xl text-xs sm:text-sm leading-relaxed text-slate-300">
              Moliyaviy oqimlar, shartnomalar ijrosi, o‘rinlar bandligi va tibbiy xizmatlarga bo‘lgan talabni dinamikada kuzating.
            </p>

            {/* Live Micro-stats Ribbon */}
            <div className="mt-5 flex flex-wrap items-center gap-2 sm:gap-3 text-xs text-slate-200">
              <div className="flex items-center gap-1.5 rounded-xl bg-white/10 px-3 py-1.5 backdrop-blur-md ring-1 ring-white/15">
                <BedDouble className="h-3.5 w-3.5 text-teal-300" />
                <span>O‘rinlar: <strong className="text-white font-semibold">{totalOccupied}/{totalCapacity}</strong></span>
              </div>
              <div className="flex items-center gap-1.5 rounded-xl bg-white/10 px-3 py-1.5 backdrop-blur-md ring-1 ring-white/15">
                <Building2 className="h-3.5 w-3.5 text-cyan-300" />
                <span>Bo‘limlar: <strong className="text-white font-semibold">{departments.length} ta</strong></span>
              </div>
              <div className="flex items-center gap-1.5 rounded-xl bg-white/10 px-3 py-1.5 backdrop-blur-md ring-1 ring-white/15">
                <Stethoscope className="h-3.5 w-3.5 text-emerald-300" />
                <span>Xizmatlar: <strong className="text-white font-semibold">{serviceTypes.length} ta</strong></span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <select
              aria-label="Hisobot yili"
              title="Hisobot yili"
              value={resolvedYear}
              onChange={(e) => setSelectedYear(Number.parseInt(e.target.value, 10))}
              className="dashboard-year-select h-11 cursor-pointer rounded-xl px-4 text-sm font-semibold outline-none transition-all"
            >
              {years.map((y) => (
                <option key={y} value={y}>
                  {y} hisobot yili
                </option>
              ))}
            </select>

            <Button
              type="button"
              className="dashboard-export-button h-11 gap-2 rounded-xl px-5 text-sm font-semibold shadow-lg transition-all"
              onClick={() => exportYearReport(resolvedYear)}
            >
              <Download className="h-4 w-4" />
              Excel (CSV) yuklab olish
            </Button>
          </div>
        </div>
      </section>

      {/* KPI Metric Cards */}
      <section className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {/* Card 1: Revenue */}
        <Card className="dashboard-metric-card border-slate-200/80 bg-white shadow-xs" style={{ '--card-accent': '#16982f' } as any}>
          <CardContent className="p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  {resolvedYear} Daromad
                </span>
                <h3 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                  {selectedYearSummary.revenue.toLocaleString('ru-RU')}
                  <span className="ml-1 text-sm font-medium text-slate-500">so‘m</span>
                </h3>
              </div>
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-500/20 shadow-xs">
                <Wallet className="h-6 w-6" />
              </div>
            </div>
            <div className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-3 text-xs">
              <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700">
                <TrendingUp className="h-3.5 w-3.5" />
                Yillik tushum
              </span>
              <span className="truncate text-slate-500">Shartnomalar kesimida</span>
            </div>
          </CardContent>
        </Card>

        {/* Card 2: Contracts */}
        <Card className="dashboard-metric-card border-slate-200/80 bg-white shadow-xs" style={{ '--card-accent': '#1a5ead' } as any}>
          <CardContent className="p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  {resolvedYear} Shartnomalar
                </span>
                <h3 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                  {selectedYearSummary.contractsCount}
                  <span className="ml-1 text-sm font-medium text-slate-500">ta</span>
                </h3>
              </div>
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-sky-50 text-sky-600 ring-1 ring-sky-500/20 shadow-xs">
                <FileSignature className="h-6 w-6" />
              </div>
            </div>
            <div className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-3 text-xs">
              <span className="inline-flex items-center gap-1 rounded-md bg-sky-50 px-2 py-0.5 font-semibold text-sky-700">
                <Calendar className="h-3.5 w-3.5" />
                Oylik bitimlar
              </span>
              <span className="truncate text-slate-500">Hamkorlik shartnomalari</span>
            </div>
          </CardContent>
        </Card>

        {/* Card 3: Demand Index */}
        <Card className="dashboard-metric-card border-slate-200/80 bg-white shadow-xs" style={{ '--card-accent': '#c08f25' } as any}>
          <CardContent className="p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Talab Ko‘rsatkichi
                </span>
                <h3 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                  {selectedYearSummary.demand}
                  <span className="ml-1 text-sm font-medium text-slate-500">indeks</span>
                </h3>
              </div>
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-50 text-amber-600 ring-1 ring-amber-500/20 shadow-xs">
                <Users className="h-6 w-6" />
              </div>
            </div>
            <div className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-3 text-xs">
              <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 font-semibold text-amber-700">
                <Sparkles className="h-3.5 w-3.5" />
                Faol oqim
              </span>
              <span className="truncate text-slate-500">Xizmat turlari asosida</span>
            </div>
          </CardContent>
        </Card>

        {/* Card 4: Bed Occupancy */}
        <Card className="dashboard-metric-card border-slate-200/80 bg-white shadow-xs" style={{ '--card-accent': '#1a5ead' } as any}>
          <CardContent className="p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  O‘rinlar Bandligi
                </span>
                <h3 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                  {occupancyRate}%
                  <span className="ml-1 text-sm font-medium text-slate-500">band</span>
                </h3>
              </div>
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-teal-50 text-teal-600 ring-1 ring-teal-500/20 shadow-xs">
                <BedDouble className="h-6 w-6" />
              </div>
            </div>
            <div className="mt-3">
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-teal-500 to-cyan-500 transition-all duration-500"
                  style={{ width: `${Math.min(100, Math.max(0, occupancyRate))}%` }}
                />
              </div>
              <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500">
                <span>{totalOccupied} band</span>
                <span>{totalFree} bo‘sh o‘rin</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Quick Clinic Operations Pulse Strip */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        <button
          type="button"
          onClick={() => dashboardViewCtx?.openView('departments')}
          className="group flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-4 text-left shadow-xs transition-all hover:border-teal-400 hover:shadow-md hover:-translate-y-0.5"
        >
          <div className="flex items-center justify-between">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-600 ring-1 ring-teal-500/20 transition-transform group-hover:scale-105">
              <Building2 className="h-4.5 w-4.5" />
            </span>
            <ArrowUpRight className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-teal-600" />
          </div>
          <div className="mt-3">
            <p className="text-xs font-semibold text-slate-800">Bo‘limlar</p>
            <p className="text-[11px] text-slate-500">{departments.length} ta faol bo‘lim</p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => dashboardViewCtx?.openView('rooms')}
          className="group flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-4 text-left shadow-xs transition-all hover:border-cyan-400 hover:shadow-md hover:-translate-y-0.5"
        >
          <div className="flex items-center justify-between">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-50 text-cyan-600 ring-1 ring-cyan-500/20 transition-transform group-hover:scale-105">
              <BedDouble className="h-4.5 w-4.5" />
            </span>
            <ArrowUpRight className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-cyan-600" />
          </div>
          <div className="mt-3">
            <p className="text-xs font-semibold text-slate-800">Xonalar fondi</p>
            <p className="text-[11px] text-slate-500">{rooms.length} ta xona, {totalCapacity} o‘rin</p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => dashboardViewCtx?.openView('service-types')}
          className="group flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-4 text-left shadow-xs transition-all hover:border-emerald-400 hover:shadow-md hover:-translate-y-0.5"
        >
          <div className="flex items-center justify-between">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-500/20 transition-transform group-hover:scale-105">
              <Stethoscope className="h-4.5 w-4.5" />
            </span>
            <ArrowUpRight className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-emerald-600" />
          </div>
          <div className="mt-3">
            <p className="text-xs font-semibold text-slate-800">Xizmat turlari</p>
            <p className="text-[11px] text-slate-500">{serviceTypes.length} ta tibbiy xizmat</p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => dashboardViewCtx?.openView('products')}
          className="group flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-4 text-left shadow-xs transition-all hover:border-amber-400 hover:shadow-md hover:-translate-y-0.5"
        >
          <div className="flex items-center justify-between">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600 ring-1 ring-amber-500/20 transition-transform group-hover:scale-105">
              <Package className="h-4.5 w-4.5" />
            </span>
            <ArrowUpRight className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-amber-600" />
          </div>
          <div className="mt-3">
            <p className="text-xs font-semibold text-slate-800">Dorixona & Sarflov</p>
            <p className="text-[11px] text-slate-500">{pharmacy.length} ta dori vositasi</p>
          </div>
        </button>
      </section>

      {/* Main Charts: Area & Bar */}
      <section className="grid gap-6 xl:grid-cols-2">
        {/* Monthly Trend Area Chart */}
        <Card className="dashboard-chart-card flex flex-col">
          <CardHeader className="border-b border-slate-100 px-6 py-5 sm:px-7">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-600 ring-1 ring-teal-500/20">
                  <TrendingUp className="h-5 w-5" />
                </div>
                <div>
                  <CardTitle className="text-base sm:text-lg font-bold text-slate-900">
                    Oylik Dinamika ({resolvedYear})
                  </CardTitle>
                  <CardDescription className="text-xs text-slate-500">
                    Daromad oqimi va xizmatlarga bo‘lgan talab o‘zgarishi
                  </CardDescription>
                </div>
              </div>
              <span className="hidden sm:inline-flex rounded-full bg-teal-50 px-2.5 py-1 text-[11px] font-semibold text-teal-700 ring-1 ring-teal-500/20">
                12 oylik ko‘rsatkich
              </span>
            </div>
          </CardHeader>
          <CardContent className="flex-1 p-5 sm:p-7">
            <div className="h-[340px] w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={300}>
                <AreaChart data={monthly} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="clinicRevGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#1a5ead" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#1a5ead" stopOpacity={0.0} />
                    </linearGradient>
                    <linearGradient id="clinicDemandGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#c08f25" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#c08f25" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="4 4" vertical={false} stroke="#edf1f6" />
                  <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: '#66758a', fontSize: 12 }} dy={10} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: '#66758a', fontSize: 12 }} />
                  <Tooltip
                    content={({ active, payload, label }) => {
                      if (!active || !payload?.length) return null;
                      return (
                        <div className="rounded-xl border border-slate-700/60 bg-slate-900/95 p-3.5 shadow-2xl backdrop-blur-md text-white text-xs space-y-2">
                          <p className="font-semibold text-slate-300 border-b border-slate-800 pb-1.5">{label} oyi</p>
                          <div className="flex items-center justify-between gap-5">
                            <span className="flex items-center gap-1.5 text-teal-300">
                              <span className="h-2 w-2 rounded-full bg-teal-400" /> Daromad:
                            </span>
                            <span className="font-bold text-white">
                              {Number(payload[0]?.value || 0).toLocaleString('ru-RU')} so‘m
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-5">
                            <span className="flex items-center gap-1.5 text-amber-300">
                              <span className="h-2 w-2 rounded-full bg-amber-400" /> Talab indeksi:
                            </span>
                            <span className="font-bold text-white">{payload[1]?.value}</span>
                          </div>
                        </div>
                      );
                    }}
                  />
                  <Legend iconType="circle" wrapperStyle={{ paddingTop: '20px' }} />
                  <Area
                    type="monotone"
                    dataKey="revenue"
                    name="Daromad (so‘m)"
                    stroke="#1a5ead"
                    strokeWidth={3}
                    fill="url(#clinicRevGradient)"
                    activeDot={{ r: 6, strokeWidth: 0, fill: '#1a5ead' }}
                  />
                  <Area
                    type="monotone"
                    dataKey="demand"
                    name="Talab indeksi"
                    stroke="#c08f25"
                    strokeWidth={2.5}
                    fill="url(#clinicDemandGradient)"
                    activeDot={{ r: 6, strokeWidth: 0, fill: '#c08f25' }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Half-Year Comparison Bar Chart */}
        <Card className="dashboard-chart-card flex flex-col">
          <CardHeader className="border-b border-slate-100 px-6 py-5 sm:px-7">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-500/20">
                  <BarChart3 className="h-5 w-5" />
                </div>
                <div>
                  <CardTitle className="text-base sm:text-lg font-bold text-slate-900">
                    Yarim Yillik Hisobot
                  </CardTitle>
                  <CardDescription className="text-xs text-slate-500">
                    1-yarim yillik va 2-yarim yillik ko‘rsatkichlar taqqoslovi
                  </CardDescription>
                </div>
              </div>
              <span className="hidden sm:inline-flex rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-500/20">
                Mavsumiy tahlil
              </span>
            </div>
          </CardHeader>
          <CardContent className="flex-1 p-5 sm:p-7">
            <div className="h-[340px] w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={300}>
                <BarChart data={halfYear} margin={{ top: 10, right: 10, left: -20, bottom: 0 }} barSize={36}>
                  <CartesianGrid strokeDasharray="4 4" vertical={false} stroke="#edf1f6" />
                  <XAxis dataKey="period" axisLine={false} tickLine={false} tick={{ fill: '#66758a', fontSize: 12 }} dy={10} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: '#66758a', fontSize: 12 }} />
                  <Tooltip
                    cursor={{ fill: '#f5f7fa' }}
                    content={({ active, payload, label }) => {
                      if (!active || !payload?.length) return null;
                      return (
                        <div className="rounded-xl border border-slate-700/60 bg-slate-900/95 p-3.5 shadow-2xl backdrop-blur-md text-white text-xs space-y-2">
                          <p className="font-semibold text-slate-300 border-b border-slate-800 pb-1.5">{label}</p>
                          <div className="flex items-center justify-between gap-5">
                            <span className="flex items-center gap-1.5 text-teal-300">
                              <span className="h-2 w-2 rounded-full bg-teal-400" /> Daromad:
                            </span>
                            <span className="font-bold text-white">
                              {Number(payload[0]?.value || 0).toLocaleString('ru-RU')} so‘m
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-5">
                            <span className="flex items-center gap-1.5 text-amber-300">
                              <span className="h-2 w-2 rounded-full bg-amber-400" /> Talab:
                            </span>
                            <span className="font-bold text-white">{payload[1]?.value}</span>
                          </div>
                        </div>
                      );
                    }}
                  />
                  <Legend iconType="circle" wrapperStyle={{ paddingTop: '20px' }} />
                  <Bar dataKey="revenue" name="Daromad (so‘m)" fill="#1a5ead" radius={[8, 8, 0, 0]} />
                  <Bar dataKey="demand" name="Talab" fill="#c08f25" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Secondary Charts: Yearly Trends & Occupancy Pie */}
      <section className="grid gap-6 xl:grid-cols-2">
        {/* Multi-Year Comparison */}
        <Card className="dashboard-chart-card flex flex-col">
          <CardHeader className="border-b border-slate-100 px-6 py-5 sm:px-7">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-sky-600 ring-1 ring-sky-500/20">
                  <Calendar className="h-5 w-5" />
                </div>
                <div>
                  <CardTitle className="text-base sm:text-lg font-bold text-slate-900">
                    Yillik Solishtirma Rivojlanish
                  </CardTitle>
                  <CardDescription className="text-xs text-slate-500">
                    O‘tgan davrlar bo‘yicha tushum va shartnomalar
                  </CardDescription>
                </div>
              </div>
              <span className="hidden sm:inline-flex rounded-full bg-sky-50 px-2.5 py-1 text-[11px] font-semibold text-sky-700 ring-1 ring-sky-500/20">
                Tarixiy tahlil
              </span>
            </div>
          </CardHeader>
          <CardContent className="flex-1 p-5 sm:p-7">
            <div className="h-[340px] w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={300}>
                <BarChart data={yearlySeries} margin={{ top: 10, right: 10, left: -20, bottom: 0 }} barSize={36}>
                  <CartesianGrid strokeDasharray="4 4" vertical={false} stroke="#edf1f6" />
                  <XAxis dataKey="year" axisLine={false} tickLine={false} tick={{ fill: '#66758a', fontSize: 12 }} dy={10} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: '#66758a', fontSize: 12 }} />
                  <Tooltip
                    cursor={{ fill: '#f5f7fa' }}
                    content={({ active, payload, label }) => {
                      if (!active || !payload?.length) return null;
                      return (
                        <div className="rounded-xl border border-slate-700/60 bg-slate-900/95 p-3.5 shadow-2xl backdrop-blur-md text-white text-xs space-y-2">
                          <p className="font-semibold text-slate-300 border-b border-slate-800 pb-1.5">{label}-yil hisoboti</p>
                          <div className="flex items-center justify-between gap-5">
                            <span className="flex items-center gap-1.5 text-teal-300">
                              <span className="h-2 w-2 rounded-full bg-teal-400" /> Jami daromad:
                            </span>
                            <span className="font-bold text-white">
                              {Number(payload[0]?.value || 0).toLocaleString('ru-RU')} so‘m
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-5">
                            <span className="flex items-center gap-1.5 text-cyan-300">
                              <span className="h-2 w-2 rounded-full bg-cyan-400" /> Shartnomalar:
                            </span>
                            <span className="font-bold text-white">{payload[1]?.value} ta</span>
                          </div>
                        </div>
                      );
                    }}
                  />
                  <Legend iconType="circle" wrapperStyle={{ paddingTop: '20px' }} />
                  <Bar dataKey="revenue" name="Daromad (so‘m)" fill="#1a5ead" radius={[8, 8, 0, 0]} />
                  <Bar dataKey="contracts" name="Shartnomalar soni" fill="#1a5ead" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Rooms Occupancy Donut Chart */}
        <Card className="dashboard-chart-card flex flex-col">
          <CardHeader className="border-b border-slate-100 px-6 py-5 sm:px-7">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-600 ring-1 ring-teal-500/20">
                  <BedDouble className="h-5 w-5" />
                </div>
                <div>
                  <CardTitle className="text-base sm:text-lg font-bold text-slate-900">
                    Xonalar va O‘rinlar Bandligi
                  </CardTitle>
                  <CardDescription className="text-xs text-slate-500">
                    Bemorlar statsionar sig‘imining taqsimoti
                  </CardDescription>
                </div>
              </div>
              <span className="rounded-full bg-teal-50 px-2.5 py-1 text-[11px] font-semibold text-teal-700 ring-1 ring-teal-500/20">
                {totalCapacity} jami o‘rin
              </span>
            </div>
          </CardHeader>
          <CardContent className="flex-1 p-5 sm:p-7">
            <div className="flex flex-col items-center justify-center">
              <div className="relative h-[280px] w-full min-w-0">
                <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={260}>
                  <PieChart>
                    <Pie
                      data={occupancyPie}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={80}
                      outerRadius={120}
                      paddingAngle={5}
                      stroke="none"
                    >
                      {occupancyPie.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={OCCUPANCY_COLORS[index % OCCUPANCY_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      content={({ active, payload }) => {
                        if (!active || !payload?.length) return null;
                        const data = payload[0];
                        return (
                          <div className="rounded-xl border border-slate-700/60 bg-slate-900/95 px-3 py-2 text-xs text-white shadow-xl backdrop-blur-md">
                            <span className="font-semibold text-slate-300">{data.name}: </span>
                            <span className="font-bold text-teal-300">{data.value} ta o‘rin</span>
                          </div>
                        );
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>

                {/* Centered Donut Stat */}
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-3xl font-extrabold tracking-tight text-slate-900">{occupancyRate}%</span>
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Bandlik</span>
                </div>
              </div>

              {/* Status details pill strip */}
              <div className="mt-3 flex flex-wrap items-center justify-center gap-6 text-xs">
                <div className="flex items-center gap-2">
                  <span className="h-3 w-3 rounded-full bg-teal-600 ring-2 ring-teal-500/20" />
                  <span className="text-slate-600">Band o‘rinlar:</span>
                  <strong className="text-slate-900">{totalOccupied} ta</strong>
                </div>
                <div className="flex items-center gap-2">
                  <span className="h-3 w-3 rounded-full bg-slate-400 ring-2 ring-slate-300/40" />
                  <span className="text-slate-600">Bo‘sh o‘rinlar:</span>
                  <strong className="text-slate-900">{totalFree} ta</strong>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Annual Archive Center */}
      <section className="dashboard-archive flex flex-col justify-between gap-5 rounded-3xl p-6 sm:flex-row sm:items-center sm:p-8">
        <div>
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-teal-600" />
            <h4 className="text-base font-bold text-slate-900">Yillik hisobotlar arxivi</h4>
          </div>
          <p className="mt-1 text-xs sm:text-sm text-slate-500">
            Avvalgi yillarning moliyaviy va operatsion ma'lumotlarini CSV formatida yuklab oling.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          {years.map((y) => (
            <Button
              key={y}
              type="button"
              variant="outline"
              className="h-10 gap-2 rounded-xl border-slate-200/90 bg-white px-4 text-xs font-semibold text-slate-700 shadow-xs transition-all hover:border-teal-500 hover:bg-teal-50/50 hover:text-teal-900"
              onClick={() => exportYearReport(y)}
            >
              <Download className="h-3.5 w-3.5 text-slate-400" />
              {y} yil hisoboti
            </Button>
          ))}
        </div>
      </section>
    </div>
  );
}
