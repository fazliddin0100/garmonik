import { fv, type LegacySnapshot } from './bridge';

/**
 * Qabullar orasida ko‘rsatkichlarni solishtirish (AI dan mustaqil, kodda).
 * Har bir ko‘rsatkich: меъёр (jinsga qarab), birlik; xulosa — яхшиланган / ўзгармаган / ёмонлашган /
 * меъёрга келган / қўшимча текширув талаб қилади.
 */

export type Trend = 'improved' | 'unchanged' | 'worse' | 'normalized' | 'new';
export const TREND_LABEL: Record<Trend, string> = {
  improved: 'Яхшиланган',
  unchanged: 'Ўзгармаган',
  worse: 'Ёмонлашган',
  normalized: 'Меъёрга келган',
  new: 'Янги кўрсаткич',
};

type Range = { lo?: number; hi?: number };
export type MetricDef = {
  key: string;
  label: string;
  unit: string;
  range?: (sex: string, s: LegacySnapshot) => Range | null;
};

const sexR = (m: Range, f: Range) => (sex: string) => (sex === 'аёл' ? f : m);
const fixed = (r: Range) => () => r;

export const METRICS: MetricDef[] = [
  { key: 'weight', label: 'Вазн', unit: 'кг', range: (_s, snap) => {
    const h = Number(fv(snap, 'height').replace(',', '.')) / 100;
    return h > 1 ? { lo: Math.round(18.5 * h * h * 10) / 10, hi: Math.round(24.9 * h * h * 10) / 10 } : null;
  } },
  { key: 'waist', label: 'Бел айланаси', unit: 'см', range: sexR({ hi: 94 }, { hi: 80 }) },
  { key: 'abd', label: 'Қорин айланаси', unit: 'см' },
  { key: 'bp_sys', label: 'Систолик АБ', unit: 'мм с.у.', range: fixed({ lo: 90, hi: 130 }) },
  { key: 'bp_dia', label: 'Диастолик АБ', unit: 'мм с.у.', range: fixed({ lo: 60, hi: 85 }) },
  { key: 'pulse', label: 'Пульс', unit: '/дақ', range: fixed({ lo: 60, hi: 90 }) },
  { key: 'hba1c', label: 'HbA1c', unit: '%', range: fixed({ lo: 4, hi: 5.6 }) },
  { key: 'glu', label: 'Глюкоза', unit: 'ммоль/л', range: fixed({ lo: 3.9, hi: 5.5 }) },
  { key: 'cpep', label: 'С-пептид', unit: 'нг/мл', range: fixed({ lo: 0.8, hi: 4.2 }) },
  { key: 'ins', label: 'Инсулин', unit: 'мкМЕ/мл', range: fixed({ lo: 2.6, hi: 24.9 }) },
  { key: 'tsh', label: 'ТТГ', unit: 'мМЕ/л', range: fixed({ lo: 0.4, hi: 4 }) },
  { key: 'ft4', label: 'Эркин Т4', unit: 'пмоль/л', range: fixed({ lo: 12, hi: 22 }) },
  { key: 'tpo', label: 'Анти-ТПО', unit: 'МЕ/мл', range: fixed({ hi: 34 }) },
  { key: 'hb', label: 'Гемоглобин', unit: 'г/л', range: sexR({ lo: 130, hi: 170 }, { lo: 120, hi: 150 }) },
  { key: 'ferr', label: 'Ферритин', unit: 'нг/мл', range: sexR({ lo: 30, hi: 400 }, { lo: 15, hi: 150 }) },
  { key: 'mcv', label: 'MCV', unit: 'фл', range: fixed({ lo: 80, hi: 100 }) },
  { key: 'b12', label: 'B12', unit: 'пг/мл', range: fixed({ lo: 200, hi: 900 }) },
  { key: 'vitd', label: 'D витамин', unit: 'нг/мл', range: fixed({ lo: 30, hi: 100 }) },
  { key: 'cr', label: 'Креатинин', unit: 'мкмоль/л', range: sexR({ lo: 62, hi: 106 }, { lo: 44, hi: 80 }) },
  { key: 'acr', label: 'Альбумин/креатинин', unit: 'мг/ммоль', range: fixed({ hi: 3 }) },
  { key: 'k', label: 'Калий', unit: 'ммоль/л', range: fixed({ lo: 3.5, hi: 5.1 }) },
  { key: 'na', label: 'Натрий', unit: 'ммоль/л', range: fixed({ lo: 136, hi: 145 }) },
  { key: 'ca', label: 'Кальций', unit: 'ммоль/л', range: fixed({ lo: 2.15, hi: 2.55 }) },
  { key: 'p', label: 'Фосфор', unit: 'ммоль/л', range: fixed({ lo: 0.81, hi: 1.45 }) },
  { key: 'ldl', label: 'ЛПНП', unit: 'ммоль/л', range: fixed({ hi: 3 }) },
  { key: 'alt', label: 'АЛТ', unit: 'Б/л', range: sexR({ hi: 41 }, { hi: 33 }) },
  { key: 'ast', label: 'АСТ', unit: 'Б/л', range: sexR({ hi: 40 }, { hi: 32 }) },
  { key: 'plt', label: 'Тромбоцитлар', unit: '×10⁹/л', range: fixed({ lo: 150, hi: 400 }) },
  { key: 'testo', label: 'Тестостерон', unit: 'нмоль/л', range: sexR({ lo: 8.6, hi: 29 }, { lo: 0.3, hi: 2.4 }) },
  { key: 'prl', label: 'Пролактин', unit: 'мМЕ/л', range: sexR({ lo: 86, hi: 324 }, { lo: 102, hi: 496 }) },
  { key: 'hct', label: 'Гематокрит', unit: '%', range: sexR({ lo: 40, hi: 50 }, { lo: 36, hi: 46 }) },
  { key: 'pbf', label: 'Ёғ массаси (InBody)', unit: '%', range: sexR({ lo: 10, hi: 20 }, { lo: 18, hi: 28 }) },
  { key: 'smm', label: 'Скелет мушаги', unit: 'кг' },
  { key: 'vfl', label: 'Висцерал ёғ', unit: 'даража', range: fixed({ lo: 1, hi: 9 }) },
  { key: 'ket', label: 'Кетон', unit: 'ммоль/л', range: fixed({ hi: 0.6 }) },
];

