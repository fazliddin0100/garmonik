'use client';



import KabinetCardsPanel from '@/components/kabinet/KabinetCardsPanel';
import KabinetHomePanel from '@/components/kabinet/KabinetHomePanel';
import KabinetQueuePanel from '@/components/kabinet/KabinetQueuePanel';
import GormonikPlusWorkspace from '@/components/gormonik-plus/GormonikPlusWorkspace';
import StrictMonitoringPanel from '@/components/strict-monitoring/StrictMonitoringPanel';
import { useStaffPortalView } from '@/components/staff/StaffPortalViewContext';

export default function KabinetPortalWorkspace() {
  const { view } = useStaffPortalView();

  switch (view) {
    case 'home':
      return <KabinetHomePanel />;
    case 'kartalar':
      return <KabinetCardsPanel />;
    case 'navbat':
      return <KabinetQueuePanel />;
    case 'joylar':
      return <GormonikPlusWorkspace />;
    case 'nazorat':
      return <StrictMonitoringPanel />;
    case 'hisobotlar':
      return <KabinetHomePanel />;
    default:
      return <KabinetHomePanel />;
  }
}

