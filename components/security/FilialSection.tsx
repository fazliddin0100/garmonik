'use client';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Building2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

type BranchItem = {
  id: string;
  name: string;
  adminLogin: string;
  createdAt: string;
};

export default function FilialSection() {
  const [items, setItems] = useState<BranchItem[]>([]);
  const [name, setName] = useState('');
  const [adminLogin, setAdminLogin] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const res = await fetch('/api/security/branches', { credentials: 'include' });
      const json = (await res.json()) as { items?: BranchItem[]; error?: string };
      if (!res.ok) throw new Error(json.error || 'Filiallarni olishda xatolik');
      setItems(json.items ?? []);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Yuklashda xatolik');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function createBranch() {
    if (!name.trim() || !adminLogin.trim() || !adminPassword.trim()) {
      toast.error('Filial nomi, login va parolni kiriting');
      return;
    }
    setSaving(true);
    try {
      const res = await fetch('/api/security/branches', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          adminLogin: adminLogin.trim(),
          adminPassword,
        }),
      });
      const json = (await res.json()) as { error?: string; item?: BranchItem };
      if (!res.ok) throw new Error(json.error || 'Filial yaratilmadi');
      toast.success(
        `Filial yaratildi. Login: ${json.item?.adminLogin ?? adminLogin.trim()}`,
      );
      setName('');
      setAdminLogin('');
      setAdminPassword('');
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Filial yaratilmadi');
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="rounded-2xl border bg-white p-5">
      <div className="mb-3 flex items-center gap-2">
        <Building2 className="size-4 text-violet-600" />
        <h3 className="font-semibold">Yangi filial</h3>
      </div>
      <p className="mb-4 text-sm text-slate-500">
        Har bir filial alohida bazada ochiladi. Unda super admindan boshqa barcha
        imkoniyatlar bo‘ladi. Yaratilgan admin{' '}
        <span className="font-medium text-slate-700">
          /dashboard?view=service-types
        </span>{' '}
        sahifasiga kiradi.
      </p>
      <div className="grid gap-2 md:grid-cols-4">
        <Input
          placeholder="Filial nomi"
          value={name}
          onChange={(e) => setName(e.target.value)}
          disabled={saving}
        />
        <Input
          placeholder="Admin login"
          value={adminLogin}
          autoComplete="off"
          onChange={(e) => setAdminLogin(e.target.value)}
          disabled={saving}
        />
        <Input
          placeholder="Admin parol"
          type="password"
          value={adminPassword}
          autoComplete="new-password"
          onChange={(e) => setAdminPassword(e.target.value)}
          disabled={saving}
        />
        <Button onClick={() => void createBranch()} disabled={saving}>
          {saving ? 'Yaratilmoqda…' : 'Filial qo‘shish'}
        </Button>
      </div>

      <div className="mt-4 overflow-auto text-sm">
        <table className="w-full">
          <thead>
            <tr className="text-left text-slate-500">
              <th className="py-1">Filial</th>
              <th>Admin login</th>
              <th>Yaratilgan</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id} className="border-t">
                <td className="py-2">{item.name}</td>
                <td>{item.adminLogin}</td>
                <td>{new Date(item.createdAt).toLocaleString('uz-UZ')}</td>
              </tr>
            ))}
            {!loading && items.length === 0 ? (
              <tr>
                <td className="py-3 text-slate-400" colSpan={3}>
                  Hali filial yo‘q
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </section>
  );
}
