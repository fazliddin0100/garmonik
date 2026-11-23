'use client';

import { isBrowserImportKey } from '@/lib/browser-import/keys';
import { resetExaminationFieldTemplatesCache } from '@/lib/patients/examination-field-templates';
import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { toast } from 'sonner';

/**
 * Brauzer → baza avtomatik ko'chirish.
 *
 * Eski versiyalar ba'zi ma'lumotlarni brauzerda (localStorage) saqlardi. Bu komponent har bir
 * sahifada ishga tushadi: shunday kalitlarni topsa, ularni `/api/browser-import` orqali
 * PostgreSQL bazasiga yuboradi va server «ko'chirildi» degan kalitlarni brauzerdan o'chiradi.
 * Foydalanuvchi tizimga kirmagan bo'lsa (401) — hech narsa o'chirilmaydi, keyingi sahifada qayta uriniladi.
 * Boshqa foydalanuvchiga tegishli yozuvlar o'sha foydalanuvchi shu brauzerda kirganda ko'chiriladi.
 */
export default function BrowserStorageImporter() {
  const pathname = usePathname();
  const running = useRef(false);
  /** Shu sahifa ochilganida huquq yetmay qoldirilgan kalitlar — qayta-qayta yuborilmasin. */
  const kept = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (running.current) return;
    let storage: Storage;
    try {
      storage = window.localStorage;
    } catch {
      return;
    }
    const entries: Record<string, string> = {};
    try {
      for (let i = 0; i < storage.length; i++) {
        const key = storage.key(i);
        if (!key || !isBrowserImportKey(key) || kept.current.has(key)) continue;
        const value = storage.getItem(key);
        if (value !== null) entries[key] = value;
      }
    } catch {
      return;
    }
    if (!Object.keys(entries).length) return;

    running.current = true;
    void (async () => {
      try {
        const res = await fetch('/api/browser-import', {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ entries }),
        });
        if (res.status === 401) return; // tizimga kirilgach qayta uriniladi
        const json = (await res.json().catch(() => ({}))) as {
          done?: string[];
          kept?: string[];
          imported?: number;
        };
        for (const key of json.done ?? []) {
          try {
            storage.removeItem(key);
          } catch {
            /* ignore */
          }
        }
        for (const key of json.kept ?? []) kept.current.add(key);
        if ((json.done ?? []).includes('garmonik-primary-exam-field-templates-v1')) {
          resetExaminationFieldTemplatesCache();
        }
        if (json.imported) {
          toast.success(`Brauzerdagi ${json.imported} ta yozuv bazaga ko‘chirildi`);
        }
        if (!res.ok) console.warn('browser-import: qisman ko‘chirildi', res.status);
      } catch (e) {
        console.warn('browser-import: server bilan aloqa yo‘q', e);
      } finally {
        running.current = false;
      }
    })();
  }, [pathname]);

  return null;
}
