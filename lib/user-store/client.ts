'use client';

import type { UserStoreName } from './names';

/** Joriy foydalanuvchining serverdagi ma'lumotini o'qiydi (yo'q bo'lsa null). */
export async function fetchUserStore<T>(name: UserStoreName): Promise<T | null> {
  const res = await fetch(`/api/user-store/${name}`, { credentials: 'include', cache: 'no-store' });
  if (!res.ok) throw new Error(await errorText(res));
  const json = (await res.json()) as { data?: T | null };
  return json.data ?? null;
}

/** Qiymatni serverga (PostgreSQL) yozadi; null — o'chiradi. */
export async function saveUserStore<T>(name: UserStoreName, data: T | null): Promise<void> {
  const res = await fetch(`/api/user-store/${name}`, {
    method: 'PUT',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await errorText(res));
}

async function errorText(res: Response): Promise<string> {
  try {
    const j = (await res.json()) as { error?: string };
    if (j.error) return j.error;
  } catch {
    /* ignore */
  }
  return res.statusText || `Xato (${res.status})`;
}
