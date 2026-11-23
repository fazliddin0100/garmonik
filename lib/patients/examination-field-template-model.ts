import type { PrimaryExamTextFieldKey } from '@/lib/patients/primary-examination';

export type ExaminationFieldTemplate = {
  id: string;
  fieldKey: PrimaryExamTextFieldKey;
  title: string;
  body: string;
  createdAt: string;
};

export function normalizeTemplate(raw: unknown): ExaminationFieldTemplate | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const id = typeof r.id === 'string' ? r.id.trim() : '';
  const fieldKey = typeof r.fieldKey === 'string' ? r.fieldKey.trim() : '';
  const title = typeof r.title === 'string' ? r.title.trim() : '';
  const body = typeof r.body === 'string' ? r.body.trim() : '';
  const createdAt = typeof r.createdAt === 'string' ? r.createdAt.trim() : '';
  if (!id || !fieldKey || !body || !createdAt) return null;
  return { id, fieldKey: fieldKey as PrimaryExamTextFieldKey, title: title || 'Shablon', body, createdAt };
}
