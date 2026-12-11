/**
 * Qat’iy hisobot formalari. Xodim savollarga ketma-ket javob beradi, har bir javob alohida maydonga yoziladi.
 * Forma matni va AI tekshiruvi shu maydonlardan foydalanadi.
 */

export type FormStep = {
  key: string;
  question: string;
  kind: 'money' | 'count' | 'text';
};

export const CASHIER_FORM: FormStep[] = [
  { key: 'income', question: 'Bugungi jami tushum (so‘m):', kind: 'money' },
  { key: 'expense', question: 'Bugungi jami rasxod (so‘m):', kind: 'money' },
  { key: 'note', question: 'Izoh (bo‘lmasa «-» yozing):', kind: 'text' },
];

export const DOCTOR_FORM: FormStep[] = [
  { key: 'patients', question: 'Bugun necha bemorni qabul qildingiz? (soni):', kind: 'count' },
  { key: 'approved', question: 'Tasdiqlangan qabullar soni (bo‘lmasa 0):', kind: 'count' },
  { key: 'red', question: 'Qizil ogohlantirishlar soni (bo‘lmasa 0):', kind: 'count' },
  { key: 'note', question: 'Asosiy tashxislar va izoh (bo‘lmasa «-» yozing):', kind: 'text' },
];

const LABEL: Record<string, string> = {
  income: 'Jami tushum',
  expense: 'Jami rasxod',
  patients: 'Qabul qilingan bemorlar',
  approved: 'Tasdiqlangan qabullar',
  red: 'Qizil ogohlantirishlar',
  note: 'Izoh',
};

const STEPS: Record<string, FormStep[]> = { cashier: CASHIER_FORM, doctor: DOCTOR_FORM };

/** Xodim kategoriyasiga mos forma (bo‘lmasa null). */
export function formFor(category: string): { kind: string; steps: FormStep[] } | null {
  const steps = STEPS[category];
  return steps ? { kind: category, steps } : null;
}

export function stepsFor(kind: string): FormStep[] | null {
  return STEPS[kind] ?? null;
}

/** Pul summasini o‘qiydi: «1 500 000», «1,500,000», «1500000» → 1500000. Noto‘g‘ri bo‘lsa null. */
export function parseMoney(text: string): number | null {
  const cleaned = text.replace(/so['‘’`]?m/i, '').replace(/[\s,_]/g, '');
  if (!/^\d+(\.\d+)?$/.test(cleaned)) return null;
  const n = Number(cleaned);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

/** Butun son (soni): «12», «0». Noto‘g‘ri bo‘lsa null. */
export function parseCount(text: string): number | null {
  const cleaned = text.replace(/[\s_]/g, '');
  if (!/^\d{1,6}$/.test(cleaned)) return null;
  return Number(cleaned);
}

/** Qiymatni o‘qish: forma bosqichi turiga qarab. */
export function parseStep(step: FormStep, text: string): string | number | null {
  if (step.kind === 'money') return parseMoney(text);
  if (step.kind === 'count') return parseCount(text);
  return text;
}

export function formStartText(steps: FormStep[]): string {
  return `📝 Hisobotni forma bo‘yicha topshiramiz. Jami ${steps.length} ta savol.\nBekor qilish uchun /bekor yozing.\n\n1/${steps.length}. ${steps[0].question}`;
}

export function formQuestionText(steps: FormStep[], index: number): string {
  return `${index + 1}/${steps.length}. ${steps[index].question}`;
}

/** Yakuniy matn: AI tekshiruvi va shifokor ko‘rishi uchun. */
export function formBody(steps: FormStep[], data: Record<string, unknown>): string {
  return steps
    .map((s) => {
      const v = data[s.key];
      if (s.kind === 'money' && typeof v === 'number') return `${LABEL[s.key] ?? s.key}: ${v.toLocaleString('uz-UZ')} so‘m`;
      if (s.kind === 'count' && typeof v === 'number') return `${LABEL[s.key] ?? s.key}: ${v}`;
      return `${LABEL[s.key] ?? s.key}: ${v ?? '-'}`;
    })
    .join('\n');
}

export const FORM_INVALID_MONEY = '❌ Summani raqam bilan yozing, masalan: 1500000';
export const FORM_INVALID_COUNT = '❌ Sonni raqam bilan yozing, masalan: 12';
export const FORM_FILE_WHILE_OPEN = '📝 Avval hisobot formasini tugating (savollarga javob bering) yoki bekor qilish uchun /bekor yozing.';
export const FORM_CANCELLED = 'Hisobot bekor qilindi.';
