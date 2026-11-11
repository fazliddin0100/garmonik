'use client';

import { CreditCard, Receipt, TrendingDown, TrendingUp, Users, Wallet } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

/* Buxgalter oynasi — /api/chief/finance (faqat o'qish). */
type Finance = {
  revenue: {
    grandTotal: number; grossTotal: number; refundTotal: number; transactionCount: number; averagePayment: number; invoices: number;
    byPlatform: { platform: string; label: string; total: number; count: number }[];
    topServices: { name: string; count: number; total: number }[];
  } | null;
  expenses: {
    total: number; totalCommitted: number; transactionCount: number;
    categories: { name: string; amount: number }[];
    recent: { id: string; amount: number; createdAt: string; payeeName: string; category: string; paymentTypeName: string; createdByName: string }[];
  } | null;
  debtors: { count: number; totalDebt: number; top: { patientId: string; fullName: string; phone: string | null; totalAmount: number; paidAmount: number; balanceDue: number; invoices: number }[] } | null;
  cashiers: { cashierId: string; cashierName: string; total: number; count: number }[] | null;
  daily: { date: string; kirim: number; chiqim: number; foyda: number }[] | null;
  notes: string[];
};
type Resp = { ok: boolean; error?: string; data?: Finance; branch: { name: string }; at: string };

const money = (n: number) => new Intl.NumberFormat('ru-RU').format(Math.round(n)) + ' so‘m';
const short = (n: number) => (Math.abs(n) >= 1e6 ? `${(n / 1e6).toFixed(1).replace('.', ',')} mln` : new Intl.NumberFormat('ru-RU').format(n));
const dt = (s: string) => { try { return new Date(s).toLocaleDateString('ru-RU'); } catch { return s; } };

function Kpi({ icon: Icon, label, value, hint, cls }: { icon: typeof Wallet; label: string; value: string; hint?: string; cls: string }) {
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-slate-100 bg-white p-4 shadow-[var(--shadow-xs)]">
      <span className={`grid size-10 shrink-0 place-items-center rounded-xl ring-1 ${cls}`}><Icon className="size-5" /></span>
      <div className="min-w-0">
        <p className="text-xs font-medium text-slate-500">{label}</p>
        <p className="truncate text-lg font-bold tabular-nums text-slate-900">{value}</p>
        {hint ? <p className="text-xs text-slate-500">{hint}</p> : null}
      </div>
    </div>
  );
}

function Card({ title, children, right }: { title: string; children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <section className="rounded-3xl border border-slate-200/70 bg-white p-5 shadow-[var(--shadow-sm)]">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3 className="text-base font-bold text-slate-900">{title}</h3>
        {right}
      </div>
      {children}
    </section>
  );
}

