'use client';

import ClinicalPatientsRouteView from '@/components/patients/ClinicalPatientsRouteView';
import PatientsRouteView from '@/components/patients/PatientsRouteView';
import QueueLivePanel from '@/components/queue/QueueLivePanel';
import LaboratoryQueuePanel from '@/components/queue/LaboratoryQueuePanel';
import DoctorReportsPanel from '@/components/reports/DoctorReportsPanel';
import LaboratoryReportsPanel from '@/components/reports/LaboratoryReportsPanel';
import ReportsFinancialPanel from '@/components/reports/ReportsFinancialPanel';
import ServicesPricingCatalog from '@/components/services/ServicesPricingCatalog';
import SpecialistPatientsPanel from '@/components/patients/SpecialistPatientsPanel';
import StaffRoleDashboard from '@/components/staff/StaffRoleDashboard';
import GormonikTashxis from '@/components/gormonik-tashxis/GormonikTashxis';
import StrictMonitoringPanel from '@/components/strict-monitoring/StrictMonitoringPanel';
import HamshiraAnamnezPanel from '@/components/hamshira/HamshiraAnamnezPanel';
import DoctorActivityReport from '@/components/gormonik-tashxis/DoctorActivityReport';
import DailyReportForm from '@/components/daily-reports/DailyReportForm';
import ChiefOnlyDailyReports from '@/components/daily-reports/ChiefOnlyDailyReports';
import ChiefOnlyJamoa from '@/components/jamoa/ChiefOnlyJamoa';
import { requestOpenPatient } from '@/lib/strict-monitoring/api-client';
import { useStaffPortalView } from '@/components/staff/StaffPortalViewContext';
import type { StaffRole } from '@/lib/staff-portal/types';
import { useEffect, useState } from 'react';
import type { StaffPortalViewId } from '@/lib/staff-portal/views';

const DOCTOR_HIDDEN_VIEWS = new Set<StaffPortalViewId>([
  'bemorlar',
  'navbat',
  'tahlil-buyurtmasi',
  'hisobotlar',
]);

const INTRO: Partial<Record<StaffRole, string>> = {
  doctor:
    'Bemorlar kartotekasi, jonli navbat va hisobotlar — barchasi shifokor kabinetidan.',
  shifokor:
    'Bemorlar kartotekasi, jonli navbat va hisobotlar — barchasi shifokor kabinetidan.',
  laboratory:
    'Kassa to‘lovi qilingan bemorlar va tahlil natijalarini kiritish.',
  nurse:
    'Protseduralar, navbat va bemorlar bilan ishlash. Shifokorlar bilan bir xil modullarga cheklangan kabinet orqali kirish.',
  head_nurse:
    'Protseduralar, navbat va bemorlar bilan ishlash. Bosh hamshira kabineti.',
  specialist:
    'Shifokor yo\'naltirgan bemorlarni tekshiring va konsultatsiya natijasini kiriting.',
};

