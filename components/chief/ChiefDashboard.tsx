'use client';

import {
  Activity,
  BedDouble,
  Building2,
  CalendarClock,
  LogOut,
  RefreshCw,
  Stethoscope,
  TrendingDown,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import Link from 'next/link';
import ChiefFinance from './ChiefFinance';
import { useCallback, useEffect, useMemo, useState } from 'react';

/* ---------- API turlari (app/api/chief/*) ---------- */
type Branch = { key: string; name: string; isMain: boolean };
type Overview = {
  clinicName: string | null;
  patients: { total: number; newInPeriod: number } | null;
  queue: { total: number; waitingPayment: number; readyForDoctor: number; withDoctor: number; waitingPostPayment: number } | null;
  inpatient: { admitted: number; homeMonitoring: number } | null;
  kassa: { revenue: number; expenses: number; profit: number; payments: number; periodDebt: number; totalDebt: number; debtorCount: number } | null;
  notes: string[];
};
type BranchResult = { branch: Branch; ok: boolean; data?: Overview; error?: string };
type Period = 'day' | 'month' | 'half_year' | 'year';

const PERIODS: { key: Period; label: string }[] = [
  { key: 'day', label: 'Bugun' },
  { key: 'month', label: 'Oy' },
  { key: 'half_year', label: 'Yarim yil' },
  { key: 'year', label: 'Yil' },
];
const money = (n: number) => new Intl.NumberFormat('ru-RU').format(Math.round(n)) + ' so‘m';
const num = (n: number) => new Intl.NumberFormat('ru-RU').format(n);

async function getJson<T>(url: string): Promise<T> {
  const r = await fetch(url, { credentials: 'include', cache: 'no-store' });
  const body = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error((body as { error?: string }).error || `Xato (${r.status})`);
  return body as T;
}

function Stat({ icon: Icon, label, value, hint, tone = 'teal' }: {
  icon: typeof Wallet; label: string; value: string; hint?: string; tone?: 'teal' | 'blue' | 'amber' | 'rose' | 'violet' | 'emerald';
}) {
  const tones: Record<string, string> = {
    teal: 'bg-teal-50 text-teal-700 ring-teal-100',
    blue: 'bg-sky-50 text-sky-700 ring-sky-100',
    amber: 'bg-amber-50 text-amber-700 ring-amber-100',
    rose: 'bg-rose-50 text-rose-700 ring-rose-100',
    violet: 'bg-violet-50 text-violet-700 ring-violet-100',
    emerald: 'bg-emerald-50 text-emerald-700 ring-emerald-100',
  };
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-slate-100 bg-white p-3.5">
      <span className={`grid size-10 shrink-0 place-items-center rounded-xl ring-1 ${tones[tone]}`}>
        <Icon className="size-5" />
      </span>
      <div className="min-w-0">
        <p className="text-xs font-medium text-slate-500">{label}</p>
        <p className="mt-0.5 truncate text-lg font-bold tabular-nums text-slate-900">{value}</p>
        {hint ? <p className="text-xs text-slate-500">{hint}</p> : null}
      </div>
    </div>
  );
}

