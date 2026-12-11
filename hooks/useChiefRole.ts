'use client';

import { useEffect, useState } from 'react';

/**
 * Joriy foydalanuvchi «Bosh shifokor» mi. Serverdagi `/api/daily-reports/chief/me` javobini qaytaradi;
 * xato bo‘lsa — false. Huquq baribir serverda tekshiriladi.
 */
export function useChiefRole(enabled: boolean): boolean {
  const [chief, setChief] = useState(false);
  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    fetch('/api/daily-reports/chief/me', { credentials: 'include', cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((me) => { if (alive) setChief(!!me?.chief); })
      .catch(() => {});
    return () => { alive = false; };
  }, [enabled]);
  return enabled && chief;
}
