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
  ShieldAlert,
  NotebookPen,
  ShieldCheck,
  ClipboardCheck,
  UsersRound,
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
import { MonitoringNavBadge, MonitoringReminderToast } from '@/components/strict-monitoring/MonitoringNotices';
import { useNewOnlineQueueCount } from '@/hooks/useNewOnlineQueueCount';
import { useChiefRole } from '@/hooks/useChiefRole';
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

/** Shifokor kabinetida bosh sahifa — «Ташхис ва даво», nazorat — qabul qilingan bemorlar kuzatuvi. */
function navIconFor(
  view: StaffPortalViewId,
  fallback: LucideIcon,
  patientsMode: StaffPortalPatientsMode | undefined,
): LucideIcon {
  if (patientsMode !== 'doctor') return fallback;
  if (view === 'home') return Stethoscope;
  if (view === 'nazorat') return ShieldCheck;
  return fallback;
}

/** Kun vaqtiga qarab o'zbekcha salom. */
function greetingForHour(hour: number): string {
  if (hour >= 5 && hour < 11) return 'Xayrli tong';
  if (hour >= 11 && hour < 17) return 'Xayrli kun';
  if (hour >= 17 && hour < 23) return 'Xayrli kech';
  return 'Xayrli tun';
}

const UZ_MONTHS = [
  'yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun',
  'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr',
];
const UZ_WEEKDAYS = ['yakshanba', 'dushanba', 'seshanba', 'chorshanba', 'payshanba', 'juma', 'shanba'];

