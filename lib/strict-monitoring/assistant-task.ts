/**
 * «Қатъий назоратга олиш»: сабаб тугмалари (ташхис бўйича гуруҳланган) ва «Ассистентга топшириқ» матни.
 * DOM ва базасиз соф функциялар — ойна ҳам, тест ҳам шундан фойдаланади.
 */
import { addDays, BRANCH_CAPS, dateUz } from './types';

export type ReasonHint = {
  id: string;
  /** Тугма ёзуви ва сабаб матнига қўшиладиган матн. */
  label: string;
  ask: string;
  act: string;
  /** Қўнғироқ: неча кундан кейин; null — қайта кўрик санасида («белгиланган муддатда»). */
  days: number | null;
};
export type ReasonGroup = { id: string; title: string; match: RegExp | null; hints: ReasonHint[] };

export const REASON_GROUPS: ReasonGroup[] = [
  {
    id: 'umumiy', title: 'Умумий', match: null, hints: [
      { id: 'yangi_dori', label: 'Янги дори буюрилди — натижасини сўраш', days: 14,
        ask: 'дорини ичяптими, қайси дозада? ножўя таъсир (кўнгил айниш, тошма, бош айланиш) борми? аҳволи яхшиландими?',
        act: 'дорини ичмаётган ёки ножўя таъсир бўлса — шифокорга' },
      { id: 'tahlil', label: 'Таҳлил натижасини олиб келиши керак', days: 3,
        ask: 'таҳлилни топширдими?', act: 'натижани Telegram/WhatsApp орқали юборсин → шифокорга' },
      { id: 'kelmadi', label: 'Қайта кўрикка келмади', days: 0,
        ask: 'нега келмади?', act: 'янги сана ёзилади' },
      { id: 'ichmayapti', label: 'Дорини ичмаяпти / ташлаб қўйган', days: 7,
        ask: 'дорини ичмаслик сабаби (нарх, ножўя таъсир, унутиш)?', act: 'сабабини шифокорга' },
      { id: 'xavfli', label: 'Таҳлиллар хавфли даражада', days: 0,
        ask: 'бемор ҳозир қандай?', act: 'қайта кўрик/таҳлил — бугун-эртага' },
    ],
  },
  {
    id: 'diabet', title: 'Диабет', match: /E1[01](?!\d)|(қандли|сахарн\S*)\s+диабет/i, hints: [
      { id: 'qand_yuqori', label: 'Қанд юқори (декомпенсация)', days: 7,
        ask: 'оч қоринга ва овқатдан кейинги қанд (охирги 3 кун)? дорини ичяптими?',
        act: 'қанд >13 ёки чанқаш/ҳолсизлик бўлса — шифокорга шу куни' },
      { id: 'gipo', label: 'Гипогликемия хавфи', days: 3,
        ask: 'қанд 3,9 дан тушдими, неча марта? титраш/тер бўлдими?', act: 'бўлса — шифокорга шу куни' },
      { id: 'insulin', label: 'Инсулин бошланди — дозани созлаш', days: 3,
        ask: 'ҳар куни оч қоринга қанд нечадан? инсулин дозаси қанча? гипо бўлдими?',
        act: 'рақамларни шифокорга; кейин ҳар ҳафта қўнғироқ' },
      { id: 'oyoq', label: 'Оёқда яра / диабетик товон', days: 3,
        ask: 'яра кичрайяптими? йиринг, қизариш, ҳарорат борми?', act: 'ёмонлашса — шу куни кўрикка' },
    ],
  },
  {
    id: 'semizlik', title: 'Семизлик', match: /E66|семизлик|ожирени/i, hints: [
      { id: 'ozempik', label: 'Оземпик / Мунжаро бошланди — доза ва ножўя таъсир', days: 14,
        ask: 'қайси доза, ҳафтанинг қайси куни? кўнгил айниш/қусиш/қорин оғриғи борми? вазни неча кг?',
        act: 'кучли қорин оғриғи ёки тўхтамайдиган қусиш — шифокорга шу куни (дозани оширишдан олдин)' },
      { id: 'vazn', label: 'Вазн натижасини сўраш', days: 30,
        ask: 'ҳозирги вазни, бел айланаси? парҳез ва ҳаракат қандай?', act: 'рақамларни шифокорга' },
    ],
  },
  {
    id: 'gipotireoz', title: 'Гипотиреоз', match: /E03|E89|гипотиреоз/i, hints: [
      { id: 'eutiroks', label: 'Эутирокс дозаси ўзгарди — 6–8 ҳафтада ТТГ', days: 42,
        ask: 'дорини нонуштадан 30 дақиқа олдин ичяптими? ТТГ топширдими?', act: 'натижа шифокорга' },
    ],
  },
  {
    id: 'ait', title: 'АИТ', match: /E06\.3|аутоиммун\S*\s+тиреоидит/i, hints: [
      { id: 'ttg', label: 'ТТГ назорати муддати', days: 180,
        ask: 'ҳолсизлик, юрак уриши, вазн ўзгариши борми?', act: 'ТТГ топширишни эслатиш' },
      { id: 'homila', label: 'Ҳомиладорлик режаси бор', days: 30,
        ask: 'ҳомиладорми / режалаяптими?', act: 'ҳа бўлса — шу ҳафта шифокорга (ТТГ дарҳол)' },
    ],
  },
  {
    id: 'buqoq', title: 'Тугунли буқоқ', match: /E04|тугунли\s+буқоқ|узлов\S*\s+зоб/i, hints: [
      { id: 'uzi_tab', label: 'УЗИ / ТАБ муддати келди', days: null,
        ask: 'УЗИ/ТАБга қачон кела олади?', act: 'УЗИ/ТАБга ёзиш, санани белгилаш' },
      { id: 'tab_natija', label: 'ТАБ натижасини олиш', days: 10,
        ask: 'ТАБ натижаси келдими (Бетесда)?', act: 'натижани шифокорга' },
    ],
  },
  {
    id: 'tushkunlik', title: 'Тушкунлик', match: /F3[23]|F41|тушкунлик|депресси/i, hints: [
      { id: 'antidepressant', label: 'Антидепрессант бошланди — самара ва ножўя таъсир', days: 14,
        ask: 'дорини ичяптими? уйқу, кайфият яхшиландими? кўнгил айниш, безовталик борми?',
        act: 'ичмаётган бўлса — шифокорга' },
      { id: 'kayfiyat', label: 'Кайфият оғир — тез-тез қўнғироқ', days: 7,
        ask: 'кайфияти, уйқуси қандай?',
        act: 'ўзига зарар етказиш ҳақида фикр айтса — ДАРҲОЛ шифокорга (кутмасдан)' },
    ],
  },
];

