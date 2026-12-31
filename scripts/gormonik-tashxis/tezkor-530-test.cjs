/**
 * Tezkor 5.28–5.37 sinovi: «Ярим ўткир тиреоидит (де Кервен)» protokoli va fayllar versiyasi.
 * Ishga tushirish: node scripts/gormonik-tashxis/tezkor-530-test.cjs   (npm run tezkor:check ichida ham bor)
 */
const fs = require('fs');
const path = require('path');
const dir = path.resolve(__dirname, '..', '..', 'public/gormonik-tashxis/tezkor');
const T = require(path.join(dir, 'tezkor_engine.js'));
const P = require(path.join(dir, 'protocols.json'));
const D = require(path.join(dir, 'drugs.json'));
const src = (f) => fs.readFileSync(path.join(dir, f), 'utf8');

let bad = 0;
const ok = (name, cond, info = '') => { if (!cond) bad++; console.log(`${cond ? '✓' : '✗'} ${name}${cond ? '' : ' ' + info}`); };

const NECK = 'Бўйин олдида оғриқ (қалқонсимон без соҳаси)';
const plan = (lab, belgi = {}, rest = {}) =>
  T.buildPlan(P, D, { lab, belgi, qolda: { [NECK]: true }, jins: 'ayol', yosh: 42, protokollar: ['thyroiditis_sat'], ...rest });
const rx = (r) => r.dorilar.map((d) => d.dori || d.id || d.nomi).join(' | ');
const has = (r, id) => { const d = D.dorilar.find((x) => x.id === id); return r.dorilar.some((x) => x.dori === id || x.id === id || x.nomi === d.nomi); };
const dx = (r) => r.tashxislar.map((t) => t.matn).join(' | ');

ok('33 protokol, 185 dori', P.protokollar.length === 33 && D.dorilar.length === 185, `${P.protokollar.length}/${D.dorilar.length}`);

const mild = plan({ esr: 28, crp: 14, tsh: 1.2 });
ok('yengil (СОЭ/СРБ <50): ibuprofen + omeprazol, prednizolonsiz', has(mild, 'ibuprofen_sat') && has(mild, 'omeprazole_gk') && !has(mild, 'prednisolone_sat'), rx(mild));
ok('eutireoz fazasi', /эутиреоз/.test(dx(mild)), dx(mild));

const severe = plan({ esr: 72, crp: 60, tsh: 0.05 });
ok('og‘ir (СОЭ ≥50): prednizolon, ibuprofensiz', has(severe, 'prednisolone_sat') && !has(severe, 'ibuprofen_sat'), rx(severe));
ok('tireotoksik faza: propranolol', /тиреотоксик фаза/.test(dx(severe)) && has(severe, 'propranolol'), dx(severe) + ' / ' + rx(severe));

const relapse = plan({ pred_mg: 20, crp: 22, esr: 9, tsh: 2 }, { sat_relapse: true });
ok('qaytalash: prednizolon + omeprazol', has(relapse, 'prednisolone_sat') && has(relapse, 'omeprazole_gk'), rx(relapse));
const warn = relapse.ogohlantirish.map((o) => o.matn).join('\n');
ok('5.29: СРБ yuqori bo‘lsa «нормал» demaydi', /СРБ ≥10/.test(warn) && !/СОЭ\/СРБ нормал —/.test(warn), warn);

const atip = plan({ esr: 30 }, { sat_atip: true });
ok('tishdan boshlangan / yuz shishi — qizil ogohlantirish', atip.ogohlantirish.some((o) => o.daraja === 'red' && /одонтоген/.test(o.matn)));
const ckd = plan({ esr: 20, egfr: 25 });
ok('eGFR <30: ibuprofen yozilmaydi', !has(ckd, 'ibuprofen_sat'), rx(ckd));

const ui = src('tezkor_ui.js'), memo = src('memo.js');
ok('tezkor_ui.js 5.37, memo.js 5.37, siydik.js 2.19', /TEZKOR_VERSIYA='5\.37/.test(ui) && /MEMO_VERSIYA='5\.37'/.test(memo) && /VER='2\.19/.test(src('siydik.js')));
ok('anamnez.js: de Kerven shikoyat guruhi', src('anamnez.js').includes('Ярим ўткир тиреоидит (де Кервен) шубҳаси'));

if (bad) { console.log(`XATO: ${bad} ta`); process.exit(1); }
// 5.31–5.33
const wip = JSON.stringify(P.protokollar.find((x) => x.id === 'anemia').yozilmaydi || []);
ok('5.31: «икки хил темир» ogohlantirishi olib tashlangan', !wip.includes('Икки хил темир'));
ok('5.32: «Пиёда сайр» — dori bazasida, muddati umrbod', D.dorilar.find((d) => d.id === 'sayr')?.bemor?.m === 'умрбод');
const sy = src('siydik.js');
const ins = new Function(`return ${sy.match(/\n ins:(\/.*\/)\}/)[1]}`)();
ok('insulin: dori sifatida taniladi', ['инсулин олади', 'туджео 20 бирлик', 'инсулин 10 бирлик кечкурун', 'лантус'].every((t) => ins.test(t)));
ok('insulin: rezistentlik va tahlil natijasi dori emas', ['инсулинорезистентлик', 'инсулин резистентлик', 'инсулинга боглик эмас', 'инсулин: 12 мкме/мл'].every((t) => !ins.test(t)));
ok('garmonik: «1-тур» tuzatishi saqlangan', /T1\(dmt\)\|\|RX\.t1/.test(sy) && /ins:on\(RX\.ins\)/.test(sy));

ok('5.34: маълумот бўлмаса «патология йўқ» ёзилмайди', sy.includes('заключение по общему анализу мочи неполное'));
ok('5.35: ёш 1–110 дан ташқарида — рСКФ ҳисобланмайди', sy.includes('age<1||age>110'));

ok('5.37: Word жадвалларида фоизли кенглик йўқ (телефонда йиғилмайди)', ['siydik.js', 'epikriz.js', 'qabul.js'].every((f) => !src(f).includes('WidthType.PERCENTAGE')));
ok('garmonik: modullar brauzerga yozmaydi', !sy.includes('localStorage.setItem'));

console.log('5.37 — HAMMASI TO‘G‘RI');
