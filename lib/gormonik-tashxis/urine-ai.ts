import type { UrineRow } from './bridge';

/**
 * Расм ёки скандан сунъий интеллект ўқиган сийдик қаторлари → siydik.js қаторлари.
 * AI қийматни ўзгартирмайди (фақат кўчиради), бирликни шу ерда код ўгиради.
 * Бирлиги ёки қиймати тушунарсиз қатор тахмин қилинмайди — шифокорга қўлда киритиш учун айтилади.
 */
type Unit = [RegExp, number];
type Def = { nm: string; unit: string; units?: Unit[]; kind?: 'text' | 'field' | 'nech' | 'grade' };

const MGDL = /^(mg|мг)\/(dl|дл)$/, MMOL = /^(mmol|ммоль)\/(l|л)$/, UMOL = /^(umol|µmol|μmol|mkmol|мкмоль)\/(l|л)$/;
const GL = /^(g|г|гр)\/(l|л)$/, MGL = /^(mg|мг)\/(l|л)$/, MGMMOL = /^(mg|мг)\/(mmol|ммоль)$/, MGG = /^(mg|мг)\/(g|г)$/;

const DEFS: Record<string, Def> = {
  rang: { nm: 'Ранги', unit: '', kind: 'text' },
  tiniq: { nm: 'Тиниқлиги', unit: '', kind: 'text' },
  sg: { nm: 'Солиштирма оғирлиги', unit: '' },
  ph: { nm: 'PH', unit: '' },
  prot: { nm: 'Оқсил', unit: 'г/л', units: [[GL, 1], [MGDL, 0.01], [MGL, 0.001]] },
  glu: { nm: 'Глюкоза', unit: 'ммоль/л', units: [[MMOL, 1], [MGDL, 0.0555]] },
  ket: { nm: 'Кетон', unit: 'ммоль/л', units: [[MMOL, 1], [MGDL, 0.1]] },
  bil: { nm: 'Билирубин', unit: 'мкмоль/л', units: [[UMOL, 1], [MGDL, 17.1]] },
  ubg: { nm: 'Уробилиноген', unit: 'мкмоль/л', units: [[UMOL, 1], [MGDL, 16.9]] },
  nit: { nm: 'Нитритлар', unit: '' },
  leu: { nm: 'Лейкоцит', unit: 'дона' },
  ery: { nm: 'Қон (эритроцитлар)', unit: 'Ery/мкл' },
  malb: { nm: 'Микроальбумин', unit: 'мг/л', units: [[MGL, 1], [MGDL, 10]] },
  ucr: { nm: 'Креатинин', unit: 'ммоль/л', units: [[MMOL, 1], [UMOL, 0.001], [MGDL, 0.0884], [GL, 8.84]] },
  asc: { nm: 'Аскорбин кислота', unit: 'ммоль/л', units: [[MMOL, 1], [MGDL, 0.0568]] },
  acr: { nm: 'Альбумин ва креатинин нисбати (ACR)', unit: 'мг/ммоль', units: [[MGMMOL, 1], [MGG, 0.113]] },
  pcr: { nm: 'Оқсил/креатинин', unit: 'мг/ммоль', units: [[MGMMOL, 1], [MGG, 0.113]] },
  m_leu: { nm: 'Лейкоцитлар', unit: 'к/м да', kind: 'field' },
  m_ery: { nm: 'Эритроцитлар', unit: 'к/м да', kind: 'field' },
  epi_sq: { nm: 'Ясси эпителий', unit: 'к/м да', kind: 'field' },
  epi_ren: { nm: 'Буйрак эпителийси', unit: 'к/м да', kind: 'field' },
  cyl_hy: { nm: 'Гиалин цилиндр', unit: 'к/м да', kind: 'field' },
  cyl_gr: { nm: 'Донадор цилиндр', unit: 'к/м да', kind: 'field' },
  cyl_er: { nm: 'Микроскопия: эритроцитар цилиндр', unit: 'к/м да', kind: 'field' },
  cyl_leu: { nm: 'Микроскопия: лейкоцитар цилиндр', unit: 'к/м да', kind: 'field' },
  cyl_wax: { nm: 'Мумсимон цилиндр', unit: 'к/м да', kind: 'field' },
  bact: { nm: 'Бактерия', unit: '', kind: 'grade' },
  yeast: { nm: 'Замбуруғ', unit: '', kind: 'grade' },
  tuz: { nm: 'Тузлар (кристаллар)', unit: '', kind: 'text' },
  nech_leu: { nm: 'Лейкоцитлар', unit: 'дона', kind: 'nech' },
  nech_ery: { nm: 'Эритроцитлар', unit: 'дона', kind: 'nech' },
  nech_cyl: { nm: 'Цилиндрлар', unit: 'дона', kind: 'nech' },
};

