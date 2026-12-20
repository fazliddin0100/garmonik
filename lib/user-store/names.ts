/**
 * Foydalanuvchiga tegishli (har bir xodim uchun alohida) ma'lumotlar — ilgari brauzerda
 * (localStorage) saqlanardi, endi PostgreSQL `clinic_json_resources` jadvalida
 * `user:<foydalanuvchi id>:<nom>` kaliti bilan saqlanadi.
 */
export const USER_STORE_NAMES = [
  /** Birlamchi ko'rik maydonlari shablonlari: ExaminationFieldTemplate[] */
  'exam-field-templates',
  /** Gormonik Plus: tanlangan ism va rol — { name, role } */
  'gormonik-plus-user',
  /** Ташхис ва даво: { doctor, branch, clSeen } */
  'tashxis-prefs',
  /** Ташхис: saqlanmay qolgan bemor kartasi qoralamasi (yoki null) */
  'tashxis-card-draft',
  /** Тезкор 5.22.1 «Қабул листи» (qabul.js) qoralamasi — { v, c, dori, xul, xulTouched, at } yoki null */
  'tashxis-qabul-draft',
] as const;

export type UserStoreName = (typeof USER_STORE_NAMES)[number];

export function isUserStoreName(s: string): s is UserStoreName {
  return (USER_STORE_NAMES as readonly string[]).includes(s);
}

/** Har bir yozuv uchun eng katta hajm (JSON belgilar soni). */
export const USER_STORE_MAX_BYTES: Record<UserStoreName, number> = {
  'exam-field-templates': 1_000_000,
  'gormonik-plus-user': 2_000,
  'tashxis-prefs': 5_000,
  'tashxis-card-draft': 3_000_000,
  'tashxis-qabul-draft': 200_000,
};
