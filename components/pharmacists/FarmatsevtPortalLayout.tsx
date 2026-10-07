'use client';

import RoleAwareUserMenu from '@/components/auth/RoleAwareUserMenu';
import { staffHomePath } from '@/lib/staff-portal/staff-home';
import { isStaffRole, STAFF_ROLE_LABELS, type StaffRole } from '@/lib/staff-portal/types';
import { Pill } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';

type MeStaff = {
  kind: 'staff';
  id: string;
  role: StaffRole;
  login: string;
  fullName: string;
};

export default function FarmatsevtPortalLayout({
  children,
}: {
  children: ReactNode;
}) {
  const router = useRouter();
  const [session, setSession] = useState<MeStaff | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch('/api/auth/me', {
          credentials: 'include',
          cache: 'no-store',
        });
        const me = (await res.json()) as {
          kind?: string;
          role?: string;
          id?: string;
          login?: string;
          fullName?: string;
        };
        if (cancelled) return;
        if (
          me?.kind === 'staff' &&
          typeof me.role === 'string' &&
          isStaffRole(me.role) &&
          me.role === 'farmatsevt'
        ) {
          setSession({
            kind: 'staff',
            id: String(me.id ?? ''),
            role: me.role,
            login: String(me.login ?? ''),
            fullName: String(me.fullName ?? ''),
          });
          setLoading(false);
          return;
        }
        if (me?.kind === 'staff' && typeof me.role === 'string' && isStaffRole(me.role)) {
          router.replace(staffHomePath(me.role));
          return;
        }
        router.replace('/auth/login?next=/farmatsevt');
      } catch {
        if (!cancelled) router.replace('/auth/login?next=/farmatsevt');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [router]);

  if (loading || !session) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500">
        Farmatsevt kabineti yuklanmoqda…
      </div>
    );
  }

  return (
    <div className="flex min-h-dvh w-full min-w-0 flex-col bg-gradient-to-br from-teal-50/60 via-slate-50 to-emerald-50/80 text-slate-800 antialiased">
      <header className="sticky top-0 z-30 border-b border-emerald-100/80 bg-white/85 shadow-xs backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3.5">
            <div className="relative flex size-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-tr from-emerald-600 via-teal-600 to-cyan-500 text-white shadow-lg shadow-emerald-600/20 transition-transform duration-200 hover:scale-105">
              <Pill className="size-6" />
              <span className="absolute -bottom-0.5 -right-0.5 size-3 rounded-full border-2 border-white bg-emerald-400" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
                  Dorixona N1
                </span>
              </div>
              <h1 className="truncate text-lg font-extrabold text-slate-900 sm:text-xl tracking-tight">
                Farmatsevt Boshqaruv Markazi
              </h1>
              <p className="truncate text-xs font-medium text-slate-500">
                {session.fullName || STAFF_ROLE_LABELS.farmatsevt}
                {session.login ? ` (@${session.login})` : ''}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <RoleAwareUserMenu />
          </div>
        </div>
      </header>
      <main className="mx-auto w-full min-w-0 max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
        {children}
      </main>
    </div>
  );
}
