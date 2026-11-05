'use client';

import { useEffect, useSyncExternalStore } from 'react';
import { monitoringApi } from '@/lib/strict-monitoring/api-client';
import type { MonitoringNotification } from '@/lib/strict-monitoring/types';

/**
 * Эслатмалар учун умумий кузатувчи: бир нечта компонент (меню нишони, қалқувчи хабар, панел)
 * битта сўров билан ишлайди. Ҳар 60 сонияда янгиланади — сўров серверда эслатма хизматини ҳам ишга туширади.
 */
type State = { items: MonitoringNotification[]; unread: number; ready: boolean };
let state: State = { items: [], unread: 0, ready: false };
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setInterval> | null = null;
let users = 0;
let inflight: Promise<void> | null = null;

const emit = () => listeners.forEach((l) => l());

export function refreshMonitoringNotifications(): Promise<void> {
  if (inflight) return inflight;
  inflight = monitoringApi.notifications()
    .then((r) => {
      state = { items: r.items, unread: r.unread, ready: true };
      emit();
    })
    .catch(() => {
      /* рухсат йўқ ёки тармоқ — жимгина */
    })
    .finally(() => {
      inflight = null;
    });
  return inflight;
}

export async function markMonitoringNotificationsRead(ids: string[] | 'all') {
  state = {
    ...state,
    items: ids === 'all' ? [] : state.items.filter((n) => !ids.includes(n.id)),
    unread: ids === 'all' ? 0 : Math.max(0, state.unread - ids.length),
  };
  emit();
  try {
    await monitoringApi.markRead(ids);
  } finally {
    void refreshMonitoringNotifications();
  }
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}
const snapshot = () => state;
const serverSnapshot = (): State => ({ items: [], unread: 0, ready: false });

export function useMonitoringNotifications(enabled = true): State {
  const s = useSyncExternalStore(subscribe, snapshot, serverSnapshot);
  useEffect(() => {
    if (!enabled) return;
    users += 1;
    if (users === 1) {
      void refreshMonitoringNotifications();
      timer = setInterval(() => {
        if (document.visibilityState === 'visible') void refreshMonitoringNotifications();
      }, 60_000);
    }
    return () => {
      users -= 1;
      if (users === 0 && timer) {
        clearInterval(timer);
        timer = null;
      }
    };
  }, [enabled]);
  return s;
}
