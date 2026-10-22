'use client';

import {
  Bandage,
  Briefcase,
  Building2,
  ChevronRight,
  PhoneCall,
  IdCard,
  Microscope,
  Pill,
  Plus,
  Stethoscope,
  UserRoundCog,
  UserRoundPlus,
  type LucideIcon,
} from 'lucide-react';
import { usePortalNavOptional } from '@/components/portal/PortalNavContext';
import { useClinicDepartments } from '@/hooks/useClinicDepartments';
import {
  departmentAccentForRole,
  departmentIconForRole,
} from '@/lib/clinic-departments/department-icons';
import { departmentRoleLabel } from '@/lib/clinic-departments/roles';
import { usersViewPath, type UsersViewId } from '@/lib/users/views';
import { cn } from '@/lib/utils';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

const sections: {
  view: UsersViewId | 'kadrlar';
  label: string;
  desc: string;
  icon: LucideIcon;
}[] = [
  {
    view: 'admins',
    label: 'Administratorlar',
    desc: 'Tizim administratorlari',
    icon: UserRoundCog,
  },
  {
    view: 'doctors',
    label: 'Shifokorlar',
    desc: 'Mutaxassislar ro‘yxati',
    icon: Stethoscope,
  },
  {
    view: 'nurses',
    label: 'Hamshiralar',
    desc: 'Hamshira xodimlari',
    icon: Bandage,
  },
  {
    view: 'laboratory',
    label: 'Laboratoriya xodimlari',
    desc: 'Lab xodimlari',
    icon: Microscope,
  },
  {
    view: 'reception',
    label: 'Qabul xodimlari',
    desc: 'Registratura',
    icon: IdCard,
  },
  {
    view: 'call_center',
    label: 'Call-markaz xodimlari',
    desc: 'Operatorlar va CRM',
    icon: PhoneCall,
  },
  {
    view: 'pharmacists',
    label: 'Farmatsevtlar',
    desc: 'Dorixona',
    icon: Pill,
  },
  {
    view: 'staff',
    label: 'Boshqa xodimlar',
    desc: 'Umumiy ro‘yxat',
    icon: UserRoundPlus,
  },
  {
    view: 'kadrlar',
    label: 'Kadrlar bo‘limi',
    desc: 'Login va parollar',
    icon: Briefcase,
  },
];

