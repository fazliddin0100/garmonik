/**
 * «Ёши» ва «Туғилган йили» майдонлари: йил ёш ўрнига (ёки аксинча) ёзилса — ўз жойига ўтказилади.
 * Ёш 1–110 дан ташқарида бўлса ҳисобларга (рСКФ, FIB-4, Тезкор қоидалари, доза) кирмайди.
 */
export type AgeYear = { age: string; byear: string };

const numOf = (v: unknown): number | null => {
  const s = String(v ?? '').trim().replace(',', '.');
  const n = s === '' ? NaN : Number(s);
  return Number.isFinite(n) ? n : null;
};
const isAge = (n: number | null): n is number => n != null && n >= 1 && n <= 110;
const isYear = (n: number | null, now: number): n is number => n != null && Number.isInteger(n) && n >= 1900 && n <= now;

/** Ҳисоблар учун ёш; ишончли бўлмаса — null. */
export function ageOf(age: unknown, byear: unknown, now = new Date().getFullYear()): number | null {
  const a = numOf(age), y = numOf(byear);
  if (isAge(a)) return a;
  for (const year of [y, a]) if (isYear(year, now) && isAge(now - year)) return now - year;
  return null;
}

/** Чалкашган майдонларни тўғрилайди. `note` — шифокорга кўрсатиладиган изоҳ (ўзгариш ёки хато бўлса). */
export function fixAgeYear(input: AgeYear, now = new Date().getFullYear()): AgeYear & { note: string } {
  const age = String(input.age ?? '').trim(), byear = String(input.byear ?? '').trim();
  const a = numOf(age), y = numOf(byear);
  if (isYear(a, now)) {
    if (!isYear(y, now)) return { age: '', byear: String(a), note: `«Ёши» га туғилган йил (${a}) ёзилган эди — «Туғилган йили» га ўтказилди. Текширинг.` };
    return { age: '', byear, note: a === y ? '' : `«Ёши» га ${a} ёзилган, «Туғилган йили» да эса ${y}. Ёш ${y} йил бўйича ҳисобланди — қайси бири тўғрилигини текширинг.` };
  }
  if (byear && !isYear(y, now)) {
    if (isAge(y) && !age) return { age: String(y), byear: '', note: `«Туғилган йили» га ёш (${y}) ёзилган эди — «Ёши» га ўтказилди. Текширинг.` };
    return { age, byear, note: `«Туғилган йили» нотўғри: ${byear}. Йилни тўлиқ ёзинг, масалан 1974.` };
  }
  if (age && !isAge(a)) return { age, byear, note: `«Ёши» нотўғри: ${age}. Ёш 1–110 оралиғида бўлиши керак — ҳисобларга олинмади.` };
  return { age, byear, note: '' };
}
