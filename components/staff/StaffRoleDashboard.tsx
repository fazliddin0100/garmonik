'use client';

import { useStaffPortalViewOptional } from '@/components/staff/StaffPortalViewContext';
import { STAFF_ROLE_LABELS, type StaffRole } from '@/lib/staff-portal/types';
import {
  STAFF_PORTAL_VIEW_META,
  type StaffPortalViewId,
} from '@/lib/staff-portal/views';
import {
  ArrowRight,
  ClipboardList,
  FileBarChart2,
  FlaskConical,
  UserRound,
} from 'lucide-react';
import Link from 'next/link';

type StaffRoleDashboardProps = {
  role: StaffRole;
  intro: string;
};

const accent: Record<StaffRole, string> = {
  doctor: 'from-violet-600 to-indigo-600',
  shifokor: 'from-violet-600 to-indigo-600',
  laboratory: 'from-cyan-600 to-teal-600',
  nurse: 'from-rose-500 to-orange-500',
  head_nurse: 'from-rose-600 to-pink-600',
  kabinet: 'from-sky-600 to-blue-700',
  specialist: 'from-violet-600 to-indigo-600',
  farmatsevt: 'from-emerald-600 to-teal-600',
  oshpaz: 'from-orange-500 to-amber-600',
};

type DashCard = {
  view: StaffPortalViewId;
  title: string;
  desc: string;
  icon: typeof UserRound;
  hidden?: boolean;
};

export default function StaffRoleDashboard({ role, intro }: StaffRoleDashboardProps) {
  const portalNav = useStaffPortalViewOptional();
  const base = portalNav?.basePath ?? `/doctor`;

  const cards = (
    [
      {
        view: 'bemorlar' as const,
      title: 'Bemorlar',
      desc:
        role === 'laboratory' ?
          'To‘langan bemorlar va tahlil natijalari'
        : 'Kartoteka va qidiruv',
      icon: UserRound,
      hidden: portalNav ? !portalNav.showPatientsNav : false,
    },
    {
      view: 'navbat' as const,
      title: 'Navbat',
      desc: 'Jonli navbat ro‘yxati',
      icon: ClipboardList,
      hidden: portalNav ? !portalNav.showQueueNav : false,
    },
    {
      view: 'xizmatlar' as const,
      title: role === 'laboratory' ? 'Tahlillar narxlari' : 'Xizmatlar katalogi',
      desc: 'Narxlar va kodlar',
      icon: FlaskConical,
      hidden: portalNav ? !portalNav.showServicesNav : false,
    },
    {
      view: 'hisobotlar' as const,
      title: 'Hisobotlar',
      desc: 'Tushum va xarajatlar',
      icon: FileBarChart2,
    },
  ] satisfies DashCard[]
  ).filter((c) => !c.hidden);

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div
        className={`relative overflow-hidden rounded-[2rem] bg-linear-to-br ${accent[role]} p-8 text-white shadow-2xl shadow-indigo-500/10 md:p-10`}>
        {/* Decorative subtle background shapes */}
        <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-white/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 left-10 h-64 w-64 rounded-full bg-black/10 blur-3xl" />
        
        <div className="relative z-10">
          <p className="inline-flex items-center rounded-full bg-white/20 px-3 py-1 text-xs font-semibold uppercase tracking-widest text-white backdrop-blur-sm">
            {STAFF_ROLE_LABELS[role]} kabineti
          </p>
          <h2 className="mt-5 text-3xl font-extrabold tracking-tight md:text-4xl">Xush kelibsiz</h2>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-white/90 md:text-lg font-medium">{intro}</p>
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {cards.map((c) => {
          const Icon = c.icon;
          const className =
            'group flex flex-col rounded-[1.5rem] border border-slate-100 bg-white p-6 shadow-sm transition-all hover:-translate-y-1 hover:border-indigo-100 hover:shadow-xl hover:shadow-indigo-500/10 text-left w-full relative overflow-hidden';
          const inner = (
            <>
              {/* Soft decorative blur inside card */}
              <div className="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-indigo-50 blur-2xl transition-transform group-hover:scale-150" />
              <div className="relative z-10 flex items-start justify-between gap-3">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 transition-colors group-hover:bg-indigo-100 group-hover:text-indigo-700">
                  <Icon className="size-6 stroke-[1.5]" />
                </span>
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-50 transition-colors group-hover:bg-indigo-50">
                  <ArrowRight className="size-4 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-indigo-600" />
                </span>
              </div>
              <div className="relative z-10 mt-6">
                <h3 className="font-bold text-slate-800 text-lg">{c.title}</h3>
                <p className="mt-1.5 text-sm font-medium text-slate-500">{c.desc}</p>
              </div>
            </>
          );
          if (portalNav) {
            return (
              <button
                key={c.view}
                type="button"
                className={className}
                onClick={() => portalNav.openView(c.view)}>
                {inner}
              </button>
            );
          }
          return (
            <Link
              key={c.view}
              href={`${base}${STAFF_PORTAL_VIEW_META[c.view].segment ? `/${STAFF_PORTAL_VIEW_META[c.view].segment}` : ''}`}
              className={className}>
              {inner}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
