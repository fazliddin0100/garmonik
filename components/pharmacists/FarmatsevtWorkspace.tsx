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
/*  Sidebar bo'limlari                                                 */
/* ------------------------------------------------------------------ */

type SectionId = 'dorilar' | 'kamomat' | 'buyurtma' | 'hisobot';

const SECTIONS: { id: SectionId; label: string; icon: typeof Pill }[] = [
  { id: 'dorilar', label: 'Dorilar', icon: Pill },
  { id: 'kamomat', label: 'Kamomat', icon: TrendingDown },
  { id: 'buyurtma', label: 'Buyurtma', icon: ClipboardList },
  { id: 'hisobot', label: 'Hisobot', icon: BarChart3 },
];

/* ------------------------------------------------------------------ */
/*  Yordamchi funksiyalar                                              */
/* ------------------------------------------------------------------ */

/** Quti soni shu qiymatdan past yoki teng — kam qolgan */
const LOW_STOCK_MAX = 5;

function isLowStock(p: PharmacyProduct): boolean {
  return Number(p.packageCount) <= LOW_STOCK_MAX;
}

function isOutOfStock(p: PharmacyProduct): boolean {
  return Number(p.packageCount) <= 0;
}

/* ------------------------------------------------------------------ */
/*  Asosiy komponent                                                   */
/* ------------------------------------------------------------------ */

