'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Download, Lock, LockOpen, Pencil, Plus, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { Textarea } from '@/components/ui/textarea';

/* ---------- tiplar (API javobi bilan mos) ---------- */

type Method = 'CASH' | 'CARD' | 'TRANSFER';
type Period = 'day' | 'week' | 'month' | 'custom';

type Payment = {
  id: string;
  paidAt: string;
  amount: number;
  payee: string;
  note: string | null;
  category: string;
  method: Method;
  branchId: string;
  receiptUrl: string | null;
  requestId: string | null;
  approvedBy: string | null;
  source: 'BOT_TEXT' | 'BOT_PHOTO' | 'WEB';
  createdBy: { id: string; name: string };
  changedAfterClose: boolean;
};

type Summary = {
  count: number;
  total: number;
  maxPayment: Payment | null;
  byCategory: { category: string; total: number; count: number }[];
  byMethod: { method: Method; total: number; count: number }[];
  byBranch: { branchId: string; total: number; count: number }[];
  topPayees: { payee: string; total: number; count: number }[];
  closes: { date: string; branchId: string; closedAt: string; closedByName: string }[];
  filter: { from: string; to: string; branch: string };
};

type Category = { id: string; name: string; sortOrder: number; active: boolean };

type ListResponse = { items: Payment[]; count: number; total: number; canRecord: boolean; filter: { from: string; to: string } };

const BRANCHES = [
  { id: 'BUX', label: 'Бухоро' },
  { id: 'TAS', label: 'Тошкент' },
] as const;

const METHOD_LABEL: Record<Method, string> = {
  CASH: 'Нақд',
  CARD: 'Карта / Click',
  TRANSFER: 'Ҳисоб рақамдан',
};

const BRANCH_LABEL: Record<string, string> = Object.fromEntries(BRANCHES.map((b) => [b.id, b.label]));

const nf = new Intl.NumberFormat('ru-RU');
const fmt = (n: number) => nf.format(n).replace(/\s/g, ' ');

