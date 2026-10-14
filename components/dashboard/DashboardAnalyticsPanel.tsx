'use client';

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
  BedDouble,
  Building2,
  Calendar,
  Download,
  FileSignature,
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

const COLORS = ['#8B5CF6', '#14B8A6', '#F59E0B', '#EC4899', '#3B82F6'];

export default function DashboardAnalyticsPanel() {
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
      { period: '1-yarim yil', revenue: sum(h1, 'revenue'), demand: sum(h1, 'demand') },
      { period: '2-yarim yil', revenue: sum(h2, 'revenue'), demand: sum(h2, 'demand') },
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

  const occupancyPie = useMemo(() => {
    const capacity = rooms.reduce((s, r) => s + r.capacity, 0);
    const occupied = rooms.reduce((s, r) => s + r.occupied, 0);
    const free = Math.max(0, capacity - occupied);
    return [
      { name: 'Band o‘rin', value: occupied },
      { name: 'Bo‘sh o‘rin', value: free },
    ];
  }, [rooms]);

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
      ['Dashboard hisobot', `Yil: ${year}`],
      ['Ko‘rsatkich', 'Qiymat'],
      ['Xonalar soni', rooms.length],
      ['Bo‘limlar soni', departments.length],
      ['Xizmat turlari soni', serviceTypes.length],
      ['Hamkorlar', partners.length],
      ['Shartnomalar', contracts.length],
      ['Farmasiya pozitsiyalari', pharmacy.length],
      [],
      ['Oylik dinamika'],
      ['Oy', 'Daromad', 'Shartnoma soni', 'Talab indeksi'],
      ...monthlyYear.map((m) => [m.month, m.revenue, m.contracts, m.demand]),
      [],
      ['Shartnomalar (raw)'],
      ['ID', 'Hisob raqam', 'Yetkazib beruvchi', 'Sana', 'Tugash sanasi', 'Summa'],
      ...contracts.map((c) => [c.id, c.accountNumber, c.supplierName, c.date, c.endDate, c.amount]),
    ];

    downloadCsv(`dashboard-report-${year}.csv`, rows);
  }

  return (
    <div className="space-y-8 pb-8">
      <section className="relative overflow-hidden rounded-[2rem] bg-white p-8 shadow-[0_8px_30px_rgb(0,0,0,0.04)] ring-1 ring-slate-100">
        <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-violet-500/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 -left-20 h-64 w-64 rounded-full bg-emerald-500/10 blur-3xl" />
        
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="mb-3 flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-violet-50 text-violet-600 ring-1 ring-violet-500/20">
                <Activity className="h-4 w-4" />
              </span>
              <p className="text-xs font-bold uppercase tracking-widest text-violet-600">Boshqaruv paneli</p>
            </div>
            <h2 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Marketing va hisobot analitikasi
            </h2>
            <p className="mt-3 max-w-2xl text-base leading-relaxed text-slate-500">
              Oylik, yarim yillik va yillik kesimda dinamik ko‘rsatkichlar. Dashboard ma'lumotlarini yil bo‘yicha CSV formatda yuklab olish mumkin.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <select
              aria-label="Hisobot yili"
              title="Hisobot yili"
              value={resolvedYear}
              onChange={(e) => setSelectedYear(Number.parseInt(e.target.value, 10))}
              className="h-11 cursor-pointer rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm font-medium text-slate-700 outline-none transition-all hover:bg-slate-100 focus:border-violet-300 focus:ring-4 focus:ring-violet-500/10"
            >
              {years.map((y) => (
                <option key={y} value={y}>
                  {y} yil
                </option>
              ))}
            </select>
            <Button
              type="button"
              className="h-11 gap-2 rounded-xl bg-violet-600 px-5 text-sm font-semibold text-white shadow-lg shadow-violet-500/25 transition-all hover:bg-violet-700 hover:shadow-violet-500/40"
              onClick={() => exportYearReport(resolvedYear)}>
              <Download className="h-4 w-4" />
              Excel (CSV) yuklab olish
            </Button>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        <Card className="overflow-hidden border-none bg-white shadow-[0_8px_30px_rgb(0,0,0,0.04)] ring-1 ring-slate-100 transition-all hover:shadow-[0_8px_30px_rgb(0,0,0,0.08)]">
          <CardContent className="p-6 sm:p-8">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">{resolvedYear} daromad</p>
                <h3 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
                  {selectedYearSummary.revenue.toLocaleString('ru-RU')}
                </h3>
              </div>
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-500/20">
                <Wallet className="h-7 w-7" />
              </div>
            </div>
            <div className="mt-4 flex items-center gap-2 text-sm">
              <TrendingUp className="h-4 w-4 text-emerald-500" />
              <span className="font-medium text-emerald-600">Yillik shartnomalar summasi</span>
            </div>
          </CardContent>
        </Card>

        <Card className="overflow-hidden border-none bg-white shadow-[0_8px_30px_rgb(0,0,0,0.04)] ring-1 ring-slate-100 transition-all hover:shadow-[0_8px_30px_rgb(0,0,0,0.08)]">
          <CardContent className="p-6 sm:p-8">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">{resolvedYear} shartnomalar</p>
                <h3 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
                  {selectedYearSummary.contractsCount}
                </h3>
              </div>
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-50 text-violet-600 ring-1 ring-violet-500/20">
                <FileSignature className="h-7 w-7" />
              </div>
            </div>
            <div className="mt-4 flex items-center gap-2 text-sm">
              <Calendar className="h-4 w-4 text-violet-500" />
              <span className="font-medium text-violet-600">Oylik kesim asosida</span>
            </div>
          </CardContent>
        </Card>

        <Card className="overflow-hidden border-none bg-white shadow-[0_8px_30px_rgb(0,0,0,0.04)] ring-1 ring-slate-100 transition-all hover:shadow-[0_8px_30px_rgb(0,0,0,0.08)]">
          <CardContent className="p-6 sm:p-8">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">Talab indeksi</p>
                <h3 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
                  {selectedYearSummary.demand}
                </h3>
              </div>
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-sky-50 text-sky-600 ring-1 ring-sky-500/20">
                <Users className="h-7 w-7" />
              </div>
            </div>
            <div className="mt-4 flex items-center gap-2 text-sm">
              <Building2 className="h-4 w-4 text-sky-500" />
              <span className="font-medium text-sky-600">Xizmatlar va hamkorlar asosida</span>
            </div>
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-6 xl:grid-cols-2">
        <Card className="flex flex-col border-none bg-white shadow-[0_8px_30px_rgb(0,0,0,0.04)] ring-1 ring-slate-100">
          <CardHeader className="border-b border-slate-50/80 px-6 py-5 sm:px-8">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-violet-600 ring-1 ring-violet-500/20">
                <TrendingUp className="h-5 w-5" />
              </div>
              <div>
                <CardTitle className="text-lg font-bold text-slate-900">Oylik dinamika ({resolvedYear})</CardTitle>
                <CardDescription>Daromad va talab indeksi o'zgarishi</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="flex-1 p-6 sm:p-8">
            <div className="h-[350px] w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={300}>
                <AreaChart data={monthly} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="revGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#7C3AED" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#7C3AED" stopOpacity={0.0} />
                    </linearGradient>
                    <linearGradient id="demandGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0EA5E9" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#0EA5E9" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} dy={10} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} />
                  <Tooltip
                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)' }}
                  />
                  <Legend iconType="circle" wrapperStyle={{ paddingTop: '20px' }} />
                  <Area
                    type="monotone"
                    dataKey="revenue"
                    name="Daromad"
                    stroke="#7C3AED"
                    strokeWidth={3}
                    fill="url(#revGradient)"
                    activeDot={{ r: 6, strokeWidth: 0, fill: '#7C3AED' }}
                  />
                  <Area
                    type="monotone"
                    dataKey="demand"
                    name="Talab indeksi"
                    stroke="#0EA5E9"
                    strokeWidth={3}
                    fill="url(#demandGradient)"
                    activeDot={{ r: 6, strokeWidth: 0, fill: '#0EA5E9' }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="flex flex-col border-none bg-white shadow-[0_8px_30px_rgb(0,0,0,0.04)] ring-1 ring-slate-100">
          <CardHeader className="border-b border-slate-50/80 px-6 py-5 sm:px-8">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-500/20">
                <BarChart className="h-5 w-5" />
              </div>
              <div>
                <CardTitle className="text-lg font-bold text-slate-900">Yarim yillik hisobot</CardTitle>
                <CardDescription>Yarim yillik bo'yicha taqqoslash</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="flex-1 p-6 sm:p-8">
            <div className="h-[350px] w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={300}>
                <BarChart data={halfYear} margin={{ top: 10, right: 10, left: -20, bottom: 0 }} barSize={32}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="period" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} dy={10} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} />
                  <Tooltip
                    cursor={{ fill: '#f8fafc' }}
                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                  />
                  <Legend iconType="circle" wrapperStyle={{ paddingTop: '20px' }} />
                  <Bar dataKey="revenue" name="Daromad" fill="#8B5CF6" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="demand" name="Talab" fill="#10B981" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-6 xl:grid-cols-2">
        <Card className="flex flex-col border-none bg-white shadow-[0_8px_30px_rgb(0,0,0,0.04)] ring-1 ring-slate-100">
          <CardHeader className="border-b border-slate-50/80 px-6 py-5 sm:px-8">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600 ring-1 ring-blue-500/20">
                <Calendar className="h-5 w-5" />
              </div>
              <div>
                <CardTitle className="text-lg font-bold text-slate-900">Yillik kesim</CardTitle>
                <CardDescription>O'tgan yillar bo'yicha ko'rsatkichlar</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="flex-1 p-6 sm:p-8">
            <div className="h-[350px] w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={300}>
                <BarChart data={yearlySeries} margin={{ top: 10, right: 10, left: -20, bottom: 0 }} barSize={32}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="year" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} dy={10} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} />
                  <Tooltip
                    cursor={{ fill: '#f8fafc' }}
                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                  />
                  <Legend iconType="circle" wrapperStyle={{ paddingTop: '20px' }} />
                  <Bar dataKey="revenue" name="Daromad" fill="#3B82F6" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="contracts" name="Shartnomalar soni" fill="#F59E0B" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="flex flex-col border-none bg-white shadow-[0_8px_30px_rgb(0,0,0,0.04)] ring-1 ring-slate-100">
          <CardHeader className="border-b border-slate-50/80 px-6 py-5 sm:px-8">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-orange-600 ring-1 ring-orange-500/20">
                <BedDouble className="h-5 w-5" />
              </div>
              <div>
                <CardTitle className="text-lg font-bold text-slate-900">Xonalar bandligi</CardTitle>
                <CardDescription>Bemorlar sig'imi holati</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="flex-1 p-6 sm:p-8">
            <div className="h-[350px] w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={300}>
                <PieChart>
                  <Pie
                    data={occupancyPie}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={80}
                    outerRadius={120}
                    paddingAngle={4}
                    stroke="none"
                    labelLine={false}
                    label={({ cx, cy, midAngle, innerRadius, outerRadius, value, name }: any) => {
                      if (midAngle === undefined) return null;
                      const RADIAN = Math.PI / 180;
                      const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
                      const x = cx + radius * Math.cos(-midAngle * RADIAN);
                      const y = cy + radius * Math.sin(-midAngle * RADIAN);
                      return (
                        <text x={x} y={y} fill="white" textAnchor="middle" dominantBaseline="central" className="text-xs font-bold">
                          {value}
                        </text>
                      );
                    }}
                  >
                    {occupancyPie.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                  />
                  <Legend iconType="circle" wrapperStyle={{ paddingTop: '20px' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </section>

      <section className="flex flex-col justify-between gap-4 rounded-3xl bg-slate-50 p-6 ring-1 ring-slate-100 sm:flex-row sm:items-center sm:p-8">
        <div>
          <h4 className="text-base font-semibold text-slate-900">Yillik hisobotlar arxivi</h4>
          <p className="mt-1 text-sm text-slate-500">O'tgan davrlar uchun ma'lumotlarni yuklab olish</p>
        </div>
        <div className="flex flex-wrap gap-3">
          {years.map((y) => (
            <Button
              key={y}
              type="button"
              variant="outline"
              className="h-10 gap-2 rounded-xl border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 shadow-sm transition-all hover:bg-slate-50 hover:text-slate-900"
              onClick={() => exportYearReport(y)}>
              <Download className="h-4 w-4 text-slate-400" />
              {y} yil
            </Button>
          ))}
        </div>
      </section>
    </div>
  );
}
