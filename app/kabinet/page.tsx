'use client';

import KabinetPortalWorkspace from '@/components/kabinet/KabinetPortalWorkspace';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

export default function KabinetPage() {
  const router = useRouter();

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch('/api/auth/me', { credentials: 'include', cache: 'no-store' });
        const me = (await res.json()) as {
          role?: string;
          roleLabel?: string;
          routeGroup?: string;
        };
        if (cancelled) return;
        const roleStr = `${me?.role || ''} ${me?.roleLabel || ''} ${me?.routeGroup || ''}`.toLowerCase();
        if (roleStr.includes('call') || roleStr.includes('operator')) {
          router.replace('/call-center');
        }
      } catch {
        /* ignore */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [router]);

  return <KabinetPortalWorkspace />;
}
