'use client';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Check, RefreshCcw, Users, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';

type UserItem = {
  id: string;
  branch: string;
  kind: 'admin' | 'staff' | 'kassa';
  login: string;
  fullName: string;
  role: string;
  isActive: boolean;
  createdAt: string | null;
};

type BranchInfo = { name: string; count: number; error?: string };

const KIND_LABEL: Record<UserItem['kind'], string> = {
  admin: 'Admin',
  staff: 'Xodim',
  kassa: 'Kassa',
};

/** Barcha bazalardagi (asosiy + filiallar) foydalanuvchilar — qaysi filialga tegishli ekani bilan. */
export default function AllUsersSection() {
  const [items, setItems] = useState<UserItem[]>([]);
  const [branches, setBranches] = useState<BranchInfo[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [branchFilter, setBranchFilter] = useState('');

  async function load() {
    setLoading(true);
    try {
      const res = await fetch('/api/security/all-users', {
        credentials: 'include',
        cache: 'no-store',
      });
      const json = (await res.json()) as {
        items?: UserItem[];
        branches?: BranchInfo[];
        error?: string;
      };
      if (!res.ok) throw new Error(json.error || 'Foydalanuvchilarni olishda xatolik');
      setItems(json.items ?? []);
      setBranches(json.branches ?? []);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Yuklashda xatolik');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (branchFilter && item.branch !== branchFilter) return false;
      if (!q) return true;
      return [item.branch, item.login, item.fullName, item.role, KIND_LABEL[item.kind]]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [items, search, branchFilter]);

  return (
    <section className="rounded-2xl border bg-white p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Users className="size-4 text-violet-600" />
          <h3 className="font-semibold">Barcha foydalanuvchilar (filiallar bo‘yicha)</h3>
        </div>
        <Button
          size="sm"
          variant="outline"
          className="gap-2"
          disabled={loading}
          onClick={() => void load()}>
          <RefreshCcw className="size-3.5" />
          Yangilash
        </Button>
      </div>
      <p className="mb-3 text-sm text-slate-500">
        Asosiy baza va barcha filial bazalarida yaratilgan foydalanuvchilar. Jami:{' '}
        <span className="font-medium text-slate-700">{items.length}</span>
      </p>

      <div className="mb-3 flex flex-wrap gap-2">
        <Button
          size="sm"
          variant={branchFilter === '' ? 'default' : 'outline'}
          className="h-7 rounded-lg text-xs"
          onClick={() => setBranchFilter('')}>
          Hammasi · {items.length}
        </Button>
        {branches.map((branch) => (
          <Button
            key={branch.name}
            size="sm"
            variant={branchFilter === branch.name ? 'default' : 'outline'}
            className="h-7 rounded-lg text-xs"
            title={branch.error}
            onClick={() => setBranchFilter(branch.name)}>
            {branch.name} · {branch.error ? 'xato' : branch.count}
          </Button>
        ))}
      </div>

      {branches.some((branch) => branch.error) ? (
        <p className="mb-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
          Ayrim filial bazalaridan o‘qib bo‘lmadi:{' '}
          {branches
            .filter((branch) => branch.error)
            .map((branch) => branch.name)
            .join(', ')}
          . Ro‘yxat to‘liq emas.
        </p>
      ) : null}

      <Input
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Qidirish: filial, login, F.I.SH, rol..."
        className="mb-3 max-w-md"
      />

      <div className="max-h-[32rem] overflow-auto">
        <table className="w-full min-w-[720px] text-xs">
          <thead className="sticky top-0 bg-white">
            <tr className="text-left text-slate-500">
              <th className="py-2">#</th>
              <th>Filial</th>
              <th>Login</th>
              <th>F.I.SH</th>
              <th>Turi</th>
              <th>Rol</th>
              <th className="text-center">Faol</th>
              <th>Yaratilgan</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((item, index) => (
              <tr key={`${item.branch}:${item.id}`} className="border-t">
                <td className="py-2 text-slate-400">{index + 1}</td>
                <td className="font-medium text-slate-800">{item.branch}</td>
                <td className="font-mono">{item.login || '-'}</td>
                <td>{item.fullName || '-'}</td>
                <td>{KIND_LABEL[item.kind]}</td>
                <td>{item.role || '-'}</td>
                <td className="text-center">
                  {item.isActive ? (
                    <Check className="mx-auto size-4 text-emerald-600" />
                  ) : (
                    <X className="mx-auto size-4 text-amber-500" />
                  )}
                </td>
                <td>
                  {item.createdAt ? new Date(item.createdAt).toLocaleString('uz-UZ') : '-'}
                </td>
              </tr>
            ))}
            {!loading && filtered.length === 0 ? (
              <tr>
                <td className="py-3 text-slate-400" colSpan={8}>
                  Foydalanuvchi topilmadi
                </td>
              </tr>
            ) : null}
            {loading && items.length === 0 ? (
              <tr>
                <td className="py-3 text-slate-400" colSpan={8}>
                  Yuklanmoqda…
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </section>
  );
}