function BranchCard({ r, periodLabel }: { r: BranchResult; periodLabel: string }) {
  const d = r.data;
  return (
    <section className="rounded-3xl border border-slate-200/70 bg-white p-5 shadow-[var(--shadow-sm)]">
      <header className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <span className="grid size-11 place-items-center rounded-2xl bg-linear-to-br from-teal-600 to-cyan-600 text-white shadow-md">
            <Building2 className="size-5" />
          </span>
          <div>
            <h2 className="text-lg font-bold text-slate-900">{r.branch.name}</h2>
            <p className="text-xs text-slate-500">{d?.clinicName || (r.branch.isMain ? 'Asosiy baza' : 'Filial bazasi')}</p>
          </div>
        </div>
        {!r.ok ? <span className="rounded-full bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-700">{r.error}</span> : null}
      </header>
      {d ? (
        <div className="space-y-4">
          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">Kassa · {periodLabel}</p>
            {d.kassa ? (
              <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
                <Stat icon={TrendingUp} tone="emerald" label="Tushum" value={money(d.kassa.revenue)} hint={`${num(d.kassa.payments)} ta to‘lov`} />
                <Stat icon={TrendingDown} tone="rose" label="Xarajat" value={money(d.kassa.expenses)} />
                <Stat icon={Wallet} tone={d.kassa.profit >= 0 ? 'teal' : 'rose'} label="Sof natija" value={money(d.kassa.profit)} />
                <Stat icon={Wallet} tone="amber" label="Davrdagi qarz" value={money(d.kassa.periodDebt)} />
                <Stat icon={Users} tone="amber" label="Umumiy qarz" value={money(d.kassa.totalDebt)} hint={`${num(d.kassa.debtorCount)} ta qarzdor`} />
              </div>
            ) : <p className="text-sm text-slate-500">Kassa ma’lumoti yo‘q.</p>}
          </div>
          <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
            <Stat icon={Users} tone="blue" label="Bemorlar" value={d.patients ? num(d.patients.total) : '—'} hint={d.patients ? `+${num(d.patients.newInPeriod)} yangi (${periodLabel.toLowerCase()})` : undefined} />
            <Stat icon={CalendarClock} tone="violet" label="Navbatda" value={d.queue ? num(d.queue.total) : '—'} hint={d.queue ? `to‘lov kutmoqda: ${num(d.queue.waitingPayment)}` : undefined} />
            <Stat icon={Stethoscope} tone="teal" label="Shifokorda / tayyor" value={d.queue ? `${num(d.queue.withDoctor)} / ${num(d.queue.readyForDoctor)}` : '—'} hint={d.queue ? `qo‘shimcha to‘lov: ${num(d.queue.waitingPostPayment)}` : undefined} />
            <Stat icon={BedDouble} tone="emerald" label="Statsionarda" value={d.inpatient ? num(d.inpatient.admitted) : '—'} hint={d.inpatient ? `uyda kuzatuv: ${num(d.inpatient.homeMonitoring)}` : undefined} />
          </div>
          {d.notes.length ? <p className="text-xs text-amber-700">Eslatma: {d.notes.join('; ')}</p> : null}
        </div>
      ) : null}
    </section>
  );
}

