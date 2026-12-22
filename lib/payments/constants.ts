/** «Тўловлар» модули — умумий константалар (сервер ва клиент ўртасида). */

export const PAYMENT_METHODS = ['CASH', 'CARD', 'TRANSFER'] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  CASH: 'Нақд',
  CARD: 'Карта / Click',
  TRANSFER: 'Ҳисоб рақамдан',
};

export const PAYMENT_SOURCES = ['BOT_TEXT', 'BOT_PHOTO', 'WEB'] as const;
export type PaymentSource = (typeof PAYMENT_SOURCES)[number];

/**
 * Филиаллар. Қиймат база ва API да `branch_id` сифатида сақланади.
 * Янги филиал қўшилганда шу ерга қўшинг.
 */
export const PAYMENT_BRANCHES = [
  { id: 'BUX', label: 'Бухоро' },
  { id: 'TAS', label: 'Тошкент' },
] as const;
export const PAYMENT_BRANCH_IDS = PAYMENT_BRANCHES.map((b) => b.id) as [string, ...string[]];
export type PaymentBranchId = (typeof PAYMENT_BRANCHES)[number]['id'];

export const PAYMENT_BRANCH_LABELS: Record<string, string> = Object.fromEntries(
  PAYMENT_BRANCHES.map((b) => [b.id, b.label]),
);

/** Бошланғич тўлов турлари (Созламаларда таҳрирланади). */
export const DEFAULT_PAYMENT_CATEGORIES = [
  'Иш ҳақи',
  'Ижара',
  'Солиқ',
  'Дори ва сарф материаллари',
  'Лаборатория',
  'Овқат',
  'Коммунал',
  'Реклама',
  'Таъмир ва жиҳоз',
  'Бошқа',
] as const;

/** Вақт зонаси — барча кунлар, ҳафталар ва ойлар шу зонада ҳисобланади. */
export const PAYMENT_TZ = 'Asia/Tashkent';

export const PAYMENT_MAX_AMOUNT = 1_000_000_000_000; // 1 трлн сўм
export const PAYMENT_LIST_MAX_LIMIT = 200;
export const PAYMENT_EXPORT_MAX_ROWS = 10_000;
