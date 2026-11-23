'use client';

import type { PrimaryExamTextFieldKey } from '@/lib/patients/primary-examination';
import {
  normalizeTemplate,
  type ExaminationFieldTemplate,
} from '@/lib/patients/examination-field-template-model';
import { fetchUserStore, saveUserStore } from '@/lib/user-store/client';

export type { ExaminationFieldTemplate };

/**
 * Shablonlar har bir foydalanuvchiga alohida, serverda (PostgreSQL) saqlanadi —
 * istalgan kompyuter va brauzerda bir xil chiqadi. Brauzer xotirasiga yozilmaydi.
 */
const STORE = 'exam-field-templates' as const;

let cache: ExaminationFieldTemplate[] | null = null;
let loading: Promise<ExaminationFieldTemplate[]> | null = null;

async function readAll(): Promise<ExaminationFieldTemplate[]> {
  if (cache) return cache;
  if (!loading) {
    loading = fetchUserStore<unknown>(STORE)
      .then((raw) => {
        const list = Array.isArray(raw) ? raw : [];
        cache = list.map(normalizeTemplate).filter((x): x is ExaminationFieldTemplate => x !== null);
        return cache;
      })
      .finally(() => {
        loading = null;
      });
  }
  return loading;
}

async function writeAll(items: ExaminationFieldTemplate[]): Promise<void> {
  await saveUserStore(STORE, items);
  cache = items;
}

export async function getExaminationFieldTemplates(
  fieldKey: PrimaryExamTextFieldKey,
): Promise<ExaminationFieldTemplate[]> {
  return (await readAll())
    .filter((item) => item.fieldKey === fieldKey)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export async function saveExaminationFieldTemplate(input: {
  fieldKey: PrimaryExamTextFieldKey;
  title: string;
  body: string;
}): Promise<ExaminationFieldTemplate> {
  const body = input.body.trim();
  if (!body) {
    throw new Error("Shablon matni bo'sh bo'lmasligi kerak");
  }
  const next: ExaminationFieldTemplate = {
    id: crypto.randomUUID(),
    fieldKey: input.fieldKey,
    title: input.title.trim() || body.slice(0, 48),
    body,
    createdAt: new Date().toISOString(),
  };
  await writeAll([next, ...(await readAll())]);
  return next;
}

export async function deleteExaminationFieldTemplate(id: string): Promise<void> {
  await writeAll((await readAll()).filter((item) => item.id !== id));
}

export async function updateExaminationFieldTemplate(
  id: string,
  patch: { title?: string; body?: string },
): Promise<ExaminationFieldTemplate | null> {
  const items = [...(await readAll())];
  const index = items.findIndex((item) => item.id === id);
  if (index < 0) return null;
  const current = items[index];
  const next: ExaminationFieldTemplate = {
    ...current,
    title: patch.title !== undefined ? patch.title.trim() || current.title : current.title,
    body: patch.body !== undefined ? patch.body.trim() : current.body,
  };
  if (!next.body.trim()) return null;
  items[index] = next;
  await writeAll(items);
  return next;
}

/** Brauzerdan bazaga ko'chirilgandan keyin keshni tozalash uchun. */
export function resetExaminationFieldTemplatesCache() {
  cache = null;
}
