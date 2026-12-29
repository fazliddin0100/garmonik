/** Klinika laboratoriyasi (lotincha katalog) → siydik.js: barcha qatorlar, «manfiy» ham, birliklar to‘g‘ri. */
import fs from 'node:fs';
import path from 'node:path';
import { buildUrineRows } from '../../lib/gormonik-tashxis/urine-rows';

const src = fs.readFileSync(path.join(__dirname, '../../public/gormonik-tashxis/tezkor/siydik.js'), 'utf8');
const from = src.indexOf('(function(){') + 12, to = src.indexOf('function autoCtx');
const { fromPdf } = new Function(src.slice(from, to) + '\nreturn {fromPdf}')() as {
  fromPdf: (p: unknown) => { D: Record<string, number>; raw: Record<string, string> };
};
let bad = 0;
const ok = (n: string, c: boolean, x?: unknown) => { console.log(`${c ? '✓' : '✗'} ${n}`, c ? '' : JSON.stringify(x)); if (!c) bad++; };

const U = 'Umumiy siydik tahlili', N = 'Nechiporenko sinovasi';
const T: [string, string, string, string, string][] = [
  ['uro', 'Urobilinogen', U, 'mg/dl', '1'], ['bil', 'Bilirubin', U, '—', 'manfiy'], ['ket', 'Keton', U, '—', '-'],
  ['cr_u', 'Kreatinin', U, 'mg/dl', '100'], ['bld', 'Qon (eritrotsitlar)', U, '/mayda', '6-8'], ['pro', 'Oqsil', U, '—', 'Manfiy'],
  ['glu_u', 'Glyukoza', U, '—', 'manfiy'], ['sg', 'Nisbiy zichlik', U, '—', '1,025'], ['ph', 'pH', U, '—', '5,5'],
  ['n_leu', 'Leykotsitlar', N, '1/ml', '4000'], ['n_ery', 'Eritrotsitlar', N, '1/ml', '1000'], ['n_cyl', 'Silindrlar', N, '1/ml', '-'],
  ['cr', 'Kreatinin', 'Biokimyoviy tahlillar', 'mkmol/l', '88'], ['glu', 'Glyukoza', 'Biokimyoviy tahlillar', 'mmol/l', '9'],
  ['pcr', 'Oqsil/kreatinin nisbati', U, '', '50'], ['d', 'Sutkalik siydikda kortizol', 'Gormonlar', '', '120'],
];
const rows = buildUrineRows(
  [{ orderKey: 'ph', value: '7', enteredAt: '2026-01-01' }, ...T.map(([k, , , , v]) => ({ orderKey: k, value: v, enteredAt: '2026-12-29' }))],
  T.map(([key, label, categoryTitle, unit]) => ({ key, label, categoryTitle, unit })),
);
const { D } = fromPdf({ rows });
ok('12 ta siydik qatori, qon tahlili va sutkalik kirmaydi', rows.length === 12, rows);
ok('hammasi modulga tushadi', Object.keys(D).length === 12, D);
ok('«manfiy» va «-» yo‘qolmaydi (0)', ['bil', 'ket', 'prot', 'glu', 'nech_cyl'].every((k) => D[k] === 0), D);
ok('kreatinin 100 mg/dl → 8,84 mmol/l', Math.abs(D.ucr - 8.84) < 0.01, D.ucr);
ok('eritrotsit 6-8 — mikroskopiya', D.m_ery === 8 && D.ery == null, D);
ok('bir tahlil ikki marta — oxirgisi', D.ph === 5.5, D.ph);
const acr = buildUrineRows([{ orderKey: 'a', value: '30' }], [{ key: 'a', label: 'Albumin/kreatinin (ACR)', categoryTitle: 'Siydik', unit: 'mg/g' }]);
ok('ACR 30 mg/g → 3,39 mg/mmol', acr[0]?.raw === '3,39', acr);
process.exit(bad ? 1 : 0);
