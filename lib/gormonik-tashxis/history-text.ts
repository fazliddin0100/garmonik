import { fv, memoText, type LegacySnapshot, type PlanResult, type VisitDrugs, type VisitSnapshot } from './bridge';
import { KIND_LABEL, STATUS_LABEL, type TashxisEpisode } from './episode-types';
import { buildDynamics, fmtNum, TREND_LABEL } from './lab-dynamics';

export const LAB_KEYS: [string, string][] = [
  ['hba1c', 'HbA1c'], ['glu', 'Глюкоза'], ['cpep', 'С-пептид'], ['ins', 'Инсулин'], ['tsh', 'ТТГ'], ['hb', 'Гемоглобин'],
  ['cr', 'Креатинин'], ['gad', 'Анти-GAD'], ['ket', 'Кетон'], ['ft4', 'Эркин Т4'], ['tpo', 'Анти-ТПО'], ['ferr', 'Ферритин'],
  ['mcv', 'MCV'], ['b12', 'B12'], ['k', 'Калий'], ['na', 'Натрий'], ['ca', 'Кальций'], ['p', 'Фосфор'], ['acr', 'А/К'],
  ['ldl', 'ЛПНП'], ['alt', 'АЛТ'], ['ast', 'АСТ'], ['plt', 'Тромбоцит'], ['testo', 'Тестостерон'], ['prl', 'Пролактин'],
  ['hct', 'Гематокрит'], ['vitd', 'D витамин'], ['pbf', 'Ёғ %'], ['smm', 'Мушак'], ['vfl', 'Висцерал ёғ'],
];

export const dateRu = (isoDate: string | null | undefined) =>
  isoDate ? new Date(isoDate).toLocaleDateString('ru-RU') : '—';

const dx = (x?: { t?: string; icd?: string } | null) => (x?.t ? `${x.t}${x.icd ? ` (${x.icd})` : ''}` : '');

export const SIGN_LABELS: [string, string][] = [
  ['sg_eye', 'кўз остида шиш'], ['sg_face', 'юзда шиш'], ['sg_hands', 'қўлларда шиш'], ['sg_legs', 'оёқларда шиш'],
  ['sg_skin', 'теридаги ўзгаришлар'], ['sg_thyroid', 'қалқонсимон бездаги ўзгаришлар'],
];

export function episodePlan(e: TashxisEpisode): PlanResult | null {
  return e.payload?.approvedPlan ?? e.payload?.snapshot?.R ?? null;
}

/** «Тезкор» динамикаси учун олдинги қабуллар (эскидан янгига): {at, f — форма, r — режа}. */
export function buildHist(episodes: TashxisEpisode[]): VisitSnapshot[] {
  return [...episodes]
    .sort((a, b) => a.seq - b.seq)
    .map((e) => ({ at: e.approvedAt ?? e.createdAt, f: e.payload?.snapshot?.form ?? null, r: episodePlan(e) }))
    .filter((v): v is VisitSnapshot => !!v.at && !!v.f);
}

/** Davolash boshlangan va (reja muddati bo‘yicha) tugaydigan sana. */
export function treatmentDates(e: TashxisEpisode): { start: string; end: string } {
  const startIso = e.approvedAt ?? (episodePlan(e)?.asosiy?.t ? e.updatedAt : null);
  if (!startIso) return { start: '—', end: '—' };
  const months = Number((fv(e.payload?.snapshot, 'period').match(/\d+/) ?? [])[0] ?? 0);
  const end = new Date(startIso);
  if (months) end.setMonth(end.getMonth() + months);
  return { start: dateRu(startIso), end: months ? end.toLocaleDateString('ru-RU') : '—' };
}

export type EpisodeSummary = {
  complaints: string; objective: string; labs: string; dx: string; drugs: string[];
  diet: string; activity: string; sleep: string; control: string; revisit: string; changes: string;
};

