'use client';

/** Cheklangan yoki to‘xtatilgan foydalanuvchilar botda qoldirgan xabarlar va ularga javoblar. */
import { useCallback, useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';

type Message = {
  id: number;
  chatId: number;
  senderName: string;
  senderUsername: string;
  body: string;
  createdAt: string;
  read: boolean;
  reply: string | null;
  repliedAt: string | null;
  repliedBy: string;
};

function escapeRegExp(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Qidiruv so‘zini matnda ajratib ko‘rsatadi. */
function Highlight({ text, q }: { text: string; q: string }) {
  if (!q) return <>{text}</>;
  const parts = text.split(new RegExp(`(${escapeRegExp(q)})`, 'gi'));
  return (
    <>
      {parts.map((part, i) =>
        part.toLowerCase() === q.toLowerCase() ? (
          <mark key={i} className="rounded bg-amber-200 px-0.5 text-slate-900">{part}</mark>
        ) : (
          <span key={i}>{part}</span>
        ),
      )}
    </>
  );
}

export default function TelegramInboxSection() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [query, setQuery] = useState('');
  const [onlyUnread, setOnlyUnread] = useState(false);
  const [busy, setBusy] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [replyingTo, setReplyingTo] = useState<number | null>(null);
  const [draft, setDraft] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      const res = await fetch('/api/security/telegram-messages', { credentials: 'include' });
      const body = (await res.json()) as { messages?: Message[]; error?: string };
      if (!res.ok) {
        setError(body.error || 'O‘qib bo‘lmadi');
        return;
      }
      setMessages(body.messages ?? []);
    } catch {
      setError('Server xatosi');
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function sendReply(id: number) {
    const text = draft.trim();
    if (!text) return;
    setBusy(id);
    setError('');
    setNotice('');
    try {
      const res = await fetch('/api/security/telegram-messages/reply', {
        method: 'POST',
        credentials: 'include',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ id, body: text }),
      });
      const body = (await res.json()) as { ok?: boolean; delivered?: boolean; error?: string };
      if (!res.ok) {
        setError(body.error || 'Yuborib bo‘lmadi');
        return;
      }
      setNotice(body.delivered ? 'Javob foydalanuvchiga yuborildi.' : 'Javob saqlandi, lekin Telegram’ga yetkazilmadi.');
      setReplyingTo(null);
      setDraft('');
      await load();
    } catch {
      setError('Server xatosi');
    } finally {
      setBusy(null);
    }
  }

  async function markRead(id: number) {
    setBusy(id);
    try {
      await fetch('/api/security/telegram-messages', {
        method: 'POST',
        credentials: 'include',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ id }),
      });
      await load();
    } finally {
      setBusy(null);
    }
  }

  const unread = messages.filter((m) => !m.read).length;
  const q = query.trim();
  const filtered = messages.filter((m) => {
    if (onlyUnread && m.read) return false;
    if (!q) return true;
    const needle = q.toLowerCase();
    return [m.senderName, m.senderUsername, m.body, m.reply ?? '', String(m.chatId)]
      .some((field) => field.toLowerCase().includes(needle));
  });

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-5 flex items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold text-slate-900">
            Kiruvchi xabarlar {unread > 0 && <span className="ml-2 rounded-full bg-rose-600 px-2 py-0.5 text-xs text-white">{unread}</span>}
          </h3>
          <p className="text-sm text-slate-500">Botdan cheklangan yoki to‘xtatilgan foydalanuvchilar qoldirgan xabarlar.</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => void load()}>
          Yangilash
        </Button>
      </div>

      {error && <p className="mb-3 text-sm text-red-600">{error}</p>}
      {notice && <p className="mb-3 text-sm text-teal-700">{notice}</p>}

      {messages.length > 0 && (
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Qidirish: @username, ism, xabar matni…"
            className="h-9 flex-1 rounded-md border border-slate-200 bg-white px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-teal-600/40"
          />
          <div className="flex items-center gap-2">
            <Button variant={onlyUnread ? 'default' : 'outline'} size="sm" onClick={() => setOnlyUnread((v) => !v)}>
              Faqat o‘qilmaganlar
            </Button>
            <span className="whitespace-nowrap text-xs text-slate-500">
              {filtered.length} / {messages.length}
            </span>
          </div>
        </div>
      )}

      {messages.length === 0 ? (
        <p className="text-sm text-slate-400">Hozircha xabar yo‘q.</p>
      ) : filtered.length === 0 ? (
        <p className="text-sm text-slate-400">Qidiruv bo‘yicha xabar topilmadi.</p>
      ) : (
        <div className="space-y-3">
          {filtered.map((m) => (
            <div
              key={m.id}
              className={`rounded-xl border p-4 ${m.read ? 'border-slate-200 bg-white' : 'border-rose-100 bg-rose-50/50'}`}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-slate-900">
                    <Highlight text={m.senderName || 'Noma’lum'} q={q} />{' '}
                    {m.senderUsername && (
                      <span className="font-normal text-slate-500">
                        @<Highlight text={m.senderUsername} q={q} />
                      </span>
                    )}
                    <span className="ml-2 text-xs font-normal text-slate-400">ID {m.chatId}</span>
                  </p>
                  <p className="mt-1 whitespace-pre-wrap break-words text-sm text-slate-700">
                    <Highlight text={m.body} q={q} />
                  </p>
                  <p className="mt-1 text-xs text-slate-400">{new Date(m.createdAt).toLocaleString('uz-UZ')}</p>
                </div>
                {replyingTo !== m.id && (
                  <div className="flex shrink-0 flex-col gap-2">
                    <Button
                      size="sm"
                      disabled={busy === m.id}
                      onClick={() => {
                        setReplyingTo(m.id);
                        setDraft('');
                        setNotice('');
                      }}
                    >
                      Javob berish
                    </Button>
                    {!m.read && (
                      <Button size="sm" variant="outline" disabled={busy === m.id} onClick={() => void markRead(m.id)}>
                        O‘qildi
                      </Button>
                    )}
                  </div>
                )}
              </div>

              {m.reply && replyingTo !== m.id && (
                <div className="mt-3 rounded-lg border border-teal-100 bg-teal-50/60 p-3">
                  <p className="text-xs font-medium text-teal-700">
                    Sizning javobingiz · {m.repliedBy}
                    {m.repliedAt && <span className="font-normal text-slate-400"> · {new Date(m.repliedAt).toLocaleString('uz-UZ')}</span>}
                  </p>
                  <p className="mt-1 whitespace-pre-wrap break-words text-sm text-slate-700">
                    <Highlight text={m.reply} q={q} />
                  </p>
                </div>
              )}

              {replyingTo === m.id && (
                <div className="mt-3 space-y-2">
                  <Textarea
                    value={draft}
                    maxLength={2000}
                    placeholder="Javobingizni yozing. U foydalanuvchiga botdan yuboriladi."
                    onChange={(e) => setDraft(e.target.value)}
                    className="min-h-24"
                  />
                  <div className="flex justify-end gap-2">
                    <Button variant="outline" size="sm" disabled={busy === m.id} onClick={() => setReplyingTo(null)}>
                      Bekor qilish
                    </Button>
                    <Button size="sm" disabled={busy === m.id || draft.trim().length === 0} onClick={() => void sendReply(m.id)}>
                      Yuborish
                    </Button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
