/**
 * Laboratoriya PDF idagi bemor bilan formadagi bemor bitta odammi — yozuv har xil bo‘lsa ham:
 * kirill/lotin, «ism familiya» tartibi, ў/o‘/u, х/ҳ, қ/к, ye/e kabi farqlar.
 * Familiya, ism VA tug‘ilgan yil mos kelishi shart: boshqa bemorning tahlili adashib tushmasin.
 */
const CYR: Record<string, string> = {
  а: 'a', б: 'b', в: 'v', г: 'g', ғ: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'j', з: 'z', и: 'i', й: 'y', к: 'k', қ: 'k', л: 'l',
  м: 'm', н: 'n', о: 'o', ў: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'h', ҳ: 'h', ц: 'ts', ч: 'ch', ш: 'sh',
  щ: 'sh', ъ: '', ы: 'i', ь: '', э: 'e', ю: 'yu', я: 'ya',
};

const fold = (word: string) =>
  [...word.toLowerCase()].map((c) => CYR[c] ?? c).join('')
    .replace(/[^a-z]/g, '')
    .replace(/zh|dj/g, 'j').replace(/kh|x/g, 'h').replace(/q/g, 'k').replace(/w/g, 'v')
    .replace(/yo|ye/g, 'e').replace(/iy/g, 'i').replace(/u/g, 'o').replace(/ts/g, 's')
    .replace(/(.)\1+/g, '$1');

/** Birinchi ikki so‘z (familiya va ism), tartibidan qat’i nazar. */
const key = (fio: string): string | null => {
  const w = String(fio ?? '').trim().split(/\s+/).map(fold).filter((x) => x.length >= 2).slice(0, 2);
  return w.length === 2 ? w.sort().join(' ') : null;
};
const year = (y: unknown) => String(y ?? '').match(/(?:19|20)\d{2}/)?.[0] ?? null;

export type Person = { name?: string; byear?: string | number };

export function samePerson(a: Person, b: Person): boolean {
  const ka = key(a.name ?? ''), ya = year(a.byear);
  return Boolean(ka && ya && ka === key(b.name ?? '') && ya === year(b.byear));
}

/**
 * Ism qisqartirilgan bo‘lishi mumkin («Каримова Н.», faqat familiya) — UZI xonasi Excel shabloni uchun.
 * Bitta so‘z (familiya) to‘liq mos, qolganining bosh harfi zid bo‘lmasa — true. Yil alohida tekshiriladi.
 */
export function nameFits(a: string, b: string): boolean {
  const words = (s: string) => String(s ?? '').trim().split(/[\s.]+/).map(fold).filter(Boolean).slice(0, 2);
  const A = words(a), B = words(b);
  return A.some((x, i) => B.some((y, j) => {
    if (x.length < 3 || x !== y) return false;
    const p = A[1 - i], q = B[1 - j];
    return !p || !q || p === q || ((p.length === 1 || q.length === 1) && p[0] === q[0]);
  }));
}