export function summarizeEpisode(e: TashxisEpisode): EpisodeSummary {
  const s: LegacySnapshot | null = e.payload?.snapshot ?? null;
  const r = episodePlan(e) ?? {};
  const signs = SIGN_LABELS.filter(([k]) => s?.form?.[k] === true).map((x) => x[1]);
  const obj = [
    fv(s, 'bp') && `АБ ${fv(s, 'bp')}`, fv(s, 'pulse') && `пульс ${fv(s, 'pulse')}`, fv(s, 'temp') && `t° ${fv(s, 'temp')}`,
    fv(s, 'weight') && `вазн ${fv(s, 'weight')} кг`, fv(s, 'height') && `бўй ${fv(s, 'height')} см`,
    fv(s, 'waist') && `бел ${fv(s, 'waist')} см`, fv(s, 'abd') && `қорин ${fv(s, 'abd')} см`,
    fv(s, 'general') && `умумий ҳолати: ${fv(s, 'general')}`, signs.length && signs.join(', '), fv(s, 'objective'),
  ].filter(Boolean).join('; ');
  const labs = LAB_KEYS.filter(([k]) => fv(s, k)).map(([k, l]) => `${l} ${fv(s, k)}${k === 'cpep' ? (fv(s, 'cpepu') === 'nmol' ? ' нмоль/л' : ' нг/мл') : ''}`);
  if (fv(s, 'other')) labs.push(fv(s, 'other'));
  const el = r.eslatma ?? {};
  const changes = [
    fv(s, 'rv_better') && `яхшиланган: ${fv(s, 'rv_better')}`, fv(s, 'rv_same') && `ўзгармаган: ${fv(s, 'rv_same')}`,
    fv(s, 'rv_worse') && `кучайган: ${fv(s, 'rv_worse')}`, fv(s, 'rv_new') && `янги шикоятлар: ${fv(s, 'rv_new')}`,
    fv(s, 'rv_side') && `ножўя таъсир: ${fv(s, 'rv_side')}`,
    (fv(s, 'rv_adh') || fv(s, 'rv_adh_note')) && `давога риоя: ${[fv(s, 'rv_adh'), fv(s, 'rv_adh_note')].filter(Boolean).join(' — ')}`,
  ].filter(Boolean).join('; ');
  return {
    complaints: fv(s, 'complaint'),
    objective: obj,
    labs: labs.join('; '),
    dx: [dx(r.asosiy), r.bosqich, ...(r.asorat ?? []).map(dx), ...(r.yondosh ?? []).map(dx)].filter(Boolean).join('; '),
    drugs: (r.dori ?? []).map((d) => [d.inn, d.doza, d.savdo && `(${d.savdo})`, d.qanday && `— ${d.qanday}`, d.muddat && `, ${d.muddat}`].filter(Boolean).join(' ')),
    diet: [el.mumkin_emas && `мумкин эмас: ${el.mumkin_emas}`, el.haftada && `ҳафтада 1–2: ${el.haftada}`, el.harkun && `ҳар куни: ${el.harkun}`].filter(Boolean).join('; '),
    activity: (el.harakat ?? []).map(memoText).filter(Boolean).join('; '),
    sleep: (el.uyqu ?? []).filter(Boolean).join('; '),
    control: r.nazorat ?? '',
    revisit: r.korik ?? '',
    changes,
  };
}

/** AI uchun «ОЛДИНГИ ТАШРИФЛАР» matni (eskidan yangiga). */
export function buildHistoryText(episodes: TashxisEpisode[], sex: string): string {
  const eps = [...episodes].sort((a, b) => a.seq - b.seq);
  const blocks = eps.map((e) => {
    const s = summarizeEpisode(e);
    const t = treatmentDates(e);
    return [
      `${e.seq}-қабул (${KIND_LABEL[e.kind]}, ${dateRu(e.createdAt)}, шифокор: ${e.doctorName || '—'}, ҳолати: ${STATUS_LABEL[e.status]}):`,
      s.complaints && `Шикоятлар: ${s.complaints}`,
      s.changes && `Қайта кўрикдаги ўзгаришлар: ${s.changes}`,
      s.objective && `Объектив: ${s.objective}`,
      s.labs && `Таҳлиллар: ${s.labs}`,
      s.dx && `Ташхис: ${s.dx}`,
      s.drugs.length ? `Тайинланган даво: ${s.drugs.join('; ')}` : '',
      s.diet && `Овқатланиш: ${s.diet}`,
      s.activity && `Ҳаракат: ${s.activity}`,
      s.control && `Назорат: ${s.control}`,
      `Даво бошланган: ${t.start}; режа тугаши: ${t.end}`,
    ].filter(Boolean).join('\n');
  });
  const dyn = buildDynamics(eps.map((e) => ({ seq: e.seq, date: dateRu(e.createdAt), snapshot: e.payload?.snapshot ?? null })), sex)
    .filter((r) => r.points.filter((p) => p.value != null).length > 1)
    .map((r) => `${r.label}: ${r.points.map((p) => fmtNum(p.value)).join(' → ')} ${r.unit} (${r.trend ? TREND_LABEL[r.trend] : '—'}${r.norm ? `, меъёр ${r.norm}` : ''})`);
  let text = blocks.join('\n\n');
  if (dyn.length) text += `\n\nКЎРСАТКИЧЛАР ДИНАМИКАСИ:\n${dyn.join('\n')}`;
  // Juda uzun bo‘lsa — oxirgi qabullar to‘liq, eskilari qisqa qoladi.
  if (text.length > 24000) text = text.slice(0, 6000) + '\n…\n' + text.slice(-17000);
  return text;
}

/**
 * Dori kursi muddati nazorati uchun: har bir oldingi qabul sanasi va tayinlangan dorilar (eskidan yangiga).
 * Sana — tasdiqlangan bo‘lsa tasdiq vaqti, aks holda qabul ochilgan vaqt. Rejasi yo‘q qabul olinmaydi.
 */
export function buildVisits(episodes: TashxisEpisode[]): VisitDrugs[] {
  return [...episodes]
    .sort((a, b) => a.seq - b.seq)
    .map((e) => ({ at: e.approvedAt ?? e.createdAt, dori: (episodePlan(e)?.dori ?? []).filter((d) => d?.inn).map((d) => ({ inn: d.inn })) }))
    .filter((v) => v.at && v.dori.length);
}
