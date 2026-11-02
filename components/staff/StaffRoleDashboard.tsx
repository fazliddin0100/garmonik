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
};

const WORKSPACE_COPY: Record<StaffRole, WorkspaceCopy> = {
  doctor: {
    theme: 'doctor',
    icon: Stethoscope,
    focus: 'Bemor qabulini boshqaring',
    description: 'Bemor kartasi, jonli navbat va klinik qaydlar bir ish maydonida.',
    patientDescription: 'Kartoteka, tashxis va bemorning tibbiy tarixi',
    queueDescription: 'Sizga biriktirilgan jonli qabul navbati',
  },
  shifokor: {
    theme: 'doctor',
    icon: Stethoscope,
    focus: 'Bemor qabulini boshqaring',
    description: 'Bemor kartasi, jonli navbat va klinik qaydlar bir ish maydonida.',
    patientDescription: 'Kartoteka, tashxis va bemorning tibbiy tarixi',
    queueDescription: 'Sizga biriktirilgan jonli qabul navbati',
  },
  laboratory: {
    theme: 'laboratory',
    icon: Microscope,
    focus: 'Tahlil jarayonini kuzating',
    description: 'ToвЂlangan tahlil buyurtmalarini koвЂrib, natijalarni bemor kartasiga kiriting.',
    patientDescription: 'Natija kiritilishi kutilayotgan bemorlar',
    queueDescription: 'Laboratoriya boвЂyicha toвЂlangan bemorlar navbati',
  },
  nurse: {
    theme: 'nurse',
    icon: HeartPulse,
    focus: 'Parvarish ishlarini rejalang',
    description: 'Navbatdagi bemorlarni kuzating va muolaja jarayoniga tayyorlang.',
    patientDescription: 'Muolaja va kuzatuv uchun bemorlar',
    queueDescription: 'Bemorlar bilan kundalik ish oqimi',
  },
  head_nurse: {
    theme: 'head_nurse',
    icon: HeartPulse,
    focus: 'BoвЂlim ishini muvofiqlashtiring',
    description: 'Statsionar qabul, palata bandligi va kuzatuv ishlarini boshqaring.',
    patientDescription: 'Statsionar bemorlar roвЂyxati',
    queueDescription: 'Yotqizish va boвЂlim navbati',
  },
  kabinet: {
    theme: 'reception',
    icon: ClipboardList,
    focus: 'Qabul oqimini boshqaring',
    description: 'Bemorlarni roвЂyxatdan oвЂtkazing va kerakli xizmatga yoвЂnaltiring.',
    patientDescription: 'Bemor kartotekasi va qabul maвЂ™lumotlari',
    queueDescription: 'Navbatni koвЂrish va bemorlarni yoвЂnaltirish',
  },
  specialist: {
    theme: 'specialist',
    icon: Stethoscope,
    focus: 'YoвЂnaltirilgan bemorlarni qabul qiling',
    description: 'Konsultatsiya uchun yuborilgan bemorlarni koвЂrib, xulosani qayd eting.',
    patientDescription: 'Sizga yoвЂnaltirilgan bemorlar va konsultatsiya qaydlari',
    queueDescription: 'KoвЂrik navbatidagi bemorlar',
  },
  farmatsevt: {
    theme: 'pharmacy',
    icon: Pill,
    focus: 'Dorixona zaxirasini boshqaring',
    description: 'Dori qoldigвЂi va taвЂ™minot buyurtmalarini dorixona ish maydonida kuzating.',
    patientDescription: 'Dorixona mahsulotlari va qoldiqlar',
    queueDescription: 'TaвЂ™minot buyurtmalari holati',
  },
  oshpaz: {
    theme: 'kitchen',
    icon: CookingPot,
    focus: 'Oshxona zaxirasini rejalang',
    description: 'Mahsulot qoldigвЂi, kunlik taomlar va taвЂ™minot buyurtmalarini boshqaring.',
    patientDescription: 'Oshxona mahsulotlari va qoldiqlar',
    queueDescription: 'Oshxona taвЂ™minot buyurtmalari',
  },
  call_center: {
    theme: 'reception',
    icon: PhoneCall,
    focus: 'Call-markaz va CRM bemorlar',
    description: 'Bemorlar bilan aloqa, bronlar, kalendar va qabul vaqtlarini boshqaring.',
    patientDescription: 'Bemorlar CRM va murojaatlar tarixi',
    queueDescription: 'Shifokorlar qabuliga yozilgan navbatlar',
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
      desc: 'Xizmatlar, narxlar va kerakli ish maвЂ™lumotlari',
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
      desc: role === 'laboratory' ? 'Kiritilgan tahlil natijalari' : 'Ish faoliyati boвЂyicha koвЂrsatkichlar',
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
      <header className="workspace-hero relative isolate overflow-hidden rounded-[1.75rem] p-5 text-white sm:p-7 lg:p-8">
        <div aria-hidden="true" className="pointer-events-none absolute -right-8 -top-20 -z-10 size-72 rounded-full border border-white/10 bg-white/[0.04] sm:-right-3 sm:-top-28 sm:size-96" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-28 right-24 -z-10 size-52 rounded-full border border-white/10 sm:right-48" />
        <div className="relative grid gap-6 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-white/90 backdrop-blur">
              <WorkspaceIcon aria-hidden="true" className="size-3.5" />
              {STAFF_ROLE_LABELS[role]} ish maydoni
            </span>
            <h2 className="mt-4 max-w-xl text-2xl font-bold leading-tight tracking-tight sm:text-3xl lg:text-[2.1rem]">
              {copy.focus}
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-6 text-white/85 sm:text-base">
              {intro || copy.description}
            </p>
          </div>
          <div className="hidden size-20 items-center justify-center rounded-[1.6rem] border border-white/20 bg-white/10 shadow-inner backdrop-blur-sm sm:flex lg:size-24">
            <WorkspaceIcon aria-hidden="true" className="size-9 stroke-[1.4] lg:size-11" />
          </div>
        </div>
        <div className="mt-6 flex items-center gap-2 border-t border-white/15 pt-4 text-xs font-medium text-white/80">
          <span className="size-1.5 rounded-full bg-white/90" />
          {copy.description}
          <ArrowDownRight aria-hidden="true" className="ml-auto size-4 shrink-0 opacity-70" />
        </div>
      </header>

      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--workspace-accent)]">Ish boвЂlimlari</p>
          <h3 className="mt-1 text-lg font-bold tracking-tight text-slate-900 sm:text-xl">Kerakli ishga oвЂting</h3>
        </div>
        <span className="hidden text-xs font-medium text-slate-500 sm:block">Sizning rolingizga mos</span>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.view}
              type="button"
              onClick={() => openCard(card.view)}
              className="workspace-action-card workspace-focus-ring group min-h-36 rounded-2xl border bg-white p-4 text-left transition duration-200 hover:-translate-y-0.5 sm:min-h-40 sm:p-5">
              <span className="flex items-center justify-between gap-3">
                <span className="workspace-action-icon flex size-11 items-center justify-center rounded-[0.95rem] transition-transform group-hover:scale-105">
                  <Icon aria-hidden="true" className="size-5" />
                </span>
                <ArrowRight aria-hidden="true" className="size-4 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-[var(--workspace-accent)]" />
              </span>
              <span className="mt-5 block text-sm font-bold text-slate-900 sm:text-base">{card.title}</span>
              <span className="mt-1.5 block text-xs leading-5 text-slate-600 sm:text-sm">{card.desc}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

