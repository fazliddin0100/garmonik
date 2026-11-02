'use client';

import RoleAwareUserMenu from '@/components/auth/RoleAwareUserMenu';
import {
  adminHomePathForRouteGroup,
  staffGroupBasePath,
} from '@/lib/admins/portal-routes';
import type { StaffRouteGroup } from '@/lib/auth/constants';
import { staffHomePath } from '@/lib/staff-portal/auth';
import {
  isStaffRole,
  STAFF_ROLE_LABELS,
  type StaffRole,
} from '@/lib/staff-portal/types';
import {
  BedDouble,
  Building2,
  ClipboardList,
  CreditCard,
  FileBarChart2,
  FlaskConical,
  HeartPulse,
  Home,
  Microscope,
  CookingPot,
  Pill,
  Stethoscope,
  UserRound,
  PhoneCall,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import {
  StaffPortalViewProvider,
  useStaffPortalViewOptional,
} from '@/components/staff/StaffPortalViewContext';
import type { StaffPortalPatientsMode } from '@/components/staff/StaffPortalViewContext';
import {
  STAFF_PORTAL_VIEW_META,
  type StaffPortalViewId,
} from '@/lib/staff-portal/views';
import OnlineNavbatCountBadge from '@/components/appointment-requests/OnlineNavbatCountBadge';
import { useNewOnlineQueueCount } from '@/hooks/useNewOnlineQueueCount';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import type { ReactNode } from 'react';
import { useEffect, useMemo, useState } from 'react';

const staffRoleIcon: Record<StaffRole, LucideIcon> = {
  doctor: Stethoscope,
  shifokor: Stethoscope,
  laboratory: Microscope,
  nurse: HeartPulse,
  head_nurse: HeartPulse,
  kabinet: Building2,
  specialist: Stethoscope,
  farmatsevt: Pill,
  oshpaz: CookingPot,
  call_center: PhoneCall,
};

const groupIcon: Record<StaffRouteGroup, LucideIcon> = {
  clinical: Stethoscope,
  laboratory: Microscope,
  nursing: HeartPulse,
  head_nursing: HeartPulse,
  office: Building2,
  specialist: Stethoscope,
  pharmacy: Pill,
  kitchen: CookingPot,
  call_center: PhoneCall,
};

type MeStaff = {
  kind: 'staff';
  id: string;
  role: StaffRole;
  login: string;
  fullName: string;
};

type MeAdminPortal = {
  kind: 'admin_portal';
  login: string;
  fullName: string;
  roleLabel: string;
  routeGroup: StaffRouteGroup;
  basePath: string;
};

type PortalSession = MeStaff | MeAdminPortal;

type StaffPortalLayoutProps = {
  /** Ushbu marshrutlar guruhi uchun ruxsat etilgan xodim rollari */
  allowedRoles: readonly StaffRole[];
  /** Mongo admin (`AdminUser`) ushbu kabinetga kirishi: JWT `routeGroup` bilan mos kelishi kerak. */
  allowAdminRouteGroup?: StaffRouteGroup;
  /** Bir nechta admin routeGroup (masalan kabinet: office + reception) */
  allowAdminRouteGroups?: readonly StaffRouteGroup[];
  title: string;
  showPatientsNav?: boolean;
  showServicesNav?: boolean;
  /** Navbat boвЂlimi (laboratoriya kabinetida oвЂchiriladi) */
  showQueueNav?: boolean;
  /** Birinchi ochiladigan boвЂlim */
  defaultView?: StaffPortalViewId;
  /** `/doctor` kabi вЂ” boвЂlimlar URL emas, state orqali almashadi */
  shellBasePath?: string;
  patientsMode?: StaffPortalPatientsMode;
  /** Navbat menyusida yangi onlayn arizalar soni */
  showOnlineNavbatBadge?: boolean;
  /** Kabinet: Hisobotlar oвЂrniga Kartalar boвЂlimi */
  showCardsNav?: boolean;
  /** Kabinet / Qabul: Gormonik Plus (Joylar, CRM, kalendar, moliya) bo'limi */
  showGormonikPlusNav?: boolean;
  /** Hisobotlar boвЂlimi (Call-markazda oвЂchirilishi mumkin) */
  showReportsNav?: boolean;
  showLabOrderNav?: boolean;
  children: ReactNode;
};

function staffPortalTrailingNavItems(
  showCardsNav: boolean,
  showGormonikPlusNav = false,
  showReportsNav = true,
): { view: StaffPortalViewId; label: string; icon: LucideIcon }[] {
  const items: { view: StaffPortalViewId; label: string; icon: LucideIcon }[] = [];
  if (showCardsNav) {
    items.push({ view: 'kartalar', label: 'Kartalar', icon: CreditCard });
  } else if (showReportsNav) {
    items.push({ view: 'hisobotlar', label: 'Hisobotlar', icon: FileBarChart2 });
  }
  if (showGormonikPlusNav) {
    items.push({ view: 'joylar', label: 'Gormonik Plus', icon: BedDouble });
  }
  return items;
}

function staffPortalMobileTrailingNavItems(
  showCardsNav: boolean,
  showGormonikPlusNav = false,
  showReportsNav = true,
): { view: StaffPortalViewId; label: string; icon: LucideIcon }[] {
  const items: { view: StaffPortalViewId; label: string; icon: LucideIcon }[] = [];
  if (showCardsNav) {
    items.push({ view: 'kartalar', label: 'Kartalar', icon: CreditCard });
  } else if (showReportsNav) {
    items.push({ view: 'hisobotlar', label: 'Hisobot', icon: FileBarChart2 });
  }
  if (showGormonikPlusNav) {
    items.push({ view: 'joylar', label: 'Gormonik+', icon: BedDouble });
  }
  return items;
}

function StaffPortalNavItems({
  base,
  isLab,
  showPatientsNav,
  showServicesNav,
  showQueueNav = true,
  showLabOrderNav = false,
  showOnlineNavbatBadge = false,
  showCardsNav = false,
  showGormonikPlusNav = false,
  showReportsNav = true,
}: {
  base: string;
  isLab: boolean;
  showPatientsNav: boolean;
  showServicesNav: boolean;
  showQueueNav?: boolean;
  showLabOrderNav?: boolean;
  showOnlineNavbatBadge?: boolean;
  showCardsNav?: boolean;
  showGormonikPlusNav?: boolean;
  showReportsNav?: boolean;
}) {
  const pathname = usePathname();
  const portalNav = useStaffPortalViewOptional();
  const newOnlineCount = useNewOnlineQueueCount(showOnlineNavbatBadge);

  const items: { view: StaffPortalViewId; label: string; icon: LucideIcon }[] = [
    { view: 'home', label: 'Bosh sahifa', icon: Home },
    ...(showPatientsNav ?
      [{ view: 'bemorlar' as const, label: 'Bemorlar', icon: UserRound }]
    : []),
    ...(showQueueNav ?
      [{ view: 'navbat' as const, label: 'Navbat', icon: ClipboardList }]
    : []),
    ...(showServicesNav ?
      [
        {
          view: 'xizmatlar' as const,
          label: isLab ? 'Tahlillar narxlari' : 'Xizmatlar',
          icon: FlaskConical,
        },
      ]
    : []),
    ...(showLabOrderNav ?
      [{ view: 'tahlil-buyurtmasi' as const, label: 'Gormonik Plus', icon: FlaskConical }]
    : []),
    ...staffPortalTrailingNavItems(showCardsNav, showGormonikPlusNav, showReportsNav),
  ];

  return items.map((item) => {
    const legacyHref = `${base}${STAFF_PORTAL_VIEW_META[item.view].segment ? `/${STAFF_PORTAL_VIEW_META[item.view].segment}` : ''}`;
    const active =
      portalNav ?
        portalNav.view === item.view
      : pathname === legacyHref || pathname.startsWith(`${legacyHref}/`);
    const N = item.icon;
    const className = `workspace-nav-item workspace-focus-ring group flex min-h-11 items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors ${active ? 'is-active' : ''}`;
    const badge =
      item.view === 'navbat' ?
        <OnlineNavbatCountBadge count={newOnlineCount} active={active} />
      : null;

    const iconClass = `size-5 shrink-0 transition-transform ${active ? 'opacity-100' : 'opacity-70 group-hover:opacity-100 group-hover:scale-105 group-hover:text-[var(--workspace-accent)]'}`;

    if (portalNav) {
      return (
        <button
          key={item.view}
          type="button"
          onClick={() => portalNav.openView(item.view)}
          className={`${className} w-full text-left`}>
          <N className={iconClass} />
          <span className="min-w-0 flex-1 truncate">{item.label}</span>
          {badge}
        </button>
      );
    }

    return (
      <Link key={legacyHref} href={legacyHref} className={className}>
        <N className={iconClass} />
        <span className="min-w-0 flex-1 truncate">{item.label}</span>
        {badge}
      </Link>
    );
  });
}

function StaffPortalMobileNav({
  base,
  isLab,
  showPatientsNav,
  showServicesNav,
  showQueueNav = true,
  showLabOrderNav = false,
  showOnlineNavbatBadge = false,
  showCardsNav = false,
  showGormonikPlusNav = false,
  showReportsNav = true,
}: {
  base: string;
  isLab: boolean;
  showPatientsNav: boolean;
  showServicesNav: boolean;
  showQueueNav?: boolean;
  showLabOrderNav?: boolean;
  showOnlineNavbatBadge?: boolean;
  showCardsNav?: boolean;
  showGormonikPlusNav?: boolean;
  showReportsNav?: boolean;
}) {
  const pathname = usePathname();
  const portalNav = useStaffPortalViewOptional();
  const newOnlineCount = useNewOnlineQueueCount(showOnlineNavbatBadge);

  const items: { view: StaffPortalViewId; label: string; icon: LucideIcon }[] = [
    { view: 'home', label: 'Bosh', icon: Home },
    ...(showPatientsNav ?
      [{ view: 'bemorlar' as const, label: 'Bemorlar', icon: UserRound }]
    : []),
    ...(showQueueNav ?
      [{ view: 'navbat' as const, label: 'Navbat', icon: ClipboardList }]
    : []),
    ...(showServicesNav ?
      [
        {
          view: 'xizmatlar' as const,
          label: isLab ? 'Tahlil' : 'Xizmat',
          icon: FlaskConical,
        },
      ]
    : []),
    ...(showLabOrderNav ?
      [{ view: 'tahlil-buyurtmasi' as const, label: 'Gormonik Plus', icon: FlaskConical }]
    : []),
    ...staffPortalMobileTrailingNavItems(showCardsNav, showGormonikPlusNav, showReportsNav),
  ];

  return items.map((item) => {
    const legacyHref = `${base}${STAFF_PORTAL_VIEW_META[item.view].segment ? `/${STAFF_PORTAL_VIEW_META[item.view].segment}` : ''}`;
    const active =
      portalNav ?
        portalNav.view === item.view
      : pathname === legacyHref || pathname.startsWith(`${legacyHref}/`);
    const N = item.icon;
    const className = `workspace-nav-item workspace-focus-ring flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl border border-transparent px-3 py-2 text-xs font-semibold ${active ? 'is-active' : 'bg-white'}`;
    const badge =
      item.view === 'navbat' ?
        <OnlineNavbatCountBadge
          count={newOnlineCount}
          active={active}
          className="ml-0"
        />
      : null;

    if (portalNav) {
      return (
        <button
          key={item.view}
          type="button"
          onClick={() => portalNav.openView(item.view)}
          className={className}>
          <N className="size-3.5" />
          {item.label}
          {badge}
        </button>
      );
    }

    return (
      <Link key={legacyHref} href={legacyHref} className={className}>
        <N className="size-3.5" />
        {item.label}
        {badge}
      </Link>
    );
  });
}

function StaffPortalShell({
  session,
  title,
  showPatientsNav,
  showServicesNav,
  showQueueNav,
  showLabOrderNav = false,
  showOnlineNavbatBadge,
  showCardsNav,
  showGormonikPlusNav = false,
  showReportsNav = true,
  children,
}: {
  session: PortalSession;
  title: string;
  showPatientsNav: boolean;
  showServicesNav: boolean;
  showQueueNav: boolean;
  showLabOrderNav?: boolean;
  showOnlineNavbatBadge: boolean;
  showCardsNav: boolean;
  showGormonikPlusNav?: boolean;
  showReportsNav?: boolean;
  children: ReactNode;
}) {
  const portalNav = useStaffPortalViewOptional();
  const base =
    session.kind === 'staff' ? staffHomePath(session.role) : session.basePath;
  const NavIcon =
    session.kind === 'staff' ? staffRoleIcon[session.role] : groupIcon[session.routeGroup];
  const isLab =
    session.kind === 'staff' ?
      session.role === 'laboratory'
    : session.routeGroup === 'laboratory';
  const roleLine =
    session.kind === 'staff' ? STAFF_ROLE_LABELS[session.role] : session.roleLabel;
  const portalBadge =
    session.kind === 'staff' ? 'Xodim kabineti' : 'Administrator kabineti';
  const workspaceKey =
    session.kind === 'staff' ?
      session.role === 'doctor' || session.role === 'shifokor' ? 'doctor'
      : session.role === 'nurse' ? 'nurse'
      : session.role === 'head_nurse' ? 'head_nurse'
      : session.role === 'laboratory' ? 'laboratory'
      : (session.role === 'kabinet' || session.role === 'call_center') ? 'reception'
      : session.role
    : session.routeGroup === 'clinical' ? 'doctor'
    : session.routeGroup === 'nursing' ? 'nurse'
    : session.routeGroup === 'head_nursing' ? 'head_nurse'
    : session.routeGroup === 'laboratory' ? 'laboratory'
    : (session.routeGroup === 'office' || session.routeGroup === 'call_center') ? 'office'
    : session.routeGroup === 'specialist' ? 'specialist'
    : session.routeGroup === 'pharmacy' ? 'pharmacy'
    : session.routeGroup === 'kitchen' ? 'kitchen'
    : session.routeGroup;

  return (
    <div className="workspace-theme relative flex h-dvh w-full min-w-0 overflow-hidden bg-[var(--background)]" data-workspace={workspaceKey}>
      <div className="pointer-events-none absolute -left-40 -top-40 h-96 w-96 rounded-full bg-[var(--workspace-accent)] opacity-[0.07] blur-[100px]" />
      <div className="pointer-events-none absolute -right-40 top-40 h-96 w-96 rounded-full bg-[var(--workspace-accent)] opacity-[0.05] blur-[100px]" />

      <aside className="z-30 hidden h-dvh w-64 shrink-0 flex-col overflow-hidden border-r border-slate-200/70 bg-white/85 shadow-[4px_0_24px_-12px_rgba(0,0,0,0.08)] backdrop-blur-2xl md:flex">
        <div className="shrink-0 border-b border-slate-200/70 px-5 py-5">
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--workspace-accent)]">
            {portalBadge}
          </p>
          <p className="mt-1.5 text-lg font-bold tracking-tight text-slate-900">{title}</p>
          <div className="workspace-role-card mt-4 flex items-center gap-3 rounded-2xl border px-3.5 py-3 text-sm">
            <NavIcon className="workspace-role-accent size-5 shrink-0" />
            <div className="min-w-0 flex-1">
              <span className="block truncate font-semibold leading-none">{session.fullName}</span>
              <span className="mt-1 block truncate text-[11px] font-medium opacity-75">{roleLine}</span>
            </div>
          </div>
        </div>
        <nav className="min-h-0 flex-1 space-y-1 overflow-y-auto overscroll-y-contain px-4 py-5">
          <StaffPortalNavItems
            base={base}
            isLab={isLab}
            showPatientsNav={showPatientsNav}
            showServicesNav={showServicesNav}
            showQueueNav={showQueueNav}
            showLabOrderNav={showLabOrderNav}
            showOnlineNavbatBadge={showOnlineNavbatBadge}
            showCardsNav={showCardsNav}
            showGormonikPlusNav={showGormonikPlusNav}
            showReportsNav={showReportsNav}
          />
        </nav>
        <div className="shrink-0 border-t border-slate-200/60 p-4" />
      </aside>

      <div className="relative z-10 flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        <header className="z-20 shrink-0 border-b border-slate-200/70 bg-white/90 shadow-[0_8px_28px_-26px_rgba(15,23,42,0.5)] backdrop-blur-2xl">
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 md:px-8 md:py-4">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--workspace-accent)]">
                Kabinet
              </p>
              <h1 className="mt-0.5 text-xl font-bold tracking-tight text-slate-900 md:text-2xl">
                {portalNav && portalNav.view !== 'home' ?
                  portalNav.title
                : title}
              </h1>
            </div>
            <div className="flex items-center gap-3">
              <RoleAwareUserMenu />
            </div>
          </div>
          <nav aria-label="Kabinet navigatsiyasi" className="flex gap-2 overflow-x-auto border-t border-slate-100 bg-slate-50/75 px-3 py-2 md:hidden [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <StaffPortalMobileNav
              base={base}
              isLab={isLab}
              showPatientsNav={showPatientsNav}
              showServicesNav={showServicesNav}
              showQueueNav={showQueueNav}
              showLabOrderNav={showLabOrderNav}
              showOnlineNavbatBadge={showOnlineNavbatBadge}
              showCardsNav={showCardsNav}
              showGormonikPlusNav={showGormonikPlusNav}
              showReportsNav={showReportsNav}
            />
          </nav>
        </header>
        <main className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-y-contain p-3 sm:p-4 md:p-7 lg:p-8">
          <div className="w-full min-w-0 max-w-7xl mx-auto">{children}</div>
        </main>
      </div>
    </div>
  );
}

