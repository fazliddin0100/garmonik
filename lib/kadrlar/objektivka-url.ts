/** Obyektivka faylini ochish uchun himoyalangan API yo‘li (client va server uchun). */
export const OBJEKTIVKA_FILE_ROUTE = '/api/kadrlar/objektivka/file';

const LEGACY_PREFIX = '/uploads/kadrlar/';

/**
 * Saqlangan `objektivkaPath` dan storage ichidagi nisbiy yo‘lni ajratadi.
 * Qo‘llab-quvvatlanadi: yangi `/api/kadrlar/objektivka/file?path=...` va eski
 * `/uploads/kadrlar/<kind>/<id>/<file>` qiymatlari.
 */
export function objektivkaRelativePath(stored: string): string | null {
  const value = stored.trim();
  if (!value) return null;
  if (value.startsWith(LEGACY_PREFIX)) {
    return value.slice(LEGACY_PREFIX.length).split(/[?#]/)[0] || null;
  }
  if (value.startsWith(`${OBJEKTIVKA_FILE_ROUTE}?`)) {
    const params = new URLSearchParams(value.slice(OBJEKTIVKA_FILE_ROUTE.length + 1));
    return params.get('path')?.trim() || null;
  }
  return null;
}

/** UI dagi havola: eski `/uploads/kadrlar/...` qiymatlarini ham yangi API ga yo‘naltiradi. */
export function objektivkaHref(stored: string): string {
  const rel = objektivkaRelativePath(stored);
  if (!rel) return '';
  return `${OBJEKTIVKA_FILE_ROUTE}?path=${encodeURIComponent(rel)}`;
}
