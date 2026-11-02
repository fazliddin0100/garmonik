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
      <div className="flex h-dvh items-center justify-center bg-slate-950 text-xs text-slate-500">
        Farmatsevt kabineti yuklanmoqda\u2026
      </div>
    );
  }

  return (
    <div className="workspace-theme workspace-atmosphere relative flex h-dvh w-full min-w-0 flex-col overflow-hidden bg-[linear-gradient(165deg,#07140f_0%,#0c1f18_45%,#10261d_100%)]" data-workspace="pharmacy">
      <header className="z-30 flex h-11 shrink-0 items-center border-b border-emerald-500/20 bg-[#0b1a14]/90 px-3 backdrop-blur-md">
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-500 to-teal-700 text-white shadow-[0_8px_18px_-10px_rgba(16,185,129,0.8)] transition-transform hover:scale-105">
            <Pill className="size-3.5" />
          </span>
          <div className="flex min-w-0 items-baseline gap-2">
            <h1 className="font-display truncate text-[13px] font-bold text-emerald-50">
              Dorixona
            </h1>
            <span className="hidden truncate text-[11px] text-emerald-200/60 sm:inline">
              {session.fullName || STAFF_ROLE_LABELS.farmatsevt}
              {session.login ? ` \u00B7 ${session.login}` : ''}
            </span>
          </div>
        </div>
        <RoleAwareUserMenu />
      </header>

      <div className="page-enter min-h-0 flex-1">{children}</div>
    </div>
  );
}