function Table({ head, rows, empty }: { head: string[]; rows: React.ReactNode[][]; empty: string }) {
  if (!rows.length) return <p className="text-sm text-slate-500">{empty}</p>;
  return (
    <div className="overflow-x-auto rounded-xl border border-slate-100">
      <table className="w-full text-sm">
        <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
          <tr>{head.map((h, i) => <th key={h} className={`px-3 py-2.5 ${i > 0 ? 'text-right' : ''}`}>{h}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-t border-slate-100 hover:bg-teal-50/40">
              {r.map((c, j) => <td key={j} className={`px-3 py-2.5 ${j > 0 ? 'text-right tabular-nums' : ''}`}>{c}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function ChiefFinance({ branchKey, period, periodLabel }: { branchKey: string; period: string; periodLabel: string }) {
  const [resp, setResp] = useState<Resp | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await fetch(`/api/chief/finance?${new URLSearchParams({ branch: branchKey, period })}`, { credentials: 'include', cache: 'no-store' });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error((j as { error?: string }).error || `Xato (${r.status})`);
      setResp(j as Resp); setError('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Xato');
    } finally {
      setLoading(false);
    }
  }, [branchKey, period]);

  useEffect(() => { void load(); const t = setInterval(() => void load(), 120_000); return () => clearInterval(t); }, [load]);

  if (error) return <p className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>;
  if (!resp && loading) return <div className="h-72 animate-pulse rounded-3xl bg-slate-100" />;
  if (resp && !resp.ok) return <p className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{resp.error}</p>;
  const f = resp?.data;
  if (!f) return null;
  const rev = f.revenue, exp = f.expenses;
  const profit = (rev?.grandTotal ?? 0) - (exp?.total ?? 0);

  return (
    <div className={`space-y-5 transition-opacity ${loading ? 'opacity-60' : ''}`}>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi icon={TrendingUp} cls="bg-emerald-50 text-emerald-700 ring-emerald-100" label={`Tushum · ${periodLabel}`} value={rev ? money(rev.grandTotal) : '—'}
          hint={rev ? `${rev.transactionCount} ta to‘lov · o‘rtacha ${money(rev.averagePayment)}` : undefined} />
        <Kpi icon={TrendingDown} cls="bg-rose-50 text-rose-700 ring-rose-100" label="Xarajat" value={exp ? money(exp.total) : '—'} hint={exp ? `${exp.transactionCount} ta to‘lov` : undefined} />
        <Kpi icon={Wallet} cls={profit >= 0 ? 'bg-teal-50 text-teal-700 ring-teal-100' : 'bg-rose-50 text-rose-700 ring-rose-100'} label="Sof natija" value={money(profit)}
          hint={rev && rev.refundTotal ? `qaytarilgan: ${money(rev.refundTotal)}` : undefined} />
        <Kpi icon={Users} cls="bg-amber-50 text-amber-700 ring-amber-100" label="Qarzdorlar (hozir)" value={f.debtors ? money(f.debtors.totalDebt) : '—'}
          hint={f.debtors ? `${f.debtors.count} ta bemor` : undefined} />
      </div>

      {f.daily && f.daily.length > 1 ? (
        <Card title="Kunlik kirim va chiqim">
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={f.daily} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8ee" vertical={false} />
                <XAxis dataKey="date" tickFormatter={(d: string) => d.slice(5).split('-').reverse().join('.')} tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis tickFormatter={(v: number) => short(v)} tick={{ fontSize: 11, fill: '#64748b' }} width={60} />
                <Tooltip formatter={(v) => money(Number(v))} labelFormatter={(l) => dt(String(l))} />
                <Legend />
                <Bar dataKey="kirim" name="Kirim" fill="#10b981" radius={[6, 6, 0, 0]} />
                <Bar dataKey="chiqim" name="Chiqim" fill="#f2365d" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      ) : null}

      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="To‘lov turlari" right={<CreditCard className="size-4 text-slate-400" />}>
          <Table head={['Turi', 'Soni', 'Summa']} empty="Bu davrda to‘lov yo‘q."
            rows={(rev?.byPlatform ?? []).map((p) => [p.label, p.count, money(p.total)])} />
        </Card>
        <Card title="Eng ko‘p tushum keltirgan xizmatlar">
          <Table head={['Xizmat', 'Soni', 'Summa']} empty="Ma’lumot yo‘q."
            rows={(rev?.topServices ?? []).map((s) => [s.name, s.count, money(s.total)])} />
        </Card>
        <Card title="Kassirlar">
          <Table head={['Kassir', 'To‘lovlar', 'Summa']} empty="Bu davrda to‘lov yo‘q."
            rows={(f.cashiers ?? []).map((c) => [c.cashierName, c.count, money(c.total)])} />
        </Card>
        <Card title="Xarajat toifalari" right={<Receipt className="size-4 text-slate-400" />}>
          <Table head={['Toifa', 'Summa']} empty="Bu davrda xarajat yo‘q."
            rows={(exp?.categories ?? []).map((c) => [c.name, money(c.amount)])} />
        </Card>
      </div>

      <Card title="Qarzdor bemorlar" right={f.debtors ? <span className="text-xs font-semibold text-amber-700">{f.debtors.count} ta · {money(f.debtors.totalDebt)}</span> : null}>
        <Table head={['Bemor', 'Telefon', 'Hisob', 'To‘langan', 'Qarz']} empty="Qarzdor yo‘q."
          rows={(f.debtors?.top ?? []).map((d) => [d.fullName, d.phone || '—', money(d.totalAmount), money(d.paidAmount), <b key="b" className="text-amber-700">{money(d.balanceDue)}</b>])} />
      </Card>

      <Card title="Oxirgi xarajatlar">
        <Table head={['Sana / kimga', 'Toifa', 'To‘lov turi', 'Kiritgan', 'Summa']} empty="Bu davrda xarajat yo‘q."
          rows={(exp?.recent ?? []).map((e) => [<span key="s">{dt(e.createdAt)}{e.payeeName ? <span className="text-slate-500"> · {e.payeeName}</span> : null}</span>, e.category || '—', e.paymentTypeName || '—', e.createdByName || '—', money(e.amount)])} />
      </Card>

      {f.notes.length ? <p className="text-xs text-amber-700">Eslatma: {f.notes.join('; ')}</p> : null}
      {resp?.at ? <p className="text-xs text-slate-500">Yangilandi: {new Date(resp.at).toLocaleTimeString('ru-RU')} · faqat ko‘rish rejimi</p> : null}
    </div>
  );
}