export default function StaffPortalLayout({
  allowedRoles,
  allowAdminRouteGroup,
  allowAdminRouteGroups,
  title,
  showPatientsNav = true,
  showServicesNav = true,
  showQueueNav = true,
  showLabOrderNav = false,
  defaultView = 'home',
  shellBasePath,
  patientsMode = 'default',
  showOnlineNavbatBadge = false,
  showCardsNav = false,
  showGormonikPlusNav = false,
  showReportsNav = true,
  children,
}: StaffPortalLayoutProps) {
  const router = useRouter();
  const [session, setSession] = useState<PortalSession | null>(null);

  const allowedSet = useMemo(() => new Set<StaffRole>(allowedRoles), [allowedRoles]);

  const allowedAdminGroups = useMemo(() => {
    const groups = new Set<string>();
    for (const g of allowAdminRouteGroups ?? []) groups.add(g);
    if (allowAdminRouteGroup) groups.add(allowAdminRouteGroup);
    if (allowAdminRouteGroups?.includes('office') || allowAdminRouteGroup === 'office') {
      groups.add('reception');
    }
    return groups;
  }, [allowAdminRouteGroup, allowAdminRouteGroups]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch('/api/auth/me', { credentials: 'include', cache: 'no-store' });
        const me = await res.json();
        if (cancelled) return;

        if (
          me?.kind === 'staff' &&
          typeof me.role === 'string' &&
          isStaffRole(me.role) &&
          allowedSet.has(me.role)
        ) {
          setSession(me as MeStaff);
          return;
        }

        if (
          me?.kind === 'admin' &&
          typeof me.routeGroup === 'string' &&
          allowedAdminGroups.has(me.routeGroup) &&
          typeof me.login === 'string' &&
          typeof me.fullName === 'string' &&
          typeof me.roleLabel === 'string'
        ) {
          const adminRoute = me.routeGroup as string;
          const portalRouteGroup: StaffRouteGroup =
            adminRoute === 'reception' ? 'office' : (adminRoute as StaffRouteGroup);
          setSession({
            kind: 'admin_portal',
            login: me.login,
            fullName: me.fullName,
            roleLabel: me.roleLabel,
            routeGroup: portalRouteGroup,
            basePath:
              portalRouteGroup === 'office' ? '/kabinet' : staffGroupBasePath(portalRouteGroup),
          });
          return;
        }

        if (me?.kind === 'admin' && typeof me.routeGroup === 'string') {
          router.replace(adminHomePathForRouteGroup(me.routeGroup));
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
  }, [allowedAdminGroups, allowedSet, router]);

  if (!session) {
    return (
      <div className="flex min-h-dvh w-full items-center justify-center bg-slate-100 text-slate-500">
        YuklanmoqdaвЂ¦
      </div>
    );
  }

  const staffRoleForProvider =
    session.kind === 'staff' ? session.role : null;

  const shell = (
    <StaffPortalShell
      session={session}
      title={title}
      showPatientsNav={showPatientsNav}
      showServicesNav={showServicesNav}
      showQueueNav={showQueueNav}
      showLabOrderNav={showLabOrderNav}
      showOnlineNavbatBadge={showOnlineNavbatBadge}
      showCardsNav={showCardsNav}
      showGormonikPlusNav={showGormonikPlusNav}
      showReportsNav={showReportsNav}>
      {children}
    </StaffPortalShell>
  );

  if (!shellBasePath) {
    return shell;
  }

  return (
    <StaffPortalViewProvider
      basePath={shellBasePath}
      showPatientsNav={showPatientsNav}
      showServicesNav={showServicesNav}
      showQueueNav={showQueueNav}
      showLabOrderNav={showLabOrderNav}
      defaultView={defaultView}
      staffRole={staffRoleForProvider}
      patientsMode={patientsMode}>
      {shell}
    </StaffPortalViewProvider>
  );
}

