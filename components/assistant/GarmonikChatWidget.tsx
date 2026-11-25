'use client';

import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { persistDashboardInitialView } from '@/lib/dashboard/views';
import { persistPortalInitialSection } from '@/lib/portal/sections';
import { usersViewPath, type UsersViewId } from '@/lib/users/views';
import type { AssistantAction, AssistantReply } from '@/lib/assistant/types';
import { resolveAssistantActionHref } from '@/lib/assistant/action-url';
import { shouldAutoApplyNavigation } from '@/lib/assistant/navigation';
import { cn } from '@/lib/utils';
import type { ReactNode } from 'react';
import { ArrowUpRight, ArrowUp, RotateCcw, ShieldCheck, Sparkles, X } from 'lucide-react';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';

type ChatMsg = {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  actions?: AssistantAction[];
  suggestions?: string[];
  openInNewTab?: boolean;
  error?: boolean;
};

type Status = { ai: boolean; name: string; role: string; suggestions: string[] };

const MAX_LEN = 2000;
const HISTORY_TURNS = 12;

/** Faqat sayt ichidagi havola: "/..." (lekin "//host" emas). */
function isSafeHref(href: string): boolean {
  return href.startsWith('/') && !href.startsWith('//') && !href.startsWith('/\\');
}

/** **qalin**, `kod` va «• » / «- » ro'yxatlarini xavfsiz (React matni sifatida) ko'rsatadi. */
function renderInline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return <strong key={i} className="font-semibold">{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return <code key={i} className="rounded bg-background/70 px-1 py-px font-mono text-[0.85em]">{part.slice(1, -1)}</code>;
    }
    return part;
  });
}

function renderMessage(text: string): ReactNode {
  const blocks: ReactNode[] = [];
  let list: string[] = [];
  const flush = () => {
    if (!list.length) return;
    blocks.push(
      <ul key={`l${blocks.length}`} className="my-1 space-y-0.5 pl-4">
        {list.map((li, i) => <li key={i} className="list-disc marker:text-muted-foreground">{renderInline(li)}</li>)}
      </ul>,
    );
    list = [];
  };
  for (const line of text.split('\n')) {
    const m = /^\s*(?:•|-|\*)\s+(.*)$/.exec(line);
    if (m) { list.push(m[1]!); continue; }
    flush();
    blocks.push(line.trim() ? <p key={`p${blocks.length}`}>{renderInline(line)}</p> : <div key={`s${blocks.length}`} className="h-1.5" />);
  }
  flush();
  return blocks;
}

function Avatar({ className }: { className?: string }) {
  return (
    <div className={cn('relative size-7 shrink-0 overflow-hidden rounded-full bg-background ring-1 ring-border', className)}>
      <Image src="/garmonik-logo-user.png" alt="" fill className="object-cover p-0.5" sizes="28px" />
    </div>
  );
}

