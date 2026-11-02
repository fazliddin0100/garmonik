'use client';

import { useStaffPortalViewOptional } from '@/components/staff/StaffPortalViewContext';
import { STAFF_ROLE_LABELS, type StaffRole } from '@/lib/staff-portal/types';
import {
  ArrowDownRight,
  ArrowRight,
  ClipboardList,
  CookingPot,
  FileBarChart2,
  FlaskConical,
  HeartPulse,
  Microscope,
  Pill,
  Stethoscope,
  UserRound,
  PhoneCall,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { STAFF_PORTAL_VIEW_META, type StaffPortalViewId } from '@/lib/staff-portal/views';

type StaffRoleDashboardProps = {
  role: StaffRole;
  intro: string;
};

type WorkspaceCopy = {
  theme: string;
  icon: LucideIcon;
  focus: string;
  description: string;
  patientDescription: string;
  queueDescription: string;
  signature: string;
};

const WORKSPACE_COPY: Record<StaffRole, WorkspaceCopy> = {
  doctor: {
    theme: 'doctor',
    icon: Stethoscope,
    focus: 'Bemor qabulini boshqaring',
    description: 'Bemor kartasi, jonli navbat va klinik qaydlar bir ish maydonida.',
    patientDescription: 'Kartoteka, tashxis va bemorning tibbiy tarixi',
    queueDescription: 'Sizga biriktirilgan jonli qabul navbati',
    signature: 'Klinik ritm',
  },
  shifokor: {
    theme: 'doctor',
    icon: Stethoscope,
    focus: 'Bemor qabulini boshqaring',
    description: 'Bemor kartasi, jonli navbat va klinik qaydlar bir ish maydonida.',
    patientDescription: 'Kartoteka, tashxis va bemorning tibbiy tarixi',
    queueDescription: 'Sizga biriktirilgan jonli qabul navbati',
    signature: 'Klinik ritm',
  },
  laboratory: {
    theme: 'laboratory',
    icon: Microscope,
    focus: 'Tahlil jarayonini kuzating',
    description: 'To‘langan tahlil buyurtmalarini ko‘rib, natijalarni bemor kartasiga kiriting.',
    patientDescription: 'Natija kiritilishi kutilayotgan bemorlar',
    queueDescription: 'Laboratoriya bo‘yicha to‘langan bemorlar navbati',
    signature: 'Lab precision',
  },
  nurse: {
    theme: 'nurse',
    icon: HeartPulse,
    focus: 'Parvarish ishlarini rejalang',
    description: 'Navbatdagi bemorlarni kuzating va muolaja jarayoniga tayyorlang.',
    patientDescription: 'Muolaja va kuzatuv uchun bemorlar',
    queueDescription: 'Bemorlar bilan kundalik ish oqimi',
    signature: 'Care flow',
  },
  head_nurse: {
    theme: 'head_nurse',
    icon: HeartPulse,
    focus: 'Bo‘lim ishini muvofiqlashtiring',
    description: 'Statsionar qabul, palata bandligi va kuzatuv ishlarini boshqaring.',
    patientDescription: 'Statsionar bemorlar ro‘yxati',
    queueDescription: 'Yotqizish va bo‘lim navbati',
    signature: 'Ward pulse',
  },
  kabinet: {
    theme: 'reception',
    icon: ClipboardList,
    focus: 'Qabul oqimini boshqaring',
    description: 'Bemorlarni ro‘yxatdan o‘tkazing va kerakli xizmatga yo‘naltiring.',
    patientDescription: 'Bemor kartotekasi va qabul ma’lumotlari',
    queueDescription: 'Navbatni ko‘rish va bemorlarni yo‘naltirish',
    signature: 'Front desk',
  },
  specialist: {
    theme: 'specialist',
    icon: Stethoscope,
    focus: 'Yo‘naltirilgan bemorlarni qabul qiling',
    description: 'Konsultatsiya uchun yuborilgan bemorlarni ko‘rib, xulosani qayd eting.',
    patientDescription: 'Sizga yo‘naltirilgan bemorlar va konsultatsiya qaydlari',
    queueDescription: 'Ko‘rik navbatidagi bemorlar',
    signature: 'Consult lane',
  },
  farmatsevt: {
    theme: 'pharmacy',
    icon: Pill,
    focus: 'Dorixona zaxirasini boshqaring',
    description: 'Dori qoldig‘i va ta’minot buyurtmalarini dorixona ish maydonida kuzating.',
    patientDescription: 'Dorixona mahsulotlari va qoldiqlar',
    queueDescription: 'Ta’minot buyurtmalari holati',
    signature: 'Rx stock',
  },
  oshpaz: {
    theme: 'kitchen',
    icon: CookingPot,
    focus: 'Oshxona zaxirasini rejalang',
    description: 'Mahsulot qoldig‘i, kunlik taomlar va ta’minot buyurtmalarini boshqaring.',
    patientDescription: 'Oshxona mahsulotlari va qoldiqlar',
    queueDescription: 'Oshxona ta’minot buyurtmalari',
    signature: 'Warm line',
  },
  call_center: {
    theme: 'reception',
    icon: PhoneCall,
    focus: 'Call-markaz va CRM bemorlar',
    description: 'Bemorlar bilan aloqa, bronlar, kalendar va qabul vaqtlarini boshqaring.',
    patientDescription: 'Bemorlar CRM va murojaatlar tarixi',
    queueDescription: 'Shifokorlar qabuliga yozilgan navbatlar',
    signature: 'Live desk',
  },
};

type DashCard = {
  view: StaffPortalViewId;
  title: string;
  desc: string;
  icon: LucideIcon;
};

export default function StaffRoleDashboard({ role, intro }: StaffRoleDashboardProps) {
  const portalNav = useStaffPortalViewOptional();
  const router = useRouter();
  const base = portalNav?.basePath ?? '/doctor';
  const copy = WORKSPACE_COPY[role];
  const WorkspaceIcon = copy.icon;

  const cards: DashCard[] = [
    ...(portalNav?.showPatientsNav === false ? [] : [{
      view: 'bemorlar' as const,
      title: role === 'laboratory' ? 'Tahlil bemorlari' : 'Bemorlar',
      desc: copy.patientDescription,
      icon: UserRound,
    }]),
    ...(portalNav?.showQueueNav === false ? [] : [{
      view: 'navbat' as const,
      title: role === 'laboratory' ? 'Tahlil navbati' : 'Navbat',
      desc: copy.queueDescription,
      icon: ClipboardList,
    }]),
    ...(portalNav?.showServicesNav === false ? [] : [{
      view: 'xizmatlar' as const,
      title: role === 'laboratory' ? 'Tahlillar katalogi' : 'Xizmatlar',
      desc: 'Xizmatlar, narxlar va kerakli ish ma’lumotlari',
      icon: FlaskConical,
    }]),
    ...(portalNav?.showLabOrderNav ? [{
      view: 'tahlil-buyurtmasi' as const,
      title: 'Gormonik Plus',
      desc: 'Endokrinologik qabul, dorilar, laboratoriya buyurtmalari va arxiv',
      icon: Microscope,
    }] : []),
    {
      view: 'hisobotlar',
      title: 'Hisobotlar',
      desc: role === 'laboratory' ? 'Kiritilgan tahlil natijalari' : 'Ish faoliyati bo‘yicha ko‘rsatkichlar',
      icon: FileBarChart2,
    },
  ];

  function openCard(view: StaffPortalViewId) {
    if (portalNav) {
      portalNav.openView(view);
      return;
    }
    router.push(`${base}${STAFF_PORTAL_VIEW_META[view].segment ? `/${STAFF_PORTAL_VIEW_META[view].segment}` : ''}`);
  }

  return (
    <section className="workspace-theme space-y-6 sm:space-y-7" data-workspace={copy.theme}>
      <header className="workspace-hero relative isolate overflow-hidden rounded-[1.6rem] p-5 text-white sm:p-7 lg:p-8">
        <div aria-hidden="true" className="pointer-events-none absolute -right-8 -top-20 -z-10 size-64 rounded-full border border-white/10 bg-white/[0.04] sm:-right-3 sm:-top-24 sm:size-80" />
        <div className="relative grid gap-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-white/90 backdrop-blur">
              <WorkspaceIcon aria-hidden="true" className="size-3.5" />
              {STAFF_ROLE_LABELS[role]} · {copy.signature}
            </span>
            <h2 className="font-display headline-reveal mt-4 max-w-xl text-2xl font-extrabold leading-tight tracking-tight sm:text-3xl lg:text-[2.05rem]">
              {copy.focus}
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-6 text-white/85 sm:text-[0.95rem]">
              {intro || copy.description}
            </p>
          </div>
          <div className="hidden size-16 items-center justify-center rounded-2xl border border-white/20 bg-white/10 shadow-inner backdrop-blur-sm sm:flex lg:size-[4.5rem]">
            <WorkspaceIcon aria-hidden="true" className="size-6 stroke-[1.5] lg:size-7" />
          </div>
        </div>
        <div className="mt-5 flex items-center gap-2 border-t border-white/15 pt-3.5 text-xs font-medium text-white/80">
          <span className="size-1.5 animate-pulse rounded-full bg-white/90" />
          {copy.description}
          <ArrowDownRight aria-hidden="true" className="ml-auto size-3.5 shrink-0 opacity-70" />
        </div>
      </header>

      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--workspace-accent)]">Ish bo‘limlari</p>
          <h3 className="font-display mt-1 text-lg font-bold tracking-tight text-slate-900 sm:text-xl">Kerakli ishga o‘ting</h3>
        </div>
        <span className="hidden text-xs font-medium text-slate-500 sm:block">Sizning rolingizga mos</span>
      </div>

      <div className="stagger-in grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.view}
              type="button"
              onClick={() => openCard(card.view)}
              className="workspace-action-card workspace-focus-ring group min-h-32 rounded-2xl border bg-white/95 p-4 text-left sm:min-h-36 sm:p-5">
              <span className="flex items-center justify-between gap-3">
                <span className="workspace-action-icon flex size-8 items-center justify-center rounded-xl sm:size-9">
                  <Icon aria-hidden="true" className="size-3.5 sm:size-4" />
                </span>
                <ArrowRight aria-hidden="true" className="size-3.5 text-slate-400 transition duration-300 group-hover:translate-x-1 group-hover:text-[var(--workspace-accent)]" />
              </span>
              <span className="font-display mt-4 block text-sm font-bold text-slate-900 sm:text-[0.95rem]">{card.title}</span>
              <span className="mt-1.5 block text-xs leading-5 text-slate-600 sm:text-[0.8rem]">{card.desc}</span>
              <span className="ui-link-underline mt-3 inline-block text-[11px] font-semibold text-[var(--workspace-accent)]">
                Ochish
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
