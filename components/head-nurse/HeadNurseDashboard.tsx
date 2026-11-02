'use client';

import { Button } from '@/components/ui/button';
import { useHeadNurseView } from '@/components/head-nurse/HeadNurseViewContext';
import type { HeadNurseData } from '@/components/head-nurse/useHeadNurseData';
import {
  ArrowRight,
  BedDouble,
  ClipboardList,
  HeartPulse,
  Hospital,
  Stethoscope,
} from 'lucide-react';

export default function HeadNurseDashboard({ data }: { data: HeadNurseData }) {
  const { setView } = useHeadNurseView();
  const freeBeds = data.rooms.reduce(
    (sum, room) => sum + Math.max(0, room.capacity - room.occupied),
    0,
  );

  const cards = [
    {
      view: 'yotqizish' as const,
      title: 'Yotqizish navbati',
      desc: 'Shifokor yuborgan bemorlarni palataga joylashtirish',
      count: data.pendingPatients.length,
      icon: ClipboardList,
      label: 'bemor kutmoqda',
    },
    {
      view: 'statsionar' as const,
      title: 'Statsionar parvarish',
      desc: 'Faol bemorlar va kunlik ko‘rik qaydlari',
      count: data.activeAdmissions.length,
      icon: Hospital,
      label: 'faol bemor',
    },
    {
      view: 'kuzatuv' as const,
      title: 'Uyga kuzatuv',
      desc: 'Chiqarilgan bemorlar bilan keyingi aloqa',
      count: data.monitoringAdmissions.length,
      icon: HeartPulse,
      label: 'kuzatuvda',
    },
    {
      view: 'xonalar' as const,
      title: 'Palata bandligi',
      desc: 'Bo‘sh o‘rinlar va xonalar holati',
      count: freeBeds,
      icon: BedDouble,
      label: 'bo‘sh o‘rin',
    },
  ];

  return (
    <section className="workspace-theme space-y-6 sm:space-y-7" data-workspace="head_nurse">
      <header className="workspace-hero relative isolate overflow-hidden rounded-[1.6rem] p-5 text-white sm:p-7 lg:p-8">
        <div aria-hidden="true" className="pointer-events-none absolute -right-10 -top-24 -z-10 size-64 rounded-full border border-white/10 bg-white/[0.04] sm:size-80" />
        <div className="relative grid gap-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-white/90">
              <Stethoscope aria-hidden="true" className="size-3.5" />
              Ward pulse · Statsionar
            </span>
            <h2 className="font-display headline-reveal mt-4 text-2xl font-extrabold leading-tight tracking-tight sm:text-3xl lg:text-[2.05rem]">
              Bo‘limdagi bemorlar va joylashuv
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-6 text-white/85">
              Yotqizishdan kunlik ko‘rik va uyga kuzatuvgacha bo‘lgan ishlarni bir joydan boshqaring.
            </p>
          </div>
          <div className="hidden size-16 items-center justify-center rounded-2xl border border-white/20 bg-white/10 shadow-inner backdrop-blur-sm sm:flex lg:size-[4.5rem]">
            <HeartPulse aria-hidden="true" className="size-6 stroke-[1.5] lg:size-7" />
          </div>
        </div>
        <div className="mt-5 flex items-center gap-2 border-t border-white/15 pt-3.5 text-xs font-medium text-white/80">
          <span className="size-1.5 animate-pulse rounded-full bg-white/90" />
          Navbat va palatalar holati ma’lumotlari yangilanib turadi.
        </div>
      </header>

      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--workspace-accent)]">Bugungi ish</p>
          <h3 className="font-display mt-1 text-lg font-bold tracking-tight text-slate-900 sm:text-xl">Bo‘lim ish oqimi</h3>
        </div>
        <span className="hidden text-xs font-medium text-slate-500 sm:block">Real vaqtdagi ma’lumot</span>
      </div>

      <div className="stagger-in grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.view}
              type="button"
              onClick={() => setView(card.view)}
              className="workspace-action-card workspace-focus-ring group min-h-40 rounded-2xl border bg-white/95 p-4 text-left sm:p-5">
              <span className="flex items-center justify-between gap-3">
                <span className="workspace-action-icon flex size-8 items-center justify-center rounded-xl sm:size-9">
                  <Icon aria-hidden="true" className="size-3.5 sm:size-4" />
                </span>
                <ArrowRight aria-hidden="true" className="size-3.5 text-slate-400 transition duration-300 group-hover:translate-x-1 group-hover:text-[var(--workspace-accent)]" />
              </span>
              <span className="font-display mt-4 block text-sm font-bold text-slate-900">{card.title}</span>
              <span className="mt-1 block min-h-10 text-xs leading-5 text-slate-600">{card.desc}</span>
              <span className="mt-3 flex items-baseline gap-2 border-t border-slate-100 pt-3">
                <span className="font-display text-2xl font-bold tracking-tight text-slate-900">{card.count}</span>
                <span className="text-xs font-medium text-slate-500">{card.label}</span>
              </span>
            </button>
          );
        })}
      </div>

      {data.pendingPatients.length > 0 ?
        <div className="flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-amber-950">
              {data.pendingPatients.length} bemor joylashtirishni kutmoqda
            </p>
            <p className="mt-1 text-xs text-amber-800">Qabul qilingan bemorlarni palataga taqsimlang.</p>
          </div>
          <Button
            type="button"
            size="sm"
            className="ui-btn cta-pulse min-h-10 bg-amber-700 hover:bg-amber-800"
            onClick={() => setView('yotqizish')}>
            Navbatni ko‘rish
          </Button>
        </div>
      : null}
    </section>
  );
}
