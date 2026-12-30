/** Расм/скандан AI ўқиган сийдик қаторлари: «-» йўқолмайди, бирлик тўғри, шубҳалиси тахмин қилинмайди. */
import fs from 'node:fs';
import path from 'node:path';
import { URINE_AI_PROMPT, urineRowsFromAi } from '../../lib/gormonik-tashxis/urine-ai';

const src = fs.readFileSync(path.join(__dirname, '../../public/gormonik-tashxis/tezkor/siydik.js'), 'utf8');
const { fromPdf } = new Function(src.slice(src.indexOf('(function(){') + 12, src.indexOf('function autoCtx')) + '\nreturn {fromPdf}')() as {
  fromPdf: (p: unknown) => { D: Record<string, number | string> };
};
let bad = 0;
const ok = (n: string, c: boolean, x?: unknown) => { console.log(`${c ? '✓' : '✗'} ${n}`, c ? '' : JSON.stringify(x)); if (!c) bad++; };
const read = (l: unknown) => { const r = urineRowsFromAi(l); return { ...r, D: fromPdf({ rows: r.rows }).D }; };
const q = (k: string, raw: string, unit = '', norm = '') => ({ k, raw, unit, norm });

const b = read([q('ubg', '13.4', 'мкмоль/л'), q('bil', '-'), q('ket', '-'), q('ucr', '8,8', 'ммоль/л'), q('ery', '-'), q('prot', '-', 'г/л'), q('malb', '10', 'мг/л'),
  q('nit', '-'), q('leu', '15', 'дона'), q('glu', '14', 'ммоль/л'), q('sg', '1,025', 'г/л'), q('ph', '5,5'), q('asc', '-'), q('acr', '3.4', 'мг/ммоль'),
  q('nech_leu', '4000', 'дона'), q('nech_ery', '1000', 'дона'), q('nech_cyl', '-')]);
ok('тўлиқ бланка: 17 қатор, ҳаммаси модулга тушади', b.rows.length === 17 && Object.keys(b.D).length === 17 && !b.manual.length, b);
ok('«-» қаторлар 0 бўлиб қолади', ['bil', 'ket', 'ery', 'prot', 'nit', 'asc', 'nech_cyl'].every((k) => b.D[k] === 0), b.D);
ok('қийматлар ўзгармаган', b.D.ubg === 13.4 && b.D.sg === 1.025 && b.D.ph === 5.5 && b.D.leu === 15 && b.D.nech_leu === 4000, b.D);

const c = read([q('prot', '30', 'mg/dL'), q('glu', '100 mg/dl'), q('ucr', '8800', 'мкмоль/л'), q('acr', '30', 'мг/г'), q('malb', '1', 'мг/дл')]);
ok('бирликлар ўгирилади', c.D.prot === 0.3 && c.D.glu === 5.55 && c.D.ucr === 8.8 && c.D.acr_lab === 3.39 && c.D.malb === 10, c.D);
ok('оқсил 300 мг/л → 0,3 г/л', read([q('prot', '300', 'мг/л')]).D.prot === 0.3);

const m = read([q('m_leu', '6-8', 'п/з'), q('m_ery', '2-3', 'к.м.да'), q('leu', '++'), q('cyl_leu', '1'), q('cyl_er', '2'), q('prot', '1+ (0,3)'), q('bact', '++')]);
ok('микроскопия тест-полоска билан адашмайди', m.D.m_leu === 8 && m.D.m_ery === 3 && m.D.leu === 125 && m.D.cyl_leu === 1 && m.D.cyl_er === 2, m.D);
ok('«+» қийматлар', m.D.prot === 0.3 && m.D.bact === 2, m.D);

const x = read([q('prot', '0,3'), q('nech_leu', '4', 'х10^3/мл'), q('nech_ery', '1', '10^6/л'), q('glu', 'ўқилмади'), q('bact', '250')]);
ok('бирлиги/қиймати тушунарсиз — тахмин қилинмайди', x.rows.length === 0 && x.manual.length === 5, x);
ok('бузуқ жавоб хато бермайди', [null, {}, 'x', [null, 5, { k: 'zzz', raw: '1' }, { k: 'constructor', raw: '1' }, { k: 'ph' }]].every((l) => read(l).rows.length === 0));
ok('промптда ҳамма асосий калитлар бор', ['prot', 'nech_cyl', 'cyl_wax', 'pcr', 'tuz'].every((k) => URINE_AI_PROMPT.includes(k)));
process.exit(bad ? 1 : 0);
