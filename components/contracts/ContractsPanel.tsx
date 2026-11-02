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
import {
  fetchClinicResource,
  saveClinicResource,
} from '@/lib/clinic-data/client';
import { type ContractRow, type ContractSortKey } from '@/lib/contracts/types';
import {
  ArrowUpDown,
  Calendar,
  FileSignature,
  FileText,
  Pencil,
  Phone,
  Plus,
  Search,
  Trash2,
  Wallet,
} from 'lucide-react';
import { startTransition, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';

type SortState = {
  key: ContractSortKey;
  direction: 'asc' | 'desc';
};

type FormState = ContractRow;

function emptyForm(): FormState {
  return {
    id: '',
    accountNumber: '',
    supplierName: '',
    orderNo: '',
    contact: '',
    date: '',
    endDate: '',
    amount: '',
    note: '',
    status: 'Актив',
  };
}

function rowSearchHaystack(r: ContractRow): string {
  return [
    r.id,
    r.accountNumber,
    r.supplierName,
    r.orderNo,
    r.contact,
    r.date,
    r.endDate,
    r.amount,
    r.note,
    r.status,
  ]
    .map((x) => String(x ?? '').toLowerCase())
    .join(' ');
}

function SortableHead({
  title,
  sortKey,
  className = '',
  onSort,
}: {
  title: string;
  sortKey: ContractSortKey;
  className?: string;
  onSort: (key: ContractSortKey) => void;
}) {
  return (
    <TableHead
      className={`whitespace-nowrap text-[11px] font-bold uppercase tracking-wider text-slate-500 py-3.5 ${className}`}>
      <button
        type="button"
        onClick={() => onSort(sortKey)}
        className="inline-flex items-center gap-1.5 transition-colors hover:text-slate-900">
        {title}
        <ArrowUpDown className="size-3.5 text-slate-400" />
      </button>
    </TableHead>
  );
}

export default function ContractsPanel() {
  const [rows, setRows] = useState<ContractRow[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [sort, setSort] = useState<SortState>({ key: 'orderNo', direction: 'asc' });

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
          const next = await fetchClinicResource<ContractRow[]>('contracts');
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
        await saveClinicResource('contracts', rows);
      } catch {
        toast.error('Shartnomalarni saqlab bo‘lmadi');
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

  function changeSort(key: ContractSortKey) {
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

  function openEdit(row: ContractRow) {
    setEditingId(row.id);
    setFormError('');
    setForm(row);
    setDialogOpen(true);
  }

  function nextContractId(existing: ContractRow[]): string {
    const nums = existing
      .map((r) => Number.parseInt(r.id.replace(/\D/g, ''), 10))
      .filter((n) => Number.isFinite(n));
    const max = nums.length > 0 ? Math.max(...nums) : 0;
    return String(max + 1);
  }

  function nextOrderNo(existing: ContractRow[]): string {
    const nums = existing
      .map((r) => Number.parseInt(String(r.orderNo).replace(/\D/g, ''), 10))
      .filter((n) => Number.isFinite(n));
    const max = nums.length > 0 ? Math.max(...nums) : 0;
    return String(max + 1);
  }

  function saveRow() {
    const supplierName = form.supplierName.trim();
    if (!supplierName) {
      setFormError('Shartnomachi nomi majburiy.');
      return;
    }

    const id =
      editingId ?
        editingId
      : form.id.trim() || nextContractId(rows);

    const payload: ContractRow = {
      ...form,
      id,
      accountNumber: form.accountNumber.trim(),
      supplierName,
      orderNo:
        editingId ?
          form.orderNo.trim()
        : form.orderNo.trim() || nextOrderNo(rows),
      contact: form.contact.trim(),
      date: form.date.trim(),
      endDate: form.endDate.trim(),
      amount: form.amount.trim(),
      note: form.note.trim(),
      status: form.status.trim() || 'Актив',
    };

    const dup = rows.some(
      (r) => r.id === payload.id && (!editingId || r.id !== editingId),
    );
    if (dup) {
      setFormError('Bu shartnoma allaqachon mavjud.');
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
            placeholder="Shartnoma, hisob raqam, summa yoki muddat bo‘yicha qidirish…"
            className="h-11 rounded-xl border-slate-200/90 bg-white pl-10 text-sm shadow-xs outline-none transition-all focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10"
            aria-label="Shartnomalar bo‘yicha qidiruv"
            autoComplete="off"
          />
        </div>

        <Button
          type="button"
          className="h-11 shrink-0 gap-2 rounded-xl bg-gradient-to-r from-teal-600 to-cyan-600 px-5 text-sm font-semibold text-white shadow-md shadow-teal-600/20 transition-all hover:from-teal-700 hover:to-cyan-700 hover:scale-[1.01] active:scale-[0.99]"
          onClick={openCreate}>
          <Plus className="size-4" />
          Yangi shartnoma
        </Button>
      </div>

      {/* Modern Medical Table Container */}
      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
        <div className="max-h-[calc(100dvh-18.5rem)] overflow-auto">
          <Table>
            <TableHeader className="sticky top-0 z-10 bg-slate-50/95 border-b border-slate-200/80 shadow-2xs backdrop-blur-md">
              <TableRow className="border-none hover:bg-transparent">
                {/* T/r is placed in the FIRST position as requested */}
                <SortableHead
                  title="T/r"
                  sortKey="orderNo"
                  className="w-14 text-center"
                  onSort={changeSort}
                />
                <SortableHead
                  title="Shartnomachi / Yetkazib beruvchi"
                  sortKey="supplierName"
                  className="min-w-64"
                  onSort={changeSort}
                />
                <SortableHead
                  title="Hisob raqam (L/S)"
                  sortKey="accountNumber"
                  className="min-w-44"
                  onSort={changeSort}
                />
                <SortableHead
                  title="Summa"
                  sortKey="amount"
                  className="min-w-36"
                  onSort={changeSort}
                />
                <SortableHead
                  title="Tuzilgan sana"
                  sortKey="date"
                  className="whitespace-nowrap"
                  onSort={changeSort}
                />
                <SortableHead
                  title="Tugash sanasi"
                  sortKey="endDate"
                  className="whitespace-nowrap"
                  onSort={changeSort}
                />
                <SortableHead
                  title="Bog‘lanish"
                  sortKey="contact"
                  className="min-w-44"
                  onSort={changeSort}
                />
                <TableHead className="whitespace-nowrap text-[11px] font-bold uppercase tracking-wider text-slate-500 py-3.5">
                  Izoh
                </TableHead>
                <TableHead className="whitespace-nowrap text-right text-[11px] font-bold uppercase tracking-wider text-slate-500 py-3.5 pr-5">
                  Amallar
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={9} className="py-14 text-center">
                    <div className="flex flex-col items-center justify-center">
                      <div className="flex size-12 items-center justify-center rounded-2xl bg-teal-50 text-teal-600 ring-1 ring-teal-500/20 mb-3">
                        <FileSignature className="size-6" />
                      </div>
                      <p className="text-sm font-semibold text-slate-800">Hozircha shartnomalar mavjud emas</p>
                      <p className="text-xs text-slate-500 mt-1">Yangi shartnoma tugmasi orqali dastlabki bitimni qo‘shing.</p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : sorted.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={9} className="py-14 text-center">
                    <div className="flex flex-col items-center justify-center">
                      <div className="flex size-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 ring-1 ring-slate-200 mb-3">
                        <Search className="size-6" />
                      </div>
                      <p className="text-sm font-semibold text-slate-800">Qidiruv bo‘yicha natija topilmadi</p>
                      <p className="text-xs text-slate-500 mt-1">Boshqa so‘z yoki hisob raqamini kiritib ko‘ring.</p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                sorted.map((row, index) => (
                  <TableRow
                    key={`${row.id}-${row.orderNo}-${index}`}
                    className="border-b border-slate-100 text-sm text-slate-700 transition-colors hover:bg-teal-50/30">
                    {/* T/r in first column */}
                    <TableCell className="text-center font-mono text-xs font-semibold text-slate-500 tabular-nums py-3.5">
                      {row.orderNo || index + 1}
                    </TableCell>

                    {/* Supplier Name */}
                    <TableCell className="py-3.5">
                      <div className="flex items-center gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-600 ring-1 ring-teal-500/15">
                          <FileSignature className="size-4.5" />
                        </span>
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-900 leading-snug">{row.supplierName || '—'}</p>
                          <span className="text-[11px] text-slate-400">Hamkorlik bitimi</span>
                        </div>
                      </div>
                    </TableCell>

                    {/* Account Number */}
                    <TableCell className="py-3.5">
                      {row.accountNumber ? (
                        <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1 font-mono text-xs font-medium text-slate-700">
                          <FileText className="size-3 text-slate-400" />
                          {row.accountNumber}
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </TableCell>

                    {/* Amount */}
                    <TableCell className="py-3.5">
                      {row.amount ? (
                        <div className="flex items-center gap-1.5 font-semibold text-xs text-slate-900 tabular-nums">
                          <Wallet className="size-3.5 text-emerald-600 shrink-0" />
                          <span>{row.amount}</span>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </TableCell>

                    {/* Date */}
                    <TableCell className="py-3.5">
                      {row.date ? (
                        <div className="flex items-center gap-1 text-xs text-slate-600 tabular-nums">
                          <Calendar className="size-3 text-slate-400" />
                          <span>{row.date}</span>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </TableCell>

                    {/* End Date */}
                    <TableCell className="py-3.5">
                      {row.endDate ? (
                        <span className="inline-flex items-center rounded-md bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700 tabular-nums ring-1 ring-amber-500/20">
                          {row.endDate}
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </TableCell>

                    {/* Contact */}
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

                    {/* Note */}
                    <TableCell className="py-3.5 text-xs text-slate-500 max-w-44 truncate">
                      {row.note || '—'}
                    </TableCell>

                    {/* Actions */}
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
            Ko‘rsatilmoqda: <strong className="font-semibold text-slate-800">{sorted.length}</strong> ta shartnoma (jami {rows.length} tadan)
          </span>
          <span className="hidden sm:inline-flex items-center gap-1.5 text-slate-400">
            <FileSignature className="size-3.5" /> Rasmiylashtirilgan bitimlar
          </span>
        </div>
      </div>

      {/* Create / Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="rounded-2xl sm:max-w-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <div className="flex items-center gap-2.5 mb-1">
              <span className="flex size-9 items-center justify-center rounded-xl bg-teal-50 text-teal-600 ring-1 ring-teal-500/20">
                <FileSignature className="size-4.5" />
              </span>
              <div>
                <DialogTitle className="text-base font-bold text-slate-900">
                  {editingId ? 'Shartnomani tahrirlash' : 'Yangi shartnoma rasmiylashtirish'}
                </DialogTitle>
                <DialogDescription className="text-xs text-slate-500">
                  Hamkorlik shartnomasi parametrlarini kiriting.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <div className="grid gap-4 py-2 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="c-supplier" className="text-xs font-semibold text-slate-700">
                Shartnomachi / Yetkazib beruvchi <span className="text-rose-500">*</span>
              </Label>
              <Input
                id="c-supplier"
                placeholder="Masalan: MedPharm Plus MCHJ"
                className="h-11 rounded-xl border-slate-200 bg-slate-50/60 focus:bg-white text-sm"
                value={form.supplierName}
                onChange={(e) =>
                  setForm((f) => ({ ...f, supplierName: e.target.value }))
                }
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="c-account" className="text-xs font-semibold text-slate-700">
                Hisob raqam (L/S)
              </Label>
              <Input
                id="c-account"
                placeholder="20208000..."
                className="h-11 rounded-xl border-slate-200 bg-slate-50/60 focus:bg-white font-mono text-sm"
                value={form.accountNumber}
                onChange={(e) =>
                  setForm((f) => ({ ...f, accountNumber: e.target.value }))
                }
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="c-orderNo" className="text-xs font-semibold text-slate-700">
                T/r (Tartib raqami)
              </Label>
              <Input
                id="c-orderNo"
                placeholder="1, 2, 3..."
                className="h-11 rounded-xl border-slate-200 bg-slate-50/60 focus:bg-white font-mono text-sm"
                value={form.orderNo}
                onChange={(e) =>
                  setForm((f) => ({ ...f, orderNo: e.target.value }))
                }
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="c-amount" className="text-xs font-semibold text-slate-700">
                Summa
              </Label>
              <Input
                id="c-amount"
                placeholder="Masalan: 12 500 000 so‘m"
                className="h-11 rounded-xl border-slate-200 bg-slate-50/60 focus:bg-white text-sm"
                value={form.amount}
                onChange={(e) =>
                  setForm((f) => ({ ...f, amount: e.target.value }))
                }
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="c-contact" className="text-xs font-semibold text-slate-700">
                Bog‘lanish
              </Label>
              <Input
                id="c-contact"
                placeholder="+998 90 123 45 67"
                className="h-11 rounded-xl border-slate-200 bg-slate-50/60 focus:bg-white text-sm"
                value={form.contact}
                onChange={(e) =>
                  setForm((f) => ({ ...f, contact: e.target.value }))
                }
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="c-date" className="text-xs font-semibold text-slate-700">
                Tuzilgan sana
              </Label>
              <Input
                id="c-date"
                placeholder="DD.MM.YYYY"
                className="h-11 rounded-xl border-slate-200 bg-slate-50/60 focus:bg-white text-sm"
                value={form.date}
                onChange={(e) =>
                  setForm((f) => ({ ...f, date: e.target.value }))
                }
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="c-end-date" className="text-xs font-semibold text-slate-700">
                Tugash sanasi
              </Label>
              <Input
                id="c-end-date"
                placeholder="DD.MM.YYYY"
                className="h-11 rounded-xl border-slate-200 bg-slate-50/60 focus:bg-white text-sm"
                value={form.endDate}
                onChange={(e) =>
                  setForm((f) => ({ ...f, endDate: e.target.value }))
                }
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="c-note" className="text-xs font-semibold text-slate-700">
                Izoh
              </Label>
              <Input
                id="c-note"
                placeholder="Qo‘shimcha ma’lumotlar..."
                className="h-11 rounded-xl border-slate-200 bg-slate-50/60 focus:bg-white text-sm"
                value={form.note}
                onChange={(e) =>
                  setForm((f) => ({ ...f, note: e.target.value }))
                }
              />
            </div>

            {formError ? (
              <p className="rounded-lg bg-rose-50 p-2.5 text-xs font-medium text-rose-600 border border-rose-200 sm:col-span-2">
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
            <AlertDialogTitle>Shartnomani o‘chirish</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTarget ?
                `“${deleteTarget.supplierName}” shartnomasi o‘chirilsinmi? Bu amalni qaytarib bo‘lmaydi.`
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
