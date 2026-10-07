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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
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
  CheckCircle2,
  PackageCheck,
  PackagePlus,
  Pill,
  Plus,
  ShoppingCart,
} from 'lucide-react';
import { startTransition, useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';

/** Quti soni shu qiymatdan past yoki teng — kam qolgan */
const LOW_STOCK_MAX = 5;

function isLowStock(p: PharmacyProduct): boolean {
  return Number(p.packageCount) <= LOW_STOCK_MAX;
}

function isOutOfStock(p: PharmacyProduct): boolean {
  return Number(p.packageCount) <= 0;
}

export default function FarmatsevtWorkspace() {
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
      toast.error('Ma’lumotlar yuklanmadi');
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

  const lowStock = useMemo(
    () =>
      products
        .filter(isLowStock)
        .sort((a, b) => Number(a.packageCount) - Number(b.packageCount)),
    [products],
  );

  const outCount = useMemo(
    () => lowStock.filter(isOutOfStock).length,
    [lowStock],
  );

  const awaitingReceipt = useMemo(
    () => orders.filter(isAwaitingDepartmentReceipt),
    [orders],
  );

  async function receiveOrder(orderId: string) {
    setReceivingId(orderId);
    try {
      const result = await receiveSupplyOrderToStock(orderId);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success('Dori omborga qo‘shildi');
      setStockKey((k) => k + 1);
      await loadMeta();
    } finally {
      setReceivingId(null);
    }
  }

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
          : `Dorixona qoldig‘i: ${p.packageCount} ${p.unit || 'dona'}`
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
      toast.error('Miqdor noto‘g‘ri');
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
      toast.success('Buyurtma Ta’minot xodimiga yuborildi');
      setOrderOpen(false);
    } catch {
      toast.error('Buyurtma saqlanmadi');
    }
  }

  return (
    <div className="space-y-6">
      {/* Visual Header Banner & Metrics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative overflow-hidden rounded-2xl border border-emerald-100 bg-white/90 p-4 shadow-sm backdrop-blur-md transition-all hover:shadow-md">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Jami Mahsulotlar</p>
              <p className="mt-1 text-2xl font-black text-slate-900">{products.length}</p>
            </div>
            <div className="flex size-11 items-center justify-center rounded-xl bg-emerald-100/70 text-emerald-700">
              <Pill className="size-5" />
            </div>
          </div>
          <div className="mt-3 flex items-center gap-1.5 text-xs font-medium text-emerald-700">
            <span className="inline-block size-2 rounded-full bg-emerald-500" />
            Katalogda ro'yxatga olingan
          </div>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-amber-100 bg-white/90 p-4 shadow-sm backdrop-blur-md transition-all hover:shadow-md">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Kam Qolgan / Tugagan</p>
              <p className="mt-1 text-2xl font-black text-amber-700">{lowStock.length}</p>
            </div>
            <div className="flex size-11 items-center justify-center rounded-xl bg-amber-100/70 text-amber-700">
              <AlertTriangle className="size-5" />
            </div>
          </div>
          <div className="mt-3 text-xs font-medium text-amber-800">
            {outCount > 0 ? `${outCount} ta butunlay tugagan` : 'Qoldiq past darajada'}
          </div>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-teal-100 bg-white/90 p-4 shadow-sm backdrop-blur-md transition-all hover:shadow-md">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Qabul Kutilmoqda</p>
              <p className="mt-1 text-2xl font-black text-teal-700">{awaitingReceipt.length}</p>
            </div>
            <div className="flex size-11 items-center justify-center rounded-xl bg-teal-100/70 text-teal-700">
              <PackageCheck className="size-5" />
            </div>
          </div>
          <div className="mt-3 text-xs font-medium text-teal-700">
            Ta'minot xodimi tomonidan sotib olingan
          </div>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-sky-100 bg-white/90 p-4 shadow-sm backdrop-blur-md transition-all hover:shadow-md">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Jami Buyurtmalar</p>
              <p className="mt-1 text-2xl font-black text-sky-900">{orders.length}</p>
            </div>
            <div className="flex size-11 items-center justify-center rounded-xl bg-sky-100/70 text-sky-700">
              <ShoppingCart className="size-5" />
            </div>
          </div>
          <div className="mt-3 text-xs font-medium text-sky-700">
            Ta'minot bo'limiga yuborilgan
          </div>
        </div>
      </div>

      {!loadingMeta && awaitingReceipt.length > 0 ?
        <div className="rounded-2xl border border-emerald-300/80 bg-gradient-to-r from-emerald-500/10 via-teal-500/10 to-emerald-500/5 p-4 sm:p-5 shadow-xs backdrop-blur-md">
          <div className="mb-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex size-9 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-xs">
                <PackageCheck className="size-5" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900">Ta'minot xaridi omborga kelib tushdi</h3>
                <p className="text-xs text-slate-600">Qabul tugmasini bossangiz dori avtomasiya ravishda qoldiqqa qo'shiladi</p>
              </div>
            </div>
            <span className="inline-flex items-center rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-bold text-emerald-800">
              {awaitingReceipt.length} ta tayyor
            </span>
          </div>
          <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {awaitingReceipt.map((o) => (
              <li
                key={`recv-${o.id}`}
                className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200/80 bg-white/95 p-3 shadow-2xs">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold text-slate-900 text-sm">{o.productName}</p>
                  <p className="text-xs font-semibold text-emerald-700">
                    {o.quantity} {o.unit}
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  className="h-8 shrink-0 gap-1.5 rounded-lg bg-emerald-600 text-xs font-bold text-white shadow-xs hover:bg-emerald-700 active:scale-95 transition-all"
                  disabled={receivingId === o.id}
                  onClick={() => void receiveOrder(o.id)}>
                  <CheckCircle2 className="size-3.5" />
                  {receivingId === o.id ? 'Qabul…' : 'Qabul qilish'}
                </Button>
              </li>
            ))}
          </ul>
        </div>
      : null}

      {!loadingMeta && lowStock.length > 0 ?
        <div className="rounded-2xl border border-amber-300/80 bg-gradient-to-r from-amber-500/10 via-orange-500/10 to-amber-500/5 p-4 sm:p-5 shadow-xs backdrop-blur-md">
          <div className="mb-3 flex items-start gap-3">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-amber-500 text-white shadow-xs">
              <AlertTriangle className="size-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-slate-900">Kam qolgan dori vositalari ogohlantirishi</h3>
                <span className="inline-flex items-center rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800">
                  {lowStock.length} ta pozitsiya
                </span>
              </div>
              <p className="text-xs text-amber-900/80">
                Omborda tugash xavfi bor dorilarga bir bosishda Ta'minotga buyurtma yarating.
              </p>
            </div>
          </div>
          <ul className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {lowStock.slice(0, 8).map((p) => (
              <li
                key={p.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-amber-200/80 bg-white/95 p-2.5 shadow-2xs">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-slate-900 text-xs">{p.name}</p>
                  <p className="text-[11px] text-slate-500">
                    Qoldiq:{' '}
                    <span
                      className={cn(
                        'font-bold',
                        isOutOfStock(p) ? 'text-red-600' : 'text-amber-700',
                      )}>
                      {p.packageCount} {p.unit || 'dona'}
                    </span>
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  className="h-7 shrink-0 gap-1 rounded-lg bg-amber-600 px-2.5 text-[11px] font-bold text-white shadow-2xs hover:bg-amber-700 active:scale-95 transition-all"
                  onClick={() => openOrderFromProduct(p)}>
                  <ShoppingCart className="size-3" />
                  Buyurtma
                </Button>
              </li>
            ))}
          </ul>
        </div>
      : null}

      <Tabs defaultValue="stock" className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-emerald-100 pb-3">
          <TabsList className="inline-flex h-11 items-center rounded-xl bg-slate-100/80 p-1 text-slate-600 shadow-inner">
            <TabsTrigger value="stock" className="gap-2 rounded-lg px-4 py-1.5 text-xs font-bold data-[state=active]:bg-white data-[state=active]:text-emerald-700 data-[state=active]:shadow-sm transition-all">
              <Pill className="size-4" />
              Ombor Katalogi
            </TabsTrigger>
            <TabsTrigger value="orders" className="gap-2 rounded-lg px-4 py-1.5 text-xs font-bold data-[state=active]:bg-white data-[state=active]:text-emerald-700 data-[state=active]:shadow-sm transition-all">
              <ShoppingCart className="size-4" />
              Ta'minot Buyurtmalari
              {orders.filter((o) => o.status === 'yangi').length > 0 ?
                <span className="ml-1 inline-flex size-5 items-center justify-center rounded-full bg-emerald-600 text-[10px] font-extrabold text-white">
                  {orders.filter((o) => o.status === 'yangi').length}
                </span>
              : null}
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="stock" className="space-y-3">
          <div className="flex flex-wrap justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              className="rounded-xl border-emerald-200"
              onClick={() => openOrderFromProduct()}>
              <PackagePlus className="size-4" />
              Ta&apos;minotga buyurtma
            </Button>
          </div>
          <PharmacyProductsPanel key={stockKey} />
        </TabsContent>

        <TabsContent value="orders" className="space-y-3">
          <div className="flex justify-end">
            <Button
              type="button"
              className="rounded-xl bg-emerald-600 hover:bg-emerald-700"
              onClick={() => openOrderFromProduct()}>
              <Plus className="size-4" />
              Yangi buyurtma
            </Button>
          </div>
          <div className="overflow-hidden rounded-2xl border border-emerald-100 bg-white shadow-sm">
            {loadingMeta ?
              <p className="px-4 py-12 text-center text-sm text-slate-500">
                Yuklanmoqda…
              </p>
            : orders.length === 0 ?
              <p className="px-4 py-12 text-center text-sm text-slate-500">
                Hali Ta&apos;minotga yuborilgan buyurtma yo‘q.
              </p>
            : <Table>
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
                        {o.note ?
                          <p className="text-xs text-slate-500">{o.note}</p>
                        : null}
                      </TableCell>
                      <TableCell className="text-sm">
                        {o.quantity} {o.unit}
                      </TableCell>
                      <TableCell>
                        <span
                          className={cn(
                            'inline-flex rounded-full px-2 py-0.5 text-xs font-medium',
                            o.status === 'sotib_olindi' ?
                              'bg-emerald-100 text-emerald-800'
                            : o.status === 'omborda' ?
                              'bg-sky-100 text-sky-800'
                            : 'bg-slate-100 text-slate-700',
                          )}>
                          {SUPPLY_ORDER_STATUS_LABELS[o.status] ?? o.status}
                        </span>
                      </TableCell>
                      <TableCell className="text-xs text-slate-500">
                        {new Date(o.createdAt).toLocaleString('uz-UZ')}
                      </TableCell>
                      <TableCell className="text-right">
                        {isAwaitingDepartmentReceipt(o) ?
                          <Button
                            type="button"
                            size="sm"
                            className="h-8 gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-700"
                            disabled={receivingId === o.id}
                            onClick={() => void receiveOrder(o.id)}>
                            <CheckCircle2 className="size-3.5" />
                            Qabul
                          </Button>
                        : null}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            }
          </div>
        </TabsContent>
      </Tabs>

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
    </div>
  );
}
