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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { cn } from '@/lib/utils';
import {
  fetchClinicResource,
  saveClinicResource,
} from '@/lib/clinic-data/client';
import { type Partner, type PartnerSortKey } from '@/lib/partners/types';
import {
  ArrowUpDown,
  Building2,
  FileText,
  Handshake,
  Pencil,
  Phone,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { startTransition, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';

type SortState = {
  key: PartnerSortKey;
  direction: 'asc' | 'desc';
};

type FormState = Partner;

function emptyForm(): FormState {
  return {
    id: '',
    name: '',
    stir: '',
    contact: '',
    status: 'Актив',
  };
}

function rowSearchHaystack(r: Partner): string {
  return [r.id, r.name, r.stir, r.contact, r.status]
    .map((x) => String(x ?? '').toLowerCase())
    .join(' ');
}

export default function PartnersPanel() {
  const [rows, setRows] = useState<Partner[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [sort, setSort] = useState<SortState>({ key: 'name', direction: 'asc' });

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm());
  const [formError, setFormError] = useState('');

  const [deleteId, setDeleteId] = useState<string | null>(null);
  const skipFirstPersist = useRef(true);

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      void (async () => {
        try {
          const next = await fetchClinicResource<Partner[]>('partners');
          startTransition(() => {
            if (cancelled) return;
            setRows(Array.isArray(next) ? next : []);
            setHydrated(true);
          });
        } catch {
          startTransition(() => {
            if (cancelled) return;
            setRows([]);
            setHydrated(true);
          });
        }
      })();
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    if (skipFirstPersist.current) {
      skipFirstPersist.current = false;
      return;
    }
    void (async () => {
      try {
        await saveClinicResource('partners', rows);
      } catch {
        toast.error('Hamkorlarni saqlab bo‘lmadi');
      }
    })();
  }, [rows, hydrated]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) => rowSearchHaystack(r).includes(q));
  }, [rows, searchQuery]);

  const sorted = useMemo(() => {
    const factor = sort.direction === 'asc' ? 1 : -1;
    return [...filtered].sort((a, b) => {
      const cmp = String(a[sort.key] ?? '').localeCompare(
        String(b[sort.key] ?? ''),
        'uz',
        {
          numeric: true,
        },
      );
      return cmp * factor;
    });
  }, [filtered, sort]);

  const deleteTarget = useMemo(
    () => rows.find((r) => r.id === deleteId) ?? null,
    [rows, deleteId],
  );

  function changeSort(key: PartnerSortKey) {
    setSort((prev) =>
      prev.key === key ?
        { key, direction: prev.direction === 'asc' ? 'desc' : 'asc' }
      : { key, direction: 'asc' },
    );
  }

  function openCreate() {
    setEditingId(null);
    setFormError('');
    setForm(emptyForm());
    setDialogOpen(true);
  }

  function openEdit(row: Partner) {
    setEditingId(row.id);
    setFormError('');
    setForm(row);
    setDialogOpen(true);
  }

  function nextPartnerId(existing: Partner[]): string {
    const nums = existing
      .map((r) => Number.parseInt(r.id.replace(/\D/g, ''), 10))
      .filter((n) => Number.isFinite(n));
    const max = nums.length > 0 ? Math.max(...nums) : 0;
    return String(max + 1);
  }

  function saveRow() {
    const name = form.name.trim();
    if (!name) {
      setFormError('Tashkilot nomi majburiy.');
      return;
    }

    const id =
      editingId ?
        editingId
      : form.id.trim() || nextPartnerId(rows);

    const payload: Partner = {
      id,
      name,
      stir: form.stir.trim(),
      contact: form.contact.trim(),
      status: form.status.trim() || 'Актив',
    };

    const dup = rows.some(
      (r) => r.id === payload.id && (!editingId || r.id !== editingId),
    );
    if (dup) {
      setFormError('Bu tashkilot allaqachon mavjud.');
      return;
    }

    if (editingId) {
      setRows((prev) => prev.map((r) => (r.id === editingId ? payload : r)));
    } else {
      setRows((prev) => [...prev, payload]);
    }

    setDialogOpen(false);
    setEditingId(null);
  }

  function confirmDelete() {
    if (!deleteId) return;
    setRows((prev) => prev.filter((r) => r.id !== deleteId));
    setDeleteId(null);
  }

  return (
    <div className="space-y-6 pt-1">
      {/* Top Search & Actions Bar */}
      <div className="flex flex-col gap-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full max-w-md min-w-0 sm:flex-1">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400"
            aria-hidden
          />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Hamkor nomi, STIR yoki telefon bo‘yicha qidirish…"
            className="h-11 rounded-xl border-slate-200/90 bg-white pl-10 text-sm shadow-xs outline-none transition-all focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10"
            aria-label="Hamkorlar bo‘yicha qidiruv"
            autoComplete="off"
          />
        </div>

        <Button
          type="button"
          className="h-11 shrink-0 gap-2 rounded-xl bg-gradient-to-r from-teal-600 to-cyan-600 px-5 text-sm font-semibold text-white shadow-md shadow-teal-600/20 transition-all hover:from-teal-700 hover:to-cyan-700 hover:scale-[1.01] active:scale-[0.99]"
          onClick={openCreate}>
          <Plus className="size-4" />
          Yangi hamkor
        </Button>
      </div>

      {/* Modern Medical Table Container */}
      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
        <div className="max-h-[calc(100dvh-18.5rem)] overflow-auto">
          <Table>
            <TableHeader className="sticky top-0 z-10 bg-slate-50/95 border-b border-slate-200/80 shadow-2xs backdrop-blur-md">
              <TableRow className="border-none hover:bg-transparent">
                <TableHead className="w-14 whitespace-nowrap text-center text-[11px] font-bold uppercase tracking-wider text-slate-500 py-3.5">
                  #
                </TableHead>
                <TableHead className="min-w-64 text-[11px] font-bold uppercase tracking-wider text-slate-500 py-3.5">
                  <button
                    type="button"
                    onClick={() => changeSort('name')}
                    className="inline-flex items-center gap-1.5 transition-colors hover:text-slate-900">
                    Hamkor Tashkilot Nomi
                    <ArrowUpDown className="size-3.5 text-slate-400" />
                  </button>
                </TableHead>
                <TableHead className="whitespace-nowrap text-[11px] font-bold uppercase tracking-wider text-slate-500 py-3.5">
                  <button
                    type="button"
                    onClick={() => changeSort('stir')}
                    className="inline-flex items-center gap-1.5 transition-colors hover:text-slate-900">
                    STIR / INN
                    <ArrowUpDown className="size-3.5 text-slate-400" />
                  </button>
                </TableHead>
                <TableHead className="min-w-44 text-[11px] font-bold uppercase tracking-wider text-slate-500 py-3.5">
                  <button
                    type="button"
                    onClick={() => changeSort('contact')}
                    className="inline-flex items-center gap-1.5 transition-colors hover:text-slate-900">
                    Bog‘lanish
                    <ArrowUpDown className="size-3.5 text-slate-400" />
                  </button>
                </TableHead>
                <TableHead className="whitespace-nowrap text-[11px] font-bold uppercase tracking-wider text-slate-500 py-3.5">
                  <button
                    type="button"
                    onClick={() => changeSort('status')}
                    className="inline-flex items-center gap-1.5 transition-colors hover:text-slate-900">
                    Holati
                    <ArrowUpDown className="size-3.5 text-slate-400" />
                  </button>
                </TableHead>
                <TableHead className="whitespace-nowrap text-right text-[11px] font-bold uppercase tracking-wider text-slate-500 py-3.5 pr-5">
                  Amallar
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="py-14 text-center">
                    <div className="flex flex-col items-center justify-center">
                      <div className="flex size-12 items-center justify-center rounded-2xl bg-teal-50 text-teal-600 ring-1 ring-teal-500/20 mb-3">
                        <Handshake className="size-6" />
                      </div>
                      <p className="text-sm font-semibold text-slate-800">Hozircha hamkorlar mavjud emas</p>
                      <p className="text-xs text-slate-500 mt-1">Yangi hamkor tugmasi orqali tashkilot qo‘shing.</p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : sorted.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="py-14 text-center">
                    <div className="flex flex-col items-center justify-center">
                      <div className="flex size-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 ring-1 ring-slate-200 mb-3">
                        <Search className="size-6" />
                      </div>
                      <p className="text-sm font-semibold text-slate-800">Qidiruv bo‘yicha natija topilmadi</p>
                      <p className="text-xs text-slate-500 mt-1">Boshqa so‘z yoki STIR raqam kiritib ko‘ring.</p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                sorted.map((row, index) => (
                  <TableRow
                    key={row.id}
                    className="border-b border-slate-100 text-sm text-slate-700 transition-colors hover:bg-teal-50/30">
                    <TableCell className="text-center font-mono text-xs font-semibold text-slate-400 tabular-nums py-3.5">
                      {index + 1}
                    </TableCell>
                    <TableCell className="py-3.5">
                      <div className="flex items-center gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-600 ring-1 ring-teal-500/15">
                          <Building2 className="size-4.5" />
                        </span>
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-900 leading-snug">{row.name}</p>
                          <span className="text-[11px] text-slate-400">Hamkor muassasa</span>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="py-3.5">
                      {row.stir ? (
                        <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1 font-mono text-xs font-medium text-slate-700">
                          <FileText className="size-3 text-slate-400" />
                          {row.stir}
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </TableCell>
                    <TableCell className="py-3.5">
                      {row.contact ? (
                        <div className="flex items-center gap-1.5 text-xs font-medium text-slate-700">
                          <Phone className="size-3.5 text-teal-600 shrink-0" />
                          <span>{row.contact}</span>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </TableCell>
                    <TableCell className="py-3.5">
                      <span
                        className={cn(
                          'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1',
                          row.status === 'Актив' || row.status === 'Faol'
                            ? 'bg-emerald-50 text-emerald-700 ring-emerald-500/20'
                            : 'bg-slate-100 text-slate-700 ring-slate-400/20',
                        )}>
                        <span
                          className={cn(
                            'size-1.5 rounded-full',
                            row.status === 'Актив' || row.status === 'Faol'
                              ? 'bg-emerald-500'
                              : 'bg-slate-400',
                          )}
                        />
                        {row.status}
                      </span>
                    </TableCell>
                    <TableCell className="py-3.5 text-right pr-5">
                      <div className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200/70 bg-slate-50/70 p-1 shadow-2xs">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-xs"
                          className="size-8 rounded-lg border border-teal-200/80 bg-white text-teal-700 shadow-2xs hover:bg-teal-50 hover:border-teal-300 hover:text-teal-800 transition-all"
                          onClick={() => openEdit(row)}
                          aria-label="Tahrirlash"
                          title="Tahrirlash">
                          <Pencil className="size-3.5" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-xs"
                          className="size-8 rounded-lg border border-rose-200/80 bg-white text-rose-600 shadow-2xs hover:bg-rose-50 hover:border-rose-300 hover:text-rose-700 transition-all"
                          onClick={() => setDeleteId(row.id)}
                          aria-label="O‘chirish"
                          title="O‘chirish">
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
            Ko‘rsatilmoqda: <strong className="font-semibold text-slate-800">{sorted.length}</strong> ta hamkor (jami {rows.length} tadan)
          </span>
          <span className="hidden sm:inline-flex items-center gap-1.5 text-slate-400">
            <Handshake className="size-3.5" /> Hamkorlik tarmog‘i
          </span>
        </div>
      </div>

      {/* Create / Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="rounded-2xl sm:max-w-md">
          <DialogHeader>
            <div className="flex items-center gap-2.5 mb-1">
              <span className="flex size-9 items-center justify-center rounded-xl bg-teal-50 text-teal-600 ring-1 ring-teal-500/20">
                <Building2 className="size-4.5" />
              </span>
              <div>
                <DialogTitle className="text-base font-bold text-slate-900">
                  {editingId ? 'Hamkorni tahrirlash' : 'Yangi hamkor qo‘shish'}
                </DialogTitle>
                <DialogDescription className="text-xs text-slate-500">
                  Hamkor tashkilot ma’lumotlarini to‘ldiring.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label htmlFor="p-name" className="text-xs font-semibold text-slate-700">
                Tashkilot nomi <span className="text-rose-500">*</span>
              </Label>
              <Input
                id="p-name"
                placeholder="Masalan: MedTech Diagnostics MCHJ"
                className="h-11 rounded-xl border-slate-200 bg-slate-50/60 focus:bg-white text-sm"
                value={form.name}
                onChange={(e) =>
                  setForm((f) => ({ ...f, name: e.target.value }))
                }
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="p-stir" className="text-xs font-semibold text-slate-700">
                STIR / INN
              </Label>
              <Input
                id="p-stir"
                placeholder="9 xonali STIR raqami"
                className="h-11 rounded-xl border-slate-200 bg-slate-50/60 focus:bg-white font-mono text-sm"
                value={form.stir}
                onChange={(e) =>
                  setForm((f) => ({ ...f, stir: e.target.value }))
                }
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="p-contact" className="text-xs font-semibold text-slate-700">
                Bog‘lanish (Telefon / Mas’ul shaxs)
              </Label>
              <Input
                id="p-contact"
                placeholder="+998 90 123 45 67 yoki info@medtech.uz"
                className="h-11 rounded-xl border-slate-200 bg-slate-50/60 focus:bg-white text-sm"
                value={form.contact}
                onChange={(e) =>
                  setForm((f) => ({ ...f, contact: e.target.value }))
                }
              />
            </div>

            {formError ? (
              <p className="rounded-lg bg-rose-50 p-2.5 text-xs font-medium text-rose-600 border border-rose-200">
                {formError}
              </p>
            ) : null}
          </div>

          <DialogFooter className="gap-2 sm:gap-2 border-t border-slate-100 pt-3">
            <Button
              type="button"
              variant="outline"
              className="rounded-xl h-10 px-4 text-xs font-medium"
              onClick={() => setDialogOpen(false)}>
              Bekor qilish
            </Button>
            <Button
              type="button"
              className="rounded-xl h-10 px-5 text-xs font-semibold bg-gradient-to-r from-teal-600 to-cyan-600 text-white shadow-md shadow-teal-600/20 hover:from-teal-700 hover:to-cyan-700"
              onClick={saveRow}>
              Saqlash
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Alert */}
      <AlertDialog
        open={!!deleteId}
        onOpenChange={(o) => !o && setDeleteId(null)}>
        <AlertDialogContent className="rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Hamkorni o‘chirish</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTarget ?
                `“${deleteTarget.name}” tashkiloti ro‘yxatdan o‘chirilsinmi? Bu amalni qaytarib bo‘lmaydi.`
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