/** Qisqa ko'rinish: 14 млн, 1,02 млрд. */
function short(n: number): string {
  if (n >= 1e9) return `${(n / 1e9).toFixed(2).replace('.', ',')} млрд`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(1).replace('.', ',').replace(',0', '')} млн`;
  return fmt(n);
}

const TASHKENT_TIME = (iso: string) =>
  new Intl.DateTimeFormat('uz-Cyrl-UZ', {
    timeZone: 'Asia/Tashkent',
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(iso));

const TODAY_UZ = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Tashkent' }).format(new Date());

const PERIOD_LABEL: Record<Period, string> = {
  day: 'Бугун',
  week: 'Шу ҳафта',
  month: 'Шу ой',
  custom: 'Оралиқ',
};

type FormState = {
  amount: string;
  payee: string;
  note: string;
  category: string;
  method: Method;
  branchId: string;
  approvedBy: string;
  receiptUrl: string;
};

const emptyForm = (branchId: string, category: string): FormState => ({
  amount: '',
  payee: '',
  note: '',
  category,
  method: 'CASH',
  branchId,
  approvedBy: '',
  receiptUrl: '',
});

/* ---------- asosiy komponent ---------- */

export default function PaymentsBoard() {
  const [period, setPeriod] = useState<Period>('day');
  const [branch, setBranch] = useState<string>('all');
  const [category, setCategory] = useState<string>('all');
  const [method, setMethod] = useState<string>('all');
  const [q, setQ] = useState('');
  const [from, setFrom] = useState(TODAY_UZ());
  const [to, setTo] = useState(TODAY_UZ());

  const [list, setList] = useState<ListResponse | null>(null);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Payment | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm('BUX', ''));
  const [saving, setSaving] = useState(false);

  const [deleting, setDeleting] = useState<Payment | null>(null);

  const canRecord = list?.canRecord ?? false;

  const queryString = useMemo(() => {
    const p = new URLSearchParams({ period });
    if (period === 'custom') {
      p.set('from', from);
      p.set('to', to);
    }
    if (branch !== 'all') p.set('branch', branch);
    if (category !== 'all') p.set('category', category);
    if (method !== 'all') p.set('method', method);
    if (q.trim()) p.set('q', q.trim());
    return p.toString();
  }, [period, from, to, branch, category, method, q]);

  // Ma'lumotlarni yuklash
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    const summaryParams = new URLSearchParams(queryString);
    summaryParams.delete('category');
    summaryParams.delete('method');
    summaryParams.delete('q');

    Promise.all([
      fetch(`/api/payments?${queryString}&limit=100`, { cache: 'no-store' }),
      fetch(`/api/payments/summary?${summaryParams.toString()}`, { cache: 'no-store' }),
    ])
      .then(async ([l, s]) => {
        const lj = await l.json();
        const sj = await s.json();
        if (!l.ok) throw new Error(lj.error ?? 'Юклашда хато');
        if (!s.ok) throw new Error(sj.error ?? 'Ҳисобот юкланмади');
        if (cancelled) return;
        setList(lj as ListResponse);
        setSummary(sj as Summary);
      })
      .catch((e: Error) => {
        if (!cancelled) setError(e.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [queryString, refreshKey]);

  useEffect(() => {
    fetch('/api/payments/categories', { cache: 'no-store' })
      .then((r) => r.json())
      .then((j: { categories?: Category[] }) => setCategories((j.categories ?? []).filter((c) => c.active)))
      .catch(() => setCategories([]));
  }, []);

  const reload = useCallback(() => setRefreshKey((k) => k + 1), []);

  /* ----- kun yopilishi (faqat bugun + aniq filial) ----- */
  const todayClosed = useMemo(() => {
    if (!summary || period !== 'day' || branch === 'all') return null;
    return summary.closes.some((c) => c.date === TODAY_UZ() && c.branchId === branch);
  }, [summary, period, branch]);

  async function closeToday() {
    if (branch === 'all') return;
    const res = await fetch('/api/payments/day-close', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ date: TODAY_UZ(), branchId: branch }),
    });
    const j = await res.json();
    if (!res.ok) return toast.error(j.error ?? 'Кунни ёпиб бўлмади');
    toast.success(j.created ? 'Кун ёпилди' : 'Кун аллақачон ёпилган');
    reload();
  }

  /* ----- forma ----- */
  function openCreate() {
    const branchId = branch !== 'all' ? branch : BRANCHES[0].id;
    setEditing(null);
    setForm(emptyForm(branchId, categories[0]?.name ?? ''));
    setFormOpen(true);
  }

  function openEdit(p: Payment) {
    setEditing(p);
    setForm({
      amount: fmt(p.amount),
      payee: p.payee,
      note: p.note ?? '',
      category: p.category,
      method: p.method,
      branchId: p.branchId,
      approvedBy: p.approvedBy ?? '',
      receiptUrl: p.receiptUrl ?? '',
    });
    setFormOpen(true);
  }

  async function save() {
    const amount = Number(form.amount.replace(/\D/g, ''));
    if (!amount) return toast.error('Сумма киритилсин');
    if (!form.payee.trim()) return toast.error('Кимга / қаерга киритилсин');
    if (!form.category) return toast.error('Тур танланг');

    const body = {
      amount,
      payee: form.payee.trim(),
      note: form.note.trim() || null,
      category: form.category,
      method: form.method,
      branchId: form.branchId,
      approvedBy: form.approvedBy.trim() || null,
      receiptUrl: form.receiptUrl.trim() || null,
    };

    setSaving(true);
    try {
      const res = await fetch(editing ? `/api/payments/${editing.id}` : '/api/payments', {
        method: editing ? 'PATCH' : 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      });
      const j = await res.json();
      if (!res.ok) {
        toast.error(j.error ?? 'Сақлаб бўлмади');
        return;
      }
      toast.success(editing ? 'Тўлов янгиланди' : 'Тўлов сақланди');
      setFormOpen(false);
      reload();
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!deleting) return;
    const res = await fetch(`/api/payments/${deleting.id}`, { method: 'DELETE' });
    const j = await res.json();
    if (!res.ok) {
      toast.error(j.error ?? 'Ўчириб бўлмади');
    } else {
      toast.success('Тўлов бекор қилинди');
      reload();
    }
    setDeleting(null);
  }

  const verdict = useMemo(() => {
    if (!summary) return '';
    if (summary.count === 0) return 'Бу даврда тўлов киритилмаган.';
    const top = summary.byCategory[0];
    const label = PERIOD_LABEL[period].toLowerCase();
    return `${label}: ${short(summary.total)} сўм, ${summary.count} та тўлов.${top ? ` Энг кўп — ${top.category.toLowerCase()} (${short(top.total)}).` : ''}`;
  }, [summary, period]);

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-4 md:p-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Тўловлар</h1>
        <p className="text-sm text-muted-foreground">
          Чиқимлар ҳисоби. {canRecord ? 'Тўлов киритишингиз мумкин.' : 'Кўриш режими.'}
        </p>
      </header>

      {/* Filtrlar */}
      <div className="flex flex-col gap-3 md:flex-row md:flex-wrap md:items-center">
        <ToggleGroup
          type="single"
          variant="outline"
          value={period}
          onValueChange={(v) => v && setPeriod(v as Period)}
        >
          {(['day', 'week', 'month', 'custom'] as Period[]).map((p) => (
            <ToggleGroupItem key={p} value={p} aria-label={PERIOD_LABEL[p]}>
              {PERIOD_LABEL[p]}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>

        {period === 'custom' && (
          <div className="flex items-center gap-2">
            <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="w-40" aria-label="Бошланиш санаси" />
            <span className="text-muted-foreground">—</span>
            <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="w-40" aria-label="Тугаш санаси" />
          </div>
        )}

        <Select value={branch} onValueChange={(v) => setBranch(v ?? 'all')}>
          <SelectTrigger className="w-full md:w-44" aria-label="Филиал">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Иккала филиал</SelectItem>
            {BRANCHES.map((b) => (
              <SelectItem key={b.id} value={b.id}>{b.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={category} onValueChange={(v) => setCategory(v ?? 'all')}>
          <SelectTrigger className="w-full md:w-56" aria-label="Тур">
            <SelectValue placeholder="Барча турлар" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Барча турлар</SelectItem>
            {categories.map((c) => (
              <SelectItem key={c.id} value={c.name}>{c.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={method} onValueChange={(v) => setMethod(v ?? 'all')}>
          <SelectTrigger className="w-full md:w-44" aria-label="Усул">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Барча усуллар</SelectItem>
            {(Object.keys(METHOD_LABEL) as Method[]).map((m) => (
              <SelectItem key={m} value={m}>{METHOD_LABEL[m]}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Input
          placeholder="Қидириш: кимга / нима учун"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="md:w-64"
        />

        <div className="flex gap-2 md:ml-auto">
          <Button variant="outline" asChild>
            <a href={`/api/payments/export?${queryString}`}>
              <Download />
              Excel
            </a>
          </Button>
          {canRecord && (
            <Button onClick={openCreate}>
              <Plus />
              Янги тўлов
            </Button>
          )}
        </div>
      </div>

      {/* Kun holati */}
      {period === 'day' && canRecord && (
        <Card size="sm">
          <CardContent className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            {branch === 'all' ? (
              <p className="text-sm text-muted-foreground">Кунни ёпиш учун филиални танланг.</p>
            ) : (
              <>
                <div className="flex items-center gap-2 text-sm">
                  {todayClosed ? <Lock className="size-4" /> : <LockOpen className="size-4" />}
                  <span>
                    {BRANCH_LABEL[branch]}: бугун {todayClosed ? 'ёпилган' : 'ҳали ёпилмаган'}
                  </span>
                  {todayClosed ? <Badge variant="secondary">Ёпилган</Badge> : <Badge variant="outline">Очиқ</Badge>}
                </div>
                {!todayClosed && (
                  <Button variant="outline" onClick={closeToday}>Кунни ёпиш</Button>
                )}
              </>
            )}
          </CardContent>
        </Card>
      )}

      {error && (
        <Card>
          <CardContent className="text-sm text-destructive">{error}</CardContent>
        </Card>
      )}

      {/* Kartochkalar */}
      <div className="grid gap-4 md:grid-cols-3">
        {loading || !summary ? (
          Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-28 rounded-xl" />)
        ) : (
          <>
            <Card>
              <CardHeader>
                <CardDescription>Жами чиқим</CardDescription>
                <CardTitle className="text-3xl tabular-nums">{fmt(summary.total)} сўм</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">{summary.count} та тўлов</CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardDescription>Энг катта тўлов</CardDescription>
                <CardTitle className="text-2xl tabular-nums">
                  {summary.maxPayment ? `${fmt(summary.maxPayment.amount)} сўм` : '—'}
                </CardTitle>
              </CardHeader>
              <CardContent className="truncate text-sm text-muted-foreground">
                {summary.maxPayment ? `${summary.maxPayment.payee} · ${summary.maxPayment.category}` : ''}
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardDescription>Қандай тўланди</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-1.5 text-sm">
                {summary.byMethod.length === 0 && <span className="text-muted-foreground">—</span>}
                {summary.byMethod.map((m) => (
                  <div key={m.method} className="flex justify-between">
                    <span>{METHOD_LABEL[m.method]}</span>
                    <span className="font-medium tabular-nums">{short(m.total)}</span>
                  </div>
                ))}
              </CardContent>
            </Card>
          </>
        )}
      </div>

      {summary && !loading && (
        <div className="rounded-lg border-l-4 border-primary bg-muted/50 px-4 py-3 text-sm">{verdict}</div>
      )}

      {/* Kategoriya va kimga */}
      {summary && !loading && (
        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Нимага кетди</CardTitle>
              <CardDescription>Босинг — рўйхат шу турга фильтрланади</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              {summary.byCategory.length === 0 && <p className="text-sm text-muted-foreground">Тўлов йўқ</p>}
              {summary.byCategory.map((c) => {
                const max = summary.byCategory[0]?.total || 1;
                const pct = Math.round((c.total / (summary.total || 1)) * 100);
                const active = category === c.category;
                return (
                  <button
                    key={c.category}
                    type="button"
                    onClick={() => setCategory(active ? 'all' : c.category)}
                    className={`flex flex-col gap-1 rounded-md p-1 text-left text-sm hover:bg-muted ${active ? 'font-semibold' : ''}`}
                  >
                    <span className="flex justify-between gap-2">
                      <span className="truncate">{c.category}</span>
                      <span className="tabular-nums">{short(c.total)} · {pct}%</span>
                    </span>
                    <span className="h-2 w-full overflow-hidden rounded bg-muted">
                      <span className="block h-full bg-primary" style={{ width: `${(c.total / max) * 100}%` }} />
                    </span>
                  </button>
                );
              })}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Кимга / қаерга</CardTitle>
              <CardDescription>Энг кўп олганлар</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableBody>
                  {summary.topPayees.map((p) => (
                    <TableRow key={p.payee}>
                      <TableCell className="max-w-[16rem] truncate">{p.payee}</TableCell>
                      <TableCell className="text-right tabular-nums">{fmt(p.total)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Tўловлар ro'yxati */}
      <Card>
        <CardHeader>
          <CardTitle>Ҳар бир тўлов</CardTitle>
          <CardDescription>
            {list ? `${list.count} та · жами ${fmt(list.total)} сўм` : 'Юкланмоқда…'}
            {list && list.count > list.items.length ? ` · кўрсатилган: ${list.items.length}` : ''}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading && !list ? (
            <div className="flex flex-col gap-2">
              {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-10" />)}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Вақт</TableHead>
                  <TableHead>Кимга / қаерга</TableHead>
                  <TableHead>Нима учун</TableHead>
                  <TableHead>Тур</TableHead>
                  <TableHead>Усул</TableHead>
                  <TableHead>Филиал</TableHead>
                  <TableHead className="text-right">Сумма</TableHead>
                  {canRecord && <TableHead className="w-20" />}
                </TableRow>
              </TableHeader>
              <TableBody>
                {list?.items.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={canRecord ? 8 : 7} className="text-center text-muted-foreground">
                      Тўлов топилмади
                    </TableCell>
                  </TableRow>
                )}
                {list?.items.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell className="whitespace-nowrap text-muted-foreground">{TASHKENT_TIME(p.paidAt)}</TableCell>
                    <TableCell>
                      <div className="flex flex-col">
                        <span>{p.payee}</span>
                        {p.approvedBy && <span className="text-xs text-muted-foreground">Рухсат: {p.approvedBy}</span>}
                      </div>
                    </TableCell>
                    <TableCell className="max-w-[16rem] truncate">{p.note ?? '—'}</TableCell>
                    <TableCell>{p.category}</TableCell>
                    <TableCell><Badge variant="secondary">{METHOD_LABEL[p.method]}</Badge></TableCell>
                    <TableCell>{BRANCH_LABEL[p.branchId] ?? p.branchId}</TableCell>
                    <TableCell className="text-right font-medium tabular-nums">
                      <div className="flex items-center justify-end gap-2">
                        {p.changedAfterClose && <Badge variant="destructive">Ёпилгандан кейин</Badge>}
                        {p.receiptUrl && <span title="Чек бор">📎</span>}
                        {fmt(p.amount)}
                      </div>
                    </TableCell>
                    {canRecord && (
                      <TableCell>
                        <div className="flex justify-end gap-1">
                          <Button variant="ghost" size="icon-sm" aria-label="Таҳрирлаш" onClick={() => openEdit(p)}>
                            <Pencil />
                          </Button>
                          <Button variant="ghost" size="icon-sm" aria-label="Бекор қилиш" onClick={() => setDeleting(p)}>
                            <Trash2 />
                          </Button>
                        </div>
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Yaratish / tahrirlash */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? 'Тўловни таҳрирлаш' : 'Янги тўлов'}</DialogTitle>
            <DialogDescription>Сумма, кимга ва тур мажбурий. Бемор исми ва ташхиси ёзилмайди.</DialogDescription>
          </DialogHeader>

          <div className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="pay-amount">Сумма (сўм)</Label>
              <Input
                id="pay-amount"
                inputMode="numeric"
                placeholder="0"
                value={form.amount}
                onChange={(e) => {
                  const digits = e.target.value.replace(/\D/g, '');
                  setForm({ ...form, amount: digits ? fmt(Number(digits)) : '' });
                }}
                className="text-lg tabular-nums"
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="pay-payee">Кимга / қаерга</Label>
              <Input id="pay-payee" value={form.payee} onChange={(e) => setForm({ ...form, payee: e.target.value })} placeholder="Масалан: «Медфарм» МЧЖ" />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="pay-note">Нима учун (қисқа)</Label>
              <Input id="pay-note" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder="Масалан: инсулин, 40 дона" />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label>Тур</Label>
                <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v ?? '' })}>
                  <SelectTrigger className="w-full"><SelectValue placeholder="Танланг" /></SelectTrigger>
                  <SelectContent>
                    {categories.map((c) => (
                      <SelectItem key={c.id} value={c.name}>{c.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label>Усул</Label>
                <Select value={form.method} onValueChange={(v) => setForm({ ...form, method: (v ?? 'CASH') as Method })}>
                  <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {(Object.keys(METHOD_LABEL) as Method[]).map((m) => (
                      <SelectItem key={m} value={m}>{METHOD_LABEL[m]}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label>Филиал</Label>
                <Select value={form.branchId} onValueChange={(v) => setForm({ ...form, branchId: v ?? form.branchId })}>
                  <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {BRANCHES.map((b) => (
                      <SelectItem key={b.id} value={b.id}>{b.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="pay-approved">Рухсат берди</Label>
                <Input id="pay-approved" value={form.approvedBy} onChange={(e) => setForm({ ...form, approvedBy: e.target.value })} placeholder="Директор (оғзаки)" />
              </div>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="pay-receipt">Чек ҳаволаси (ихтиёрий)</Label>
              <Textarea id="pay-receipt" rows={1} value={form.receiptUrl} onChange={(e) => setForm({ ...form, receiptUrl: e.target.value })} />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setFormOpen(false)} disabled={saving}>Бекор қилиш</Button>
            <Button onClick={save} disabled={saving}>{saving ? 'Сақланмоқда…' : 'Сақлаш'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* O'chirishni tasdiqlash */}
      <AlertDialog open={deleting !== null} onOpenChange={(o) => !o && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Тўловни бекор қиласизми?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleting ? `${deleting.payee} — ${fmt(deleting.amount)} сўм. Ёзув ўчирилмайди, жамидан чиқарилади ва аудит журналида қолади.` : ''}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Йўқ</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete}>Ҳа, бекор қилиш</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
