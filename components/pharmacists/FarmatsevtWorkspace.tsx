'use client';

import PharmacyProductsPanel from '@/components/pharmacy/PharmacyProductsPanel';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import { fetchClinicResource } from '@/lib/clinic-data/client';
import {
  PHARMACY_CATEGORY_DEFS,
  type PharmacyProduct,
} from '@/lib/pharmacy/types';
import { receiveSupplyOrderToStock } from '@/lib/supply/receive-order-client';
import {
  isAwaitingDepartmentReceipt,
  isPharmacySupplyOrder,
  SUPPLY_ORDER_STATUS_LABELS,
  type SupplyOrder,
} from '@/lib/supply/types';
import { cn } from '@/lib/utils';
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  ClipboardList,
  PackageCheck,
  PackagePlus,
  Pill,
  Plus,
  ShoppingCart,
  TrendingDown,
} from 'lucide-react';
import { startTransition, useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';

/* ------------------------------------------------------------------ */
/*  Sidebar                                                            */
/* ------------------------------------------------------------------ */

type SectionId = 'dorilar' | 'kamomat' | 'buyurtma' | 'hisobot';

const SECTIONS: { id: SectionId; label: string; icon: typeof Pill }[] = [
  { id: 'dorilar', label: 'Dorilar', icon: Pill },
  { id: 'kamomat', label: 'Kamomat', icon: TrendingDown },
  { id: 'buyurtma', label: 'Buyurtma', icon: ClipboardList },
  { id: 'hisobot', label: 'Hisobot', icon: BarChart3 },
];

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */

const LOW_STOCK_MAX = 5;
function isLowStock(p: PharmacyProduct): boolean {
  return Number(p.packageCount) <= LOW_STOCK_MAX;
}
function isOutOfStock(p: PharmacyProduct): boolean {
  return Number(p.packageCount) <= 0;
}

/* ------------------------------------------------------------------ */
/*  Component                                                          */
/* ------------------------------------------------------------------ */

export default function FarmatsevtWorkspace() {
  const [section, setSection] = useState<SectionId>('dorilar');
  const [pharmacistName, setPharmacistName] = useState('Farmatsevt');
  const [products, setProducts] = useState<PharmacyProduct[]>([]);
  const [orders, setOrders] = useState<SupplyOrder[]>([]);
  const [loadingMeta, setLoadingMeta] = useState(true);

  const [orderOpen, setOrderOpen] = useState(false);
  const [orderForm, setOrderForm] = useState({
    productName: '',
    quantity: '1',
    unit: 'dona',
    note: '',
  });
  const [receivingId, setReceivingId] = useState<string | null>(null);
  const [stockKey, setStockKey] = useState(0);
  const [orderedIds, setOrderedIds] = useState<Set<string>>(new Set());

  /* ---- data ---- */

  const loadMeta = useCallback(async () => {
    try {
      const [pRaw, oRaw, meRes] = await Promise.all([
        fetchClinicResource<PharmacyProduct[]>('pharmacy-products').catch(() => []),
        fetchClinicResource<SupplyOrder[]>('supply-orders').catch(() => []),
        fetch('/api/auth/me', { credentials: 'include', cache: 'no-store' }),
      ]);
      const me = (await meRes.json().catch(() => ({}))) as { fullName?: string };
      if (typeof me.fullName === 'string' && me.fullName.trim())
        setPharmacistName(me.fullName.trim());
      startTransition(() => {
        setProducts(Array.isArray(pRaw) ? pRaw : []);
        setOrders(
          (Array.isArray(oRaw) ? oRaw : [])
            .filter(isPharmacySupplyOrder)
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
        );
        setLoadingMeta(false);
      });
    } catch {
      setLoadingMeta(false);
    }
  }, []);

  useEffect(() => void loadMeta(), [loadMeta]);
  useEffect(() => {
    const h = () => void loadMeta();
    window.addEventListener('focus', h);
    return () => window.removeEventListener('focus', h);
  }, [loadMeta]);

  /* ---- computed ---- */

  const lowStock = useMemo(
    () =>
      products
        .filter((p) => isLowStock(p) && !orderedIds.has(p.id))
        .sort((a, b) => Number(a.packageCount) - Number(b.packageCount)),
    [products, orderedIds],
  );
  const outCount = useMemo(() => lowStock.filter(isOutOfStock).length, [lowStock]);
  const awaitingReceipt = useMemo(() => orders.filter(isAwaitingDepartmentReceipt), [orders]);
  const newOrdersCount = useMemo(() => orders.filter((o) => o.status === 'yangi').length, [orders]);

  /* ---- actions ---- */

  async function receiveOrder(id: string) {
    setReceivingId(id);
    try {
      const r = await receiveSupplyOrderToStock(id);
      if (!r.ok) { toast.error(r.error); return; }
      toast.success('Omborga qabul qilindi');
      setStockKey((k) => k + 1);
      await loadMeta();
    } finally { setReceivingId(null); }
  }

  function openOrder(p?: PharmacyProduct) {
    const qty = p && isOutOfStock(p) ? '10' : p ? String(Math.max(5, LOW_STOCK_MAX * 2 - Number(p.packageCount))) : '1';
    setOrderForm({
      productName: p?.name ?? '',
      quantity: qty,
      unit: p?.unit?.trim() || 'dona',
      note: p ? (isOutOfStock(p) ? 'Qoldiq tugagan' : `Qoldiq: ${p.packageCount} ${p.unit || 'dona'}`) : '',
    });
    setOrderOpen(true);
  }

  async function submitOrder() {
    const name = orderForm.productName.trim();
    const qty = Number(orderForm.quantity);
    if (!name) { toast.error('Mahsulot nomini kiriting'); return; }
    if (!Number.isFinite(qty) || qty <= 0) { toast.error('Miqdor xato'); return; }
    try {
      const res = await fetch('/api/supply/orders', {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productName: name, quantity: qty,
          unit: orderForm.unit.trim() || 'dona',
          note: orderForm.note.trim(),
          requestedBy: `Dorixona \u00B7 ${pharmacistName}`,
          source: 'pharmacy',
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string; order?: SupplyOrder };
      if (!res.ok) { toast.error(data.error || 'Saqlanmadi'); return; }
      if (data.order) {
        setOrders((prev) => [data.order!, ...prev.filter((o) => o.id !== data.order!.id)].sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
      } else { await loadMeta(); }
      const match = products.find((p) => p.name.trim().toLowerCase() === name.toLowerCase());
      if (match) setOrderedIds((s) => new Set([...s, match.id]));
      toast.success('Buyurtma yuborildi');
      setOrderOpen(false);
    } catch { toast.error('Tarmoq xatosi'); }
  }

  /* ---- badge ---- */
  function badge(id: SectionId): number | null {
    if (id === 'kamomat' && lowStock.length > 0) return lowStock.length;
    if (id === 'buyurtma' && newOrdersCount > 0) return newOrdersCount;
    return null;
  }

  /* ================================================================ */
  /*  RENDER                                                           */
  /* ================================================================ */

  return (
    <>
      <div className="flex h-full">
        {/* ═══════ SIDEBAR (desktop) ═══════ */}
        <aside className="hidden w-44 shrink-0 flex-col border-r border-slate-800/60 bg-slate-900/80 md:flex">
          <nav className="flex flex-col gap-0.5 px-2 py-3">
            {SECTIONS.map((s) => {
              const I = s.icon;
              const b = badge(s.id);
              const on = section === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSection(s.id)}
                  className={cn(
                    'group flex items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[12px] font-medium transition-all',
                    on
                      ? 'bg-emerald-600 text-white shadow shadow-emerald-700/40'
                      : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200',
                  )}>
                  <I className={cn('size-3.5', on ? 'text-white' : 'text-slate-500 group-hover:text-emerald-400')} />
                  <span className="flex-1">{s.label}</span>
                  {b != null && (
                    <span className={cn(
                      'inline-flex min-w-[18px] items-center justify-center rounded-full px-1 text-[9px] font-bold leading-none',
                      on ? 'bg-white/20 text-white' : 'bg-amber-500/20 text-amber-400',
                    )}>{b}</span>
                  )}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* ═══════ MOBILE NAV ═══════ */}
        <div className="sticky top-11 z-20 flex w-full gap-0.5 overflow-x-auto border-b border-slate-800/60 bg-slate-900/90 px-2 py-1.5 backdrop-blur md:hidden">
          {SECTIONS.map((s) => {
            const I = s.icon;
            const b = badge(s.id);
            const on = section === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setSection(s.id)}
                className={cn(
                  'flex shrink-0 items-center gap-1 rounded-md px-2.5 py-1.5 text-[11px] font-semibold transition',
                  on ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:bg-slate-800',
                )}>
                <I className="size-3" />
                {s.label}
                {b != null && (
                  <span className={cn(
                    'ml-0.5 inline-flex min-w-[14px] items-center justify-center rounded-full px-0.5 text-[9px] font-bold',
                    on ? 'bg-white/20 text-white' : 'bg-amber-500/20 text-amber-400',
                  )}>{b}</span>
                )}
              </button>
            );
          })}
        </div>

        {/* ═══════ MAIN ═══════ */}
        <main className="min-w-0 flex-1 overflow-y-auto bg-slate-950 p-3 md:p-4">
          {/* ──── DORILAR ──── */}
          {section === 'dorilar' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-slate-200">Mahsulotlar katalogi</h2>
                <Button type="button" variant="outline" size="sm"
                  className="h-7 gap-1 rounded-md border-slate-700 bg-slate-900 text-[11px] text-slate-300 hover:bg-slate-800"
                  onClick={() => openOrder()}>
                  <PackagePlus className="size-3" />
                  Buyurtma berish
                </Button>
              </div>

              {/* Qabul qilish banneri */}
              {!loadingMeta && awaitingReceipt.length > 0 && (
                <div className="rounded-lg border border-emerald-800/50 bg-emerald-950/60 p-2.5 text-[11px]">
                  <div className="mb-2 flex items-center gap-1.5 text-emerald-400">
                    <PackageCheck className="size-3.5" />
                    <span className="font-semibold">Omborga qabul qiling</span>
                  </div>
                  <div className="space-y-1.5">
                    {awaitingReceipt.map((o) => (
                      <div key={o.id} className="flex items-center justify-between gap-2 rounded-md bg-slate-900/80 px-2.5 py-1.5 ring-1 ring-emerald-800/30">
                        <div className="min-w-0">
                          <span className="text-[11px] font-medium text-slate-200">{o.productName}</span>
                          <span className="ml-1.5 text-[10px] text-slate-500">{o.quantity} {o.unit}</span>
                        </div>
                        <Button type="button" size="sm" disabled={receivingId === o.id}
                          className="h-6 gap-1 rounded-md bg-emerald-600 px-2 text-[10px] hover:bg-emerald-500"
                          onClick={() => void receiveOrder(o.id)}>
                          <CheckCircle2 className="size-3" />
                          {receivingId === o.id ? 'Qabul\u2026' : 'Qabul'}
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <PharmacyProductsPanel key={stockKey} />
            </div>
          )}

          {/* ──── KAMOMAT ──── */}
          {section === 'kamomat' && (
            <div className="space-y-3">
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="text-sm font-semibold text-slate-200">
                  Kam qolgan dorilar
                  {outCount > 0 && <span className="ml-1.5 text-[11px] font-normal text-red-400">{outCount} ta tugagan</span>}
                </h2>
                <span className="text-[11px] text-slate-500">{lowStock.length} ta</span>
              </div>

              {loadingMeta ? (
                <p className="py-16 text-center text-[11px] text-slate-600">Yuklanmoqda\u2026</p>
              ) : lowStock.length === 0 ? (
                <div className="flex flex-col items-center gap-2 rounded-lg border border-emerald-800/40 bg-emerald-950/40 py-14">
                  <CheckCircle2 className="size-6 text-emerald-500" />
                  <p className="text-[12px] font-medium text-emerald-400">Barcha dorilar yetarli</p>
                </div>
              ) : (
                <div className="overflow-hidden rounded-lg border border-slate-800/60 bg-slate-900/50">
                  <Table>
                    <TableHeader>
                      <TableRow className="border-slate-800/60 hover:bg-transparent">
                        <TableHead className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Nomi</TableHead>
                        <TableHead className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Kategoriya</TableHead>
                        <TableHead className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Qoldiq</TableHead>
                        <TableHead className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Holat</TableHead>
                        <TableHead className="text-right text-[10px] font-semibold uppercase tracking-wider text-slate-500">Amal</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {lowStock.map((p) => (
                        <TableRow key={p.id} className="border-slate-800/40">
                          <TableCell className="text-[11px] font-medium text-slate-200">{p.name}</TableCell>
                          <TableCell className="text-[10px] text-slate-500">
                            {PHARMACY_CATEGORY_DEFS.find((c) => c.id === p.category)?.label ?? '\u2014'}
                          </TableCell>
                          <TableCell>
                            <span className={cn('text-[11px] font-semibold tabular-nums', isOutOfStock(p) ? 'text-red-400' : 'text-amber-400')}>
                              {p.packageCount} {p.unit || 'dona'}
                            </span>
                          </TableCell>
                          <TableCell>
                            <span className={cn(
                              'inline-flex rounded px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide',
                              isOutOfStock(p) ? 'bg-red-500/15 text-red-400' : 'bg-amber-500/15 text-amber-400',
                            )}>
                              {isOutOfStock(p) ? 'Tugagan' : 'Kam'}
                            </span>
                          </TableCell>
                          <TableCell className="text-right">
                            <Button type="button" size="sm"
                              className="h-6 gap-1 rounded-md bg-emerald-600 px-2 text-[10px] hover:bg-emerald-500"
                              onClick={() => openOrder(p)}>
                              <ShoppingCart className="size-3" />
                              Buyurtma
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </div>
          )}

          {/* ──── BUYURTMA ──── */}
          {section === 'buyurtma' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-slate-200">Buyurtmalar</h2>
                <Button type="button" size="sm"
                  className="h-7 gap-1 rounded-md bg-emerald-600 text-[11px] hover:bg-emerald-500"
                  onClick={() => openOrder()}>
                  <Plus className="size-3" />
                  Yangi
                </Button>
              </div>

              {/* Qabul qilish */}
              {!loadingMeta && awaitingReceipt.length > 0 && (
                <div className="rounded-lg border border-emerald-800/50 bg-emerald-950/60 p-2.5 text-[11px]">
                  <div className="mb-2 flex items-center gap-1.5 text-emerald-400">
                    <PackageCheck className="size-3.5" />
                    <span className="font-semibold">Sotib olingan \u2014 qabul qiling</span>
                  </div>
                  <div className="space-y-1.5">
                    {awaitingReceipt.map((o) => (
                      <div key={o.id} className="flex items-center justify-between gap-2 rounded-md bg-slate-900/80 px-2.5 py-1.5 ring-1 ring-emerald-800/30">
                        <span className="text-[11px] font-medium text-slate-200">{o.productName} <span className="text-slate-500">{o.quantity} {o.unit}</span></span>
                        <Button type="button" size="sm" disabled={receivingId === o.id}
                          className="h-6 gap-1 rounded-md bg-emerald-600 px-2 text-[10px] hover:bg-emerald-500"
                          onClick={() => void receiveOrder(o.id)}>
                          <CheckCircle2 className="size-3" />
                          {receivingId === o.id ? '\u2026' : 'Qabul'}
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="overflow-hidden rounded-lg border border-slate-800/60 bg-slate-900/50">
                {loadingMeta ? (
                  <p className="py-16 text-center text-[11px] text-slate-600">Yuklanmoqda\u2026</p>
                ) : orders.length === 0 ? (
                  <p className="py-16 text-center text-[11px] text-slate-600">Buyurtma yo\u2018q</p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow className="border-slate-800/60 hover:bg-transparent">
                        <TableHead className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Mahsulot</TableHead>
                        <TableHead className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Miqdor</TableHead>
                        <TableHead className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Holat</TableHead>
                        <TableHead className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Sana</TableHead>
                        <TableHead className="text-right text-[10px] font-semibold uppercase tracking-wider text-slate-500">Amal</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {orders.map((o) => (
                        <TableRow key={o.id} className="border-slate-800/40">
                          <TableCell>
                            <p className="text-[11px] font-medium text-slate-200">{o.productName}</p>
                            {o.note && <p className="text-[10px] text-slate-500">{o.note}</p>}
                          </TableCell>
                          <TableCell className="text-[11px] tabular-nums text-slate-400">{o.quantity} {o.unit}</TableCell>
                          <TableCell>
                            <span className={cn(
                              'inline-flex rounded px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide',
                              o.status === 'sotib_olindi' ? 'bg-emerald-500/15 text-emerald-400'
                              : o.status === 'omborda' ? 'bg-sky-500/15 text-sky-400'
                              : o.status === 'bekor' ? 'bg-red-500/15 text-red-400'
                              : 'bg-slate-700/50 text-slate-400',
                            )}>
                              {SUPPLY_ORDER_STATUS_LABELS[o.status] ?? o.status}
                            </span>
                          </TableCell>
                          <TableCell className="text-[10px] tabular-nums text-slate-500">
                            {new Date(o.createdAt).toLocaleString('uz-UZ')}
                          </TableCell>
                          <TableCell className="text-right">
                            {isAwaitingDepartmentReceipt(o) && (
                              <Button type="button" size="sm" disabled={receivingId === o.id}
                                className="h-6 gap-1 rounded-md bg-emerald-600 px-2 text-[10px] hover:bg-emerald-500"
                                onClick={() => void receiveOrder(o.id)}>
                                <CheckCircle2 className="size-3" />
                                Qabul
                              </Button>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </div>
            </div>
          )}

          {/* ──── HISOBOT ──── */}
          {section === 'hisobot' && (
            <div className="space-y-3">
              <h2 className="text-sm font-semibold text-slate-200">Hisobot</h2>

              {/* Kartalar */}
              <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
                <StatCard label="Jami dorilar" value={products.length} accent="emerald" />
                <StatCard label="Kam qolgan" value={lowStock.length} accent={lowStock.length > 0 ? 'amber' : 'emerald'} />
                <StatCard label="Tugagan" value={outCount} accent={outCount > 0 ? 'red' : 'emerald'} />
                <StatCard label="Buyurtmalar" value={orders.length} accent="sky" />
              </div>

              <div className="grid gap-2 sm:grid-cols-2">
                {/* Buyurtma holatlari */}
                <div className="rounded-lg border border-slate-800/60 bg-slate-900/50 p-3">
                  <h3 className="mb-2 text-[11px] font-semibold text-slate-400">Buyurtma holatlari</h3>
                  <ul className="space-y-1">
                    {(['yangi', 'qabul_qilindi', 'sotib_olindi', 'omborda', 'bekor'] as const).map((st) => {
                      const c = orders.filter((o) => o.status === st).length;
                      return (
                        <li key={st} className="flex items-center justify-between text-[11px]">
                          <span className="text-slate-500">{SUPPLY_ORDER_STATUS_LABELS[st]}</span>
                          <span className="font-semibold tabular-nums text-slate-300">{c}</span>
                        </li>
                      );
                    })}
                  </ul>
                </div>

                {/* Kategoriya */}
                <div className="rounded-lg border border-slate-800/60 bg-slate-900/50 p-3">
                  <h3 className="mb-2 text-[11px] font-semibold text-slate-400">Kategoriyalar</h3>
                  <ul className="space-y-1">
                    {PHARMACY_CATEGORY_DEFS.map((c) => {
                      const cnt = products.filter((p) => p.category === c.id).length;
                      return (
                        <li key={c.id} className="flex items-center justify-between text-[11px]">
                          <span className="text-slate-500">{c.label}</span>
                          <span className="font-semibold tabular-nums text-slate-300">{cnt}</span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* ═══════ ORDER DIALOG ═══════ */}
      <Dialog open={orderOpen} onOpenChange={setOrderOpen}>
        <DialogContent className="border-slate-800 bg-slate-900 sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-sm text-slate-100">Buyurtma berish</DialogTitle>
          </DialogHeader>
          <div className="grid gap-2.5 py-1 text-[12px]">
            <div className="grid gap-1">
              <Label className="text-[11px] text-slate-400">Dori / mahsulot</Label>
              <Input value={orderForm.productName} list="ph-names"
                className="h-8 rounded-md border-slate-700 bg-slate-800 text-[12px] text-slate-200"
                placeholder="Masalan: Metformin 500"
                onChange={(e) => setOrderForm((f) => ({ ...f, productName: e.target.value }))} />
              <datalist id="ph-names">{products.map((p) => <option key={p.id} value={p.name} />)}</datalist>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="grid gap-1">
                <Label className="text-[11px] text-slate-400">Miqdor</Label>
                <Input type="number" min={1} step="1" value={orderForm.quantity}
                  className="h-8 rounded-md border-slate-700 bg-slate-800 text-[12px] text-slate-200"
                  onChange={(e) => setOrderForm((f) => ({ ...f, quantity: e.target.value }))} />
              </div>
              <div className="grid gap-1">
                <Label className="text-[11px] text-slate-400">Birlik</Label>
                <Input value={orderForm.unit} placeholder="dona"
                  className="h-8 rounded-md border-slate-700 bg-slate-800 text-[12px] text-slate-200"
                  onChange={(e) => setOrderForm((f) => ({ ...f, unit: e.target.value }))} />
              </div>
            </div>
            <div className="grid gap-1">
              <Label className="text-[11px] text-slate-400">Izoh</Label>
              <Textarea value={orderForm.note} rows={2} placeholder="Ixtiyoriy"
                className="rounded-md border-slate-700 bg-slate-800 text-[12px] text-slate-200"
                onChange={(e) => setOrderForm((f) => ({ ...f, note: e.target.value }))} />
            </div>
          </div>
          <DialogFooter className="gap-1.5">
            <Button type="button" variant="outline" size="sm"
              className="h-7 rounded-md border-slate-700 text-[11px] text-slate-400 hover:bg-slate-800"
              onClick={() => setOrderOpen(false)}>
              Bekor
            </Button>
            <Button type="button" size="sm"
              className="h-7 rounded-md bg-emerald-600 text-[11px] hover:bg-emerald-500"
              onClick={() => void submitOrder()}>
              Yuborish
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

/* ------------------------------------------------------------------ */
/*  Stat card                                                          */
/* ------------------------------------------------------------------ */

function StatCard({ label, value, accent }: { label: string; value: number; accent: 'emerald' | 'amber' | 'red' | 'sky' }) {
  const ring = {
    emerald: 'border-emerald-800/40 bg-emerald-950/40',
    amber: 'border-amber-800/40 bg-amber-950/40',
    red: 'border-red-800/40 bg-red-950/40',
    sky: 'border-sky-800/40 bg-sky-950/40',
  };
  const text = { emerald: 'text-emerald-400', amber: 'text-amber-400', red: 'text-red-400', sky: 'text-sky-400' };
  return (
    <div className={cn('rounded-lg border p-3', ring[accent])}>
      <p className="text-[10px] font-medium uppercase tracking-wider text-slate-500">{label}</p>
      <p className={cn('mt-0.5 text-2xl font-bold tabular-nums', text[accent])}>{value}</p>
    </div>
  );
}
