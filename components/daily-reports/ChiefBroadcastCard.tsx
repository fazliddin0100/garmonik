'use client';

/** Bosh shifokor: botga ulangan xodimlarga Telegram orqali xabar yuborish (rol va filial filtri bilan). */
import { useEffect, useMemo, useState } from 'react';
import { Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { Textarea } from '@/components/ui/textarea';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';

type Recipient = {
  chatId: number;
  userName: string;
  category: string;
  branchDb: string;
  accountKind: string;
};

const MAX = 2000;

const CATEGORY_LABEL: Record<string, string> = {
  doctor: 'Shifokor',
  cashier: 'Kassir',
  general: 'Boshqa xodim',
};

export default function ChiefBroadcastCard() {
  const [recipients, setRecipients] = useState<Recipient[]>([]);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [category, setCategory] = useState('');
  const [branch, setBranch] = useState('');
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [roleTarget, setRoleTarget] = useState('doctor');
  /** Tasdiqlash oynasi qaysi ro‘yxat uchun ochilganini bildiradi. */
  const [sendMode, setSendMode] = useState<'selected' | 'role'>('selected');
  const [error, setError] = useState('');
  const [result, setResult] = useState('');

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const r = await fetch('/api/daily-reports/chief/broadcast', { credentials: 'include', cache: 'no-store' });
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(j?.error || `HTTP ${r.status}`);
        if (alive) setRecipients(j.recipients ?? []);
      } catch (e) {
        if (alive) setError(e instanceof Error ? e.message : String(e));
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, []);

  const branches = useMemo(
    () => [...new Set(recipients.map((r) => r.branchDb).filter(Boolean))].sort(),
    [recipients],
  );
  const visible = useMemo(
    () => recipients.filter((r) => (!category || r.category === category) && (!branch || r.branchDb === branch)),
    [recipients, category, branch],
  );
  const visibleSelected = visible.filter((r) => selected.has(r.chatId)).length;
  const allVisibleSelected = visible.length > 0 && visibleSelected === visible.length;
  const chosen = useMemo(() => recipients.filter((r) => selected.has(r.chatId)), [recipients, selected]);
  const roleRecipients = useMemo(
    () => recipients.filter((r) => r.category === roleTarget),
    [recipients, roleTarget],
  );
  const targets = sendMode === 'role' ? roleRecipients : chosen;

  function toggle(chatId: number, on: boolean) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (on) next.add(chatId); else next.delete(chatId);
      return next;
    });
  }

  /** Ko‘rinib turgan (filtrga mos) qabul qiluvchilarni tanlaydi yoki bekor qiladi. */
  function toggleVisible() {
    setSelected((prev) => {
      const next = new Set(prev);
      for (const r of visible) {
        if (allVisibleSelected) next.delete(r.chatId); else next.add(r.chatId);
      }
      return next;
    });
  }

  async function send() {
    setConfirmOpen(false);
    setSending(true);
    setError('');
    setResult('');
    try {
      const r = await fetch('/api/daily-reports/chief/broadcast', {
        method: 'POST',
        credentials: 'include',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          chatIds: targets.map((c) => c.chatId),
          body: text.trim(),
          target: sendMode === 'role' ? `role:${roleTarget}` : 'selected',
        }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j?.error || `HTTP ${r.status}`);
      setResult(`Yuborildi: ${j.sent} ta${j.failed ? `, yetmadi: ${j.failed} ta` : ''}.`);
      setText('');
      setSelected(new Set());
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setSending(false);
    }
  }

  const hasText = text.trim().length > 0 && text.trim().length <= MAX;
  const canSend = chosen.length > 0 && hasText && !sending;
  const canSendRole = roleRecipients.length > 0 && hasText && !sending;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Xodimlarga xabar yuborish</CardTitle>
        <CardDescription>
          Botga ulangan xodimlarni tanlang va xabar yozing. Xabar Telegram orqali «Bosh shifokor xabari» deb yuboriladi.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4 md:grid-cols-2">
        <div className="grid gap-2">
          <div className="flex flex-wrap items-end gap-2">
            <div className="grid gap-1.5">
              <Label htmlFor="bc-category">Rol</Label>
              <NativeSelect id="bc-category" value={category} onChange={(e) => setCategory(e.target.value)}>
                <NativeSelectOption value="">barchasi</NativeSelectOption>
                {Object.entries(CATEGORY_LABEL).map(([k, v]) => (
                  <NativeSelectOption key={k} value={k}>{v}</NativeSelectOption>
                ))}
              </NativeSelect>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="bc-branch">Filial</Label>
              <NativeSelect id="bc-branch" value={branch} onChange={(e) => setBranch(e.target.value)}>
                <NativeSelectOption value="">barchasi</NativeSelectOption>
                {branches.map((b) => <NativeSelectOption key={b} value={b}>{b}</NativeSelectOption>)}
              </NativeSelect>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <Label>
              Qabul qiluvchilar: {chosen.length} tanlangan, ko‘rinmoqda {visible.length}
            </Label>
            <button
              type="button"
              className="text-xs text-primary underline-offset-4 hover:underline disabled:opacity-50"
              disabled={visible.length === 0}
              onClick={toggleVisible}
            >
              {allVisibleSelected ? 'Ko‘ringanlarni bekor qilish' : 'Ko‘ringanlarni tanlash'}
            </button>
          </div>

          {loading ?
            <p className="text-sm text-muted-foreground">Yuklanmoqda…</p>
          : recipients.length === 0 ?
            <p className="text-sm text-muted-foreground">
              {error ? `Ro‘yxat yuklanmadi: ${error}` : 'Botga ulangan xodim yo‘q.'}
            </p>
          : visible.length === 0 ?
            <p className="text-sm text-muted-foreground">Tanlangan filtr bo‘yicha xodim yo‘q.</p>
          : <ul className="grid max-h-72 gap-1 overflow-y-auto rounded-md border p-2">
              {visible.map((r) => (
                <li key={r.chatId}>
                  <label className="flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-sm hover:bg-muted">
                    <Checkbox
                      checked={selected.has(r.chatId)}
                      onCheckedChange={(v) => toggle(r.chatId, v === true)}
                    />
                    <span className="font-medium">{r.userName || 'Noma’lum'}</span>
                    <span className="text-xs text-muted-foreground">
                      {CATEGORY_LABEL[r.category] ?? r.category} · {r.branchDb || 'filial yo‘q'}
                    </span>
                  </label>
                </li>
              ))}
            </ul>}
        </div>

        <div className="grid content-start gap-2">
          <Label htmlFor="broadcast-text">Xabar matni</Label>
          <Textarea
            id="broadcast-text"
            value={text}
            maxLength={MAX}
            placeholder="Masalan: Ertaga soat 9:00 da yig‘ilish bo‘ladi."
            className="min-h-32"
            onChange={(e) => setText(e.target.value)}
          />
          <p className="text-xs text-muted-foreground">{text.length}/{MAX}</p>
          <div className="grid gap-1.5 rounded-md border p-3">
            <Label htmlFor="bc-role-target">Rol bo‘yicha yuborish</Label>
            <div className="flex items-center gap-2">
              <NativeSelect id="bc-role-target" value={roleTarget} onChange={(e) => setRoleTarget(e.target.value)}>
                {Object.entries(CATEGORY_LABEL).map(([k, v]) => (
                  <NativeSelectOption key={k} value={k}>{v}</NativeSelectOption>
                ))}
              </NativeSelect>
              <span className="text-xs text-muted-foreground">{roleRecipients.length} ta xodim</span>
            </div>
          </div>
          <div className="flex items-center justify-end gap-3">
            {result && <p className="text-sm text-teal-700">{result}</p>}
            <Button variant="outline" disabled={!canSendRole} onClick={() => { setSendMode('role'); setConfirmOpen(true); }}>
              Rol bo‘yicha yuborish
            </Button>
            <Button disabled={!canSend} onClick={() => { setSendMode('selected'); setConfirmOpen(true); }}>
              <Send /> Tanlanganlarga yuborish
            </Button>
          </div>
          {error && <p className="text-sm text-destructive" role="alert">{error}</p>}
        </div>
      </CardContent>

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xabarni yuborasizmi?</AlertDialogTitle>
            <AlertDialogDescription>
              {targets.length} ta xodimga Telegram orqali xabar yuboriladi
              {sendMode === 'role' && ` (rol: ${CATEGORY_LABEL[roleTarget] ?? roleTarget})`}. Yuborilgan xabarni qaytarib bo‘lmaydi.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Bekor qilish</AlertDialogCancel>
            <AlertDialogAction onClick={() => void send()}>Yuborish</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