export default function StaffPortalWorkspace() {
  const {
    view: requestedView,
    basePath,
    showPatientsNav,
    showServicesNav,
    showQueueNav,
    staffRole,
    patientsMode,
    focusPatientId,
    openDiagnosisIntent,
    openPatients,
    openView,
  } = useStaffPortalView();

  const [role, setRole] = useState<StaffRole>(staffRole ?? 'shifokor');

  useEffect(() => {
    if (staffRole) {
      setTimeout(() => setRole(staffRole), 0);
      return;
    }
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch('/api/auth/me', {
          credentials: 'include',
          cache: 'no-store',
        });
        const me = await res.json();
        if (cancelled) return;
        if (me?.kind === 'staff' && typeof me.role === 'string') {
          setRole(me.role as StaffRole);
        }
      } catch {
        /* ignore */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [staffRole]);

  const isLab = role === 'laboratory';

  // Shifokor kabinetida Bemorlar, Navbat, Gormonik Plus va Hisobotlar bo'limlari yo'q —
  // eski havola yoki saqlangan ko'rinish bo'lsa, bosh sahifa ochiladi.
  const view =
    patientsMode === 'doctor' && DOCTOR_HIDDEN_VIEWS.has(requestedView) ?
      'home'
    : requestedView;

  switch (view) {
    case 'home':
      if (patientsMode === 'doctor') {
        return <GormonikTashxis />;
      }
      return (
        <StaffRoleDashboard
          role={role}
          intro={INTRO[role] ?? 'Xodim kabineti'}
        />
      );
    case 'bemorlar':
      if (!showPatientsNav) return null;
      return (
        <div className="space-y-4">
          <p className="text-sm text-slate-500">
            {patientsMode === 'doctor' ?
              'Bemorlar bazasi — tavsiya, tashxis, tahlillar, dorilar va to‘liq tibbiy tarix modullari orqali'
            : patientsMode === 'laboratory' ?
              'To‘langan bemorlar — natijalar kiritilgach ro‘yxatdan chiqadi'
            : patientsMode === 'nurse' ?
              'Bemorlar — tahlil natijalarini kiritish'
            : patientsMode === 'specialist' ?
              'Sizga yo\'naltirilgan bemorlar — tekshiruv natijasini kiriting'
            : 'Bemorlar (tahlil buyurtmalari bilan bog‘liq)'}
          </p>
          {patientsMode === 'doctor' ?
            <ClinicalPatientsRouteView
              mode="doctor"
              focusPatientId={focusPatientId}
              openDiagnosisIntent={openDiagnosisIntent}
            />
          : patientsMode === 'specialist' ?
            <SpecialistPatientsPanel focusPatientId={focusPatientId} />
          : patientsMode === 'nurse' || patientsMode === 'laboratory' ?
            <ClinicalPatientsRouteView
              mode={patientsMode === 'laboratory' ? 'laboratory' : 'nurse'}
              focusPatientId={focusPatientId}
            />
          : <PatientsRouteView
              focusPatientId={focusPatientId}
              openDiagnosisIntent={openDiagnosisIntent}
            />}
        </div>
      );
    case 'navbat':
      if (!showQueueNav) {
        return null;
      }
      return (
        <div className="space-y-4">
          <p className="text-sm text-slate-500">
            {isLab ? 'To\'langan bemorlar navbati' : 'Jonli navbat'}
          </p>
          {isLab ?
            <LaboratoryQueuePanel
              onOpenPatient={(patientId) => openPatients(patientId)}
            />
          : <QueueLivePanel
              assignedDoctorQueueOnly={patientsMode === 'doctor'}
              onOpenPatients={(patientId, openDiagnosis) =>
                openPatients(patientId, openDiagnosis)
              }
            />
          }
        </div>
      );
    case 'xizmatlar':
      if (!showServicesNav) return null;
      return (
        <div className="space-y-4">
          <p className="text-sm text-slate-500">
            {isLab ? 'Tahlillar narxlari' : 'Xizmatlar va narxlar katalogi'}
          </p>
          <ServicesPricingCatalog />
        </div>
      );
    case 'tahlil-buyurtmasi':
      return <GormonikTashxis />;
    case 'nazorat':
      return (
        <StrictMonitoringPanel
          onOpenPatient={
            patientsMode === 'doctor' ?
              (patientId, opts) => {
                requestOpenPatient(patientId, opts);
                openView('home');
              }
            : undefined
          }
        />
      );
    case 'faoliyat':
      // Бош шифокор ҳисоботи — «Ташхис ва даво» нинг мавжуд кўриниши (gt-root) ичида; рухсатни API текширади
      if (patientsMode !== 'doctor') return null;
      return (
        <div className="gt-root">
          <main className="gt-main">
            <DoctorActivityReport
              onOpenPatient={(patientId) => {
                requestOpenPatient(patientId);
                openView('home');
              }}
            />
          </main>
        </div>
      );
    case 'kunlik-hisobotlar':
      // Bosh shifokor: barcha rollarning kunlik hisobotlari (ruxsatni API tekshiradi)
      if (patientsMode !== 'doctor') return null;
      return <ChiefOnlyDailyReports />;
    case 'jamoa':
      // Бош шифокор: Жамоа бошқаруви (ruxsatni API tekshiradi)
      if (patientsMode !== 'doctor') return null;
      return <ChiefOnlyJamoa />;
    case 'kunlik-hisobot':
      return <DailyReportForm />;
    case 'anamnez':
      return <HamshiraAnamnezPanel />;
    case 'hisobotlar':
      return (
        <div className="space-y-4">
          {patientsMode === 'doctor' ?
            <>
              <p className="text-sm text-slate-500">
                Siz qabul qilgan bemorlar va belgilangan tahlillar bo‘yicha hisobot
              </p>
              <DoctorReportsPanel />
            </>
          : patientsMode === 'laboratory' ?
            <>
              <p className="text-sm text-slate-500">
                Siz kiritgan laboratoriya natijalari bo‘yicha qisqa hisobot
              </p>
              <LaboratoryReportsPanel />
            </>
          : <>
              <p className="text-sm text-slate-500">Moliyaviy va operatsion hisobotlar</p>
              <ReportsFinancialPanel />
            </>
          }
        </div>
      );
    default:
      return null;
  }
}

