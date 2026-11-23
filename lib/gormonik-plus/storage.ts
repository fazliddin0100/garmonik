import {
  type BranchId,
  type GormonikPlusData,
  ROOMS,
} from './types';

/** Eski versiyada brauzerda (localStorage) saqlangan kalitlar — faqat bazaga ko'chirish uchun. */
export const GORMONIK_PLUS_LEGACY_KEYS = {
  store: 'gormonik_plus_store_v1',
  user: 'gormonik_plus_user',
  role: 'gormonik_plus_role',
} as const;

export function pad(n: number): string {
  return n < 10 ? '0' + n : '' + n;
}

export function iso(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function pISO(s?: string | null): Date | null {
  if (!s) return null;
  const p = String(s).split('-');
  if (p.length < 3) return null;
  return new Date(+p[0], +p[1] - 1, +p[2]);
}

export function addD(s: string, n: number): string {
  const d = pISO(s);
  if (!d) return '';
  d.setDate(d.getDate() + n);
  return iso(d);
}

export function td(): string {
  return iso(new Date());
}

export function dLeft(e?: string | null): number | null {
  const x = pISO(e);
  if (!x) return null;
  const today = pISO(td());
  if (!today) return null;
  return Math.round((x.getTime() - today.getTime()) / 86400000);
}

export function sd(s?: string | null): string {
  if (!s) return '';
  const p = String(s).split('-');
  if (p.length < 3) return s;
  return `${p[2]}.${p[1]}`;
}

export function num(n: number | string | undefined): string {
  const val = Number(n) || 0;
  return val.toLocaleString('ru-RU').replace(/\u00a0/g, ' ');
}

export function uid(prefix: string): string {
  return prefix + '_' + Date.now().toString(36) + '_' + Math.floor(Math.random() * 1000).toString(36);
}

export function createInitialSeed(): GormonikPlusData {
  const today = td();
  const dMinus2 = addD(today, -2);
  const dMinus5 = addD(today, -5);
  const dPlus2 = addD(today, 2);
  const dPlus5 = addD(today, 5);

  return {
    beds: {
      'tsh-201-1': {
        status: 'busy',
        name: 'Rustam Karimov',
        phone: '+998 90 123 45 67',
        startDate: dMinus5,
        endDate: dPlus2, // 2 kunda chiqadi
        extended: 0,
        bronBy: 'Nodira Qosimova',
        nextName: 'Otabek Soliyev',
        nextPhone: '+998 93 456 78 90',
        nextDate: addD(dPlus2, 1),
      },
      'tsh-201-2': {
        status: 'bron',
        name: 'Dilnoza Rahimova',
        phone: '+998 97 765 43 21',
        bronDate: today,
        bronBy: 'Nodira Qosimova',
      },
      'tsh-202-1': {
        status: 'busy',
        name: 'Anvar Umarov',
        name2: 'Nafisa Umarova',
        phone: '+998 91 222 33 44',
        startDate: dMinus2,
        endDate: dPlus5,
        extended: 0,
        bronBy: 'Aziza Registrator',
      },
      'tsh-401-1': {
        status: 'busy',
        name: 'Jamshid Mahmudov',
        phone: '+998 99 888 77 66',
        startDate: dMinus2,
        endDate: addD(today, 5),
        extended: 0,
        bronBy: 'Boshqaruv',
      },
      'bux-1-1': {
        status: 'busy',
        name: 'Shahnoza Bozorova',
        phone: '+998 94 333 22 11',
        startDate: dMinus5,
        endDate: dPlus2,
        extended: 0,
        bronBy: 'Buxoro Qabul',
      },
    },
    pat: {
      p1: {
        id: 'p1',
        name: 'Rustam Karimov',
        phone: '+998 90 123 45 67',
        age: 48,
        gender: 'erkak',
        addr: 'Toshkent sh., Yunusobod',
        manba: 'Instagram',
        complaint: 'Qondagi qand miqdori baland (12 mmol/l), holsizlik, tez charchash',
        duration: '6 oy',
        tashxis: 'diabet',
        meds: 'Metformin 850mg',
        prev: '1-shahar klinik shifoxonasi',
        shifokor: 'Bobir Umurov',
        paket: 'Standart',
        status: 'keldi',
        fu: [today + ' · Nodira', today + ' · Nodira'],
        at: Date.now() - 5 * 86400000,
        date: dMinus5,
        by: 'Nodira Qosimova',
      },
      p2: {
        id: 'p2',
        name: 'Dilnoza Rahimova',
        phone: '+998 97 765 43 21',
        age: 36,
        gender: 'ayol',
        addr: 'Toshkent vil., Zangiota',
        manba: 'Telegram',
        complaint: 'Vazn ortishi, qalqonsimon bez kattalashishi, asabiylashish',
        duration: '1 yil',
        tashxis: 'qalqonsimon bez',
        shifokor: 'Charos Zokirovna',
        paket: 'Lyuks',
        status: 'bron qildi',
        fu: [today + ' · Nodira'],
        at: Date.now() - 86400000,
        date: today,
        by: 'Nodira Qosimova',
      },
      p3: {
        id: 'p3',
        name: 'Olimjon Yusupov',
        phone: '+998 90 999 11 22',
        age: 52,
        gender: 'erkak',
        addr: 'Samarqand',
        manba: 'YouTube',
        complaint: 'Semizlik 2-daraja, arterial bosim oshishi',
        duration: '2 yil',
        tashxis: 'semizlik',
        shifokor: 'Bobir Umurov',
        paket: 'VIP',
        status: "o'ylayapti",
        etiroz: 'narx',
        fu: [],
        at: Date.now() - 2 * 86400000,
        date: dMinus2,
        by: 'Nodira Qosimova',
      },
    },
    cal: {
      [`Bobir_Umurov__${today}_09:30`]: {
        name: 'Rustam Karimov',
        phone: '+998 90 123 45 67',
        status: 'otyapti',
        by: 'Nodira',
      },
      [`Bobir_Umurov__${today}_11:00`]: {
        name: 'Olimjon Yusupov',
        phone: '+998 90 999 11 22',
        status: 'sched',
        by: 'Nodira',
      },
      [`Charos_Zokirovna__${today}_10:00`]: {
        name: 'Dilnoza Rahimova',
        phone: '+998 97 765 43 21',
        status: 'keldi',
        by: 'Nodira',
      },
    },
    queue: {
      q1: {
        id: 'q1',
        name: 'Malika Ergasheva',
        phone: '+998 93 111 22 33',
        status: 'kutmoqda',
        addedAt: Date.now() - 25 * 60000,
      },
      q2: {
        id: 'q2',
        name: 'Sirojiddin Aliyev',
        phone: '+998 91 444 55 66',
        status: 'kutmoqda',
        addedAt: Date.now() - 10 * 60000,
      },
    },
    med: {
      'tsh-201-1': {
        shifokor: 'Bobir Umurov',
        entry: 'Bemor shikoyatlari: qondagi qand yuqori, polidipsiya, poliuriya. Ko\'rikda: til quruq, tana vazni 86 kg.',
        labs: 'HbA1c: 8.9%, Qand och qoringa: 9.2 mmol/l. ALT, AST me\'yorda.',
        obhod: 'Bemor ahvoli qoniqarli, dori terapiyasi korreksiya qilindi.',
        muolaja: 'Insulin glargin 14 TB kechqurun, Metformin 1000 mg ertalab va kechqurun.',
        obosnov: 'Qandli diabet 2-tur, o\'rta og\'ir daraja, dekompensatsiya bosqichi.',
        noChange: 'yaxshilanish bor',
        consilium: false,
        mkb: 'E11.6',
        discharge: 'Qondagi qand 6.5 mmol/l ga tushdi, umumiy ahvoli yaxshilandi.',
        rec: 'Parhez №9, jismoniy faollik, har 3 oyda HbA1c nazorati.',
        patient: 'Rustam Karimov',
        room: 'tsh-201-1',
        upd: Date.now(),
      },
    },
    pay: {
      pay1: {
        id: 'pay1',
        name: 'Rustam Karimov',
        sum: 8000000,
        tur: 'paket',
        date: dMinus5,
        note: 'Standart 7 kunlik to\'liq to\'landi',
        br: 'tsh',
        by: 'Kassir',
        at: Date.now() - 5 * 86400000,
      },
      pay2: {
        id: 'pay2',
        name: 'Anvar Umarov',
        sum: 16000000,
        tur: 'paket',
        date: dMinus2,
        note: 'Oila 2 kishi lyuks',
        br: 'tsh',
        by: 'Kassir',
        at: Date.now() - 2 * 86400000,
      },
      pay3: {
        id: 'pay3',
        name: 'Jamshid Mahmudov',
        sum: 17000000,
        tur: 'paket',
        date: dMinus2,
        note: 'VIP 401',
        br: 'tsh',
        by: 'Kassir',
        at: Date.now() - 2 * 86400000,
      },
    },
    exp: {
      exp1: {
        id: 'exp1',
        nm: 'Metformin va tibbiy sarflovlar',
        sum: 2800000,
        cat: 'Dori',
        date: dMinus2,
        note: 'Omborga kirim',
        br: 'tsh',
        by: 'Ta\'minot',
        at: Date.now() - 2 * 86400000,
      },
      exp2: {
        id: 'exp2',
        nm: 'Oziq-ovqat yetkazib berish (3 kun)',
        sum: 1500000,
        cat: 'Oziq-ovqat',
        date: dMinus5,
        note: 'Bemorlar taomi',
        br: 'tsh',
        by: 'Oshxona',
        at: Date.now() - 5 * 86400000,
      },
    },
    stock: {
      stk1: {
        id: 'stk1',
        nm: 'Metformin 850mg',
        unit: 'quti',
        qty: 45,
        min: 20,
        exp: addD(today, 180),
        strong: false,
        br: 'tsh',
      },
      stk2: {
        id: 'stk2',
        nm: 'Insulin Glargin 100 TB/ml',
        unit: 'shprits-ruchka',
        qty: 6,
        min: 10, // Minimaldan kam
        exp: addD(today, 60),
        strong: true,
        br: 'tsh',
      },
      stk3: {
        id: 'stk3',
        nm: 'L-Tiroksin 100 mkg',
        unit: 'quti',
        qty: 12,
        min: 10,
        exp: addD(today, 18), // Muddat 30 kundan kam
        strong: false,
        br: 'tsh',
      },
    },
    mov: {
      mov1: {
        id: 'mov1',
        sid: 'stk1',
        tur: 'kirim',
        qty: 50,
        date: dMinus5,
        by: 'Omborchi',
        note: 'Dorixonadan xarid',
        at: Date.now() - 5 * 86400000,
      },
      mov2: {
        id: 'mov2',
        sid: 'stk1',
        tur: 'chiqim',
        qty: 5,
        date: dMinus2,
        by: 'Hamshira',
        note: '201-xona Rustam K. uchun',
        at: Date.now() - 2 * 86400000,
      },
    },
    staff: {
      stf1: {
        id: 'stf1',
        nm: 'Charos Zokirovna',
        lav: 'Endokrinolog shifokor',
        tel: '+998 90 111 22 33',
        br: 'tsh',
      },
      stf2: {
        id: 'stf2',
        nm: 'Bobir Umurov',
        lav: 'Bosh endokrinolog',
        tel: '+998 90 222 33 44',
        br: 'tsh',
      },
      stf3: {
        id: 'stf3',
        nm: 'Feruza Salimova',
        lav: 'Bosh hamshira',
        tel: '+998 90 333 44 55',
        br: 'tsh',
      },
    },
    shift: {
      [`stf1_${today}`]: { tur: 'kunduzgi', sid: 'stf1', date: today },
      [`stf2_${today}`]: { tur: 'kunduzgi', sid: 'stf2', date: today },
      [`stf3_${today}`]: { tur: 'navbatchi', sid: 'stf3', date: today },
    },
    log: {
      l1: {
        id: 'l1',
        type: 'bron',
        by: 'Nodira Qosimova',
        at: Date.now() - 5 * 86400000,
        date: dMinus5,
        br: 'tsh',
        patient: 'Rustam Karimov',
        room: '201',
        bed: 1,
      },
      l2: {
        id: 'l2',
        type: 'keldi',
        by: 'Nodira Qosimova',
        at: Date.now() - 5 * 86400000,
        date: dMinus5,
        br: 'tsh',
        patient: 'Rustam Karimov',
        room: '201',
        bed: 1,
      },
      l3: {
        id: 'l3',
        type: 'bron',
        by: 'Nodira Qosimova',
        at: Date.now() - 86400000,
        date: today,
        br: 'tsh',
        patient: 'Dilnoza Rahimova',
        room: '201',
        bed: 2,
      },
    },
  };
}

/** Bo'sh tuzilma — bazadan ma'lumot kelguncha ko'rsatiladi (brauzerga hech narsa yozilmaydi). */
export function emptyGormonikPlusData(): GormonikPlusData {
  return {
    beds: {}, pat: {}, cal: {}, queue: {}, med: {}, pay: {},
    exp: {}, stock: {}, mov: {}, staff: {}, shift: {}, log: {},
  };
}

/** Barcha ma'lumot faqat PostgreSQL bazasidan o'qiladi. Xato bo'lsa null. */
export async function fetchDbGormonikPlusData(): Promise<GormonikPlusData | null> {
  if (typeof window === 'undefined') return null;
  try {
    const res = await fetch('/api/gormonik-plus', {
      method: 'GET',
      credentials: 'include',
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { ok?: boolean; data?: Partial<GormonikPlusData> };
    if (json?.ok && json?.data) return { ...emptyGormonikPlusData(), ...json.data };
    return null;
  } catch (err) {
    console.warn('Gormonik Plus: bazadan o‘qib bo‘lmadi:', err);
    return null;
  }
}

/** Butun holatni PostgreSQL bazasiga yozadi. Muvaffaqiyatli bo'lsa true. */
export async function saveDbGormonikPlusData(data: GormonikPlusData): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  try {
    const res = await fetch('/api/gormonik-plus', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(data),
    });
    return res.ok;
  } catch (err) {
    console.warn('Gormonik Plus: bazaga saqlanmadi:', err);
    return false;
  }
}

const DEFAULT_ACTIVE_USER = { name: 'Registrator', role: 'asoschi' };

/** Tanlangan ism va rol — har bir foydalanuvchi uchun serverda saqlanadi. */
export async function loadActiveUser(): Promise<{ name: string; role: string }> {
  if (typeof window === 'undefined') return DEFAULT_ACTIVE_USER;
  try {
    const res = await fetch('/api/user-store/gormonik-plus-user', {
      credentials: 'include',
      cache: 'no-store',
    });
    if (!res.ok) return DEFAULT_ACTIVE_USER;
    const json = (await res.json()) as { data?: { name?: unknown; role?: unknown } | null };
    const d = json.data;
    return {
      name: typeof d?.name === 'string' && d.name.trim() ? d.name : DEFAULT_ACTIVE_USER.name,
      role: typeof d?.role === 'string' && d.role.trim() ? d.role : DEFAULT_ACTIVE_USER.role,
    };
  } catch {
    return DEFAULT_ACTIVE_USER;
  }
}

export async function saveActiveUser(name: string, role: string): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  try {
    const res = await fetch('/api/user-store/gormonik-plus-user', {
      method: 'PUT',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, role }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export function resetGormonikPlusData(): GormonikPlusData {
  return createInitialSeed();
}

export function exportCsvFile(filename: string, rows: (string | number)[][]) {
  const csvContent =
    '\ufeff' +
    rows
      .map((r) =>
        r
          .map((c) => `"${String(c == null ? '' : c).replace(/"/g, '""')}"`)
          .join(';'),
      )
      .join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
