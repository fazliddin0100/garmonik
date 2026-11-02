import type { GormonikWordBlock } from '@/lib/gormonik-plus/word-export';
import { parseOtherLabResults } from '@/lib/gormonik-plus/other-lab-results';

/** Rasulov Nodir (31.10.2026) namunasi asosidagi bemor reja hujjati. */

export type WordPlanPatient = {
  name: string;
  year?: string;
  date?: string;
};

export type WordPlanPrescription = {
  name: string;
  type?: string;
  dose?: string;
  route?: string;
  schedule?: string;
  duration?: string;
  quantity?: string;
  unit?: string;
  instructions?: string;
};

export type WordPlanInput = {
  patient: WordPlanPatient;
  clinical?: Record<string, string>;
  diagnosis?: {
    diagnosis?: string;
    goal?: string;
    period?: string;
    plan?: string;
    report?: string;
    category?: string;
  };
  prescriptions?: WordPlanPrescription[];
  alerts?: string[];
  doctorName?: string;
  doctorPhone?: string;
  includePatientMemo?: boolean;
  extraSections?: GormonikWordBlock[];
};

function trim(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function num(clinical: Record<string, string> | undefined, key: string): number {
  const raw = trim(clinical?.[key]).replace(',', '.');
  if (!raw) return Number.NaN;
  const value = Number.parseFloat(raw);
  return Number.isFinite(value) ? value : Number.NaN;
}

function bmiOf(clinical: Record<string, string> | undefined): number {
  const weight = num(clinical, 'weight');
  const height = num(clinical, 'height');
  if (!(weight > 0) || !(height > 0)) return 0;
  return weight / ((height / 100) ** 2);
}

function ageLabel(patient: WordPlanPatient, clinical?: Record<string, string>): string {
  const age = trim(clinical?.age);
  const year = trim(patient.year);
  if (year && age) return `${year} (${age} ёш)`;
  if (year) return year;
  if (age) return `${age} ёш`;
  return '—';
}

function weightHeightLabel(clinical?: Record<string, string>): string {
  const weight = trim(clinical?.weight);
  const height = trim(clinical?.height);
  const bmi = bmiOf(clinical);
  const parts = [
    weight ? `${weight} кг` : '',
    height ? `${height} см` : '',
  ].filter(Boolean);
  if (!parts.length) return '—';
  return bmi > 0 ? `${parts.join(' / ')} (ТМИ ${bmi.toFixed(1)})` : parts.join(' / ');
}

function buildGoalsTable(clinical?: Record<string, string>, goalText = ''): string[][] {
  const rows: string[][] = [];
  const hba1c = trim(clinical?.hba1c);
  const glucose = trim(clinical?.glucose);
  const weight = trim(clinical?.weight);
  const bp = trim(clinical?.bp);
  const bmi = bmiOf(clinical);

  if (hba1c) {
    rows.push(['HbA1c', `${hba1c}%`.replace('%%', '%'), goalText.includes('HbA1c') ? goalText : '3–6 ойда мақсадли даражага яқинлаштириш', 'Асоратлар хавфи камаяди']);
  }
  if (glucose) {
    rows.push(['Қондаги глюкоза (оч қоринга)', `${glucose} ммоль/л`, '4,4–7,2 ммоль/л', 'Чанқаш ва ҳолсизлик камаяди']);
  }
  if (weight) {
    rows.push(['Вазн', bmi > 0 ? `${weight} кг (ТМИ ${bmi.toFixed(1)})` : `${weight} кг`, '3–6 ойда секин камайтириш', 'Инсулинга сезувчанлик ошади']);
  }
  if (bp) {
    rows.push(['Қон босими', bp, '<130/80 ни ушлаш', 'Буйрак ва томир ҳимояси']);
  }
  if (!rows.length && goalText) {
    rows.push(['Даволаш мақсади', '—', goalText, '—']);
  }
  return rows;
}

function formatPrescriptionLines(item: WordPlanPrescription, index: number): string[] {
  const title = [
    `${index}. ${trim(item.name)}${trim(item.dose) ? ` ${trim(item.dose)}` : ''}${trim(item.type) ? ` (${trim(item.type)})` : ''}`,
    trim(item.instructions) ? ` — ${trim(item.instructions)}` : '',
  ].join('');
  const schedule = [
    [trim(item.route), trim(item.schedule)].filter(Boolean).join(', '),
    trim(item.duration),
    [trim(item.quantity), trim(item.unit)].filter(Boolean).join(' '),
  ].filter(Boolean).join(' — ');
  return schedule ? [title, schedule] : [title];
}

const DEFAULT_EMERGENCY = [
  '• Қанд 3,9 ммоль/л дан паст: титраш, терлаш, қаттиқ очлик, хушдан кетиш',
  '• Кўнгил айниши, қайт қилиш, қорин оғриғи, нафас олишда ацетон ҳиди',
  '• Қанд 16 ммоль/л дан юқори ва кучли чанқоқ, ҳолсизлик, бош айланиши',
  '• Оёқда яра, қизариш, шиш, қора доғ',
  '• Кўкракда оғриқ, нафас қисиши, кучли бош оғриғи, нутқ бузилиши',
];

function patientMemoBlocks(patientName: string): GormonikWordBlock[] {
  return [
    { type: 'heading', text: 'БЕМОРГА ЭСЛАТМА' },
    { type: 'paragraph', text: `${patientName} — бу варақни уйда кўринадиган жойда сақланг`, bold: true },
    { type: 'paragraph', text: '1. ҚАНД НАЗОРАТИ', bold: true },
    { type: 'paragraph', text: '• Қандни кунига 4 марта ўлчаш: оч қоринга ва овқатдан 2 соат кейин' },
    { type: 'paragraph', text: '• Инсулин юбориш жойини ҳар куни алмаштириш' },
    { type: 'paragraph', text: '• Ёнингизда қанд ёки шарбат олиб юринг' },
    { type: 'paragraph', text: '2. ОВҚАТЛАНИШ — ЛИКОПЧА УСУЛИ', bold: true },
    { type: 'plate', text: 'Ҳар овқатда ликопчани шундай тўлдиринг: ярми — сабзавот ва кўкат, чораги — оқсил, чораги — углевод.\nОвқат кунига 3 маҳал, оралиқда енгил газак; танаввулни ўтказиб юбормаслик' },
    {
      type: 'table',
      headers: ['Мумкин эмас', 'Ҳафтада 1–2 марта', 'Ҳар куни мумкин'],
      rows: [[
        'Шакар, шарбат, ширинлик, ун маҳсулотлари, газли ичимликлар, шўр овқат, ёғли овқат',
        'Балиқ 2 марта, сабзавот ва кўкат кўп, оқсил етарли',
        'Кунига 1,5–2 литр сув (юрак касаллиги йўқ), оёқларни кўздан кечириш',
      ]],
    },
    { type: 'paragraph', text: '3. ҲАРАКАТ', bold: true },
    { type: 'paragraph', text: '• Камида 5000 қадам (оёқ оғриғига қараб секин ошириш)' },
    { type: 'paragraph', text: '• Битта куч машқини танлаб, ҳафтада 3 марта шуғулланиш' },
    { type: 'paragraph', text: '4. УЙҚУ ВА СИЗ УЧУН МАХСУС', bold: true },
    { type: 'paragraph', text: '• 23:00 гача ухлаш' },
    { type: 'paragraph', text: '• Ухлашдан олдин экран ва кофеиндан қочиш' },
    { type: 'paragraph', text: '• Оёққа қулай пойабзал кийиш, яланг оёқ юрмаслик' },
    { type: 'paragraph', text: '5. БАЗАЛ ИНСУЛИН ДОЗАСИНИ ЎЗИНГИЗ ТЎҒРИЛАШ', bold: true },
    { type: 'paragraph', text: 'Ҳар 3 кунда бир марта, охирги 3 кунлик оч қоринга қанд ўртачасига қараб ўзгартиринг:' },
    {
      type: 'table',
      headers: ['Оч қоринга қанд (3 кун ўртачаси)', 'Базал инсулин дозаси'],
      rows: [
        ['10,0 ммоль/л дан юқори', '+4 бирлик'],
        ['7,1 – 10,0', '+2 бирлик'],
        ['4,4 – 7,0', 'ўзгартирманг'],
        ['4,0 – 4,4', '−2 бирлик'],
        ['4,0 дан паст ёки гипогликемия', '−4 бирлик ва шифокорга қўнғироқ қилинг'],
      ],
    },
    { type: 'paragraph', text: 'Доза бошланғичдан 2 баравар ошса ёки қанд 2 ҳафтада мақсадга етмаса — шифокорга мурожаат қилинг.' },
  ];
}

export function buildPatientPlanBlocks(input: WordPlanInput): GormonikWordBlock[] {
  const clinical = input.clinical ?? {};
  const diagnosis = input.diagnosis ?? {};
  const prescriptions = input.prescriptions ?? [];
  const date = trim(input.patient.date) || new Date().toLocaleDateString('uz-UZ');
  const blocks: GormonikWordBlock[] = [
    {
      type: 'table',
      headers: [],
      rows: [
        [`Ф.И.Ш.: ${trim(input.patient.name) || '—'}`, `Сана: ${date}`],
        [`Туғилган йили / ёши: ${ageLabel(input.patient, clinical)}`, `Вазн / бўй: ${weightHeightLabel(clinical)}`],
        [`Аллергия: ${trim(clinical.allergy) || '—'}`, `Қон босими: ${trim(clinical.bp) || '—'}`],
      ],
    },
    { type: 'heading', text: 'СИЗНИНГ ДАВОЛАШ МАҚСАДЛАРИНГИЗ' },
  ];

  const goals = buildGoalsTable(clinical, trim(diagnosis.goal));
  if (goals.length) {
    blocks.push({
      type: 'table',
      headers: ['Кўрсаткич', 'Ҳозир', '3–6 ойдан кейин мақсад', 'Нима беради'],
      rows: goals,
    });
  } else {
    blocks.push({ type: 'paragraph', text: '____________________________________________' });
  }

  blocks.push({ type: 'heading', text: 'ТАШХИС' });
  const diagnosisText = trim(diagnosis.diagnosis);
  const reportText = trim(diagnosis.report);
  blocks.push({ type: 'paragraph', text: diagnosisText ? `Асосий: ${diagnosisText}` : 'Асосий: ____________________________________________', bold: !diagnosisText });
  if (reportText) blocks.push({ type: 'paragraph', text: `Қўшимча: ${reportText}` });
  if (trim(clinical.dmtype)) blocks.push({ type: 'paragraph', text: `Диабет тури: ${trim(clinical.dmtype)}` });
  if (trim(clinical.complaint)) blocks.push({ type: 'paragraph', text: `Шикоят ва анамнез: ${trim(clinical.complaint)}` });
  if (trim(clinical.objective)) blocks.push({ type: 'paragraph', text: `Объектив кўрик: ${trim(clinical.objective)}` });

  const otherResults = parseOtherLabResults(clinical.other_labs ?? '');
  const resultEntries = Object.entries({
    hba1c: 'HbA1c, %',
    glucose: 'Глюкоза, ммоль/л',
    insulin: 'Инсулин',
    creatinine: 'Креатинин',
    acr: 'АКР',
    ldl: 'ЛПНП',
    vitamin_d: 'D витамин',
    sodium: 'Натрий',
    potassium: 'Калий',
  }).flatMap(([key, label]) => {
    const value = trim(clinical[key]);
    return value ? [[label, value]] : [];
  });
  if (resultEntries.length || otherResults.length) {
    blocks.push({ type: 'heading', text: 'ТАҲЛИЛ НАТИЖАЛАРИ' });
    if (resultEntries.length) {
      blocks.push({ type: 'table', headers: ['Кўрсаткич', 'Натижа'], rows: resultEntries });
    }
    if (otherResults.length) {
      blocks.push({
        type: 'table',
        headers: ['Кўрсаткич', 'Натижа', 'Гуруҳ', 'Нима учун текширилади'],
        rows: otherResults.map(item => [item.name, item.value || '—', item.group, item.purpose]),
      });
    }
  }

  blocks.push({ type: 'heading', text: 'ДАВОЛАШ' });
  const planText = trim(diagnosis.plan);
  if (planText) blocks.push({ type: 'paragraph', text: planText });
  if (prescriptions.length) {
    prescriptions.forEach((item, index) => {
      for (const line of formatPrescriptionLines(item, index + 1)) {
        blocks.push({ type: 'paragraph', text: line, bold: line.startsWith(`${index + 1}.`) });
      }
    });
  } else if (!planText) {
    blocks.push({ type: 'paragraph', text: '____________________________________________' });
  }

  blocks.push({ type: 'heading', text: 'НАЗОРАТ ВА ҚАЙТА КЎРИК' });
  blocks.push({ type: 'paragraph', text: trim(diagnosis.period) || 'Қайта кўрик санаси: __________________________' });

  blocks.push({ type: 'heading', text: '🔴 ДАРҲОЛ ШИФОКОРГА МУРОЖААТ ҚИЛИНГ, АГАР:', danger: true });
  const alertLines = (input.alerts?.length ? input.alerts.map(item => item.startsWith('•') ? item : `• ${item}`) : DEFAULT_EMERGENCY);
  for (const line of alertLines) blocks.push({ type: 'paragraph', text: line });

  const doctor = trim(input.doctorName) || '____________________';
  const phone = trim(input.doctorPhone);
  blocks.push({
    type: 'paragraph',
    text: `Шифокор: ${doctor}   Имзо: __________${phone ? `   ☎ ${phone}` : '   ☎ ____________________'}`,
  });

  if (input.extraSections?.length) blocks.push(...input.extraSections);

  if (input.includePatientMemo !== false) {
    blocks.push(...patientMemoBlocks(trim(input.patient.name) || 'Бемор'));
  }

  return blocks;
}

export function buildLabReferralBlocks(input: {
  patientName: string;
  patientYear?: string;
  complaint?: string;
  objective?: string;
  note?: string;
  items: { name: string; prep?: string; price: number }[];
  total: number;
}): GormonikWordBlock[] {
  const fmt = (value: number) => value.toLocaleString('uz-UZ');
  return [
    {
      type: 'table',
      headers: [],
      rows: [
        [`Ф.И.Ш.: ${trim(input.patientName)}`, `Сана: ${new Date().toLocaleDateString('uz-UZ')}`],
        [`Туғилган йили: ${trim(input.patientYear) || '—'}`, 'Ҳужжат: Таҳлилларга йўлланма'],
      ],
    },
    { type: 'heading', text: 'ТАҲЛИЛЛАРГА ЙЎЛЛАНМА' },
    {
      type: 'table',
      headers: ['№', 'Таҳлил', 'Тайёргарлик', 'Нархи, сўм'],
      rows: input.items.map((item, index) => [String(index + 1), item.name, item.prep || '—', fmt(item.price)]),
    },
    { type: 'paragraph', text: `Жами: ${fmt(input.total)} сўм`, bold: true },
    ...(trim(input.complaint) ? [{ type: 'heading' as const, text: 'ШИКОЯТ' }, { type: 'paragraph' as const, text: trim(input.complaint) }] : []),
    ...(trim(input.objective) ? [{ type: 'heading' as const, text: 'ОБЪЕКТИВ КЎРИК' }, { type: 'paragraph' as const, text: trim(input.objective) }] : []),
    ...(trim(input.note) ? [{ type: 'heading' as const, text: 'ИЗОҲ' }, { type: 'paragraph' as const, text: trim(input.note) }] : []),
    { type: 'paragraph', text: 'Натижалар тайёр бўлгач, шифокорга қайта мурожаат қилинг.' },
    { type: 'paragraph', text: 'Шифокор: ____________________   Имзо: __________' },
  ];
}
