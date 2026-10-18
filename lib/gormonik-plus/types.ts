export type BranchId = 'tsh' | 'bux';

export type RoomType = 'standart' | 'lyuks' | 'vip';

export type RoomConfig = {
  no: string;
  fl: number;
  tp: RoomType;
  bd: number;
  pr: number;
  fm?: number;
  nt?: string;
};

export type BedRecord = {
  status: 'free' | 'bron' | 'busy';
  name?: string;
  name2?: string;
  phone?: string;
  bronDate?: string;
  startDate?: string;
  endDate?: string;
  extended?: number;
  bronBy?: string;
  nextName?: string;
  nextPhone?: string;
  nextDate?: string;
};

export type PatientRecord = {
  id?: string;
  name: string;
  phone?: string;
  age?: number | string;
  gender?: 'erkak' | 'ayol' | '';
  addr?: string;
  manba?: string;
  complaint?: string;
  duration?: string;
  tashxis?: string;
  meds?: string;
  prev?: string;
  shifokor?: string;
  paket?: string;
  status: 'yangi' | 'gaplashildi' | "o'ylayapti" | 'bron qildi' | 'keldi' | 'kelmadi' | 'rad etdi';
  etiroz?: string;
  note?: string;
  fu?: string[]; // 7 touch dates
  by?: string;
  at?: number;
  date?: string;
};

export type CalendarSlotRecord = {
  name: string;
  phone?: string;
  status: 'sched' | 'keldi' | 'otyapti' | 'yopildi' | 'kelmadi' | 'otmen';
  reason?: string;
  note?: string;
  by?: string;
  at?: number;
};

export type QueueRecord = {
  id?: string;
  name: string;
  phone?: string;
  status: 'kutmoqda' | 'yozildi' | 'ketdi';
  addedAt?: number;
  assignedSlot?: string;
};

export type MedicalRecord = {
  shifokor?: string;
  entry?: string;
  labs?: string;
  obhod?: string;
  muolaja?: string;
  obosnov?: string;
  noChange?: string;
  consilium?: boolean;
  mkb?: string;
  discharge?: string;
  rec?: string;
  patient?: string;
  room?: string;
  upd?: number;
};

export type PaymentRecord = {
  id?: string;
  name: string;
  sum: number;
  tur: 'paket' | "qo'shimcha xizmat" | 'avans' | 'qarz to\'lovi';
  date: string;
  note?: string;
  br: BranchId;
  by?: string;
  at?: number;
};

export type ExpenseRecord = {
  id?: string;
  nm: string;
  sum: number;
  cat: string;
  date: string;
  note?: string;
  br: BranchId;
  by?: string;
  at?: number;
};

export type StockRecord = {
  id?: string;
  nm: string;
  unit: string;
  qty: number;
  min: number;
  exp?: string;
  strong?: boolean;
  br: BranchId;
};

export type StockMovementRecord = {
  id?: string;
  sid: string;
  tur: 'kirim' | 'chiqim';
  qty: number;
  date: string;
  by?: string;
  note?: string;
  at?: number;
};

export type StaffRecord = {
  id?: string;
  nm: string;
  lav?: string;
  tel?: string;
  br: BranchId;
};

export type ShiftRecord = {
  tur: 'kunduzgi' | 'navbatchi' | 'dam' | '';
  sid?: string;
  date?: string;
};

export type LogRecord = {
  id?: string;
  type: string;
  by: string;
  at: number;
  date: string;
  br: BranchId;
  patient?: string;
  room?: string;
  bed?: number;
  manba?: string;
  extra?: Record<string, unknown>;
};

export type GormonikPlusData = {
  beds: Record<string, BedRecord>;
  pat: Record<string, PatientRecord>;
  cal: Record<string, CalendarSlotRecord>;
  queue: Record<string, QueueRecord>;
  med: Record<string, MedicalRecord>;
  pay: Record<string, PaymentRecord>;
  exp: Record<string, ExpenseRecord>;
  stock: Record<string, StockRecord>;
  mov: Record<string, StockMovementRecord>;
  staff: Record<string, StaffRecord>;
  shift: Record<string, ShiftRecord>;
  log: Record<string, LogRecord>;
};

