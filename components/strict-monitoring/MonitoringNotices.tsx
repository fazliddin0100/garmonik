'use client';

import { useEffect, useState } from 'react';
import { AlertTriangle, BellRing, X } from 'lucide-react';
import { useStaffPortalViewOptional } from '@/components/staff/StaffPortalViewContext';
import { useMonitoringNotifications } from './useMonitoringNotifications';

/** Менюдаги «Қатъий назорат» ёнидаги ўқилмаган эслатмалар сони. */
export function MonitoringNavBadge({ active, className = '' }: { active?: boolean; className?: string }) {
  const { unread } = useMonitoringNotifications();
  if (!unread) return null;
  return (
    <span className={`ml-auto inline-flex min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] leading-5 font-bold ${active ? 'bg-white text-red-600' : 'bg-red-600 text-white'} ${className}`}
      aria-label={`${unread} та эслатма`}>
      {unread > 99 ? '99+' : unread}
    </span>
  );
}

const SEEN_KEY = 'strict-monitoring-toast-seen';
function seenSet(): Set<string> {
  try {
    return new Set(JSON.parse(sessionStorage.getItem(SEEN_KEY) || '[]'));
  } catch {
    return new Set();
  }
}

/**
 * Янги эслатма келганда экран пастида қалқиб чиқадиган хабар (ҳар бир эслатма бир марта).
 * «Кўриш» — «Қатъий назорат» бўлимини очади.
 */
export function MonitoringReminderToast() {
  const { items } = useMonitoringNotifications();
  const nav = useStaffPortalViewOptional();
  const [shown, setShown] = useState<string[]>([]);

  useEffect(() => {
    if (!items.length) return;
    const seen = seenSet();
    const fresh = items.filter((n) => !seen.has(n.id)).map((n) => n.id);
    if (!fresh.length) return;
    fresh.forEach((id) => seen.add(id));
    try {
      sessionStorage.setItem(SEEN_KEY, JSON.stringify([...seen].slice(-300)));
    } catch {
      /* */
    }
    setShown(fresh);
  }, [items]);

  const list = items.filter((n) => shown.includes(n.id));
  if (!list.length || nav?.view === 'nazorat') return null;
  const first = list[0];
  const overdue = first.kind === 'overdue';
  return (
    <div role="status" aria-live="polite"
      className={`fixed right-4 bottom-4 z-[60] w-[min(420px,calc(100vw-2rem))] rounded-2xl border bg-white p-4 shadow-2xl ${overdue ? 'border-red-300' : 'border-amber-300'}`}>
      <div className="flex items-start gap-3">
        <span className={`grid size-9 shrink-0 place-items-center rounded-xl ${overdue ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'}`}>
          {overdue ? <AlertTriangle className="size-5" /> : <BellRing className="size-5" />}
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-slate-900">Қатъий назорат{list.length > 1 ? ` — ${list.length} та эслатма` : ''}</p>
          <p className="mt-0.5 whitespace-pre-line text-sm text-slate-700">{first.text}</p>
          <div className="mt-3 flex gap-2">
            {nav && (
              <button type="button" className="rounded-lg bg-sky-700 px-3 py-1.5 text-sm font-semibold text-white hover:bg-sky-800"
                onClick={() => { setShown([]); nav.openView('nazorat'); }}>
                Кўриш
              </button>
            )}
            <button type="button" className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm hover:bg-slate-50" onClick={() => setShown([])}>Кейинроқ</button>
          </div>
        </div>
        <button type="button" className="rounded-md p-1 text-slate-400 hover:text-slate-700" aria-label="Ёпиш" onClick={() => setShown([])}><X className="size-4" /></button>
      </div>
    </div>
  );
}