/** Snapshot dan ko‘rsatkich qiymati (C-peptid nг/мл ga keltiriladi, АБ ikkiga bo‘linadi). */
export function metricValue(s: LegacySnapshot | null | undefined, key: string): number | null {
  if (!s) return null;
  if (key === 'bp_sys' || key === 'bp_dia') {
    const m = fv(s, 'bp').match(/(\d{2,3})\s*[/\\-]\s*(\d{2,3})/);
    if (!m) return null;
    return Number(key === 'bp_sys' ? m[1] : m[2]);
  }
  const raw = fv(s, key).replace(',', '.');
  if (!raw) return null;
  const n = Number(raw);
  if (!Number.isFinite(n)) return null;
  if (key === 'cpep' && fv(s, 'cpepu') === 'nmol') return Math.round((n / 0.331) * 100) / 100;
  return n;
}

const dist = (x: number, r: Range | null) => {
  if (!r) return 0;
  if (r.lo != null && x < r.lo) return r.lo - x;
  if (r.hi != null && x > r.hi) return x - r.hi;
  return 0;
};
const rangeText = (r: Range | null) =>
  !r ? '' : r.lo != null && r.hi != null ? `${r.lo}–${r.hi}` : r.hi != null ? `<${r.hi}` : r.lo != null ? `>${r.lo}` : '';

export type MetricPoint = { seq: number; date: string; value: number | null };
export type DynamicsRow = {
  key: string; label: string; unit: string; norm: string; range: Range | null;
  points: MetricPoint[];
  prev: number | null; cur: number | null;
  trend: Trend | null;
  /** «Қўшимча текширув талаб қилади» belgisi (ёмонлашган ёки меъёрдан анча узоқ). */
  needsCheck: boolean;
  inRange: boolean | null;
};

export type EpisodeForDynamics = { seq: number; date: string; snapshot: LegacySnapshot | null };

/** Barcha qabullar bo‘yicha jadval: faqat kamida bitta qiymati bor ko‘rsatkichlar. */
export function buildDynamics(episodes: EpisodeForDynamics[], sex: string): DynamicsRow[] {
  const eps = [...episodes].sort((a, b) => a.seq - b.seq);
  const last = eps[eps.length - 1]?.snapshot ?? null;
  const rows: DynamicsRow[] = [];
  for (const m of METRICS) {
    const points = eps.map((e) => ({ seq: e.seq, date: e.date, value: metricValue(e.snapshot, m.key) }));
    const filled = points.filter((p) => p.value != null);
    if (!filled.length) continue;
    const range = m.range && last ? m.range(sex, last) : null;
    const cur = filled[filled.length - 1].value;
    const prev = filled.length > 1 ? filled[filled.length - 2].value : null;
    let trend: Trend | null = null;
    let needsCheck = false;
    const curIn = cur != null && range ? dist(cur, range) === 0 : null;
    if (cur != null && prev == null) trend = 'new';
    else if (cur != null && prev != null) {
      const dPrev = dist(prev, range), dCur = dist(cur, range);
      const rel = Math.abs(cur - prev) / Math.max(Math.abs(prev), 1e-6);
      if (range && dPrev > 0 && dCur === 0) trend = 'normalized';
      else if (rel < 0.05) trend = 'unchanged';
      else if (!range) trend = 'unchanged';
      else if (dPrev === 0 && dCur === 0) trend = 'unchanged';
      else if (dCur < dPrev) trend = 'improved';
      else trend = 'worse';
      if (trend === 'worse' && dCur > 0) needsCheck = true;
    }
    if (cur != null && range) {
      const span = (range.hi ?? range.lo ?? 1) || 1;
      if (dist(cur, range) / span > 0.5) needsCheck = true;
    }
    rows.push({ key: m.key, label: m.label, unit: m.unit, norm: rangeText(range), range, points, prev, cur, trend, needsCheck, inRange: curIn });
  }
  return rows;
}

export const fmtNum = (n: number | null) => (n == null ? '—' : String(Math.round(n * 100) / 100).replace('.', ','));