export default function GarmonikChatWidget() {
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<Status | null>(null);
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const fabRef = useRef<HTMLButtonElement>(null);

  const welcome = useCallback(
    (s: Status | null): ChatMsg => ({
      id: 'welcome',
      role: 'assistant',
      text: [
        `Assalomu alaykum${s?.name ? `, **${s.name}**` : ''}!`,
        s?.ai ?
          'Men Garmonik yordamchisiman. Statistika, navbat, bemor qidirish, kerakli sahifani ochish va tizimdan foydalanish bo\'yicha savol bering — oddiy so\'z bilan yozavering.'
        : 'Statistika, navbat, bemor qidirish va sahifa ochish bo\'yicha yordam beraman.',
      ].join('\n'),
      suggestions: s?.suggestions,
    }),
    [],
  );

  // Holat (AI ulanganmi, rolga mos takliflar) — faqat birinchi ochilganda so'raladi
  useEffect(() => {
    if (!open || status) return;
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch('/api/assistant/chat', { credentials: 'include', cache: 'no-store' });
        if (!res.ok) throw new Error();
        const s = (await res.json()) as Status;
        if (cancelled) return;
        setStatus(s);
        setMessages((m) => (m.length ? m : [welcome(s)]));
      } catch {
        if (!cancelled) setMessages((m) => (m.length ? m : [welcome(null)]));
      }
    })();
    return () => { cancelled = true; };
  }, [open, status, welcome]);

  useEffect(() => {
    if (open && listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [messages, open, loading]);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setOpen(false); requestAnimationFrame(() => fabRef.current?.focus()); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  // Matn maydoni balandligi matnga qarab (5 qatorgacha)
  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 132)}px`;
  }, [input]);

  const applyAction = useCallback(
    (action: AssistantAction, openInNewTab?: boolean) => {
      const href = resolveAssistantActionHref(action);
      if (!isSafeHref(href)) return;
      if (openInNewTab) {
        window.open(href, '_blank', 'noopener,noreferrer');
        return;
      }
      setOpen(false);
      switch (action.type) {
        case 'navigate':
          router.push(href);
          break;
        case 'dashboard_view':
          persistDashboardInitialView(action.view);
          router.push('/dashboard');
          break;
        case 'portal_section':
          persistPortalInitialSection(action.section);
          router.push(href);
          break;
        case 'users_view':
          persistPortalInitialSection('users');
          router.push(usersViewPath(action.view as UsersViewId));
          break;
      }
    },
    [router],
  );

  const sendMessage = useCallback(
    async (raw: string) => {
      const text = raw.trim().slice(0, MAX_LEN);
      if (!text || loading) return;

      // Suhbat tarixi faqat shu sahifa xotirasida (brauzerga yozilmaydi); serverga oxirgi 12 ta xabar
      const history = messages
        .filter((m) => m.id !== 'welcome' && !m.error)
        .slice(-HISTORY_TURNS)
        .map((m) => ({ role: m.role, text: m.text }));

      setMessages((m) => [...m, { id: `u-${Date.now()}`, role: 'user', text }]);
      setInput('');
      setLoading(true);

      try {
        const res = await fetch('/api/assistant/chat', {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message: text, history, pathname }),
        });
        const data = (await res.json().catch(() => ({}))) as AssistantReply & { error?: string };
        if (!res.ok) throw new Error(data.error || 'Javob olib bo\'lmadi. Qayta urinib ko\'ring.');

        const actions = (data.actions ?? []).filter((a) => isSafeHref(resolveAssistantActionHref(a)));
        setMessages((m) => [
          ...m,
          {
            id: `a-${Date.now()}`,
            role: 'assistant',
            text: data.message || '—',
            actions,
            suggestions: data.suggestions,
            openInNewTab: data.openInNewTab,
          },
        ]);

        const action = actions[0];
        if (action && actions.length === 1 && shouldAutoApplyNavigation(text, data.message ?? '')) {
          applyAction(action, data.openInNewTab);
        }
      } catch (e) {
        setMessages((m) => [
          ...m,
          {
            id: `e-${Date.now()}`,
            role: 'assistant',
            error: true,
            text: e instanceof Error && e.message ? e.message : 'Javob olib bo\'lmadi. Qayta urinib ko\'ring.',
          },
        ]);
      } finally {
        setLoading(false);
        inputRef.current?.focus();
      }
    },
    [loading, messages, pathname, applyAction],
  );

  const resetChat = () => {
    setMessages([welcome(status)]);
    setInput('');
    inputRef.current?.focus();
  };

  const lastAssistantId = [...messages].reverse().find((m) => m.role === 'assistant')?.id;

  return (
    <div className="fixed right-4 bottom-16 z-[200] flex flex-col items-end gap-3 sm:right-8 sm:bottom-20 md:right-10 md:bottom-24">
      {open && (
        <section
          role="dialog"
          aria-label="Garmonik yordamchi"
          className={cn(
            'flex flex-col overflow-hidden border bg-card text-card-foreground shadow-2xl',
            'max-sm:fixed max-sm:inset-0 max-sm:z-[210] max-sm:rounded-none',
            'sm:h-[min(640px,calc(100dvh-12rem))] sm:min-h-[320px] sm:w-[400px] sm:rounded-2xl',
            'motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-2',
          )}>
          <header className="flex items-center gap-3 border-b bg-primary px-4 py-3 text-primary-foreground">
            <Avatar className="size-9 ring-2 ring-primary-foreground/30" />
            <div className="min-w-0 flex-1">
              <h2 className="truncate text-sm leading-tight font-semibold">Garmonik yordamchi</h2>
              <p className="mt-0.5 flex items-center gap-1.5 text-xs text-primary-foreground/80">
                <span className={cn('size-1.5 rounded-full', status?.ai ? 'bg-emerald-300' : 'bg-primary-foreground/60')} />
                {status ? (status.ai ? 'AI yordamchi · savol bering' : 'Asosiy rejim') : 'Ulanmoqda…'}
              </p>
            </div>
            <Button
              type="button"
              size="icon-sm"
              variant="ghost"
              className="text-primary-foreground hover:bg-primary-foreground/15 hover:text-primary-foreground"
              onClick={resetChat}
              aria-label="Yangi suhbat"
              title="Yangi suhbat">
              <RotateCcw className="size-4" />
            </Button>
            <Button
              type="button"
              size="icon-sm"
              variant="ghost"
              className="text-primary-foreground hover:bg-primary-foreground/15 hover:text-primary-foreground"
              onClick={() => { setOpen(false); requestAnimationFrame(() => fabRef.current?.focus()); }}
              aria-label="Yopish"
              title="Yopish (Esc)">
              <X className="size-4" />
            </Button>
          </header>

          <div ref={listRef} className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-4 py-4" aria-live="polite">
            {messages.map((msg) =>
              msg.role === 'user' ? (
                <div key={msg.id} className="flex justify-end">
                  <div className="max-w-[85%] rounded-2xl rounded-br-md bg-primary px-3.5 py-2 text-sm leading-relaxed whitespace-pre-wrap text-primary-foreground">
                    {msg.text}
                  </div>
                </div>
              ) : (
                <div key={msg.id} className="flex items-start gap-2.5">
                  <Avatar className="mt-0.5" />
                  <div className="min-w-0 flex-1">
                    <div
                      className={cn(
                        'inline-block max-w-full rounded-2xl rounded-tl-md px-3.5 py-2 text-sm leading-relaxed [overflow-wrap:anywhere]',
                        msg.error ? 'border border-destructive/30 bg-destructive/10 text-destructive' : 'bg-muted text-foreground',
                      )}>
                      {renderMessage(msg.text)}
                    </div>
                    {msg.actions && msg.actions.length > 0 && (
                      <div className="mt-2 flex flex-col items-start gap-1.5">
                        {msg.actions.map((action, i) => (
                          <Button
                            key={i}
                            type="button"
                            size="sm"
                            variant="outline"
                            className="h-auto max-w-full justify-start gap-1.5 py-1.5 text-left text-xs whitespace-normal"
                            onClick={() => applyAction(action, msg.openInNewTab)}>
                            <span className="min-w-0">{action.label}</span>
                            <ArrowUpRight className="size-3.5 shrink-0 text-muted-foreground" />
                          </Button>
                        ))}
                      </div>
                    )}
                    {msg.id === lastAssistantId && !loading && msg.suggestions && msg.suggestions.length > 0 && (
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {msg.suggestions.map((s) => (
                          <button
                            key={s}
                            type="button"
                            className="rounded-full border bg-background px-3 py-1 text-xs text-foreground transition-colors hover:border-primary/40 hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                            onClick={() => void sendMessage(s)}>
                            {s}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ),
            )}
            {loading && (
              <div className="flex items-center gap-2.5" aria-label="Javob yozilmoqda">
                <Avatar />
                <div className="flex gap-1 rounded-2xl rounded-tl-md bg-muted px-3.5 py-3">
                  {[0, 1, 2].map((i) => (
                    <span
                      key={i}
                      className="size-1.5 rounded-full bg-muted-foreground/60 motion-safe:animate-bounce"
                      style={{ animationDelay: `${i * 0.15}s` }}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>

          <form
            className="border-t bg-card px-3 pt-3 pb-2"
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage(input);
            }}>
            <div className="flex items-end gap-2 rounded-xl border bg-background p-1.5 focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/30">
              <Textarea
                ref={inputRef}
                rows={1}
                value={input}
                maxLength={MAX_LEN}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    void sendMessage(input);
                  }
                }}
                placeholder="Savolingizni yozing…"
                aria-label="Savol"
                className="max-h-[132px] min-h-9 flex-1 resize-none border-0 bg-transparent px-2 py-2 text-sm shadow-none focus-visible:ring-0 dark:bg-transparent"
              />
              <Button
                type="submit"
                size="icon-sm"
                className="mb-0.5 shrink-0 rounded-lg"
                disabled={loading || !input.trim()}
                aria-label="Yuborish">
                <ArrowUp className="size-4" />
              </Button>
            </div>
            <p className="mt-1.5 flex items-center justify-between gap-2 px-1 text-[11px] text-muted-foreground">
              <span className="flex items-center gap-1">
                <ShieldCheck className="size-3" />
                Parol va shaxsiy ma&apos;lumot yozmang
              </span>
              {input.length > MAX_LEN - 200 ? <span>{input.length}/{MAX_LEN}</span> : <span>Enter — yuborish</span>}
            </p>
          </form>
        </section>
      )}

      <button
        ref={fabRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={cn(
          'group relative flex size-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg transition hover:scale-105 hover:shadow-xl focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none',
          !open && 'chat-fab-idle',
          open && 'max-sm:hidden',
        )}
        aria-label={open ? 'Yordamchini yopish' : 'Garmonik yordamchini ochish'}
        aria-expanded={open}>
        {open ? (
          <X className="size-6" />
        ) : (
          <>
            <div className="relative size-10 overflow-hidden rounded-full bg-background ring-2 ring-primary-foreground/40">
              <Image src="/garmonik-logo-user.png" alt="" fill className="object-cover p-0.5" sizes="40px" />
            </div>
            <span className="absolute -top-0.5 -right-0.5 flex size-5 items-center justify-center rounded-full bg-background text-primary shadow ring-1 ring-border">
              <Sparkles className="size-3" />
            </span>
          </>
        )}
      </button>
    </div>
  );
}
