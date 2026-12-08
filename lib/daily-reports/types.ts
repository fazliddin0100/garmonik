/** Kunlik ish hisoboti — mijoz va server uchun umumiy turlar. */

export type DailyReportCategory = 'doctor' | 'cashier' | 'general';

/** Foydalanuvchi to'ldiradigan maydonlar (rolga qarab bir qismi ko'rinadi). */
export type DailyReportPayload = {
  /** Bugun bajarilgan ishlar */
  done?: string;
  /** Xatolik va kamchiliklar (o'zi yozadi) */
  problems?: string;
  /** Yutuqlar */
  achievements?: string;
  /** Ertangi reja / izoh */
  note?: string;
  /** Shifokor: qabul qilingan bemorlar soni */
  patients?: number | null;
  /** Shifokor: qo'yilgan asosiy tashxislar */
  diagnoses?: string;
  /** Kassir: tushum (so'm) */
  income?: number | null;
  /** Kassir: rasxod (so'm) */
  expense?: number | null;
  /** Kassir: kun oxiridagi naqd qoldiq (so'm) */
  cashLeft?: number | null;
  /** Boshqa rollar: bajarilgan ishlar soni (bemor, tahlil, muolaja …) */
  count?: number | null;
};

export type MyDailyReport = {
  date: string;
  category: DailyReportCategory;
  userName: string;
  roleLabel: string;
  payload: DailyReportPayload | null;
  submittedAt: string | null;
  updatedAt: string | null;
};

/** Tizimdan olingan haqiqiy ma'lumot (solishtirish uchun). */
export type DoctorSystemDay = {
  kind: 'doctor';
  visits: number;
  first: number;
  revisit: number;
  patients: number;
  approved: number;
  open: number;
  topDx: { dx: string; n: number }[];
  red: number;
  yellow: number;
  guard: number;
  added: number;
  removed: number;
  dynTarget: number;
  dynImproved: number;
  dynWorsened: number;
  monCompleted: number;
  monOverdue: number;
};

export type CashierSystemDay = {
  kind: 'cashier';
  income: number;
  incomeCount: number;
  expense: number;
  expenseCount: number;
};

export type SystemDay = DoctorSystemDay | CashierSystemDay;

export type ChiefReportRow = {
  id: string;
  accountKind: 'staff' | 'admin' | 'kassa';
  userId: string;
  userName: string;
  role: string;
  roleLabel: string;
  category: DailyReportCategory;
  branch: string;
  payload: DailyReportPayload;
  submittedAt: string;
  updatedAt: string;
  system: SystemDay | null;
  /** Tizim bilan farqlar (hisobotda yozilgan ≠ tizimda) */
  mismatches: string[];
  /** Tizim topgan xatolik va kamchiliklar */
  issues: string[];
  /** Tizim tasdiqlagan yutuqlar */
  wins: string[];
};

export type ChiefMissingRow = { userName: string; roleLabel: string; branch: string };

export type ChiefDailyReports = {
  date: string;
  reports: ChiefReportRow[];
  missing: ChiefMissingRow[];
};
