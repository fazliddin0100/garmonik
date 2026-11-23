import 'server-only';

import path from 'path';

import { OBJEKTIVKA_FILE_ROUTE, objektivkaRelativePath } from '@/lib/kadrlar/objektivka-url';

/**
 * Kadrlar hujjatlari (obyektivka: CV, pasport) — `public/` dan TASHQARIDA saqlanadi,
 * faqat `/api/kadrlar/objektivka/file` orqali (sessiya bilan) beriladi.
 *
 * `KADRLAR_STORAGE_DIR` — mutlaq yo‘l (ixtiyoriy). Bo‘lmasa `<app>/storage/kadrlar`.
 * Agar jarayon `.next/standalone` ichida ishlasa, ilova ildizi ikki daraja yuqorida.
 */
function appRootDir(): string {
  const cwd = process.cwd();
  const normalized = cwd.replace(/\\/g, '/').replace(/\/+$/, '');
  if (normalized.endsWith('/.next/standalone')) {
    return path.resolve(/*turbopackIgnore: true*/ cwd, '..', '..');
  }
  return cwd;
}

export function kadrlarStorageRoot(): string {
  const fromEnv = process.env.KADRLAR_STORAGE_DIR?.trim();
  if (fromEnv) return path.resolve(/*turbopackIgnore: true*/ fromEnv);
  return path.join(/*turbopackIgnore: true*/ appRootDir(), 'storage', 'kadrlar');
}

/**
 * Nisbiy yo‘lni (`<kind>/<employeeId>/<file>`) storage ichidagi mutlaq yo‘lga aylantiradi.
 * Ildizdan tashqariga chiqsa (`..`, mutlaq yo‘l) — `null`.
 */
export function resolveObjektivkaFile(relPath: string): string | null {
  const root = path.resolve(/*turbopackIgnore: true*/ kadrlarStorageRoot());
  const segments = relPath.split('/');
  if (
    segments.length !== 3 ||
    segments.some((s) => !s || s === '.' || s === '..' || !/^[a-zA-Z0-9._-]+$/.test(s))
  ) {
    return null;
  }
  const full = path.resolve(/*turbopackIgnore: true*/ root, ...segments);
  const rel = path.relative(root, full);
  if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) return null;
  return full;
}

export function objektivkaUrlForRelative(relPath: string): string {
  return `${OBJEKTIVKA_FILE_ROUTE}?path=${encodeURIComponent(relPath)}`;
}

export { objektivkaRelativePath };
