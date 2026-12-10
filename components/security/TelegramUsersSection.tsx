'use client';

/** Telegram foydalanuvchilarini tasdiqlash: botga /start yuborganlar ro'yxati va rol belgilash. */
import { useCallback, useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { STAFF_ROLE_LABELS, type StaffRole } from '@/lib/staff-portal/types';

type Pending = { chatId: number; tgName: string; tgUsername: string; firstSeenAt: string };
type Member = {
  chatId: number; fullName: string; role: string; tgName: string; tgUsername: string;
  assignedBy: string; assignedAt: string;
};

const ROLE_OPTIONS = Object.entries(STAFF_ROLE_LABELS) as [StaffRole, string][];

export default function TelegramUsersSection() {
  const [pending, setPending] = useState<Pending[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [drafts, setDrafts] = useState<Record<number, { fullName: string; role: string }>>({});
  const [busy, setBusy] = useState<number | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      const res = await fetch('/api/security/telegram-users', { credentials: 'include' });
      const body = (await res.json()) as { pending?: Pending[]; members?: Member[]; error?: string };
      if (!res.ok) {
        setError(body.error || 'O‘qib bo‘lmadi');
        return;
      }
      setPending(body.pending ?? []);
      setMembers(body.members ?? []);
    } catch {
      setError('Server xatosi');
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  function draftOf(chatId: number) {
    return drafts[chatId] ?? { fullName: '', role: '' };
  }

  function setDraft(chatId: number, patch: Partial<{ fullName: string; role: string }>) {
    setDrafts((prev) => ({ ...prev, [chatId]: { ...draftOf(chatId), ...patch } }));
  }

  async function assign(chatId: number) {
    const d = draftOf(chatId);
    setBusy(chatId);
    setError('');
    try {
      const res = await fetch('/api/security/telegram-users', {
        method: 'POST',
        credentials: 'include',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ chatId, fullName: d.fullName, role: d.role }),
      });
      const body = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(body.error || 'Saqlanmadi');
        return;
      }
      setDrafts((prev) => {
        const next = { ...prev };
        delete next[chatId];
        return next;
      });
      await load();
    } catch {
      setError('Server xatosi');
    } finally {
      setBusy(null);
    }
  }

  async function reject(chatId: number) {
    setBusy(chatId);
    setError('');
    try {
      const res = await fetch('/api/security/telegram-users', {
        method: 'DELETE',
        credentials: 'include',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ chatId }),
      });
      if (!res.ok) {
        const body = (await res.json()) as { error?: string };
        setError(body.error || 'O‘chirilmadi');
        return;
      }
      await load();
    } catch {
      setError('Server xatosi');
    } finally {
      setBusy(null);
    }
  }

  return (
    <section className="rounded-2xl border bg-white p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h3 className="font-semibold">Telegram foydalanuvchilari</h3>
          <p className="text-sm text-slate-500">
            Botga /start yuborganlar shu yerda kutadi. Ism va rolni belgilab tasdiqlang.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => void load()}>
          Yangilash
        </Button>
      </div>

      {error && <p className="mb-3 text-sm text-red-600">{error}</p>}

      <h4 className="mb-2 text-sm font-semibold text-slate-700">Kutayotganlar ({pending.length})</h4>
      {pending.length === 0 ? (
        <p className="mb-6 text-sm text-slate-400">Hozircha yangi so‘rov yo‘q.</p>
      ) : (
        <div className="mb-6 space-y-3">
          {pending.map((p) => {
            const d = draftOf(p.chatId);
            return (
              <div key={p.chatId} className="grid gap-3 rounded-xl border p-3 md:grid-cols-[1fr_1fr_1fr_auto]">
                <div className="text-sm">
                  <p className="font-medium text-slate-900">{p.tgName || 'Noma’lum'}</p>
                  <p className="text-xs text-slate-500">
                    {p.tgUsername ? `@${p.tgUsername}` : 'username yo‘q'} · {new Date(p.firstSeenAt).toLocaleString('uz-UZ')}
                  </p>
                </div>
                <input
                  className="rounded-lg border px-3 py-2 text-sm"
                  placeholder="To‘liq ism (masalan, Ali Valiyev)"
                  value={d.fullName}
                  onChange={(e) => setDraft(p.chatId, { fullName: e.target.value })}
                />
                <select
                  className="rounded-lg border px-3 py-2 text-sm"
                  value={d.role}
                  onChange={(e) => setDraft(p.chatId, { role: e.target.value })}
                >
                  <option value="">Rolni tanlang</option>
                  {ROLE_OPTIONS.map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    disabled={busy === p.chatId || d.fullName.trim().length < 3 || !d.role}
                    onClick={() => void assign(p.chatId)}
                  >
                    Tasdiqlash
                  </Button>
                  <Button variant="outline" size="sm" disabled={busy === p.chatId} onClick={() => void reject(p.chatId)}>
                    Rad etish
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <h4 className="mb-2 text-sm font-semibold text-slate-700">Tasdiqlanganlar ({members.length})</h4>
      {members.length === 0 ? (
        <p className="text-sm text-slate-400">Hali tasdiqlangan foydalanuvchi yo‘q.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-xs uppercase text-slate-500">
              <tr>
                <th className="py-2">Ism</th>
                <th className="py-2">Rol</th>
                <th className="py-2">Telegram</th>
                <th className="py-2">Tasdiqlagan</th>
              </tr>
            </thead>
            <tbody>
              {members.map((m) => (
                <tr key={m.chatId} className="border-t">
                  <td className="py-2 font-medium">{m.fullName}</td>
                  <td className="py-2">{STAFF_ROLE_LABELS[m.role as StaffRole] ?? m.role}</td>
                  <td className="py-2 text-slate-500">{m.tgUsername ? `@${m.tgUsername}` : m.tgName || '—'}</td>
                  <td className="py-2 text-slate-500">{m.assignedBy}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
