'use client';

import StaffPortalLayout from '@/components/staff/StaffPortalLayout';
import CallCenterWorkspace from '@/components/call-center/CallCenterWorkspace';

export default function CallCenterPage() {
  return (
    <StaffPortalLayout
      allowedRoles={['call_center', 'kabinet']}
      allowAdminRouteGroups={['call_center', 'office']}
      showPatientsNav={false}
      showServicesNav={false}
      showQueueNav={false}
      showOnlineNavbatBadge={false}
      showCardsNav={false}
      showReportsNav={false}
      showGormonikPlusNav={false}
      shellBasePath="/call-center"
      title="Call-markaz">
      <CallCenterWorkspace />
    </StaffPortalLayout>
  );
}
