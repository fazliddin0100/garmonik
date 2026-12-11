'use client';

/**
 * Bosh shifokor: yuborilgan topshiriqlar tarixi. Xodim ismini bossangiz, u bilan suhbat
 * butun ekranda ochiladi: shifokor xabarlari, xodim javoblari, AI tekshiruvi va yangi xabar yozish.
 */
import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Download, FileText, RefreshCw, Sparkles } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';

type Issue = { severity: 'high' | 'medium' | 'low'; title: string; detail: string };

type Check = {
  verdict: 'mos' | 'farq' | 'noaniq';
  summary: string;
  issues: Issue[];
  checkedAt: string;
  checkedBy: string;
};

type Submission = {
  id: number;
  kind: 'text' | 'document' | 'photo';
  body: string;
  fileId: string | null;
  fileName: string;
  mimeType: string;
  fileSize: number | null;
  createdAt: string;
  check: Check | null;
};

type Recipient = {
  chatId: number;
  userName: string;
  delivered: boolean;
  ackedAt: string | null;
  submissions: Submission[];
};

type Broadcast = {
  id: number;
  sentBy: string;
  target: string;
  body: string;
  sentAt: string;
  recipients: Recipient[];
};

type Msg =
  | { key: string; at: string; side: 'doctor'; text: string; target: string; delivered: boolean; acked: string | null }
  | { key: string; at: string; side: 'user'; sub: Submission; userName: string };

const TARGET_LABEL: Record<string, string> = {
  doctor: 'Shifokorlar',
  cashier: 'Kassirlar',
  general: 'Boshqa xodimlar',
};

const VERDICT: Record<Check['verdict'], { label: string; variant: 'default' | 'destructive' | 'outline' | 'secondary' }> = {
  mos: { label: 'TO‘G‘RI', variant: 'secondary' },
  farq: { label: 'NOTO‘G‘RI', variant: 'destructive' },
  noaniq: { label: 'ANIQLAB BO‘LMADI', variant: 'outline' },
};

const SEVERITY: Record<Issue['severity'], { label: string; variant: 'destructive' | 'default' | 'outline' }> = {
  high: { label: 'Yuqori', variant: 'destructive' },
  medium: { label: 'O‘rta', variant: 'default' },
  low: { label: 'Past', variant: 'outline' },
};

function targetText(t: string) {
  if (t === 'selected') return 'Tanlanganlar';
  if (t === 'direct') return 'Shaxsiy xabar';
  if (t.startsWith('role:')) return TARGET_LABEL[t.slice(5)] ?? t.slice(5);
  return t;
}

const when = (s: string) => new Date(s).toLocaleString('uz-UZ', { dateStyle: 'short', timeStyle: 'short' });

function size(n: number | null) {
  if (!n) return '';
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}

/** Bir xodim bilan barcha xabarlar (shifokor va xodim), vaqt bo‘yicha. */
function conversationFor(items: Broadcast[], chatId: number): Msg[] {
  const out: Msg[] = [];
  for (const b of items) {
    for (const r of b.recipients) {
      if (r.chatId !== chatId) continue;
      out.push({
        key: `b${b.id}`, at: b.sentAt, side: 'doctor', text: b.body, target: b.target,
        delivered: r.delivered, acked: r.ackedAt,
      });
      for (const s of r.submissions) {
        out.push({ key: `s${s.id}`, at: s.createdAt, side: 'user', sub: s, userName: r.userName });
      }
    }
  }
  return out.sort((a, b) => a.at.localeCompare(b.at));
}

