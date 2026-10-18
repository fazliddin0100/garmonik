'use client';

import KabinetReportsPanel from '@/components/reports/KabinetReportsPanel';
import { useStaffPortalViewOptional } from '@/components/staff/StaffPortalViewContext';
import { ArrowRight, BedDouble, Building2 } from 'lucide-react';

export default function KabinetHomePanel() {
  const portalNav = useStaffPortalViewOptional();

  return (
    <div className="space-y-6">
      {/* Gormonik Plus tezkor kirish kartasi */}
      <div className="relative overflow-hidden rounded-2xl border border-violet-200/80 bg-linear-to-r from-violet-600 to-indigo-700 p-5 text-white shadow-lg shadow-violet-500/10">
        <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10 blur-2xl" />
        <div className="relative z-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/20 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-white backdrop-blur-xs">
              <Building2 className="size-3.5" /> Yangi tizim
            </span>
            <h2 className="text-xl font-extrabold tracking-tight">
              Gormonik Plus — Joylar va Bemorlar boshqaruvi
            </h2>
            <p className="max-w-xl text-xs text-white/90">
              Toshkent (42 joy) va Buxoro (28 joy) palatalari, bemorlar (CRM), kalendar slotlari,
              dori-darmon ombori va moliyaviy hisobotlar.
            </p>
          </div>
          <button
            type="button"
            onClick={() => portalNav?.openView('joylar')}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-violet-900 shadow-sm transition-all hover:bg-slate-100">
            <BedDouble className="size-4 text-violet-700" />
            <span>Gormonik Plus-ga o&apos;tish</span>
            <ArrowRight className="size-3.5 text-violet-600" />
          </button>
        </div>
      </div>

      <div>
        <h2 className="text-lg font-semibold text-slate-900">Bemorlar bo‘yicha hisobot</h2>
        <p className="mt-1 text-sm text-slate-500">
          Ro‘yxatga olish, navbat va kasallik turi bo‘yicha to‘liq statistika.
        </p>
      </div>
      <KabinetReportsPanel />
    </div>
  );
}