export default function FarmatsevtWorkspace() {
  const [activeSection, setActiveSection] = useState<SectionId>('dorilar');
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

  /** Buyurtma berilgan dorining id lari — kamomat jadvalidan chiqarish uchun */
  const [orderedProductIds, setOrderedProductIds] = useState<Set<string>>(
    new Set(),
  );

  /* ---- ma'lumotlarni yuklash ---- */

  const loadMeta = useCallback(async () => {
    try {
      const [productsRaw, ordersRaw, meRes] = await Promise.all([
        fetchClinicResource<PharmacyProduct[]>('pharmacy-products').catch(
          () => [],
        ),
        fetchClinicResource<SupplyOrder[]>('supply-orders').catch(() => []),
        fetch('/api/auth/me', { credentials: 'include', cache: 'no-store' }),
      ]);
      const me = (await meRes.json().catch(() => ({}))) as {
        fullName?: string;
      };
      if (typeof me.fullName === 'string' && me.fullName.trim()) {
        setPharmacistName(me.fullName.trim());
      }
      const nextProducts = Array.isArray(productsRaw) ? productsRaw : [];
      const nextOrders = (Array.isArray(ordersRaw) ? ordersRaw : [])
        .filter(isPharmacySupplyOrder)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      startTransition(() => {
        setProducts(nextProducts);
        setOrders(nextOrders);
        setLoadingMeta(false);
      });
    } catch {
      setLoadingMeta(false);
      toast.error('Ma\u2019lumotlar yuklanmadi');
    }
  }, []);

  useEffect(() => {
    void loadMeta();
  }, [loadMeta]);

  useEffect(() => {
    const onFocus = () => {
      void loadMeta();
    };
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [loadMeta]);

  /* ---- hisoblash ---- */

  const lowStock = useMemo(
    () =>
      products
        .filter((p) => isLowStock(p) && !orderedProductIds.has(p.id))
        .sort((a, b) => Number(a.packageCount) - Number(b.packageCount)),
    [products, orderedProductIds],
  );

  const outCount = useMemo(
    () => lowStock.filter(isOutOfStock).length,
    [lowStock],
  );

  const awaitingReceipt = useMemo(
    () => orders.filter(isAwaitingDepartmentReceipt),
    [orders],
  );

  const newOrdersCount = useMemo(
    () => orders.filter((o) => o.status === 'yangi').length,
    [orders],
  );

  /* ---- buyurtma qabul qilish ---- */

  async function receiveOrder(orderId: string) {
    setReceivingId(orderId);
    try {
      const result = await receiveSupplyOrderToStock(orderId);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success('Dori omborga qo\u2019shildi');
      setStockKey((k) => k + 1);
      await loadMeta();
    } finally {
      setReceivingId(null);
    }
  }

  /* ---- buyurtma dialog ---- */

  function openOrderFromProduct(p?: PharmacyProduct) {
    const qty =
      p && isOutOfStock(p) ? '10'
      : p ? String(Math.max(5, LOW_STOCK_MAX * 2 - Number(p.packageCount)))
      : '1';
    setOrderForm({
      productName: p?.name ?? '',
      quantity: qty,
      unit: p?.unit?.trim() || 'dona',
      note:
        p ?
          isOutOfStock(p) ?
            'Dorixona: qoldiq tugagan'
          : `Dorixona qoldig'i: ${p.packageCount} ${p.unit || 'dona'}`
        : '',
    });
    setOrderOpen(true);
  }

  async function submitOrder() {
    const productName = orderForm.productName.trim();
    const quantity = Number(orderForm.quantity);
    if (!productName) {
      toast.error('Dori / mahsulot nomini kiriting');
      return;
    }
    if (!Number.isFinite(quantity) || quantity <= 0) {
      toast.error('Miqdor noto\u2019g\u2019ri');
      return;
    }

    try {
      const res = await fetch('/api/supply/orders', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productName,
          quantity,
          unit: orderForm.unit.trim() || 'dona',
          note: orderForm.note.trim(),
          requestedBy: `Dorixona · ${pharmacistName}`,
          source: 'pharmacy',
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        order?: SupplyOrder;
      };
      if (!res.ok) {
        toast.error(data.error || 'Buyurtma saqlanmadi');
        return;
      }
      if (data.order) {
        setOrders((prev) =>
          [data.order!, ...prev.filter((o) => o.id !== data.order!.id)].sort(
            (a, b) => b.createdAt.localeCompare(a.createdAt),
          ),
        );
      } else {
        await loadMeta();
      }

      /* Buyurtma berilgan mahsulotni kamomat jadvalidan chiqarish */
      const matchedProduct = products.find(
        (p) => p.name.trim().toLowerCase() === productName.toLowerCase(),
      );
      if (matchedProduct) {
        setOrderedProductIds((prev) => new Set([...prev, matchedProduct.id]));
      }

      toast.success('Buyurtma Ta\u2019minot xodimiga yuborildi');
      setOrderOpen(false);
    } catch {
      toast.error('Buyurtma saqlanmadi');
    }
  }

  /* ---- Sidebar badge hisoblagichlari ---- */

  function sectionBadge(id: SectionId): number | null {
    if (id === 'kamomat') return lowStock.length > 0 ? lowStock.length : null;
    if (id === 'buyurtma') return newOrdersCount > 0 ? newOrdersCount : null;
    return null;
  }

  /* ================================================================ */
  /*  RENDER                                                           */
  /* ================================================================ */

  return (
    <>
      <div className="flex min-h-[calc(100dvh-6rem)] gap-0">
        {/* ---- CHAP SIDEBAR (desktop) ---- */}
        <aside className="hidden w-56 shrink-0 flex-col border-r border-emerald-100/80 bg-white/60 backdrop-blur-sm md:flex">
          <nav className="flex flex-1 flex-col gap-1 px-3 py-4">
            {SECTIONS.map((s) => {
              const Icon = s.icon;
              const badge = sectionBadge(s.id);
              const active = activeSection === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setActiveSection(s.id)}
                  className={cn(
                    'group flex items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium transition-all',
                    active
                      ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/25'
                      : 'text-slate-600 hover:bg-emerald-50 hover:text-emerald-800',
                  )}>
                  <Icon
                    className={cn(
                      'size-4 shrink-0',
                      active ? 'text-white' : 'text-slate-400 group-hover:text-emerald-600',
                    )}
                  />
                  <span className="flex-1">{s.label}</span>
                  {badge != null && (
                    <span
                      className={cn(
                        'inline-flex min-w-5 items-center justify-center rounded-full px-1.5 text-[10px] font-bold',
                        active
                          ? 'bg-white/25 text-white'
                          : 'bg-amber-100 text-amber-800',
                      )}>
                      {badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* ---- MOBIL NAV (horizontal) ---- */}
        <div className="sticky top-14 z-20 flex w-full gap-1 overflow-x-auto border-b border-emerald-100/80 bg-white/80 px-3 py-2 backdrop-blur-sm md:hidden">
          {SECTIONS.map((s) => {
            const Icon = s.icon;
            const badge = sectionBadge(s.id);
            const active = activeSection === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setActiveSection(s.id)}
                className={cn(
                  'flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition',
                  active
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-emerald-50',
                )}>
                <Icon className="size-3.5" />
                {s.label}
                {badge != null && (
                  <span
                    className={cn(
                      'ml-0.5 inline-flex min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold',
                      active
                        ? 'bg-white/25 text-white'
                        : 'bg-amber-100 text-amber-800',
                    )}>
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* ---- ASOSIY KONTENT ---- */}
        <main className="min-w-0 flex-1 px-4 py-5 md:px-6 md:py-6">
          {/* ======== DORILAR ======== */}
          {activeSection === 'dorilar' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold text-slate-900">
                    Dorixona mahsulotlari
                  </h2>
                  <p className="mt-1 text-sm text-slate-600">
                    Dorilar katalogi — qo'shish, tahrirlash, o'chirish
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  className="rounded-xl border-emerald-200"
                  onClick={() => openOrderFromProduct()}>
                  <PackagePlus className="size-4" />
                  Ta&apos;minotga buyurtma
                </Button>
              </div>

              {/* Omborga qabul qilish banneri */}
              {!loadingMeta && awaitingReceipt.length > 0 && (
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50/80 p-4 text-sm text-emerald-950 shadow-sm">
                  <div className="mb-3 flex items-center gap-2">
                    <PackageCheck className="size-5 text-emerald-700" />
                    <div>
                      <p className="font-semibold">
                        Ta&apos;minot sotib oldi — omborga qabul qiling
                      </p>
                      <p className="text-xs text-emerald-800/80">
                        Qabul qilgach miqdor dorixona qoldig&apos;iga
                        qo&apos;shiladi
                      </p>
                    </div>
                  </div>
                  <ul className="space-y-2">
                    {awaitingReceipt.map((o) => (
                      <li
                        key={`recv-${o.id}`}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-white px-3 py-2.5 ring-1 ring-emerald-100">
                        <div>
                          <p className="font-medium text-slate-800">
                            {o.productName}
                          </p>
                          <p className="text-xs text-slate-500">
                            {o.quantity} {o.unit}
                          </p>
                        </div>
                        <Button
                          type="button"
                          size="sm"
                          className="h-9 gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700"
                          disabled={receivingId === o.id}
                          onClick={() => void receiveOrder(o.id)}>
                          <CheckCircle2 className="size-3.5" />
                          {receivingId === o.id ?
                            'Qabul…'
                          : 'Omborga qabul qildim'}
                        </Button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <PharmacyProductsPanel key={stockKey} />
            </div>
          )}

          {/* ======== KAMOMAT ======== */}
          {activeSection === 'kamomat' && (
            <div className="space-y-5">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  Kam qolgan dorilar
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  Qoldig&apos;i {LOW_STOCK_MAX} ta yoki kamroq bo&apos;lgan
                  dorilar.{' '}
                  {outCount > 0 && (
                    <span className="font-semibold text-red-700">
                      {outCount} ta tugagan!
                    </span>
                  )}
                </p>
              </div>

              {loadingMeta ? (
                <p className="py-12 text-center text-sm text-slate-500">
                  Yuklanmoqda…
                </p>
              ) : lowStock.length === 0 ? (
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50/80 px-6 py-12 text-center">
                  <CheckCircle2 className="mx-auto mb-3 size-8 text-emerald-500" />
                  <p className="font-medium text-emerald-800">
                    Barcha dorilar yetarli miqdorda
                  </p>
                  <p className="mt-1 text-sm text-emerald-700/70">
                    Kamomat topilmadi
                  </p>
                </div>
              ) : (
                <div className="overflow-hidden rounded-2xl border border-amber-100 bg-white shadow-sm">
                  <Table>
                    <TableHeader>
                      <TableRow className="hover:bg-transparent">
                        <TableHead>Dori nomi</TableHead>
                        <TableHead>Kategoriya</TableHead>
                        <TableHead>Qoldiq</TableHead>
                        <TableHead>Holat</TableHead>
                        <TableHead className="text-right">Amal</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {lowStock.map((p) => (
                        <TableRow key={p.id}>
                          <TableCell>
                            <p className="font-medium text-slate-800">
                              {p.name}
                            </p>
                          </TableCell>
                          <TableCell className="text-xs text-slate-500">
                            {PHARMACY_CATEGORY_DEFS.find(
                              (c) => c.id === p.category,
                            )?.label ?? '—'}
                          </TableCell>
                          <TableCell>
                            <span
                              className={cn(
                                'font-semibold tabular-nums',
                                isOutOfStock(p)
                                  ? 'text-red-700'
                                  : 'text-amber-700',
                              )}>
                              {p.packageCount} {p.unit || 'dona'}
                            </span>
                          </TableCell>
                          <TableCell>
                            <span
                              className={cn(
                                'inline-flex rounded-full px-2 py-0.5 text-xs font-medium',
                                isOutOfStock(p)
                                  ? 'bg-red-100 text-red-800'
                                  : 'bg-amber-100 text-amber-800',
                              )}>
                              {isOutOfStock(p) ? 'Tugagan' : 'Kam qolgan'}
                            </span>
                          </TableCell>
                          <TableCell className="text-right">
                            <Button
                              type="button"
                              size="sm"
                              className="h-8 shrink-0 gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700"
                              onClick={() => openOrderFromProduct(p)}>
                              <ShoppingCart className="size-3.5" />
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

          {/* ======== BUYURTMA ======== */}
          {activeSection === 'buyurtma' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold text-slate-900">
                    Buyurtmalar
                  </h2>
                  <p className="mt-1 text-sm text-slate-600">
                    Ta&apos;minot xodimiga yuborilgan buyurtmalar tarixi
                  </p>
                </div>
                <Button
                  type="button"
                  className="rounded-xl bg-emerald-600 hover:bg-emerald-700"
                  onClick={() => openOrderFromProduct()}>
                  <Plus className="size-4" />
                  Yangi buyurtma
                </Button>
              </div>

              {/* Omborga kutayotgan qabul */}
              {!loadingMeta && awaitingReceipt.length > 0 && (
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50/80 p-4 text-sm text-emerald-950 shadow-sm">
                  <div className="mb-3 flex items-center gap-2">
                    <PackageCheck className="size-5 text-emerald-700" />
                    <p className="font-semibold">
                      Sotib olingan — omborga qabul qiling
                    </p>
                  </div>
                  <ul className="space-y-2">
                    {awaitingReceipt.map((o) => (
                      <li
                        key={`recv-${o.id}`}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-white px-3 py-2.5 ring-1 ring-emerald-100">
                        <div>
                          <p className="font-medium text-slate-800">
                            {o.productName}
                          </p>
                          <p className="text-xs text-slate-500">
                            {o.quantity} {o.unit}
                          </p>
                        </div>
                        <Button
                          type="button"
                          size="sm"
                          className="h-9 gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700"
                          disabled={receivingId === o.id}
                          onClick={() => void receiveOrder(o.id)}>
                          <CheckCircle2 className="size-3.5" />
                          {receivingId === o.id ?
                            'Qabul…'
                          : 'Omborga qabul qildim'}
                        </Button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="overflow-hidden rounded-2xl border border-emerald-100 bg-white shadow-sm">
                {loadingMeta ? (
                  <p className="px-4 py-12 text-center text-sm text-slate-500">
                    Yuklanmoqda…
                  </p>
                ) : orders.length === 0 ? (
                  <p className="px-4 py-12 text-center text-sm text-slate-500">
                    Hali Ta&apos;minotga yuborilgan buyurtma yo&apos;q.
                  </p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow className="hover:bg-transparent">
                        <TableHead>Mahsulot</TableHead>
                        <TableHead>Miqdor</TableHead>
                        <TableHead>Holat</TableHead>
                        <TableHead>Sana</TableHead>
                        <TableHead className="text-right">Amal</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {orders.map((o) => (
                        <TableRow key={o.id}>
                          <TableCell>
                            <p className="font-medium text-slate-800">
                              {o.productName}
                            </p>
                            {o.note && (
                              <p className="text-xs text-slate-500">
                                {o.note}
                              </p>
                            )}
                          </TableCell>
                          <TableCell className="text-sm">
                            {o.quantity} {o.unit}
                          </TableCell>
                          <TableCell>
                            <span
                              className={cn(
                                'inline-flex rounded-full px-2 py-0.5 text-xs font-medium',
                                o.status === 'sotib_olindi'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : o.status === 'omborda'
                                    ? 'bg-sky-100 text-sky-800'
                                    : 'bg-slate-100 text-slate-700',
                              )}>
                              {SUPPLY_ORDER_STATUS_LABELS[o.status] ??
                                o.status}
                            </span>
                          </TableCell>
                          <TableCell className="text-xs text-slate-500">
                            {new Date(o.createdAt).toLocaleString('uz-UZ')}
                          </TableCell>
                          <TableCell className="text-right">
                            {isAwaitingDepartmentReceipt(o) && (
                              <Button
                                type="button"
                                size="sm"
                                className="h-8 gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-700"
                                disabled={receivingId === o.id}
                                onClick={() => void receiveOrder(o.id)}>
                                <CheckCircle2 className="size-3.5" />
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

          {/* ======== HISOBOT ======== */}
          {activeSection === 'hisobot' && (
            <div className="space-y-5">
              <div>
                <h2 className="text-xl font-bold text-slate-900">Hisobot</h2>
                <p className="mt-1 text-sm text-slate-600">
                  Dorixona holati bo&apos;yicha qisqacha ma&apos;lumot
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <ReportCard
                  label="Jami dorilar"
                  value={products.length}
                  color="emerald"
                />
                <ReportCard
                  label="Kam qolgan"
                  value={lowStock.length}
                  color={lowStock.length > 0 ? 'amber' : 'emerald'}
                />
                <ReportCard
                  label="Tugagan"
                  value={outCount}
                  color={outCount > 0 ? 'red' : 'emerald'}
                />
                <ReportCard
                  label="Jami buyurtmalar"
                  value={orders.length}
                  color="sky"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <h3 className="mb-3 text-sm font-semibold text-slate-700">
                    Buyurtma holatlari
                  </h3>
                  <ul className="space-y-2 text-sm">
                    {(
                      ['yangi', 'qabul_qilindi', 'sotib_olindi', 'omborda', 'bekor'] as const
                    ).map((st) => {
                      const count = orders.filter(
                        (o) => o.status === st,
                      ).length;
                      return (
                        <li
                          key={st}
                          className="flex items-center justify-between">
                          <span className="text-slate-600">
                            {SUPPLY_ORDER_STATUS_LABELS[st]}
                          </span>
                          <span className="font-semibold tabular-nums text-slate-800">
                            {count}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <h3 className="mb-3 text-sm font-semibold text-slate-700">
                    Kategoriya bo&apos;yicha dorilar
                  </h3>
                  <ul className="space-y-2 text-sm">
                    {PHARMACY_CATEGORY_DEFS.map((c) => {
                      const count = products.filter(
                        (p) => p.category === c.id,
                      ).length;
                      return (
                        <li
                          key={c.id}
                          className="flex items-center justify-between">
                          <span className="text-slate-600">{c.label}</span>
                          <span className="font-semibold tabular-nums text-slate-800">
                            {count}
                          </span>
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

      {/* ---- BUYURTMA DIALOG ---- */}
      <Dialog open={orderOpen} onOpenChange={setOrderOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Ta&apos;minotga buyurtma</DialogTitle>
          </DialogHeader>
          <div className="grid gap-3 py-1">
            <div className="grid gap-1.5">
              <Label>Dori / mahsulot</Label>
              <Input
                value={orderForm.productName}
                onChange={(e) =>
                  setOrderForm((f) => ({ ...f, productName: e.target.value }))
                }
                list="pharmacy-order-names"
                placeholder="Masalan: Metformin 500"
              />
              <datalist id="pharmacy-order-names">
                {products.map((p) => (
                  <option key={p.id} value={p.name} />
                ))}
              </datalist>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <Label>Miqdor</Label>
                <Input
                  type="number"
                  min={1}
                  step="1"
                  value={orderForm.quantity}
                  onChange={(e) =>
                    setOrderForm((f) => ({ ...f, quantity: e.target.value }))
                  }
                />
              </div>
              <div className="grid gap-1.5">
                <Label>Birlik</Label>
                <Input
                  value={orderForm.unit}
                  onChange={(e) =>
                    setOrderForm((f) => ({ ...f, unit: e.target.value }))
                  }
                  placeholder="dona / quti"
                />
              </div>
            </div>
            <div className="grid gap-1.5">
              <Label>Izoh</Label>
              <Textarea
                value={orderForm.note}
                onChange={(e) =>
                  setOrderForm((f) => ({ ...f, note: e.target.value }))
                }
                rows={2}
                placeholder="Ixtiyoriy"
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setOrderOpen(false)}>
              Bekor
            </Button>
            <Button
              type="button"
              className="bg-emerald-600 hover:bg-emerald-700"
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
/*  Hisobot karta                                                      */
/* ------------------------------------------------------------------ */

function ReportCard({
  label,
  value,
  color,
}: {
  label: string;
  value: number;
  color: 'emerald' | 'amber' | 'red' | 'sky';
}) {
  const styles = {
    emerald: 'border-emerald-200 bg-emerald-50/80 text-emerald-800',
    amber: 'border-amber-200 bg-amber-50/80 text-amber-800',
    red: 'border-red-200 bg-red-50/80 text-red-800',
    sky: 'border-sky-200 bg-sky-50/80 text-sky-800',
  };
  return (
    <div
      className={cn(
        'rounded-2xl border p-5 shadow-sm',
        styles[color],
      )}>
      <p className="text-sm font-medium opacity-80">{label}</p>
      <p className="mt-1 text-3xl font-bold tabular-nums">{value}</p>
    </div>
  );
}