export default function ChiefDashboard() {
  const [branches, setBranches] = useState<Branch[]>([]);
  const [who, setWho] = useState<{ name: string; role: string } | null>(null);
  const [scope, setScope] = useState<'all' | 'own'>('all');
  const [period, setPeriod] = useState<Period>('day');
  const [branch, setBranch] = useState<string>('');
  /** 'overview' yoki filial kaliti (buxgalter oynasi) */
  const [tab, setTab] = useState<string>('overview');
  const [finKey, setFinKey] = useState(0);
  const [data, setData] = useState<BranchResult[] | null>(null);
  const [at, setAt] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    getJson<{ scope: 'all' | 'own'; user: { name: string; role: string }; branches: Branch[] }>('/api/chief/branches')
      .then((r) => { setBranches(r.branches); setWho(r.user); setScope(r.scope); })
      .catch((e: Error) => setError(e.message));
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ period });
      if (branch) qs.set('branch', branch);
      const r = await getJson<{ branches: BranchResult[]; at: string }>(`/api/chief/overview?${qs}`);
      setData(r.branches); setAt(r.at); setError('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Xato');
    } finally {
      setLoading(false);
    }
  }, [period, branch]);

  useEffect(() => {
    if (tab !== 'overview') return;
    void load();
    const t = setInterval(() => void load(), 60_000);
    return () => clearInterval(t);
  }, [load, tab]);

  const periodLabel = PERIODS.find((p) => p.key === period)!.label;
  const totals = useMemo(() => {
    const ok = (data ?? []).filter((r) => r.data?.kassa);
    if (ok.length < 2) return null;
    const sum = (f: (k: NonNullable<Overview['kassa']>) => number) => ok.reduce((s, r) => s + f(r.data!.kassa!), 0);
    const sumN = (f: (d: Overview) => number) => (data ?? []).reduce((s, r) => s + (r.data ? f(r.data) : 0), 0);
    return {
      revenue: sum((k) => k.revenue), expenses: sum((k) => k.expenses), profit: sum((k) => k.profit), totalDebt: sum((k) => k.totalDebt),
      patients: sumN((d) => d.patients?.total ?? 0), queue: sumN((d) => d.queue?.total ?? 0), inpatient: sumN((d) => d.inpatient?.admitted ?? 0),
    };
  }, [data]);

  async function logout() {
    try { await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' }); } catch { /* ignore */ }
    window.location.href = '/auth/login';
  }

  return (
    <div className="workspace-atmosphere min-h-dvh" data-workspace="office">
      <header className="shell-header sticky top-0 z-30">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 md:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-linear-to-br from-teal-600 to-cyan-600 text-white shadow-lg">
              <Activity className="size-5" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-[10px] font-bold uppercase tracking-[0.18em] text-teal-700">Garmonik Plus · {scope === 'all' ? 'barcha filiallar' : 'o‘z filiali'}</p>
              <h1 className="text-lg font-bold tracking-tight text-slate-900 md:text-xl">Bosh shifokor paneli</h1>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {who ? <span className="hidden rounded-full bg-white/80 px-3 py-1.5 text-xs font-semibold text-slate-600 ring-1 ring-slate-200 sm:inline">{who.name} · {who.role}</span> : null}
            <Link href="/doctor" className="rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-teal-700 ring-1 ring-teal-100 hover:bg-teal-50">Shifokor kabineti</Link>
            <button type="button" onClick={logout} className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 ring-1 ring-slate-200 hover:text-rose-600">
              <LogOut className="size-3.5" /> Chiqish
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-5 px-4 py-5 md:px-6">
        <nav aria-label="Panel oynalari" className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1 [scrollbar-width:none]">
          {[{ key: 'overview', label: 'Umumiy panel' }, ...branches.map((b) => ({ key: b.key, label: `Buxgalter · ${b.name.replace(/\(asosiy baza\)$/, '(asosiy)')}` }))].map((t) => (
            <button key={t.key} type="button" onClick={() => setTab(t.key)} aria-pressed={tab === t.key}
              className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold whitespace-nowrap transition ${tab === t.key ? 'bg-linear-to-r from-teal-600 to-cyan-600 text-white shadow-md' : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:text-teal-700'}`}>
              {t.label}
            </button>
          ))}
        </nav>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl bg-white p-1 ring-1 ring-slate-200">
            {PERIODS.map((p) => (
              <button key={p.key} type="button" onClick={() => setPeriod(p.key)}
                className={`rounded-lg px-3.5 py-1.5 text-sm font-semibold transition ${period === p.key ? 'bg-teal-600 text-white shadow' : 'text-slate-600 hover:bg-slate-50'}`}>
                {p.label}
              </button>
            ))}
          </div>
          {tab === 'overview' && branches.length > 1 ? (
            <select value={branch} onChange={(e) => setBranch(e.target.value)} className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700">
              <option value="">Barcha filiallar</option>
              {branches.map((b) => <option key={b.key} value={b.key}>{b.name}</option>)}
            </select>
          ) : null}
          <button type="button" onClick={() => (tab === 'overview' ? void load() : setFinKey((k) => k + 1))} disabled={tab === 'overview' && loading}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-white px-3.5 text-sm font-semibold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50 disabled:opacity-60">
            <RefreshCw className={`size-4 ${loading ? 'animate-spin' : ''}`} /> Yangilash
          </button>
          {tab === 'overview' && at ? <span className="text-xs text-slate-500">Yangilandi: {new Date(at).toLocaleTimeString('ru-RU')}</span> : null}
        </div>

        {tab !== 'overview' ? (
          <ChiefFinance key={`${tab}-${period}-${finKey}`} branchKey={tab} period={period} periodLabel={periodLabel} />
        ) : null}

        {tab === 'overview' && error ? <p className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p> : null}

        {tab === 'overview' && totals ? (
          <section className="workspace-hero rounded-3xl p-5 text-white md:p-6">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-teal-200">Jami · {periodLabel}</p>
            <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div><p className="text-xs text-white/70">Tushum</p><p className="text-2xl font-extrabold tabular-nums">{money(totals.revenue)}</p></div>
              <div><p className="text-xs text-white/70">Sof natija</p><p className="text-2xl font-extrabold tabular-nums">{money(totals.profit)}</p><p className="text-xs text-white/60">xarajat: {money(totals.expenses)}</p></div>
              <div><p className="text-xs text-white/70">Umumiy qarz</p><p className="text-2xl font-extrabold tabular-nums">{money(totals.totalDebt)}</p></div>
              <div><p className="text-xs text-white/70">Bemorlar / navbat / statsionar</p><p className="text-2xl font-extrabold tabular-nums">{num(totals.patients)} / {num(totals.queue)} / {num(totals.inpatient)}</p></div>
            </div>
          </section>
        ) : null}

        {tab === 'overview' && !data && loading ? <div className="h-64 animate-pulse rounded-3xl bg-slate-100" /> : null}
        {tab === 'overview' ? (
          <div className="grid gap-5">
            {(data ?? []).map((r) => <BranchCard key={r.branch.key} r={r} periodLabel={periodLabel} />)}
          </div>
        ) : null}
        {tab === 'overview' && data && !data.length ? <p className="text-sm text-slate-500">Ko‘rsatiladigan filial yo‘q.</p> : null}
      </main>
    </div>
  );
}
