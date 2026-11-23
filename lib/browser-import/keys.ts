/**
 * Eski versiyalar brauzerda (localStorage) saqlagan ma'lumot kalitlari.
 * `BrowserStorageImporter` ularni topib, `/api/browser-import` orqali PostgreSQL bazasiga
 * ko'chiradi va muvaffaqiyatli ko'chirilganlarini brauzerdan o'chiradi.
 */
export const BROWSER_IMPORT_KEYS = {
  examTemplates: 'garmonik-primary-exam-field-templates-v1',
  gormonikPlusStore: 'gormonik_plus_store_v1',
  gormonikPlusUser: 'gormonik_plus_user',
  gormonikPlusRole: 'gormonik_plus_role',
  tashxisDoctor: 'gp_doctor',
  tashxisBranch: 'gp_branch',
  tashxisClSeen: 'gp_cl_seen',
  tashxisCardDraft: 'gt_card_draft_v1',
  tashxisComplaintTpl: 'gp_complaint_tpl',
} as const;

/** Faqat o'chiriladigan (ma'lumot emas, bir martalik bayroq) kalitlar. */
export const BROWSER_OBSOLETE_KEYS = ['gp_tpl_migrated', 'garmonik-service-types-reset-v2'] as const;

/** Ташхис матн шаблонлари: `gp_tpl_<maydon>` (eski) va `gp_tpl_u_<foydalanuvchi>_<maydon>`. */
export const TASHXIS_TPL_PREFIX = 'gp_tpl_';
export const TASHXIS_USER_TPL_PREFIX = 'gp_tpl_u_';

export function isBrowserImportKey(key: string): boolean {
  if ((Object.values(BROWSER_IMPORT_KEYS) as string[]).includes(key)) return true;
  if ((BROWSER_OBSOLETE_KEYS as readonly string[]).includes(key)) return true;
  return key.startsWith(TASHXIS_TPL_PREFIX);
}
