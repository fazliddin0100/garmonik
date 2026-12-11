import type { DailyReportCategory } from '@/lib/daily-reports/types';

/** Rolga qarab ertalabki vazifa matni. Rol kategoriyasi (doctor / cashier / general) asosida. */
export function morningMessage(name: string, category: DailyReportCategory): string {
  const greeting = `Xayrli tong, ${name}!`;
  const tasks: Record<DailyReportCategory, string> = {
    doctor:
      'Bugun bemorlarni aylanib chiqing, muammolarni aniqlang va qayd eting. ' +
      'Kechga yaqin kunlik hisobotni «Kunlik hisobotlar» bo‘limida yuboring.',
    cashier:
      'Bugun kassa ishini boshlang. Kun oxirida tushum, rasxod va naqd qoldiqni ' +
      'kiritib, kunlik hisobotni yuboring.',
    general:
      'Bugungi ish vazifalaringizni bajaring. Kun oxirida kunlik hisobotni ' +
      '«Kunlik hisobotlar» bo‘limida yuboring.',
  };
  return `${greeting}\n\n${tasks[category]}`;
}

export type ReminderStage = 'warning' | 'final';

/** Hisobot topshirish oxirgi muddati (Toshkent vaqti). */
export const REPORT_DEADLINE = '18:00';

/** Eslatma matni: «warning» — muddat yaqinligi haqida; «final» — hozir yuborish kerak. */
export function reminderMessage(name: string, stage: ReminderStage): string {
  if (stage === 'warning') {
    return `${name}, bugungi kunlik hisobotingiz hali yuborilmagan. ` +
      `Iltimos, ${REPORT_DEADLINE} gacha «Kunlik hisobotlar» bo‘limida yuboring.`;
  }
  return `${name}, bugungi kunlik hisobot muddati yaqin! ` +
    'Iltimos, hozir «Kunlik hisobotlar» bo‘limida yuboring.';
}

export const LINK_OK = '✅ Akkauntingiz ulandi. Endi har kuni ertalab vazifalar shu yerga keladi.';
export const LINK_HELP =
  'Ulash uchun ilovadagi «Telegram» tugmasidan kodni oling va shu yerga «/start KOD» deb yuboring.';
export const PENDING_OK =
  'So‘rovingiz qabul qilindi. Administrator sizni tasdiqlagandan keyin botdan foydalanishingiz mumkin.';
export const LINK_BAD_CODE = '❌ Kod noto‘g‘ri yoki muddati o‘tgan. Ilovadan yangi kod oling.';

/** Administrator foydalanuvchini Security Center da tasdiqlaganidan keyin yuboriladigan xabar. */
export function approvedMessage(name: string): string {
  return `✅ ${name}, administrator sizni tasdiqladi. Endi botdan foydalanishingiz mumkin.`;
}

/** Administrator foydalanuvchining botdan foydalanishini to‘xtatganda yuboriladigan xabar. */
export const STOPPED_MESSAGE = 'Sizning faoliyatingiz tizim tomonida to‘xtatilgan. Iltimos, tizim administratoriga murojaat qiling.';

/** Cheklangan yoki to‘xtatilgan foydalanuvchiga qo‘shimcha taklif: xabar qoldirish imkoniyati. */
export const BLOCKED_HINT = 'Yoki xabarni shu yerda yozing, men uni yetkazaman.';
/** Bloklangan foydalanuvchi har bir bloklashdan keyin yubora oladigan xabarlar soni (jami). */
export const BLOCKED_MESSAGE_LIMIT = 5;
/** Limitdan oshganda foydalanuvchi avtomatik to‘xtatilganda yuboriladigan xabar. */
export const AUTO_STOPPED_MESSAGE =
  '⛔ Ruxsat etilgandan ko‘p xabar yuborganingiz uchun botdan to‘xtatildingiz.\n\n' +
  'Sizning faoliyatingiz tizim tomonida to‘xtatilgan.';

/** Cheklangan yoki to‘xtatilgan foydalanuvchi xabar yozganda javob. */
export const SUBMISSION_OK = '✅ Hisobotingiz shifokorga yuborildi. Rahmat!';
export const NO_TASK_MESSAGE =
  'Hozircha sizga biriktirilgan topshiriq yo‘q. Fayl topshiriq xabariga javob (reply) sifatida yuboring.';
export const RECEIVED_MESSAGE = '✅ Xabaringiz administratorga yetkazildi.';

/** Foydalanuvchi vaqtincha cheklanganda yuboriladigan xabar. */
export const SUSPENDED_MESSAGE = '⏸ Hisobingiz vaqtincha cheklangan. Ma’lumot uchun administratorga murojaat qiling.';
/** Cheklov olib tashlanganda yuboriladigan xabar. */
export const RESUMED_MESSAGE = '▶️ Hisobingizdagi cheklov olib tashlandi. Xizmatlar yana ishlaydi.';
