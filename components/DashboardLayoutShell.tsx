'use client';

import DashboardMobileNav from '@/components/DashboardMobileNav';
import { DashboardViewProvider, useDashboardViewOptional } from '@/components/dashboard/DashboardViewContext';
import {
  PortalNavProvider,
  usePortalNavOptional,
} from '@/components/portal/PortalNavContext';
import Sidebar from '@/components/Sidebar';
import TopBar from '@/components/TopBar';
import {
  isPortalShellPath,
  PORTAL_SECTION_META,
} from '@/lib/portal/sections';
import { USERS_VIEW_META } from '@/lib/users/views';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';

type DashboardLayoutShellProps = {
  title: string;
  children: ReactNode;
};

function DashboardLayoutInner({
  title,
  children,
}: DashboardLayoutShellProps) {
  const pathname = usePathname();
  const dashboardView = useDashboardViewOptional();
  const portalNav = usePortalNavOptional();

  const displayTitle = (() => {
    if (pathname === '/dashboard' && dashboardView) return dashboardView.title;
    if (portalNav && isPortalShellPath(pathname)) {
      if (portalNav.mainSection === 'users') {
        return USERS_VIEW_META[portalNav.usersView].title;
      }
      return PORTAL_SECTION_META[portalNav.mainSection].title;
    }
    return title;
  })();

  return (
    <div className="workspace-theme workspace-atmosphere relative flex h-dvh w-full min-w-0 overflow-hidden" data-workspace="office">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(color-mix(in_oklch,var(--workspace-accent)_12%,transparent)_1px,transparent_1px)] [background-size:22px_22px] opacity-70" />

      <Sidebar />
      <div className="relative z-10 flex min-h-0 min-w-0 flex-1 flex-col md:pl-45">
        <header className="fixed top-0 right-0 left-0 z-50 shrink-0 md:left-45">
          <TopBar title={displayTitle} />
          <DashboardMobileNav />
        </header>
        <main className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-y-contain px-3 pb-8 pt-[7.25rem] sm:px-4 md:p-6 md:pt-22">
          <div className="page-enter mx-auto w-full min-w-0 max-w-[1920px]">{children}</div>
        </main>
      </div>
    </div>
  );
}

export default function DashboardLayoutShell(props: DashboardLayoutShellProps) {
  return (
    <PortalNavProvider>
      <DashboardViewProvider>
        <DashboardLayoutInner {...props} />
      </DashboardViewProvider>
    </PortalNavProvider>
  );
}
