import type { UrineRow } from './bridge';

/**
 * Klinika laboratoriyasi tizimidagi siydik natijalarini siydik.js tushunadigan qatorlarga aylantiradi.
 * Katalogda nomlar lotincha/kirillcha, ba’zi birliklar mg/dl — modul esa kirillcha nom va SI birligini kutadi.
 */
type Result = { orderKey: string; value: string; enteredAt?: string };
type Order = { key: string; label: string; categoryTitle?: string; norm?: string; unit?: string };
type Rule = { re: RegExp; nm: string; unit: string; /** mg/dl → modul birligi */ k?: number };

const URINE = /siyd|сийд|(^|[\s(])моч[аиуе]([\s),.]|$)|nechip|нечип/i;
const NECH = /nechip|нечип/i;

// Tartib muhim: «альбумин/креатинин» — «креатинин» va «альбумин» dan oldin.
const RULES: Rule[] = [
  { re: /urobilin|уробилин/i, nm: 'Уробилиноген', unit: 'мкмоль/л', k: 16.9 },
  { re: /bilirub|билируб/i, nm: 'Билирубин', unit: 'мкмоль/л', k: 17.1 },
  { re: /keton|кетон/i, nm: 'Кетон', unit: 'ммоль/л', k: 0.1 },
  { re: /\bacr\b|al[’'`‘]?bumin.*kreatinin|альбумин.*креатинин/i, nm: 'Альбумин ва креатинин нисбати (ACR)', unit: 'мг/ммоль' },
  { re: /kreatinin|креатинин/i, nm: 'Креатинин', unit: 'ммоль/л', k: 0.0884 },
  { re: /mikroal|микроал/i, nm: 'Микроальбумин', unit: 'мг/л', k: 10 },
  { re: /oqsil|оқсил|белок|protein/i, nm: 'Оқсил', unit: 'г/л', k: 0.01 },
  { re: /nitrit|нитрит/i, nm: 'Нитритлар', unit: '' },
  { re: /glyuko|gluko|глюко/i, nm: 'Глюкоза', unit: 'ммоль/л', k: 0.0555 },
  { re: /nisbiy zich|solishtirma|солиштирма|нисбий зич|удельн/i, nm: 'Солиштирма оғирлиги', unit: '' },
  { re: /^\s*(ph|рн)(?![a-zа-я])/i, nm: 'PH', unit: '' },
  { re: /askorb|аскорб/i, nm: 'Аскорбин кислота', unit: 'ммоль/л', k: 0.0568 },
  { re: /yassi|ясси/i, nm: 'Ясси эпителий', unit: 'к.м.да' },
  { re: /bakteri|бактери/i, nm: 'Бактерия', unit: '' },
];

const PER_FIELD = /mayd|майд|k\.?\s?m|к\.?\s?м|п\/?\s?з/i;
const VALUES: [RegExp, string][] = [
  [/^(manfiy|salbiy|yo[‘'`ʻ’]?q|aniqlanma\S*|topilmadi|otr\S*)\.?$/i, 'манфий'],
  [/^(musbat|ijobiy|bor|aniqlandi)\.?$/i, 'мусбат'],
  [/^(izi|izlari)\.?$/i, 'изи'],
];

const fmt = (n: number) => String(Number(n.toPrecision(3))).replace('.', ',');

/** «12», «<3,4», «6-8» dagi har bir sonni koeffitsientga ko‘paytiradi. */
const scale = (raw: string, k: number) => raw.replace(/\d+(?:[.,]\d+)?/g, (n) => fmt(Number(n.replace(',', '.')) * k));

export function buildUrineRows(results: Result[], orders: Order[]): UrineRow[] {
  const latest = new Map<string, Result>();
  for (const r of results) {
    if (!r.value?.trim()) continue;
    const prev = latest.get(r.orderKey);
    if (!prev || (r.enteredAt ?? '') >= (prev.enteredAt ?? '')) latest.set(r.orderKey, r);
  }
  const out: UrineRow[] = [];
  for (const [key, r] of latest) {
    const o = orders.find((x) => x.key === key);
    if (!o) continue;
    const where = `${o.categoryTitle ?? ''} ${o.label}`;
    // суткалик таҳлиллар — бошқа ўлчов, умумий сийдикка аралаштирилмайди
    if (!URINE.test(where) || /sutkalik|суткалик|суточн/i.test(where)) continue;
    const nech = NECH.test(where);
    const srcUnit = (o.unit ?? '').trim();
    let raw = r.value.trim();
    raw = VALUES.find(([re]) => re.test(raw))?.[1] ?? raw;
    const norm = o.norm ?? '';
    const leu = /ley[ck]o[ct]s?it|leukocit|лейкоцит/i.test(o.label);
    const ery = /eritro[ct]s?it|эритроцит/i.test(o.label);
    const cyl = /silindr|цилиндр/i.test(o.label);
    if (leu || ery || cyl) {
      const field = PER_FIELD.test(srcUnit);
      const nm = cyl ? 'Цилиндрлар' : leu ? 'Лейкоцитлар' : field || nech ? 'Эритроцитлар' : 'Қон (эритроцитлар)';
      out.push({ nm, raw, norm, unit: nech ? 'дона' : field ? 'к/м да' : ery ? 'Ery/мкл' : 'дона', nech });
      continue;
    }
    if (nech) continue;
    const rule = RULES.find((x) => x.re.test(o.label));
    if (!rule) continue;
    const isAcr = rule.nm.includes('ACR');
    // оқсил/креатинин каби бошқа нисбатлар оддий кўрсаткич деб ўқилмасин
    if (!isAcr && /nisbat|нисбат|\//i.test(o.label)) continue;
    if (isAcr && /m[gг]\s*\/\s*g\b|мг\s*\/\s*г(?![а-я])/i.test(`${srcUnit} ${raw}`)) {
      out.push({ nm: rule.nm, raw: scale(raw.replace(/\s*(mg|мг)\s*\/\s*(g|г)\s*$/i, ''), 0.113), norm: scale(norm, 0.113), unit: rule.unit, nech });
      continue;
    }
    const mgdl = /mg\s*\/\s*dl|мг\s*\/\s*дл/i.test(`${srcUnit} ${raw}`);
    if (mgdl && rule.k) out.push({ nm: rule.nm, raw: scale(raw.replace(/mg\s*\/\s*dl|мг\s*\/\s*дл/i, '').trim(), rule.k), norm: scale(norm, rule.k), unit: rule.unit, nech });
    else out.push({ nm: rule.nm, raw, norm, unit: rule.unit, nech });
  }
  return out;
}
