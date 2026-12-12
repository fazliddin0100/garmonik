'use client';

/** Telegram foydalanuvchilarini tasdiqlash: botga /start yuborganlar ro'yxati va rol belgilash. */
import { useCallback, useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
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
import { KADRLAR_ROLE_OPTIONS, getKadrlarRoleLabel } from '@/lib/kadrlar/roles';

type Pending = { chatId: number; tgName: string; tgUsername: string; firstSeenAt: string; phone: string | null };
type Member = {
  chatId: number; fullName: string; role: string; tgName: string; tgUsername: string; phone: string | null;
  assignedBy: string; assignedAt: string; status: 'active' | 'suspended' | 'stopped';
};

const ROLE_OPTIONS: [string, string][] = KADRLAR_ROLE_OPTIONS.map((o) => [o.key, o.label]);

export default function TelegramUsersSection({ mode }: { mode: 'pending' | 'members' }) {
  const [pending, setPending] = useState<Pending[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [drafts, setDrafts] = useState<Record<number, { fullName: string; role: string }>>({});
  const [busy, setBusy] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [confirmTarget, setConfirmTarget] = useState<{ member: Member; action: 'suspend' | 'stop' } | null>(null);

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

  /** Vaqtincha cheklash yoki faollashtirish. */
  async function setSuspension(m: Member, suspended: boolean) {
    setBusy(m.chatId);
    setError('');
    try {
      const res = await fetch('/api/security/telegram-users/suspend', {
        method: 'POST',
        credentials: 'include',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ chatId: m.chatId, suspended }),
      });
      if (!res.ok) {
        const body = (await res.json()) as { error?: string };
        setError(body.error || 'Saqlanmadi');
        return;
      }
      await load();
    } catch {
      setError('Server xatosi');
    } finally {
      setBusy(null);
    }
  }

  /** Botdan to‘xtatish — ma'lumotlar saqlanadi, faqat tiklash orqali qaytadi. */
  async function stopMember(m: Member) {
    setBusy(m.chatId);
    setError('');
    try {
      const res = await fetch('/api/security/telegram-users/revoke', {
        method: 'POST',
        credentials: 'include',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ chatId: m.chatId }),
      });
      if (!res.ok) {
        const body = (await res.json()) as { error?: string };
        setError(body.error || 'Cheklab bo‘lmadi');
        return;
      }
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
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-5 flex items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold text-slate-900">
            {mode === 'pending' ? 'Ulanish so‘rovlari' : 'Tasdiqlangan a’zolar'}
          </h3>
          <p className="text-sm text-slate-500">
            {mode === 'pending'
              ? 'Botga /start yuborganlar shu yerda kutadi. Ism va rolni belgilab tasdiqlang.'
              : 'Tasdiqlangan foydalanuvchilarni cheklash, to‘xtatish yoki tiklash mumkin.'}
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => void load()}>
          Yangilash
        </Button>
      </div>

      {error && <p className="mb-3 text-sm text-red-600">{error}</p>}

      {mode === 'pending' && (
        <>
      <h4 className="mb-2 text-sm font-semibold text-slate-700">Kutayotganlar ({pending.length})</h4>
      {pending.length === 0 ? (
        <p className="mb-6 text-sm text-slate-400">Hozircha yangi so‘rov yo‘q.</p>
      ) : (
        <div className="mb-6 space-y-3">
          {pending.map((p) => {
            const d = draftOf(p.chatId);
            return (
              <div key={p.chatId} className="grid gap-3 rounded-xl border border-teal-100 bg-teal-50/60 p-4 md:grid-cols-[1fr_1fr_1fr_auto] md:items-center">
                <div className="text-sm">
                  <p className="font-medium text-slate-900">{p.tgName || 'Noma’lum'}</p>
                  <p className="text-xs text-slate-500">
                    {p.tgUsername ? `@${p.tgUsername}` : 'username yo‘q'} · {new Date(p.firstSeenAt).toLocaleString('uz-UZ')}{p.phone ? ` · 📱 ${p.phone}` : ''}
                  </p>
                </div>
                <input
                  className="h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-teal-600/40"
                  placeholder="To‘liq ism (masalan, Ali Valiyev)"
                  value={d.fullName}
                  onChange={(e) => setDraft(p.chatId, { fullName: e.target.value })}
                />
                <select
                  className="h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-teal-600/40"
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

        </>
      )}
      {mode === 'members' && (
        <>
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
                <th className="py-2 text-right">Amal</th>
              </tr>
            </thead>
            <tbody>
              {members.map((m) => (
                <tr key={m.chatId} className="border-t">
                  <td className="py-2 font-medium">
                    {m.fullName}
                    {m.status === 'suspended' && <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-700">Cheklangan</span>}
                    {m.status === 'stopped' && <span className="ml-2 rounded-full bg-rose-100 px-2 py-0.5 text-xs font-medium text-rose-700">To‘xtatilgan</span>}
                  </td>
                  <td className="py-2">{getKadrlarRoleLabel(m.role)}</td>
                  <td className="py-2 text-slate-500">{m.tgUsername ? `@${m.tgUsername}` : m.tgName || '—'}{m.phone ? ` · 📱 ${m.phone}` : ''}</td>
                  <td className="py-2 text-slate-500">{m.assignedBy}</td>
                  <td className="py-2 text-right">
                    <div className="flex justify-end gap-2">
                      {m.status === 'stopped' ? (
                        <Button variant="outline" size="sm" disabled={busy === m.chatId} onClick={() => void setSuspension(m, false)}>
                          Tiklash
                        </Button>
                      ) : (
                        <>
                          <Button variant="outline" size="sm" disabled={busy === m.chatId} onClick={() => (m.status === 'suspended' ? void setSuspension(m, false) : setConfirmTarget({ member: m, action: 'suspend' }))}>
                            {m.status === 'suspended' ? 'Faollashtirish' : 'Cheklash'}
                          </Button>
                          <Button variant="outline" size="sm" className="text-rose-700 hover:text-rose-800" disabled={busy === m.chatId} onClick={() => setConfirmTarget({ member: m, action: 'stop' })}>
                            To‘xtatish
                          </Button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

        </>
      )}

      <AlertDialog open={confirmTarget !== null} onOpenChange={(open) => !open && setConfirmTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {confirmTarget?.action === 'stop' ? 'Botdan to‘xtatilsinmi?' : 'Vaqtincha cheklansinmi?'}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {confirmTarget?.action === 'stop'
                ? `${confirmTarget.member.fullName} botdan to‘xtatiladi. Ma’lumotlari saqlanadi, «Tiklash» tugmasi orqali qaytarish mumkin.`
                : `${confirmTarget?.member.fullName ?? ''} vaqtincha botdan foydalana olmaydi, ertalabki vazifalar va eslatmalar yuborilmaydi. Istalgan vaqtda faollashtirish mumkin.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Bekor qilish</AlertDialogCancel>
            <AlertDialogAction
              className={confirmTarget?.action === 'stop' ? 'bg-rose-600 hover:bg-rose-700' : undefined}
              onClick={() => {
                const target = confirmTarget;
                setConfirmTarget(null);
                if (!target) return;
                if (target.action === 'stop') void stopMember(target.member);
                else void setSuspension(target.member, true);
              }}>
              {confirmTarget?.action === 'stop' ? 'To‘xtatish' : 'Cheklash'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
