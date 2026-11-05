'use client';

import StaffPortalLayout from '@/components/staff/StaffPortalLayout';
import type { ReactNode } from 'react';

export default function KabinetLayout({ children }: { children: ReactNode }) {
  return (
    <StaffPortalLayout
      allowedRoles={['kabinet', 'call_center']}
      allowAdminRouteGroups={['office', 'call_center']}
      showPatientsNav={false}
      showServicesNav={false}
      showOnlineNavbatBadge
      showCardsNav
      showGormonikPlusNav
      showStrictMonitoringNav
      shellBasePath="/kabinet"
      title="Kabinet / qabul">
      {children}
    </StaffPortalLayout>
  );
}
