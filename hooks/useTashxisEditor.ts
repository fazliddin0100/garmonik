'use client';

import { useEffect, useState } from 'react';

/**
 * Жорий фойдаланувчи «Ташхис ва даво» муҳарририми (бош шифокор).
 * Сервер `/api/doctor/gormonik-tashxis/me` дан `canEdit` ни қайтаради; хато бўлса — false.
 */
export function useTashxisEditor(enabled: boolean): boolean {
  const [canEdit, setCanEdit] = useState(false);
  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    fetch('/api/doctor/gormonik-tashxis/me', { credentials: 'include', cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((me) => { if (alive) setCanEdit(!!me?.canEdit); })
      .catch(() => {});
    return () => { alive = false; };
  }, [enabled]);
  return enabled && canEdit;
}
