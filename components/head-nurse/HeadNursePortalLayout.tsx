'use client';

import RoleAwareUserMenu from '@/components/auth/RoleAwareUserMenu';
import { useHeadNurseView, type HeadNurseViewId } from '@/components/head-nurse/HeadNurseViewContext';
import { staffHomePath } from '@/lib/staff-portal/staff-home';
import { isStaffRole, STAFF_ROLE_LABELS, type StaffRole } from '@/lib/staff-portal/types';
import {
  BedDouble,
  ClipboardList,
  HeartPulse,
  Home,
  Hospital,
  LayoutGrid,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useRouter } from 'next/navigation';
import type { ReactNode } from 'react';
import { useEffect, useMemo, useState } from 'react';

type MeStaff = {
  kind: 'staff';
  role: StaffRole;
  fullName: string;
};

const NAV: { view: HeadNurseViewId; label: string; icon: LucideIcon }[] = [
  { view: 'home', label: 'Bosh sahifa', icon: Home },
  { view: 'yotqizish', label: 'Yotqizish', icon: ClipboardList },
  { view: 'statsionar', label: 'Statsionar', icon: Hospital },
  { view: 'kuzatuv', label: 'Uyga kuzatuv', icon: HeartPulse },
  { view: 'xonalar', label: 'Xonalar', icon: BedDouble },
];

export default function HeadNursePortalLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { view, title, setView } = useHeadNurseView();
  const [session, setSession] = useState<MeStaff | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch('/api/auth/me', { credentials: 'include', cache: 'no-store' });
        const me = await res.json();
        if (cancelled) return;
        if (me?.kind === 'staff' && me.role === 'head_nurse') {
          setSession({ kind: 'staff', role: 'head_nurse', fullName: me.fullName ?? 'Bosh hamshira' });
          return;
        }
        if (
          me?.kind === 'admin' &&
          me.routeGroup === 'nursing' &&
          typeof me.fullName === 'string'
        ) {
          setSession({ kind: 'staff', role: 'head_nurse', fullName: me.fullName });
          return;
        }
        if (me?.kind === 'staff' && isStaffRole(me.role)) {
          router.replace(staffHomePath(me.role));
          return;
        }
        router.replace('/auth/login');
      } catch {
        if (!cancelled) router.replace('/auth/login');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [router]);

  const navClass = useMemo(
    () => (active: boolean) =>
      `workspace-nav-item workspace-focus-ring flex min-h-11 w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors ${active ? 'is-active' : ''}`,
    [],
  );

  if (!session) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-slate-100 text-slate-500">
        Yuklanmoqda…
      </div>
    );
  }

  return (
    <div className="workspace-theme relative flex h-dvh w-full min-w-0 overflow-hidden bg-[var(--background)]" data-workspace="head_nurse">
      <aside className="z-30 hidden h-dvh w-60 shrink-0 flex-col overflow-hidden border-r border-slate-200/70 bg-white/90 backdrop-blur-xl md:flex">
        <div className="shrink-0 border-b border-slate-200/70 px-4 py-5">
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--workspace-accent)]">
            Xodim kabineti
          </p>
          <p className="mt-1 text-lg font-bold text-slate-900">Bosh hamshira</p>
          <div className="workspace-role-card mt-3 flex items-center gap-2 rounded-xl border px-3 py-2 text-xs">
            <LayoutGrid className="workspace-role-accent size-4 shrink-0" />
            <span className="truncate font-medium">{session.fullName}</span>
          </div>
          <p className="mt-1 px-1 text-[11px] text-slate-500">
            {STAFF_ROLE_LABELS.head_nurse}
          </p>
        </div>
        <nav className="min-h-0 flex-1 space-y-0.5 overflow-y-auto overscroll-y-contain p-3">
          {NAV.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.view}
                type="button"
                onClick={() => setView(item.view)}
                className={navClass(view === item.view)}>
                <Icon className="size-4 shrink-0 opacity-90" />
                {item.label}
              </button>
            );
          })}
        </nav>
      </aside>

      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        <header className="z-20 shrink-0 border-b border-slate-200/70 bg-white/90 shadow-[0_8px_28px_-26px_rgba(15,23,42,0.5)] backdrop-blur-xl">
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-4 md:px-6 lg:px-8">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--workspace-accent)]">Kabinet</p>
              <h1 className="text-xl font-bold tracking-tight text-slate-900 md:text-2xl">
                {view === 'home' ? 'Bosh hamshira kabineti' : title}
              </h1>
            </div>
            <RoleAwareUserMenu />
          </div>
          <nav aria-label="Kabinet navigatsiyasi" className="flex gap-2 overflow-x-auto border-t border-slate-100 bg-slate-50/75 px-3 py-2 md:hidden">
            {NAV.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.view}
                  type="button"
                  onClick={() => setView(item.view)}
                  className={`workspace-nav-item workspace-focus-ring flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl border border-transparent px-3 py-2 text-xs font-semibold ${
                    view === item.view ? 'is-active' : 'bg-white'
                  }`}>
                  <Icon className="size-3.5" />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </header>
        <main className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-y-contain p-4 md:p-6 lg:p-8">
          <div className="w-full min-w-0">{children}</div>
        </main>
      </div>
    </div>
  );
}