function CheckResult({ check }: { check: Check }) {
  const v = VERDICT[check.verdict];
  return (
    <div className="grid gap-2 rounded-md border border-primary/30 bg-primary/5 p-2">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant={v.variant}>{v.label}</Badge>
        <span className="text-xs text-muted-foreground">{when(check.checkedAt)}{check.checkedBy && ` · ${check.checkedBy}`}</span>
      </div>
      {check.summary && <p className="text-sm">{check.summary}</p>}
      {check.issues.length > 0 && (
        <ol className="grid gap-1.5">
          {check.issues.map((i, idx) => (
            <li key={idx} className="grid gap-0.5 rounded border bg-background p-2">
              <div className="flex items-center gap-2">
                <Badge variant={SEVERITY[i.severity].variant}>{SEVERITY[i.severity].label}</Badge>
                <span className="text-sm font-medium">{i.title}</span>
              </div>
              {i.detail && <span className="text-sm text-muted-foreground">{i.detail}</span>}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

function UserBubble({
  s, userName, onCheck, checking,
}: { s: Submission; userName: string; onCheck: (id: number) => void; checking: number | null }) {
  return (
    <div className="mr-auto grid w-full max-w-[75%] gap-2 rounded-2xl rounded-tl-sm border bg-background px-4 py-3 shadow-sm">
      <p className="text-xs text-muted-foreground">{userName || 'Xodim'} · {when(s.createdAt)}</p>
      {s.body && <p className="text-sm whitespace-pre-wrap">{s.body}</p>}
      {s.fileId && (
        <a
          href={`/api/daily-reports/chief/broadcast/file?id=${s.id}`}
          className="inline-flex w-fit items-center gap-2 rounded border bg-muted px-2 py-1 text-sm hover:bg-accent"
        >
          <FileText className="size-4" />
          <span className="font-medium">{s.fileName || 'fayl'}</span>
          {size(s.fileSize) && <span className="text-xs text-muted-foreground">{size(s.fileSize)}</span>}
          <Download className="size-4" />
        </a>
      )}
      {s.check && <CheckResult check={s.check} />}
      <div>
        <Button size="sm" variant="outline" disabled={checking !== null} onClick={() => onCheck(s.id)}>
          <Sparkles /> {checking === s.id ? 'Tekshirilmoqda…' : s.check ? 'Qayta tekshirish' : 'AI bilan tekshirish'}
        </Button>
      </div>
    </div>
  );
}

/** Telegram uslubidagi belgilar: ✗ yetmadi, ✓ yetkazildi, ✓✓ (ko‘k) xodim qabul qildi. */
function Ticks({ delivered, acked }: { delivered: boolean; acked: string | null }) {
  if (!delivered) return <span className="text-rose-200" title="Yetkazilmadi">✗</span>;
  if (acked) {
    return (
      <span className="text-sky-300" title={`Qabul qildi · ${when(acked)}`} aria-label="Qabul qilindi">✓✓</span>
    );
  }
  return <span className="opacity-70" title="Yetkazildi">✓</span>;
}

function DoctorBubble({ m }: { m: Extract<Msg, { side: 'doctor' }> }) {
  const time = new Date(m.at).toLocaleTimeString('uz-UZ', { hour: '2-digit', minute: '2-digit' });
  return (
    <div className="ml-auto grid w-full max-w-[75%] gap-1 rounded-2xl rounded-tr-sm bg-primary px-4 py-3 text-primary-foreground shadow-sm">
      {m.target === 'direct' && <p className="text-xs opacity-80">Shaxsiy xabar</p>}
      <p className="text-sm whitespace-pre-wrap">{m.text}</p>
      <div className="flex items-center justify-end gap-1 text-[11px] leading-none">
        <span className="opacity-70">{time}</span>
        <span className="text-[13px] font-semibold tracking-tighter">
          <Ticks delivered={m.delivered} acked={m.acked} />
        </span>
      </div>
    </div>
  );
}

export default function ChiefBroadcastHistory() {
  const [items, setItems] = useState<Broadcast[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [checkError, setCheckError] = useState('');
  const [checking, setChecking] = useState<number | null>(null);
  const [open, setOpen] = useState<number | null>(null);
  /** Ochiq suhbat: qaysi xodim bilan. */
  const [chat, setChat] = useState<{ chatId: number; userName: string } | null>(null);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState('');
  const endRef = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    setBusy(true);
    setError('');
    try {
      const r = await fetch('/api/daily-reports/chief/broadcast?history=1', { credentials: 'include', cache: 'no-store' });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j?.error || `HTTP ${r.status}`);
      setItems(j.broadcasts ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const messages = useMemo(() => (chat ? conversationFor(items, chat.chatId) : []), [items, chat]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' });
  }, [messages.length, chat]);

  async function runCheck(id: number) {
    setChecking(id);
    setCheckError('');
    try {
      const r = await fetch('/api/daily-reports/chief/broadcast/check', {
        method: 'POST',
        credentials: 'include',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ id }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j?.error || `HTTP ${r.status}`);
      await load();
    } catch (e) {
      setCheckError(e instanceof Error ? e.message : String(e));
    } finally {
      setChecking(null);
    }
  }

  async function sendMessage() {
    const text = draft.trim();
    if (!text || !chat) return;
    setSending(true);
    setNotice('');
    try {
      const r = await fetch('/api/daily-reports/chief/broadcast', {
        method: 'POST',
        credentials: 'include',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ chatIds: [chat.chatId], body: text, target: 'direct' }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j?.error || `HTTP ${r.status}`);
      setNotice(j.sent ? '' : 'Xabar yetkazilmadi (xodim botni bloklagan bo‘lishi mumkin).');
      setDraft('');
      await load();
    } catch (e) {
      setNotice(e instanceof Error ? e.message : String(e));
    } finally {
      setSending(false);
    }
  }

  return (
    <Card className="flex max-h-[80vh] flex-col gap-0 py-0">
      <CardHeader className="shrink-0 border-b py-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle>Yuborilgan topshiriqlar</CardTitle>
            <CardDescription>
              Qatorni bosing — xodimlar chiqadi. Xodim ismini bossangiz, u bilan suhbat to‘liq ekranda ochiladi.
            </CardDescription>
          </div>
          <Button variant="outline" onClick={() => void load()} disabled={busy}>
            <RefreshCw /> Yangilash
          </Button>
        </div>
      </CardHeader>
      <CardContent className="min-h-0 flex-1 overflow-y-auto py-4">
        {error && <p className="mb-3 text-sm text-destructive" role="alert">Yuklanmadi: {error}</p>}
        {checkError && <p className="mb-3 text-sm text-destructive" role="alert">Tekshiruv: {checkError}</p>}
        {!error && items.length === 0 && !busy && (
          <p className="text-sm text-muted-foreground">Hali hech qanday xabar yuborilmagan.</p>
        )}
        {items.length > 0 && (
          <Table>
            <TableHeader className="sticky top-0 z-10 bg-card shadow-[inset_0_-1px_0_var(--border)]">
              <TableRow>
                <TableHead>Vaqti</TableHead>
                <TableHead>Kimga</TableHead>
                <TableHead>Topshiriq</TableHead>
                <TableHead>Yuborgan</TableHead>
                <TableHead>Natija</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((b) => {
                const ok = b.recipients.filter((r) => r.delivered).length;
                const fail = b.recipients.length - ok;
                const acked = b.recipients.filter((r) => r.ackedAt).length;
                const answered = b.recipients.filter((r) => r.submissions.length > 0).length;
                return (
                  <Fragment key={b.id}>
                    <TableRow className="cursor-pointer" onClick={() => setOpen(open === b.id ? null : b.id)} aria-expanded={open === b.id}>
                      <TableCell className="whitespace-nowrap">{when(b.sentAt)}</TableCell>
                      <TableCell>{targetText(b.target)} ({b.recipients.length})</TableCell>
                      <TableCell className="max-w-md whitespace-normal">
                        <span className="line-clamp-2 text-sm">{b.body}</span>
                      </TableCell>
                      <TableCell>{b.sentBy || '—'}</TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          <Badge variant="secondary">yetdi: {ok}</Badge>
                          <Badge variant="outline">qabul qildi: {acked}/{ok}</Badge>
                          <Badge variant={answered ? 'default' : 'outline'}>topshirdi: {answered}/{ok}</Badge>
                          {fail > 0 && <Badge variant="destructive">yetmadi: {fail}</Badge>}
                        </div>
                      </TableCell>
                    </TableRow>
                    {open === b.id && (
                      <TableRow>
                        <TableCell colSpan={5} className="whitespace-normal">
                          <div className="flex flex-wrap gap-2 py-2">
                            {b.recipients.map((r) => (
                              <button
                                key={r.chatId}
                                type="button"
                                onClick={() => {
                                  setChat({ chatId: r.chatId, userName: r.userName });
                                  setDraft('');
                                  setNotice('');
                                }}
                                className="flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm hover:bg-accent"
                              >
                                <span className="font-medium text-primary">{r.userName || 'Noma’lum'}</span>
                                {!r.delivered ?
                                  <Badge variant="destructive">yetmadi</Badge>
                                : r.ackedAt ?
                                  <Badge variant="secondary">qabul qildi</Badge>
                                : <Badge variant="outline">kutilmoqda</Badge>}
                                {r.submissions.length > 0 && <Badge variant="default">{r.submissions.length} javob</Badge>}
                              </button>
                            ))}
                          </div>
                        </TableCell>
                      </TableRow>
                    )}
                  </Fragment>
                );
              })}
            </TableBody>
          </Table>
        )}
      </CardContent>

      <Dialog open={chat !== null} onOpenChange={(o) => { if (!o) setChat(null); }}>
        <DialogContent className="inset-0! top-0! left-0! flex h-dvh! w-screen! max-w-none! translate-x-0! translate-y-0! flex-col gap-0 rounded-none p-0 sm:max-w-none">
          <DialogHeader className="shrink-0 border-b px-6 py-4 pr-14">
            <DialogTitle className="text-lg">{chat?.userName || 'Noma’lum'}</DialogTitle>
            <DialogDescription>Topshiriqlar va xabarlar suhbati. Yangi xabar pastdan yuboriladi.</DialogDescription>
          </DialogHeader>

          {checkError && <p className="shrink-0 px-6 pt-3 text-sm text-destructive" role="alert">Tekshiruv: {checkError}</p>}

          <div className="min-h-0 flex-1 overflow-y-auto bg-muted/30 px-6 py-6">
            <div className="mx-auto grid max-w-3xl gap-4">
              {messages.length === 0 && (
                <p className="text-center text-sm text-muted-foreground">Bu xodim bilan hali xabar almashilmagan.</p>
              )}
              {messages.map((m) => (
                m.side === 'doctor' ?
                  <DoctorBubble key={m.key} m={m} />
                : <UserBubble
                    key={m.key}
                    s={m.sub}
                    userName={m.userName}
                    onCheck={(id) => void runCheck(id)}
                    checking={checking}
                  />
              ))}
              <div ref={endRef} />
            </div>
          </div>

          <div className="shrink-0 border-t bg-background px-6 py-4">
            <div className="mx-auto grid max-w-3xl gap-2">
              {notice && <p className="text-sm text-teal-700">{notice}</p>}
              <div className="flex items-end gap-3">
                <Textarea
                  value={draft}
                  maxLength={2000}
                  placeholder="Xodimga xabar yozing…"
                  className="min-h-14 flex-1"
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) void sendMessage();
                  }}
                />
                <Button disabled={sending || !draft.trim()} onClick={() => void sendMessage()}>
                  {sending ? 'Yuborilmoqda…' : 'Yuborish'}
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">Ctrl+Enter bilan ham yuborish mumkin.</p>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