function uzTodayLabel(d: Date): string {
  return `${UZ_WEEKDAYS[d.getDay()]}, ${d.getDate()}-${UZ_MONTHS[d.getMonth()]}`;
}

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
  /** Navbat bo‘limi (laboratoriya kabinetida o‘chiriladi) */
  showQueueNav?: boolean;
  /** Birinchi ochiladigan bo‘lim */
  defaultView?: StaffPortalViewId;
  /** `/doctor` kabi — bo‘limlar URL emas, state orqali almashadi */
  shellBasePath?: string;
  patientsMode?: StaffPortalPatientsMode;
  /** Navbat menyusida yangi onlayn arizalar soni */
  showOnlineNavbatBadge?: boolean;
  /** Kabinet: Hisobotlar o‘rniga Kartalar bo‘limi */
  showCardsNav?: boolean;
  /** Kabinet / Qabul: Gormonik Plus (Joylar, CRM, kalendar, moliya) bo'limi */
  showGormonikPlusNav?: boolean;
  /** «Қатъий назорат» бўлими (шифокор ва регистратура) */
  showStrictMonitoringNav?: boolean;
  /** «Ҳамшира анамнези» бўлими (ҳамшира кабинети, Tezkor 5.12) */
  showNurseAnamnesisNav?: boolean;
  /** Hisobotlar bo‘limi (Call-markazda o‘chirilishi mumkin) */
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
  showStrictMonitoringNav = false,
  showNurseAnamnesisNav = false,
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
  /** «Қатъий назорат» бўлими (шифокор ва регистратура) */
  showStrictMonitoringNav?: boolean;
  /** «Ҳамшира анамнези» бўлими (ҳамшира кабинети, Tezkor 5.12) */
  showNurseAnamnesisNav?: boolean;
  showReportsNav?: boolean;
}) {
  const pathname = usePathname();
  const portalNav = useStaffPortalViewOptional();
  const newOnlineCount = useNewOnlineQueueCount(showOnlineNavbatBadge);
  // «Шифокорлар фаолияти» — фақат бош шифокор (муҳаррир) учун, «Қатъий назорат» дан кейин
  const showDoctorActivityNav = useChiefRole(showStrictMonitoringNav && portalNav?.patientsMode === 'doctor');
  // Shifokorga faqat «Bosh sahifa» va «Qat’iy nazorat» qoladi; qolgan bo‘limlar bosh shifokorda.
  const isChief = useChiefRole(portalNav?.patientsMode === 'doctor');
  const doctorOnly = portalNav?.patientsMode === 'doctor' && !isChief;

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
    ...(showStrictMonitoringNav ?
      [{ view: 'nazorat' as const, label: "Qat'iy nazorat", icon: ShieldAlert }]
    : []),
    ...(showDoctorActivityNav ?
      [
        { view: 'faoliyat' as const, label: 'Shifokorlar faoliyati', icon: FileBarChart2 },
        // Bosh shifokor: barcha rollarning kunlik hisobotlari tizim bilan solishtirilgan
        { view: 'kunlik-hisobotlar' as const, label: 'Kunlik hisobotlar', icon: ClipboardCheck },
        // Бош шифокор: жамоа бошқаруви (Gormonik Jamoa — қарорлар, ходимлар, Telegram бот)
        { view: 'jamoa' as const, label: 'Жамоа', icon: UsersRound },
      ]
    : []),
    // Har bir xodim kun oxirida o'z vazifasi bo'yicha hisobot yuboradi (bosh shifokor topshirmaydi — qabul qiladi)
    ...(portalNav && !showDoctorActivityNav ? [{ view: 'kunlik-hisobot' as const, label: 'Kunlik hisobot', icon: NotebookPen }] : []),
    ...(showNurseAnamnesisNav ?
      [{ view: 'anamnez' as const, label: 'Ҳамшира анамнези', icon: NotebookPen }]
    : []),
    ...staffPortalTrailingNavItems(showCardsNav, showGormonikPlusNav, showReportsNav),
  ];

  return items
    .filter((item) => !doctorOnly || item.view === 'home' || item.view === 'nazorat')
    .map((item) => {
    const legacyHref = `${base}${STAFF_PORTAL_VIEW_META[item.view].segment ? `/${STAFF_PORTAL_VIEW_META[item.view].segment}` : ''}`;
    const active =
      portalNav ?
        portalNav.view === item.view
      : pathname === legacyHref || pathname.startsWith(`${legacyHref}/`);
    const N = navIconFor(item.view, item.icon, portalNav?.patientsMode);
    const className = `workspace-nav-item workspace-focus-ring group flex min-h-10 items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-semibold ${active ? 'is-active' : ''}`;
    const badge =
      item.view === 'navbat' ?
        <OnlineNavbatCountBadge count={newOnlineCount} active={active} />
      : item.view === 'nazorat' ?
        <MonitoringNavBadge active={active} />
      : null;

    const iconClass = `nav-icon transition-transform duration-300 ${active ? 'opacity-100' : 'opacity-65 group-hover:opacity-100 group-hover:scale-110 group-hover:text-[var(--workspace-accent)]'}`;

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
  showStrictMonitoringNav = false,
  showNurseAnamnesisNav = false,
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
  /** «Қатъий назорат» бўлими (шифокор ва регистратура) */
  showStrictMonitoringNav?: boolean;
  /** «Ҳамшира анамнези» бўлими (ҳамшира кабинети, Tezkor 5.12) */
  showNurseAnamnesisNav?: boolean;
  showReportsNav?: boolean;
}) {
  const pathname = usePathname();
  const portalNav = useStaffPortalViewOptional();
  const newOnlineCount = useNewOnlineQueueCount(showOnlineNavbatBadge);
  // «Шифокорлар фаолияти» — фақат бош шифокор (муҳаррир) учун, «Қатъий назорат» дан кейин
  const showDoctorActivityNav = useChiefRole(showStrictMonitoringNav && portalNav?.patientsMode === 'doctor');
  // Shifokorga faqat «Bosh sahifa» va «Qat’iy nazorat» qoladi; qolgan bo‘limlar bosh shifokorda.
  const isChief = useChiefRole(portalNav?.patientsMode === 'doctor');
  const doctorOnly = portalNav?.patientsMode === 'doctor' && !isChief;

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
    ...(showStrictMonitoringNav ?
      [{ view: 'nazorat' as const, label: "Qat'iy nazorat", icon: ShieldAlert }]
    : []),
    ...(showDoctorActivityNav ?
      [
        { view: 'faoliyat' as const, label: 'Shifokorlar faoliyati', icon: FileBarChart2 },
        // Bosh shifokor: barcha rollarning kunlik hisobotlari tizim bilan solishtirilgan
        { view: 'kunlik-hisobotlar' as const, label: 'Kunlik hisobotlar', icon: ClipboardCheck },
        // Бош шифокор: жамоа бошқаруви (Gormonik Jamoa — қарорлар, ходимлар, Telegram бот)
        { view: 'jamoa' as const, label: 'Жамоа', icon: UsersRound },
      ]
    : []),
    // Har bir xodim kun oxirida o'z vazifasi bo'yicha hisobot yuboradi (bosh shifokor topshirmaydi — qabul qiladi)
    ...(portalNav && !showDoctorActivityNav ? [{ view: 'kunlik-hisobot' as const, label: 'Kunlik hisobot', icon: NotebookPen }] : []),
    ...(showNurseAnamnesisNav ?
      [{ view: 'anamnez' as const, label: 'Ҳамшира анамнези', icon: NotebookPen }]
    : []),
    ...staffPortalMobileTrailingNavItems(showCardsNav, showGormonikPlusNav, showReportsNav),
  ];

  return items
    .filter((item) => !doctorOnly || item.view === 'home' || item.view === 'nazorat')
    .map((item) => {
    const legacyHref = `${base}${STAFF_PORTAL_VIEW_META[item.view].segment ? `/${STAFF_PORTAL_VIEW_META[item.view].segment}` : ''}`;
    const active =
      portalNav ?
        portalNav.view === item.view
      : pathname === legacyHref || pathname.startsWith(`${legacyHref}/`);
    const N = navIconFor(item.view, item.icon, portalNav?.patientsMode);
    const className = `workspace-nav-item workspace-focus-ring flex min-h-10 shrink-0 items-center gap-1.5 rounded-xl border border-transparent px-2.5 py-1.5 text-xs font-semibold ${active ? 'is-active' : 'bg-white/90'}`;
    const badge =
      item.view === 'navbat' ?
        <OnlineNavbatCountBadge
          count={newOnlineCount}
          active={active}
          className="ml-0"
        />
      : item.view === 'nazorat' ?
        <MonitoringNavBadge active={active} className="ml-0" />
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
  showStrictMonitoringNav = false,
  showNurseAnamnesisNav = false,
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
  /** «Қатъий назорат» бўлими (шифокор ва регистратура) */
  showStrictMonitoringNav?: boolean;
  /** «Ҳамшира анамнези» бўлими (ҳамшира кабинети, Tezkor 5.12) */
  showNurseAnamnesisNav?: boolean;
  showReportsNav?: boolean;
  children: ReactNode;
}) {
  const portalNav = useStaffPortalViewOptional();
  // Шифокор кабинети: «Ташхис ва даво» ва «Қатъий назорат» экраннинг бутун энини эгаллайди
  const wideView =
    portalNav?.patientsMode === 'doctor' &&
    ['home', 'tahlil-buyurtmasi', 'nazorat', 'faoliyat', 'kunlik-hisobotlar', 'jamoa'].includes(portalNav.view);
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
  const isDoctor = workspaceKey === 'doctor';
  const now = new Date();
  const firstName = session.fullName.trim().split(/\s+/)[0] || session.fullName;

  return (
    <div className="workspace-theme workspace-atmosphere relative flex h-dvh w-full min-w-0 overflow-hidden" data-workspace={workspaceKey}>
      <aside className="shell-aside z-30 hidden h-dvh w-60 shrink-0 flex-col overflow-hidden md:flex">
        {isDoctor ?
          <div className="shrink-0 border-b border-white/10 px-4 py-5">
            <div className="doc-brand">
              <span className="doc-brand-mark" aria-hidden>
                <Stethoscope className="size-5" strokeWidth={2.2} />
              </span>
              <div className="min-w-0">
                <p className="doc-brand-name">Gormonik Plus</p>
                <p className="doc-brand-sub">{title}</p>
              </div>
            </div>
            <div className="workspace-role-card mt-4 flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-sm">
              <span className="grid size-8 place-items-center rounded-full text-[12px] font-bold text-white">
                {session.fullName
                  .trim()
                  .split(/\s+/)
                  .slice(0, 2)
                  .map((w) => w[0]?.toUpperCase() ?? '')
                  .join('')}
              </span>
              <div className="min-w-0 flex-1">
                <span className="block truncate text-[13px] font-semibold leading-none text-white">{session.fullName}</span>
                <span className="mt-1 block truncate text-[11.5px] text-white/60">{roleLine}</span>
              </div>
            </div>
          </div>
        : <div className="shrink-0 border-b border-white/10 px-4 py-4">
          <p className="ui-chip">{portalBadge}</p>
          <p className="font-display mt-2 text-base font-bold tracking-tight text-white">{title}</p>
          <div className="workspace-role-card mt-3 flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-sm">
            <span className="grid size-7 place-items-center rounded-lg bg-white/15 shadow-sm ring-1 ring-white/20">
              <NavIcon className="workspace-role-accent size-3.5 shrink-0" />
            </span>
            <div className="min-w-0 flex-1">
              <span className="block truncate text-[13px] font-semibold leading-none text-white">{session.fullName}</span>
              <span className="mt-1 block truncate text-[10px] font-medium uppercase tracking-[0.08em] text-white/70">{roleLine}</span>
            </div>
          </div>
        </div>}
        <nav className="min-h-0 flex-1 space-y-0.5 overflow-y-auto overscroll-y-contain px-3 py-4">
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
            showStrictMonitoringNav={showStrictMonitoringNav}
            showNurseAnamnesisNav={showNurseAnamnesisNav}
            showReportsNav={showReportsNav}
          />
        </nav>
        <div className="shrink-0 border-t border-[var(--workspace-border)] p-3" />
      </aside>

      <div className="relative z-10 flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        <header className="shell-header z-20 shrink-0">
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 md:px-7 md:py-3.5">
            {isDoctor ?
              <div className="page-enter">
                <h1 className="doc-greet">
                  {portalNav && portalNav.view !== 'home' ?
                    portalNav.title
                  : `${greetingForHour(now.getHours())}, ${firstName}`}
                </h1>
                <p className="doc-date">{uzTodayLabel(now)}</p>
              </div>
            : <div className="page-enter">
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--workspace-accent)]">
                Kabinet
              </p>
              <h1 className="font-display headline-reveal mt-0.5 text-lg font-bold tracking-tight text-slate-900 md:text-xl">
                {portalNav && portalNav.view !== 'home' ?
                  portalNav.title
                : title}
              </h1>
            </div>}
            <div className="flex items-center gap-3">
              {session.kind === 'admin_portal' &&
              String(session.roleLabel || '').trim().toLowerCase() === 'bosh shifokor' ?
                <Link
                  href="/bosh-shifokor?tab=kassa"
                  className="hidden rounded-full bg-[var(--workspace-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--workspace-accent)] ring-1 ring-[var(--workspace-border)] transition hover:brightness-95 sm:inline-flex">
                  Bosh shifokor paneli
                </Link>
              : null}
              <RoleAwareUserMenu />
            </div>
          </div>
          <nav aria-label="Kabinet navigatsiyasi" className="flex gap-1.5 overflow-x-auto border-t border-slate-100/80 bg-[var(--workspace-soft)] px-3 py-2 md:hidden [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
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
              showStrictMonitoringNav={showStrictMonitoringNav}
              showNurseAnamnesisNav={showNurseAnamnesisNav}
              showReportsNav={showReportsNav}
            />
          </nav>
        </header>
        <main className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-y-contain p-3 sm:p-4 md:p-6 lg:p-7">
          <div className={`page-enter mx-auto w-full min-w-0 ${wideView ? 'max-w-none' : 'max-w-7xl'}`}>{children}</div>
          {showStrictMonitoringNav && <MonitoringReminderToast />}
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
  showStrictMonitoringNav = false,
  showNurseAnamnesisNav = false,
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
        Yuklanmoqda…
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
      showStrictMonitoringNav={showStrictMonitoringNav}
      showNurseAnamnesisNav={showNurseAnamnesisNav}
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