export const URINE_AI_PROMPT = `"siydik": файлда СИЙДИК таҳлили (умумий, микроскопия, Нечипоренко, ACR) бўлса — ҲАММА қаторлари, манфий («-», «отр», «манфий», «neg») қаторлар ҳам; бўлмаса []. Қон таҳлили бу ерга КИРМАЙДИ. Ҳар қатор: {"k":калит,"raw":қиймат бланкадагидек,"unit":бирлик бланкадагидек,"norm":меъёр бланкадагидек}. raw ни ўзгартирма, ўгирма, ҳисоблама; ўқиб бўлмаса қаторни ёзма. Калитлар: rang ранги, tiniq тиниқлиги, sg солиштирма оғирлик, ph pH, prot оқсил, glu глюкоза, ket кетон, bil билирубин, ubg уробилиноген, nit нитрит, leu лейкоцит (тест-полоска), ery қон/эритроцит (тест-полоска), malb микроальбумин, ucr сийдикдаги креатинин, asc аскорбин кислота, acr альбумин/креатинин, pcr оқсил/креатинин; микроскопия (кўриш майдонида): m_leu лейкоцит, m_ery эритроцит, epi_sq ясси эпителий, epi_ren буйрак эпителийси, cyl_hy гиалин цилиндр, cyl_gr донадор, cyl_er эритроцитар, cyl_leu лейкоцитар, cyl_wax мумсимон, bact бактерия, yeast замбуруғ, tuz тузлар; Нечипоренко (1 мл да): nech_leu, nech_ery, nech_cyl.`;

const NEG = /^(-|—|–|−|0|neg\S*|abs\S*|отр\S*|отс\S*|не\s*обнар\S*|нет|манфий|салбий|йўқ|аниқланма\S*|топилма\S*|manfiy|salbiy|yo[‘'`ʻ’]?q|aniqlanma\S*|topilma\S*)\.?$/i;
const POS = /^(pos\S*|полож\S*|мусбат|ижобий|бор|аниқланди|musbat|ijobiy|bor|aniqlandi)\.?$/i;
const TRACE = /^(±|\+\/-|изи|излари|след\S*|trace|tr|izi|izlari)\.?$/i;
const MANY = /^(сплош\S*|кўп|ko[‘'`ʻ’]?p|тўлиқ|массив\S*|единич\S*|кам|kam|айрим)/i;
const NUMBER = /^[<>≤≥˂˃]?\s*\d+(?:[.,]\d+)?(?:\s*[-–—]\s*\d+(?:[.,]\d+)?)?$/;

const text = (v: unknown, max: number) => (typeof v === 'string' || typeof v === 'number' ? String(v).trim().slice(0, max) : '');
const scale = (s: string, k: number) => (k === 1 ? s
  : s.replace(/\d+(?:[.,]\d+)?/g, (n) => String(Number((Number(n.replace(',', '.')) * k).toPrecision(3))).replace('.', ',')));

export function urineRowsFromAi(list: unknown): { rows: UrineRow[]; manual: string[] } {
  const rows: UrineRow[] = [], manual: string[] = [], seen = new Set<string>();
  for (const item of Array.isArray(list) ? list.slice(0, 60) : []) {
    const o = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
    const k = text(o.k, 20), def = Object.hasOwn(DEFS, k) ? DEFS[k] : null;
    let raw = text(o.raw, 60), unit = text(o.unit, 30), norm = text(o.norm, 60);
    if (!def || !raw || seen.has(k)) continue;
    seen.add(k);
    const push = (value: string, factor = 1) => rows.push({ nm: def.nm, raw: value, norm: scale(norm, factor), unit: def.unit, nech: def.kind === 'nech' });
    const skip = () => { manual.push(`${def.nm}${def.kind === 'nech' ? ' (Нечипоренко)' : ''}: ${raw} ${unit}`.trim()); };

    if (def.kind === 'text') { push(raw); continue; }
    if (NEG.test(raw)) { norm = def.units ? '' : norm; push('-'); continue; }
    if (TRACE.test(raw)) { norm = ''; push('изи'); continue; }
    if (POS.test(raw)) { norm = ''; push('мусбат'); continue; }
    const plus = raw.match(/(?:^|[\s(])([1-4]\s*\+|\+\s*[1-4]|\+{1,4})(?=$|[\s)])/);
    if (plus && def.kind !== 'nech') { norm = ''; push(plus[1].replace(/\s/g, '')); continue; }
    if (def.kind === 'field' && MANY.test(raw)) { push(raw); continue; }

    // «0,3 г/л» — бирлик қиймат ичида
    const tail = raw.match(/^([<>≤≥˂˃]?\s*\d[\d.,\s–—-]*?)\s*([a-zа-яµμ*×^/][^\n]*)$/i);
    if (tail) { raw = tail[1].trim(); unit = unit || tail[2].trim(); }
    if (/^\d{1,3}(?:[ \u00a0]\d{3})+$/.test(raw)) raw = raw.replace(/\s/g, '');
    if (!NUMBER.test(raw)) { skip(); continue; }
    const u = unit.toLowerCase().replace(/\s+/g, '').replace(/\.$/, '');
    if (/(?:10|х|x|\*|×)\s*[\^*]?\s*\d|тыс|минг|млн|10[³⁶]/.test(u)) { skip(); continue; }
    if (def.kind === 'grade' && Number(raw.replace(',', '.')) > 3) { skip(); continue; }
    if (def.kind === 'nech' && /\/(l|л)$/.test(u)) { skip(); continue; }
    if (!def.units) { push(raw.replace(/[≤˂]/g, '<').replace(/[≥˃]/g, '>')); continue; }
    const conv = def.units.find(([re]) => re.test(u));
    if (!conv) { skip(); continue; }
    push(scale(raw.replace(/[≤˂]/g, '<').replace(/[≥˃]/g, '>'), conv[1]), conv[1]);
  }
  return { rows, manual };
}