export const ROOMS: Record<BranchId, RoomConfig[]> = {
  tsh: [
    { no: '201', fl: 2, tp: 'standart', bd: 3, pr: 8000000, nt: "Bemor ahvoliga qarab qo'shimcha to'lov bo'lishi mumkin" },
    { no: '202', fl: 2, tp: 'lyuks', bd: 1, pr: 11000000, fm: 16000000, nt: 'Ikki kishilik karavot' },
    { no: '203', fl: 2, tp: 'standart', bd: 3, pr: 8000000, nt: "Bemor ahvoliga qarab qo'shimcha to'lov bo'lishi mumkin" },
    { no: '204', fl: 2, tp: 'lyuks', bd: 3, pr: 10000000, nt: 'Hamma narsa narx ichida' },
    { no: '205', fl: 2, tp: 'lyuks', bd: 3, pr: 10000000, nt: 'Hamma narsa narx ichida' },
    { no: '206', fl: 2, tp: 'lyuks', bd: 3, pr: 10000000, nt: 'Hamma narsa narx ichida' },
    { no: '301', fl: 3, tp: 'lyuks', bd: 2, pr: 11000000, nt: 'Hamma narsa narx ichida' },
    { no: '302', fl: 3, tp: 'lyuks', bd: 2, pr: 11000000, nt: 'Hamma narsa narx ichida' },
    { no: '303', fl: 3, tp: 'lyuks', bd: 2, pr: 11000000, nt: 'Hamma narsa narx ichida' },
    { no: '304', fl: 3, tp: 'lyuks', bd: 1, pr: 11000000, fm: 16000000, nt: 'Ikki kishilik karavot' },
    { no: '305', fl: 3, tp: 'lyuks', bd: 3, pr: 10000000, nt: 'Hamma narsa narx ichida' },
    { no: '306', fl: 3, tp: 'lyuks', bd: 3, pr: 10000000, nt: 'Hamma narsa narx ichida' },
    { no: '307', fl: 3, tp: 'lyuks', bd: 3, pr: 10000000, nt: 'Hamma narsa narx ichida' },
    { no: '401', fl: 4, tp: 'vip', bd: 1, pr: 17000000, nt: 'Ikki kishilik karavot, bir kishilik VIP' },
    { no: '402', fl: 4, tp: 'vip', bd: 1, pr: 17000000, nt: 'Ikki kishilik karavot, bir kishilik VIP' },
    { no: '403', fl: 4, tp: 'vip', bd: 1, pr: 17000000, nt: 'Ikki kishilik karavot, bir kishilik VIP' },
    { no: '404', fl: 4, tp: 'vip', bd: 1, pr: 15000000, fm: 20000000, nt: 'Ikki kishilik karavot' },
    { no: '405', fl: 4, tp: 'vip', bd: 2, pr: 14900000, nt: 'Ikki kishilik' },
    { no: '406', fl: 4, tp: 'vip', bd: 2, pr: 14900000, nt: 'Ikki kishilik' },
    { no: '407', fl: 4, tp: 'vip', bd: 2, pr: 14900000, nt: 'Ikki kishilik' },
  ],
  bux: [
    { no: '1', fl: 1, tp: 'lyuks', bd: 2, pr: 7000000, nt: 'Ikki kishilik, hamma xizmat ichida' },
    { no: '2', fl: 1, tp: 'standart', bd: 4, pr: 5500000, nt: "To'rt kishilik" },
    { no: '3', fl: 1, tp: 'standart', bd: 4, pr: 5500000, nt: "To'rt kishilik" },
    { no: '4', fl: 1, tp: 'standart', bd: 4, pr: 5500000, nt: "To'rt kishilik" },
    { no: '5', fl: 1, tp: 'standart', bd: 3, pr: 6000000, nt: 'Uch kishilik' },
    { no: '6', fl: 1, tp: 'standart', bd: 4, pr: 5500000, nt: "To'rt kishilik" },
    { no: '7', fl: 1, tp: 'standart', bd: 4, pr: 5500000, nt: "To'rt kishilik" },
    { no: '8', fl: 1, tp: 'standart', bd: 3, pr: 6000000, nt: 'Uch kishilik' },
  ],
};

