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
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  USERS_STAFF_FIELD_CLASS,
  UsersSortableHead,
  UsersStaffActionsCell,
  UsersStaffEmptyRow,
  UsersStaffFieldLabel,
  UsersStaffFormDialog,
  UsersStaffFormSection,
  UsersStaffHero,
  UsersStaffLoginCode,
  UsersStaffNameCell,
  UsersStaffPasswordField,
  UsersStaffPortalHint,
  UsersStaffTableSection,
  type UsersStaffSortState,
} from '@/components/users/users-staff-ui';
import type { CallCenterStaffMember } from '@/lib/call-center/db-call-center-staff';
import { generateStaffPassword } from '@/lib/staff-portal/generate-password';
import { cn } from '@/lib/utils';
import { Building2, KeyRound, Phone, PhoneCall, Shield, UserRound } from 'lucide-react';
import { startTransition, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';

type SortKey = 'fullName' | 'login' | 'phone';
type SortState = UsersStaffSortState<SortKey>;

type CallCenterFormState = {
  fullName: string;
  login: string;
  password: string;
  phone: string;
  department: string;
};

function emptyForm(): CallCenterFormState {
  return {
    fullName: '',
    login: '',
    password: generateStaffPassword(),
    phone: '',
    department: 'Call-markaz',
  };
}

export default function CallCenterStaffPanel() {
  const [rows, setRows] = useState<CallCenterStaffMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [sort, setSort] = useState<SortState>({
    key: 'fullName',
    direction: 'asc',
  });
  const [query, setQuery] = useState('');

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<CallCenterFormState>(emptyForm());
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState('');

  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  async function loadRows() {
    setLoading(true);
    try {
      const res = await fetch('/api/call-center/staff', {
        credentials: 'include',
      });
      if (!res.ok) {
        setRows([]);
        return;
      }
      const data = (await res.json()) as { items?: CallCenterStaffMember[] };
      setRows(Array.isArray(data.items) ? data.items : []);
    } catch {
      setRows([]);
      toast.error('Call-markaz xodimlarini yuklab bo‘lmadi');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      startTransition(() => {
        void (async () => {
          if (cancelled) return;
          await loadRows();
        })();
      });
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = rows.filter((r) => {
      if (!q) return true;
      return (
        r.fullName.toLowerCase().includes(q) ||
        r.login.toLowerCase().includes(q) ||
        r.phone.toLowerCase().includes(q) ||
        r.department.toLowerCase().includes(q)
      );
    });

    const dir = sort.direction === 'asc' ? 1 : -1;
    return [...list].sort((a, b) => {
      const valA = a[sort.key] || '';
      const valB = b[sort.key] || '';
      return valA.localeCompare(valB, 'uz', { numeric: true }) * dir;
    });
  }, [rows, query, sort]);

  function handleSort(key: SortKey) {
    setSort((prev) =>
      prev.key === key
        ? { key, direction: prev.direction === 'asc' ? 'desc' : 'asc' }
        : { key, direction: 'asc' },
    );
  }

  function openCreate() {
    setEditingId(null);
    setForm(emptyForm());
    setShowPassword(false);
    setFormError('');
    setDialogOpen(true);
  }

  function openEdit(row: CallCenterStaffMember) {
    setEditingId(row.id);
    setForm({
      fullName: row.fullName,
      login: row.login,
      password: '',
      phone: row.phone,
      department: row.department || 'Call-markaz',
    });
    setShowPassword(false);
    setFormError('');
    setDialogOpen(true);
  }

  async function handleSave() {
    setFormError('');
    if (!form.fullName.trim()) {
      setFormError('F.I.Sh kiritilishi shart');
      return;
    }
    if (!form.login.trim()) {
      setFormError('Login kiritilishi shart');
      return;
    }
    if (!editingId && form.password.length < 6) {
      setFormError('Parol kamida 6 belgidan iborat bo‘lsin');
      return;
    }
    if (editingId && form.password && form.password.length < 6) {
      setFormError('Yangi parol kamida 6 belgidan iborat bo‘lsin');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        id: editingId || undefined,
        fullName: form.fullName.trim(),
        login: form.login.trim().toLowerCase(),
        password: form.password ? form.password.trim() : undefined,
        phone: form.phone.trim(),
        department: form.department.trim(),
        roleName: 'Call-markaz',
      };

      const res = await fetch('/api/call-center/staff', {
        method: editingId ? 'PATCH' : 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = (await res.json()) as { item?: CallCenterStaffMember; error?: string };
      if (!res.ok) {
        throw new Error(data.error || 'Saqlab bo‘lmadi');
      }

      if (data.item) {
        const saved = data.item;
        setRows((prev) => {
          if (editingId) {
            return prev.map((r) => (r.id === editingId ? saved : r));
          }
          return [saved, ...prev];
        });
      } else {
        await loadRows();
      }

      toast.success(
        editingId ? 'Xodim ma’lumotlari yangilandi' : 'Yangi Call-markaz operatori qo‘shildi',
      );
      setDialogOpen(false);
    } catch (e) {
      setFormError(e instanceof Error ? e.message : 'Xatolik yuz berdi');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteConfirmId) return;
    setDeleting(true);
    try {
      const res = await fetch(
        `/api/call-center/staff?id=${encodeURIComponent(deleteConfirmId)}`,
        { method: 'DELETE', credentials: 'include' },
      );
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error || 'O‘chirib bo‘lmadi');
      }
      setRows((prev) => prev.filter((r) => r.id !== deleteConfirmId));
      toast.success('Xodim muvaffaqiyatli o‘chirildi');
      setDeleteConfirmId(null);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Xatolik');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <UsersStaffHero
        eyebrow="Aloqa & CRM"
        title="Call-markaz xodimlari"
        subtitle={`${rows.length} ta operator · Bemorlar bazasi va qo‘ng‘iroqlar boshqaruvi`}
        icon={PhoneCall}
        addLabel="Yangi operator"
        onAdd={openCreate}
      />

      <UsersStaffTableSection
        title="Call-markaz xodimlari ro‘yxati"
        searchPlaceholder="Ism, login yoki telefon bo‘yicha qidirish…"
        query={query}
        onQueryChange={setQuery}
        totalCount={rows.length}
        filteredCount={filtered.length}>
        <Table>
          <TableHeader>
            <TableRow className="border-slate-200/80 hover:bg-transparent">
              <TableHead className="w-12 text-xs font-semibold text-slate-500">#</TableHead>
              <UsersSortableHead
                title="F.I.Sh"
                sortKey="fullName"
                sort={sort}
                onSort={handleSort}
              />
              <UsersSortableHead
                title="Login"
                sortKey="login"
                sort={sort}
                onSort={handleSort}
              />
              <TableHead className="text-xs font-semibold text-slate-500">Bo‘lim / Rol</TableHead>
              <UsersSortableHead
                title="Telefon"
                sortKey="phone"
                sort={sort}
                onSort={handleSort}
              />
              <TableHead className="text-xs font-semibold text-slate-500">Holat</TableHead>
              <TableHead className="text-right text-xs font-semibold text-slate-500">Amallar</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map((row, index) => (
              <TableRow
                key={row.id}
                className="border-slate-100 text-sm text-slate-700 transition-colors hover:bg-violet-50/30">
                <TableCell className="font-medium text-slate-400">{index + 1}</TableCell>
                <UsersStaffNameCell fullName={row.fullName} />
                <UsersStaffLoginCode login={row.login} />
                <TableCell>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-100 px-2.5 py-0.5 text-xs font-semibold text-violet-800">
                    <Shield className="size-3" />
                    {row.department || 'Call-markaz'}
                  </span>
                </TableCell>
                <TableCell className="text-xs font-mono text-slate-600">
                  {row.phone || <span className="text-slate-400">—</span>}
                </TableCell>
                <TableCell>
                  <span
                    className={cn(
                      'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold',
                      row.status === 'Faol'
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-slate-100 text-slate-600',
                    )}>
                    {row.status === 'Faol' ? '● Faol' : '○ Nofaol'}
                  </span>
                </TableCell>
                <UsersStaffActionsCell
                  onEdit={() => openEdit(row)}
                  onDelete={() => setDeleteConfirmId(row.id)}
                />
              </TableRow>
            ))}
            {filtered.length === 0 && (
              <UsersStaffEmptyRow
                colSpan={7}
                icon={PhoneCall}
                loading={loading}
                title="Operator topilmadi"
                description={
                  query.trim()
                    ? 'Qidiruv bo‘yicha hech qanday operator topilmadi'
                    : 'Hozircha Call-markaz operatorlari ro‘yxati bo‘sh.'
                }
                addLabel="Yangi operator"
                onAdd={openCreate}
              />
            )}
          </TableBody>
        </Table>
      </UsersStaffTableSection>

      {/* Form Dialog */}
      <UsersStaffFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        editing={Boolean(editingId)}
        icon={PhoneCall}
        createTitle="Yangi Call-markaz operatori"
        editTitle="Operator ma’lumotlarini tahrirlash"
        createDescription="Call-markaz operatori profili va tizimga kirish ma’lumotlarini kiriting."
        editDescription="Operator ma’lumotlarini yangilang."
        saving={saving}
        createSaveLabel="Operator qo‘shish"
        saveLabel="Saqlash"
        error={formError}
        onSave={() => void handleSave()}
        hint={!editingId ? <UsersStaffPortalHint path="/call-center" /> : undefined}>
        <UsersStaffFormSection icon={UserRound} title="Shaxsiy ma’lumotlar">
          <div className="space-y-4">
            <div className="space-y-1.5">
              <UsersStaffFieldLabel htmlFor="cc-name" icon={UserRound}>
                F.I.Sh
              </UsersStaffFieldLabel>
              <Input
                id="cc-name"
                value={form.fullName}
                onChange={(e) => setForm((p) => ({ ...p, fullName: e.target.value }))}
                placeholder="Masalan: Azizova Madina Akramovna"
                className={USERS_STAFF_FIELD_CLASS}
              />
            </div>
            <div className="space-y-1.5">
              <UsersStaffFieldLabel htmlFor="cc-phone" icon={Phone}>
                Telefon raqami
              </UsersStaffFieldLabel>
              <Input
                id="cc-phone"
                value={form.phone}
                onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                placeholder="+998 90 123 45 67"
                className={USERS_STAFF_FIELD_CLASS}
              />
            </div>
            <div className="space-y-1.5">
              <UsersStaffFieldLabel htmlFor="cc-dept" icon={Building2}>
                Bo‘lim nomi
              </UsersStaffFieldLabel>
              <Input
                id="cc-dept"
                value={form.department}
                onChange={(e) => setForm((p) => ({ ...p, department: e.target.value }))}
                placeholder="Call-markaz"
                className={USERS_STAFF_FIELD_CLASS}
              />
            </div>
          </div>
        </UsersStaffFormSection>

        <UsersStaffFormSection icon={KeyRound} title="Kirish ma’lumotlari" variant="violet">
          <div className="space-y-4">
            <div className="space-y-1.5">
              <UsersStaffFieldLabel htmlFor="cc-login" icon={UserRound}>
                Login
              </UsersStaffFieldLabel>
              <Input
                id="cc-login"
                value={form.login}
                onChange={(e) => setForm((p) => ({ ...p, login: e.target.value }))}
                placeholder="operator_login"
                className={USERS_STAFF_FIELD_CLASS}
              />
            </div>
            <UsersStaffPasswordField
              id="cc-password"
              value={form.password}
              onChange={(v) => setForm((p) => ({ ...p, password: v }))}
              editing={Boolean(editingId)}
              showPassword={showPassword}
              onToggleShow={() => setShowPassword((p) => !p)}
              onGenerate={() => setForm((p) => ({ ...p, password: generateStaffPassword() }))}
            />
          </div>
        </UsersStaffFormSection>
      </UsersStaffFormDialog>

      {/* Delete Confirmation */}
      <AlertDialog
        open={Boolean(deleteConfirmId)}
        onOpenChange={(open) => !open && setDeleteConfirmId(null)}>
        <AlertDialogContent className="rounded-3xl border-slate-200">
          <AlertDialogHeader>
            <AlertDialogTitle>Operator hisobini o‘chirish</AlertDialogTitle>
            <AlertDialogDescription>
              Haqiqatan ham ushbu Call-markaz operatorini tizimdan o‘chirmoqchimisiz? Ushbu
              amalni ortga qaytarib bo‘lmaydi.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting} className="rounded-xl">
              Bekor qilish
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={deleting}
              onClick={() => void handleDelete()}
              className="rounded-xl bg-rose-600 text-white hover:bg-rose-700">
              {deleting ? 'O‘chirilmoqda…' : 'O‘chirish'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