/** Умумий гуруҳ ҳар доим; ташхисга мослари биринчи (танланган асосий ташхис — энг олдин); қолгани «Яна…» остида. */
export function groupsFor(mainDx: string, allDx: string[]): { common: ReasonGroup; matched: ReasonGroup[]; other: ReasonGroup[] } {
  const [common, ...rest] = REASON_GROUPS;
  const order = [mainDx, ...allDx].filter(Boolean);
  const matched: ReasonGroup[] = [];
  for (const dx of order) for (const g of rest) if (g.match!.test(dx) && !matched.includes(g)) matched.push(g);
  return { common, matched, other: rest.filter((g) => !matched.includes(g)) };
}

/** Таклиф қилинадиган қўнғироқ санаси — танланган тугмаларнинг энг яқини. */
export function suggestedCallDate(hints: ReasonHint[], today: string, followUp: string): string {
  const dates = hints.map((h) => (h.days == null ? followUp : addDays(today, h.days))).filter(Boolean);
  return dates.sort()[0] ?? '';
}

const L = {
  branch: 'Филиал:', doctor: 'Масъул шифокор:', call: 'Қачон қўнғироқ:', ask: 'Нимани сўрайди:', act: 'Нима қилади:',
} as const;

export type TaskHeader = { patientName: string; phone: string; branchId: string; doctorName: string; callDate: string };

const headerLines = (h: TaskHeader): [string, string][] => [
  [L.branch, BRANCH_CAPS[h.branchId] ?? '—'],
  [L.doctor, h.doctorName || '—'],
  [L.call, h.callDate ? dateUz(h.callDate) : '—'],
];

export function newTask(h: TaskHeader): string {
  return [
    `Бемор: ${h.patientName}, тел. ${h.phone || '—'}`,
    ...headerLines(h).map(([k, v]) => `${k} ${v}`),
    L.ask,
    L.act,
  ].join('\n');
}

/** Филиал / шифокор / сана ўзгарганда фақат шу қаторлар янгиланади — шифокор ёзган қолган матнга тегилмайди. */
export function syncTaskHeader(task: string, h: TaskHeader): string {
  if (!task.trim()) return task;
  const lines = task.split('\n');
  for (const [k, v] of headerLines(h)) {
    const i = lines.findIndex((l) => l.trimStart().startsWith(k));
    if (i >= 0) lines[i] = `${k} ${v}`;
  }
  return lines.join('\n');
}

/** Тугма босилганда савол ва амални ўз бўлимига қўшади (бор матн ўчирилмайди, такрор қўшилмайди). */
export function addHintToTask(task: string, hint: ReasonHint, h: TaskHeader): string {
  const lines = (task.trim() ? task.trimEnd() : newTask(h)).split('\n');
  const find = (k: string) => lines.findIndex((l) => l.trimStart().startsWith(k));
  const ask = `• ${hint.ask}`, act = `• ${hint.act}`;
  if (!lines.includes(ask)) {
    const at = find(L.act);
    if (find(L.ask) < 0) lines.splice(at < 0 ? lines.length : at, 0, L.ask, ask);
    else lines.splice(at > find(L.ask) ? at : lines.length, 0, ask);
  }
  if (!lines.includes(act)) {
    if (find(L.act) < 0) lines.push(L.act);
    lines.push(act);
  }
  return lines.join('\n');
}
