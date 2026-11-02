'use client';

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
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  USERS_STAFF_FIELD_CLASS,
  UsersStaffFieldLabel,
  UsersStaffFormDialog,
  UsersStaffFormSection,
} from '@/components/users/users-staff-ui';
import { cn } from '@/lib/utils';
import {
  fetchClinicResource,
  saveClinicResource,
} from '@/lib/clinic-data/client';
import {
  PHARMACY_CATEGORY_DEFS,
  normalizePharmacyCategory,
  type PharmacyCategoryId,
  type PharmacyProduct,
} from '@/lib/pharmacy/types';
import {
  Boxes,
  Layers,
  LayoutGrid,
  Package,
  Pencil,
  Plus,
  Ruler,
  Search,
  Shapes,
  Tags,
  Trash2,
} from 'lucide-react';
import { startTransition, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';

const ALL_TAB = 'all';

type PharmacyProductForm = {
  name: string;
  unit: string;
  group: string;
  type: string;
  packageCount: string;
  category: PharmacyCategoryId;
};

function emptyForm(): PharmacyProductForm {
  return {
    name: '',
    unit: '',
    group: '',
    type: '',
    packageCount: '',
    category: 'infusions',
  };
}

function nextRowNum(products: PharmacyProduct[]): number {
  return products.reduce((max, product) => Math.max(max, product.rowNum), 0) + 1;
}

function productSearchHaystack(p: PharmacyProduct): string {
  const catLabel =
    PHARMACY_CATEGORY_DEFS.find((c) => c.id === p.category)?.label ?? '';
  return [
    p.id,
    p.barcode,
    String(p.rowNum),
    p.name,
    p.unit,
    p.group,
    p.type,
    String(p.packageCount),
    p.status,
    p.category,
    catLabel,
  ]
    .map((x) => String(x ?? '').toLowerCase())
    .join(' ');
}

export default function PharmacyProductsPanel() {
  const [products, setProducts] = useState<PharmacyProduct[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<string>(ALL_TAB);
  const [pageIndex, setPageIndex] = useState(0);

  const [editOpen, setEditOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<PharmacyProductForm>(emptyForm());
  const [formError, setFormError] = useState('');

  const [deleteId, setDeleteId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      void (async () => {
        try {
          const next =
            await fetchClinicResource<PharmacyProduct[]>('pharmacy-products');
          const existing = Array.isArray(next) ? next : [];
          startTransition(() => {
            if (cancelled) return;
            setProducts(existing);
            setLoadError('');
            setHydrated(true);
          });
        } catch (error) {
          startTransition(() => {
            if (cancelled) return;
            setProducts([]);
            setLoadError(
              error instanceof Error
                ? error.message
                : 'Mahsulotlar bazadan yuklanmadi.',
            );
            setHydrated(true);
          });
        }
      })();
    });
    return () => {
      cancelled = true;
    };
  }, [loadAttempt]);

  useEffect(() => {
    if (!hydrated || !hasUnsavedChanges) return;
    void (async () => {
      try {
        await saveClinicResource('pharmacy-products', products);
        setHasUnsavedChanges(false);
      } catch {
        toast.error('Mahsulotlarni saqlab bo‘lmadi');
      }
    })();
  }, [products, hydrated, hasUnsavedChanges]);

  const tabFiltered = useMemo(() => {
    if (activeTab === ALL_TAB) return products;
    return products.filter((p) => p.category === activeTab);
  }, [products, activeTab]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return tabFiltered;
    return tabFiltered.filter((p) => productSearchHaystack(p).includes(q));
  }, [tabFiltered, searchQuery]);
  const pageSize = 100;
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const pageProducts = filtered.slice(pageIndex * pageSize, (pageIndex + 1) * pageSize);

  useEffect(() => { setPageIndex(0); }, [activeTab, searchQuery]);
  useEffect(() => { setPageIndex(current => Math.min(current, pageCount - 1)); }, [pageCount]);

  const categoryCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of products) {
      map.set(p.category, (map.get(p.category) ?? 0) + 1);
    }
    return map;
  }, [products]);

  const deleteTarget = useMemo(
    () => products.find((p) => p.id === deleteId) ?? null,
    [products, deleteId],
  );

  function openCreate() {
    setEditingId(null);
    setFormError('');
    setForm({
      ...emptyForm(),
      category:
        activeTab !== ALL_TAB ? (activeTab as PharmacyCategoryId) : 'infusions',
    });
    setEditOpen(true);
  }

  function openEdit(p: PharmacyProduct) {
    setEditingId(p.id);
    setFormError('');
    setForm({
      name: p.name,
      unit: p.unit,
      group: p.group,
      type: p.type,
      packageCount: String(p.packageCount),
      category: normalizePharmacyCategory(p.category),
    });
    setEditOpen(true);
  }

  function saveProduct() {
    const name = form.name.trim();
    if (!name) {
      setFormError('Mahsulot nomi majburiy.');
      return;
    }

    const packageCount = Math.max(0, parseInt(form.packageCount, 10) || 0);
    const existing = editingId ? products.find((p) => p.id === editingId) : null;
    setFormError('');
    const payload: PharmacyProduct = {
      id: editingId ?? `pharm-${Date.now()}`,
      barcode: existing?.barcode ?? '',
      rowNum: existing?.rowNum ?? nextRowNum(products),
      name: form.name.trim(),
      unit: form.unit.trim(),
      group: form.group.trim(),
      type: form.type.trim(),
      packageCount,
      status: existing?.status ?? 'Актив',
      category: form.category,
    };

    if (editingId) {
      setProducts((prev) =>
        prev.map((p) => (p.id === editingId ? payload : p)),
      );
    } else {
      setProducts((prev) => [...prev, payload]);
    }
    setHasUnsavedChanges(true);
    setEditOpen(false);
    setEditingId(null);
  }

  function confirmDelete() {
    if (!deleteId) return;
    setProducts((prev) => prev.filter((p) => p.id !== deleteId));
    setHasUnsavedChanges(true);
    setDeleteId(null);
  }

  return (
    <div className="space-y-6">
      {/* Top Search & Actions Bar */}
      <div className="flex flex-col gap-3.5 sm:flex-row sm:items-center sm:justify-between pt-1">
        <div className="relative w-full max-w-md min-w-0 sm:flex-1">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400"
            aria-hidden
          />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Nomi, guruhi, turi yoki shtrix-kod bo‘yicha qidiruv…"
            className="h-11 rounded-xl border-slate-200/90 bg-white pl-10 text-sm shadow-xs outline-none transition-all focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10"
            aria-label="Mahsulotlar bo‘yicha qidiruv"
            autoComplete="off"
          />
        </div>

        <Button
          type="button"
          className="h-11 shrink-0 gap-2 rounded-xl bg-gradient-to-r from-teal-600 to-cyan-600 px-5 text-sm font-semibold text-white shadow-md shadow-teal-600/20 transition-all hover:from-teal-700 hover:to-cyan-700 hover:scale-[1.01] active:scale-[0.99]"
          onClick={openCreate}>
          <Plus className="size-4" />
          Yangi mahsulot
        </Button>
      </div>

      {loadError ? (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-semibold">Mahsulotlar bazadan yuklanmadi</p>
            <p className="mt-0.5 text-amber-800">
              {loadError} Boshlang‘ich ro‘yxat noto‘g‘ri son ko‘rsatmasligi uchun yashirildi.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            className="shrink-0 border-amber-300 bg-white text-amber-950 hover:bg-amber-100"
            onClick={() => setLoadAttempt((attempt) => attempt + 1)}>
            Qayta yuklash
          </Button>
        </div>
      ) : null}

      {/* Category Pills Navigation */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="gap-3">
        <TabsList
          variant="line"
          className="!h-auto !w-full flex-wrap justify-start gap-2 overflow-visible bg-transparent p-0">
          <TabsTrigger
            value={ALL_TAB}
            className="group inline-flex !h-auto min-h-10 !flex-none items-center gap-2 rounded-xl border border-slate-200/80 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-xs transition-all hover:border-teal-300 hover:bg-teal-50/50 hover:text-teal-900 data-[state=active]:border-transparent data-[state=active]:bg-gradient-to-r data-[state=active]:from-teal-600 data-[state=active]:to-cyan-700 data-[state=active]:!text-white data-[state=active]:shadow-md data-[state=active]:shadow-teal-700/20">
            <LayoutGrid className="size-3.5 opacity-80 group-data-[state=active]:text-white" />
            Barchasi
            <span className="inline-flex min-h-5 min-w-5 items-center justify-center rounded-full bg-slate-100 px-1.5 text-[10px] font-bold text-slate-600 group-data-[state=active]:bg-white/20 group-data-[state=active]:!text-white">
              {products.length}
            </span>
          </TabsTrigger>
          {PHARMACY_CATEGORY_DEFS.map((c) => {
            const count = categoryCounts.get(c.id) ?? 0;
            return (
              <TabsTrigger
                key={c.id}
                value={c.id}
                className="group inline-flex !h-auto min-h-10 !flex-none items-center gap-2 rounded-xl border border-slate-200/80 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-xs transition-all hover:border-teal-300 hover:bg-teal-50/50 hover:text-teal-900 data-[state=active]:border-transparent data-[state=active]:bg-gradient-to-r data-[state=active]:from-teal-600 data-[state=active]:to-cyan-700 data-[state=active]:!text-white data-[state=active]:shadow-md data-[state=active]:shadow-teal-700/20">
                {c.label}
                <span className="inline-flex min-h-5 min-w-5 items-center justify-center rounded-full bg-slate-100 px-1.5 text-[10px] font-bold text-slate-600 group-data-[state=active]:bg-white/20 group-data-[state=active]:!text-white">
                  {count}
                </span>
              </TabsTrigger>
            );
          })}
        </TabsList>
      </Tabs>

      {/* Modern Medical Table Container */}
      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
        <div className="max-h-[calc(100dvh-18.5rem)] overflow-auto">
          <Table>
            <TableHeader className="sticky top-0 z-10 bg-slate-50/95 border-b border-slate-200/80 shadow-2xs backdrop-blur-md">
              <TableRow className="border-none hover:bg-transparent">
                <TableHead className="w-14 whitespace-nowrap text-center text-[11px] font-bold uppercase tracking-wider text-slate-500 py-3.5">
                  #
                </TableHead>
                <TableHead className="min-w-52 text-[11px] font-bold uppercase tracking-wider text-slate-500 py-3.5">
                  Mahsulot Nomi
                </TableHead>
                <TableHead className="whitespace-nowrap text-[11px] font-bold uppercase tracking-wider text-slate-500 py-3.5">
                  O‘lchov
                </TableHead>
                <TableHead className="min-w-36 text-[11px] font-bold uppercase tracking-wider text-slate-500 py-3.5">
                  Guruh
                </TableHead>
                <TableHead className="whitespace-nowrap text-[11px] font-bold uppercase tracking-wider text-slate-500 py-3.5">
                  Turi
                </TableHead>
                <TableHead className="whitespace-nowrap text-[11px] font-bold uppercase tracking-wider text-slate-500 py-3.5">
                  Upakovka
                </TableHead>
                <TableHead className="whitespace-nowrap text-[11px] font-bold uppercase tracking-wider text-slate-500 py-3.5">
                  Holati
                </TableHead>
                <TableHead className="whitespace-nowrap text-right text-[11px] font-bold uppercase tracking-wider text-slate-500 py-3.5 pr-5">
                  Amallar
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {products.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="py-14 text-center">
                    <div className="flex flex-col items-center justify-center">
                      <div className="flex size-12 items-center justify-center rounded-2xl bg-teal-50 text-teal-600 ring-1 ring-teal-500/20 mb-3">
                        <Package className="size-6" />
                      </div>
                      <p className="text-sm font-semibold text-slate-800">Hozircha mahsulot yozuvi yo‘q</p>
                      <p className="text-xs text-slate-500 mt-1">Yangi mahsulot tugmasi orqali katalogga birinchi pozitsiyani qo‘shing.</p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : tabFiltered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="py-14 text-center">
                    <div className="flex flex-col items-center justify-center">
                      <div className="flex size-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 ring-1 ring-slate-200 mb-3">
                        <Layers className="size-6" />
                      </div>
                      <p className="text-sm font-semibold text-slate-800">Bu kategoriyada mahsulot mavjud emas</p>
                      <p className="text-xs text-slate-500 mt-1">Boshqa kategoriyani tanlang yoki yangi qator qo‘shing.</p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="py-14 text-center">
                    <div className="flex flex-col items-center justify-center">
                      <div className="flex size-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 ring-1 ring-slate-200 mb-3">
                        <Search className="size-6" />
                      </div>
                      <p className="text-sm font-semibold text-slate-800">Qidiruv bo‘yicha hech narsa topilmadi</p>
                      <p className="text-xs text-slate-500 mt-1">So‘rovingizni tekshirib, qaytadan urinib ko‘ring.</p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                pageProducts.map((p) => (
                  <TableRow
                    key={p.id}
                    className="border-b border-slate-100 text-sm text-slate-700 transition-colors hover:bg-teal-50/30">
                    <TableCell className="text-center font-mono text-xs font-semibold text-slate-400 tabular-nums py-3.5">
                      {p.rowNum}
                    </TableCell>
                    <TableCell className="py-3.5">
                      <div className="flex items-center gap-3">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-600 ring-1 ring-teal-500/15">
                          <Package className="size-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-900 leading-snug">{p.name}</p>
                          {p.barcode ? (
                            <p className="mt-0.5 text-[11px] font-mono text-slate-400">
                              {p.barcode}
                            </p>
                          ) : null}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="py-3.5">
                      <span className="inline-flex items-center rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
                        {p.unit || '—'}
                      </span>
                    </TableCell>
                    <TableCell className="py-3.5 text-xs font-medium text-slate-600">
                      {p.group || '—'}
                    </TableCell>
                    <TableCell className="py-3.5 text-xs font-medium text-slate-600">
                      {p.type || '—'}
                    </TableCell>
                    <TableCell className="py-3.5">
                      <div className="flex items-center gap-1.5 tabular-nums text-xs font-semibold text-slate-800">
                        <Boxes className="size-3.5 text-slate-400" />
                        <span>{p.packageCount} ta</span>
                      </div>
                    </TableCell>
                    <TableCell className="py-3.5">
                      <span
                        className={cn(
                          'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1',
                          p.status === 'Актив' || p.status === 'Faol'
                            ? 'bg-emerald-50 text-emerald-700 ring-emerald-500/20'
                            : 'bg-slate-100 text-slate-700 ring-slate-400/20',
                        )}>
                        <span
                          className={cn(
                            'size-1.5 rounded-full',
                            p.status === 'Актив' || p.status === 'Faol'
                              ? 'bg-emerald-500'
                              : 'bg-slate-400',
                          )}
                        />
                        {p.status}
                      </span>
                    </TableCell>
                    <TableCell className="py-3.5 text-right pr-5">
                      <div className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200/70 bg-slate-50/70 p-1 shadow-2xs">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-xs"
                          className="size-8 rounded-lg border border-teal-200/80 bg-white text-teal-700 shadow-2xs hover:bg-teal-50 hover:border-teal-300 hover:text-teal-800 transition-all"
                          aria-label="Tahrirlash"
                          title="Tahrirlash"
                          onClick={() => openEdit(p)}>
                          <Pencil className="size-3.5" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-xs"
                          className="size-8 rounded-lg border border-rose-200/80 bg-white text-rose-600 shadow-2xs hover:bg-rose-50 hover:border-rose-300 hover:text-rose-700 transition-all"
                          aria-label="O‘chirish"
                          title="O‘chirish"
                          onClick={() => setDeleteId(p.id)}>
                          <Trash2 className="size-3.5" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        {/* Table Footer Summary */}
        <div className="flex items-center justify-between border-t border-slate-200/80 bg-slate-50/70 px-5 py-3 text-xs text-slate-500">
          <span>
            Ko‘rsatilmoqda: <strong className="font-semibold text-slate-800">{filtered.length===0?0:pageIndex*pageSize+1}–{Math.min((pageIndex+1)*pageSize,filtered.length)}</strong> / {filtered.length} ta mahsulot (jami {products.length} ta)
          </span>
          <span className="flex items-center gap-2">
            {pageCount>1&&<>
              <Button type="button" variant="outline" size="sm" disabled={pageIndex===0} onClick={()=>setPageIndex(current=>Math.max(0,current-1))} className="h-7 px-2 text-xs">Олдинги</Button>
              <span className="tabular-nums text-slate-500">{pageIndex+1} / {pageCount}</span>
              <Button type="button" variant="outline" size="sm" disabled={pageIndex>=pageCount-1} onClick={()=>setPageIndex(current=>Math.min(pageCount-1,current+1))} className="h-7 px-2 text-xs">Кейинги</Button>
            </>}
            <span className="hidden sm:inline-flex items-center gap-1.5 text-slate-400"><Layers className="size-3.5" /> Dorixona & Mahsulotlar bazasi</span>
          </span>
        </div>
      </div>

      {/* Edit / Create Dialog */}
      <UsersStaffFormDialog
        open={editOpen}
        onOpenChange={(open) => {
          setEditOpen(open);
          if (!open) setFormError('');
        }}
        editing={!!editingId}
        icon={Package}
        createTitle="Yangi mahsulot"
        editTitle="Mahsulotni tahrirlash"
        createDescription="Farmatsevtika katalogiga yangi pozitsiya qo‘shing."
        editDescription="Mahsulot ma’lumotlarini yangilang."
        createSaveLabel="Mahsulot qo‘shish"
        onSave={saveProduct}
        error={formError || undefined}>
        <UsersStaffFormSection title="Asosiy ma’lumotlar" icon={Package} variant="neutral">
          <div className="grid gap-4">
            <div className="space-y-2">
              <UsersStaffFieldLabel htmlFor="ph-name" icon={Tags}>
                Nomi
              </UsersStaffFieldLabel>
              <Input
                id="ph-name"
                className={USERS_STAFF_FIELD_CLASS}
                value={form.name}
                onChange={(e) =>
                  setForm((f) => ({ ...f, name: e.target.value }))
                }
                placeholder="Masalan: Metformin 500 mg"
              />
            </div>
            <div className="space-y-2">
              <UsersStaffFieldLabel htmlFor="ph-category" icon={LayoutGrid}>
                Kategoriya
              </UsersStaffFieldLabel>
              <Select
                value={form.category}
                onValueChange={(v) =>
                  setForm((f) => ({
                    ...f,
                    category: v as PharmacyCategoryId,
                  }))
                }>
                <SelectTrigger
                  id="ph-category"
                  className={cn(USERS_STAFF_FIELD_CLASS, 'w-full')}
                  aria-label="Mahsulot kategoriyasi">
                  <SelectValue placeholder="Kategoriyani tanlang" />
                </SelectTrigger>
                <SelectContent className="rounded-xl">
                  {PHARMACY_CATEGORY_DEFS.map((c) => (
                    <SelectItem key={c.id} value={c.id} className="rounded-lg">
                      {c.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </UsersStaffFormSection>

        <UsersStaffFormSection title="Tafsilotlar" icon={Layers} variant="neutral">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <UsersStaffFieldLabel htmlFor="ph-unit" icon={Ruler}>
                O&apos;lchov birligi
              </UsersStaffFieldLabel>
              <Input
                id="ph-unit"
                className={USERS_STAFF_FIELD_CLASS}
                value={form.unit}
                onChange={(e) =>
                  setForm((f) => ({ ...f, unit: e.target.value }))
                }
                placeholder="dona, quti, ml..."
              />
            </div>
            <div className="space-y-2">
              <UsersStaffFieldLabel htmlFor="ph-pack" icon={Boxes}>
                Upakovka soni
              </UsersStaffFieldLabel>
              <Input
                id="ph-pack"
                inputMode="numeric"
                className={USERS_STAFF_FIELD_CLASS}
                value={form.packageCount}
                onChange={(e) =>
                  setForm((f) => ({ ...f, packageCount: e.target.value }))
                }
                placeholder="0"
              />
            </div>
            <div className="space-y-2">
              <UsersStaffFieldLabel htmlFor="ph-group" icon={Layers}>
                Guruh
              </UsersStaffFieldLabel>
              <Input
                id="ph-group"
                className={USERS_STAFF_FIELD_CLASS}
                value={form.group}
                onChange={(e) =>
                  setForm((f) => ({ ...f, group: e.target.value }))
                }
                placeholder="Dori guruhi"
              />
            </div>
            <div className="space-y-2">
              <UsersStaffFieldLabel htmlFor="ph-type" icon={Shapes}>
                Turi
              </UsersStaffFieldLabel>
              <Input
                id="ph-type"
                className={USERS_STAFF_FIELD_CLASS}
                value={form.type}
                onChange={(e) =>
                  setForm((f) => ({ ...f, type: e.target.value }))
                }
                placeholder="Tabletka, ampula..."
              />
            </div>
          </div>
        </UsersStaffFormSection>
      </UsersStaffFormDialog>

      {/* Delete Confirmation Alert */}
      <AlertDialog
        open={!!deleteId}
        onOpenChange={(o) => !o && setDeleteId(null)}>
        <AlertDialogContent className="rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Mahsulotni o‘chirish</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTarget ?
                `“${deleteTarget.name}” o‘chirilsinmi? Bu amalni qaytarib bo‘lmaydi.`
              : ''}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-xl">Bekor qilish</AlertDialogCancel>
            <AlertDialogAction
              className="rounded-xl bg-rose-600 text-white shadow-sm hover:bg-rose-700"
              onClick={confirmDelete}>
              O‘chirish
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
