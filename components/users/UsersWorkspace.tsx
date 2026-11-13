'use client';

import AdminsPanel from '@/components/admins/AdminsPanel';
import CallCenterStaffPanel from '@/components/call-center/CallCenterStaffPanel';
import DoctorsPanel from '@/components/doctors/DoctorsPanel';
import LaboratoryStaffPanel from '@/components/laboratory-staff/LaboratoryStaffPanel';
import NursesPanel from '@/components/nurses/NursesPanel';
import PharmacistsPanel from '@/components/pharmacists/PharmacistsPanel';
import { usePortalNavOptional } from '@/components/portal/PortalNavContext';
import ReceptionStaffPanel from '@/components/reception/ReceptionStaffPanel';
import StaffUsersOverview from '@/components/users/StaffUsersOverview';
import UsersHubPanel from '@/components/users/UsersHubPanel';
import { useEffect, useState } from 'react';
import type { UsersViewId } from '@/lib/users/views';

export default function UsersWorkspace({ initialView }: { initialView?: UsersViewId }) {
  const portalNav = usePortalNavOptional();
  const [localView, setLocalView] = useState<UsersViewId>(initialView ?? 'hub');

  const usersView = portalNav?.usersView ?? localView;
  const setUsersView = portalNav?.setUsersView ?? setLocalView;

  useEffect(() => {
    if (initialView && initialView !== usersView) {
      setUsersView(initialView);
    }
  }, [initialView, usersView, setUsersView]);

  switch (usersView) {
    case 'hub':
      return <UsersHubPanel />;
    case 'admins':
      return <AdminsPanel />;
    case 'doctors':
      return (
        <div className="space-y-5">
          <DoctorsPanel />
        </div>
      );
    case 'nurses':
      return (
        <div className="space-y-5">
          <NursesPanel />
        </div>
      );
    case 'laboratory':
      return (
        <div className="space-y-5">
          <LaboratoryStaffPanel />
        </div>
      );
    case 'reception':
      return (
        <div className="space-y-5">
          <ReceptionStaffPanel />
        </div>
      );
    case 'call_center':
      return (
        <div className="space-y-5">
          <CallCenterStaffPanel />
        </div>
      );
    case 'pharmacists':
      return (
        <div className="space-y-5">
          <PharmacistsPanel />
        </div>
      );
    case 'staff':
      return <StaffUsersOverview />;
    default:
      return <UsersHubPanel />;
  }
}