export default function UsersHubPanel() {
  const portalNav = usePortalNavOptional();
  const router = useRouter();
  const { departments, loading: loadingDepts } = useClinicDepartments();

  function openView(view: UsersViewId) {
    if (portalNav) {
      portalNav.openUsersView(view);
      return;
    }
    router.push(usersViewPath(view));
  }

  return (
    <div className="space-y-8 mt-3">
      {/* Hero Banner */}
      <section className="rounded-3xl border border-violet-200/50 bg-linear-to-br from-white via-violet-50/30 to-indigo-50/40 p-6 shadow-xl shadow-violet-200/25 backdrop-blur md:p-8">
        <div className="flex items-start gap-4">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-linear-to-br from-violet-600 to-indigo-600 text-white shadow-lg shadow-violet-600/30">
            <UserRoundPlus className="size-6" />
          </span>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-violet-600/90">
              Xodimlar markazi
            </p>
            <h2 className="mt-1.5 text-2xl font-bold text-slate-900">Xodimlar</h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Kerakli xodimlar bo‘limini tanlang — asosiy rollar yoki Bo‘limlar ro‘yxatida yaratilgan klinika bo‘limlari.
            </p>
          </div>
        </div>
      </section>

      {/* Asosiy rollar */}
      <section className="space-y-4">
        <h3 className="text-base font-semibold text-slate-800">Asosiy xodimlar toifalari</h3>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {sections.map((s) => {
            const Icon = s.icon;
            const cardClass =
              'group rounded-2xl border border-slate-100 bg-white/90 p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-violet-200 hover:shadow-lg hover:shadow-violet-100/60';
            if (s.view === 'kadrlar') {
              return (
                <Link key={s.view} href="/kadrlar" className={cardClass}>
                  <span className="flex size-11 items-center justify-center rounded-xl bg-violet-100 text-violet-700 transition group-hover:bg-violet-600 group-hover:text-white">
                    <Icon className="size-5" />
                  </span>
                  <h4 className="mt-3 font-semibold text-slate-900">{s.label}</h4>
                  <p className="mt-1 text-xs text-slate-500">{s.desc}</p>
                </Link>
              );
            }
            return (
              <button
                key={s.view}
                type="button"
                onClick={() => {
                  if (s.view !== 'kadrlar') openView(s.view);
                }}
                className={`${cardClass} text-left`}>
                <span className="flex size-11 items-center justify-center rounded-xl bg-violet-100 text-violet-700 transition group-hover:bg-violet-600 group-hover:text-white">
                  <Icon className="size-5" />
                </span>
                <h4 className="mt-3 font-semibold text-slate-900">{s.label}</h4>
                <p className="mt-1 text-xs text-slate-500">{s.desc}</p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Bo'limlar ro'yxatida yaratilgan yangi bo'limlar */}
      <section className="space-y-4 pt-4 border-t border-slate-200/60">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <Building2 className="size-5 text-violet-600" />
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Bo‘limlar ro‘yxatidagi bo‘limlar xodimlari
              </h3>
              <p className="text-xs text-slate-500">
                Dashboard → Bo‘limlar ro‘yxatida yaratilgan bo‘limlar va ularning shtati
              </p>
            </div>
          </div>
          <Link
            href="/dashboard?view=departments"
            className="inline-flex items-center gap-1.5 self-start text-xs font-semibold text-violet-700 hover:text-violet-800 bg-violet-50 hover:bg-violet-100 px-3 py-1.5 rounded-xl border border-violet-200/60 transition">
            <Plus className="size-3.5" />
            Yangi bo‘lim qo‘shish
          </Link>
        </div>

        {loadingDepts ? (
          <div className="rounded-2xl border border-slate-100 bg-white/60 p-8 text-center text-sm text-slate-500">
            Bo‘limlar yuklanmoqda…
          </div>
        ) : departments.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 bg-white/50 p-8 text-center text-sm text-slate-500">
            Hozircha yangi bo‘limlar qo‘shilmagan.{' '}
            <Link
              href="/dashboard?view=departments"
              className="text-violet-600 underline font-medium hover:text-violet-700">
              Dashboard → Bo‘limlar ro‘yxati
            </Link>{' '}
            orqali yangi bo‘lim yaratsangiz, bu yerda avtomatik aks etadi.
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {departments.map((dep) => {
              const Icon = departmentIconForRole(dep.roleKey || '');
              const accent = departmentAccentForRole(dep.roleKey || '');
              return (
                <Link
                  key={dep.id}
                  href={`/kadrlar/xodimlar?dept=${encodeURIComponent(dep.id)}`}
                  className={cn(
                    'group rounded-2xl border p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md block',
                    accent.soft,
                  )}>
                  <div className="flex items-start justify-between gap-2">
                    <span
                      className={cn(
                        'flex size-11 items-center justify-center rounded-xl text-white shadow-sm transition group-hover:scale-105',
                        accent.gradient,
                      )}>
                      <Icon className="size-5" />
                    </span>
                    <span className="rounded-full bg-white/80 px-2.5 py-0.5 text-[11px] font-semibold text-violet-700 border border-violet-100 shadow-xs">
                      {departmentRoleLabel(dep.roleKey || null)}
                    </span>
                  </div>
                  <h4 className="mt-3 font-semibold text-slate-900 group-hover:text-violet-700 transition">
                    {dep.title}
                  </h4>
                  <p className="mt-1 line-clamp-2 text-xs text-slate-600">
                    {dep.description ||
                      (dep.items?.length
                        ? `${dep.items.length} ta quyi xizmat/yo‘nalish`
                        : 'Klinika bo‘limi')}
                  </p>
                  <div className="mt-3 flex items-center gap-1 text-xs font-semibold text-violet-600 group-hover:text-violet-700">
                    <span>Xodimlar ro‘yxati</span>
                    <ChevronRight className="size-3.5 transition group-hover:translate-x-0.5" />
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