export const TLB: Record<RoomType, string> = {
  standart: 'Standart',
  lyuks: 'Lyuks',
  vip: 'VIP',
};

export const BRLB: Record<BranchId, string> = {
  tsh: 'Toshkent',
  bux: 'Buxoro',
};

export const FLNOTE: Record<number, string> = {
  4: 'VIP qavat — umumiy massaj, fizioterapiya, dorilar 100%, kengaytirilgan tahlillar, alohida nazorat.',
};

export type TabId = 'joy' | 'bem' | 'kal' | 'tib' | 'mol' | 'omb' | 'xod' | 'his';

export type RoleDef = {
  id: string;
  nm: string;
  tabs: TabId[];
};

export const ROLES: RoleDef[] = [
  { id: 'asoschi', nm: 'Asoschi', tabs: ['joy', 'bem', 'kal', 'tib', 'mol', 'omb', 'xod', 'his'] },
  { id: 'ishyur', nm: 'Ish yurituvchi', tabs: ['joy', 'bem', 'kal', 'mol', 'omb', 'xod', 'his'] },
  { id: 'boshham', nm: 'Bosh hamshira', tabs: ['joy', 'omb', 'xod'] },
  { id: 'shifokor', nm: 'Shifokor', tabs: ['joy', 'kal', 'tib'] },
  { id: 'regist', nm: 'Registratura', tabs: ['joy', 'bem', 'kal'] },
  { id: 'kassa', nm: 'Kassa', tabs: ['mol'] },
  { id: 'call', nm: 'Call-markaz', tabs: ['bem', 'kal', 'his'] },
];

export const TABS: { id: TabId; nm: string }[] = [
  { id: 'joy', nm: 'Joylar' },
  { id: 'bem', nm: 'Bemorlar (CRM)' },
  { id: 'kal', nm: 'Kalendar' },
  { id: 'tib', nm: 'Tibbiy' },
  { id: 'mol', nm: 'Moliya' },
  { id: 'omb', nm: 'Ombor' },
  { id: 'xod', nm: 'Xodimlar' },
  { id: 'his', nm: 'Hisobot' },
];

export const TASHXIS = [
  'diabet',
  'qalqonsimon bez',
  'semizlik',
  'gormonal buzilish',
  'boshqa',
  "tashxis yo'q",
];

export const MANBA = ['Instagram', 'YouTube', 'Telegram', 'Tanish tavsiyasi', 'Boshqa'];

export const CRMST: PatientRecord['status'][] = [
  'yangi',
  'gaplashildi',
  "o'ylayapti",
  'bron qildi',
  'keldi',
  'kelmadi',
  'rad etdi',
];

export const ETIROZ = ['narx', 'ishonmaydi', "vaqti yo'q", 'oila bilan maslahat', 'boshqa'];

export const FU: [number, string][] = [
  [0, 'Darhol'],
  [0, "O'sha kuni"],
  [2, '2-kun'],
  [4, '4-kun'],
  [7, '7-kun'],
  [14, '14-kun'],
  [30, '30-kun'],
];

export const XARKAT = ['Dori', 'Oziq-ovqat', 'Kommunal', 'Maosh', 'Marketing', "Ta'mirlash", 'Boshqa'];

export const DOCS = ['Bobir Umurov', 'Charos Zokirovna', 'Aziza Abdullayeva'];

export const DAYS = ['Dush', 'Sesh', 'Chor', 'Pay', 'Jum', 'Shan', 'Yak'];
