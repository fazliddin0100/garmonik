'use client';

import {
  Briefcase,
  Building2,
  ChevronRight,
  Plus,
  UsersRound,
} from 'lucide-react';
import { useClinicDepartments } from '@/hooks/useClinicDepartments';
import {
  departmentAccentForRole,
  departmentIconForRole,
} from '@/lib/clinic-departments/department-icons';
import { departmentRoleLabel } from '@/lib/clinic-departments/roles';
import { cn } from '@/lib/utils';
import Link from 'next/link';

export default function UsersHubPanel() {
  const { departments, loading: loadingDepts } = useClinicDepartments();

  return (
    <div className="mt-3 space-y-6">
      {/* Hero Banner */}
      <section className="rounded-3xl border border-violet-200/50 bg-linear-to-br from-white via-violet-50/30 to-indigo-50/40 p-6 shadow-xl shadow-violet-200/25 backdrop-blur md:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-linear-to-br from-violet-600 to-indigo-600 text-white shadow-lg shadow-violet-600/30">
              <UsersRound className="size-6" />
            </span>
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-violet-600/90">
                Xodimlar markazi
              </p>
              <h2 className="mt-1.5 text-2xl font-bold text-slate-900">
                Klinika bo‘limlari va xodimlari
              </h2>
              <p className="mt-1.5 text-sm text-slate-600">
                Yaratilgan bo‘limlar ro‘yxati. Har bir bo‘lim orqali uning xodimlari va shtatini boshqarishingiz mumkin.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/dashboard?view=departments"
              className="inline-flex items-center gap-1.5 rounded-xl border border-violet-200/60 bg-white px-3.5 py-2 text-xs font-semibold text-violet-700 shadow-sm transition hover:bg-violet-50 hover:text-violet-800">
              <Plus className="size-3.5" />
              Yangi bo‘lim yaratish
            </Link>
            <Link
              href="/kadrlar"
              className="inline-flex items-center gap-1.5 rounded-xl bg-linear-to-r from-violet-600 to-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-md shadow-violet-600/25 transition hover:opacity-95">
              <Briefcase className="size-3.5" />
              Kadrlar bo‘limi
            </Link>
          </div>
        </div>
      </section>

      {/* Yaratilgan bo'limlar ro'yxati */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Building2 className="size-5 text-violet-600" />
            <h3 className="text-base font-semibold text-slate-900">
              Bo‘limlar {departments.length > 0 ? `(${departments.length})` : ''}
            </h3>
          </div>
          <span className="text-xs text-slate-500">
            {departments.length > 0
              ? `${departments.length} ta faol bo‘lim`
              : 'Bo‘limlar yo‘q'}
          </span>
        </div>

        {loadingDepts ? (
          <div className="rounded-2xl border border-slate-100 bg-white/60 p-12 text-center text-sm text-slate-500">
            Bo‘limlar yuklanmoqda…
          </div>
        ) : departments.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 bg-white/50 p-12 text-center">
            <Building2 className="mx-auto size-10 text-slate-300" />
            <p className="mt-3 text-sm font-medium text-slate-700">
              Hozircha hech qanday bo‘lim yaratilmagan
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Dashboard → Bo‘limlar orqali yangi klinika bo‘limlarini yaratsangiz, bu yerda avtomatik paydo bo‘ladi.
            </p>
            <Link
              href="/dashboard?view=departments"
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-violet-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-violet-700">
              <Plus className="size-3.5" />
              Yangi bo‘lim yaratish
            </Link>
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
