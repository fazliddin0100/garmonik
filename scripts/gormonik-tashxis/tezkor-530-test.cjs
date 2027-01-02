/**
 * Tezkor 5.28–5.39 sinovi: «Ярим ўткир тиреоидит (де Кервен)» protokoli va fayllar versiyasi.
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
ok('tezkor_ui.js 5.38, memo.js 5.37, siydik.js 2.21', /TEZKOR_VERSIYA='5\.38/.test(ui) && /MEMO_VERSIYA='5\.37'/.test(memo) && /VER='2\.21/.test(src('siydik.js')));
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

ok('5.34: маълумот бўлмаса «патология йўқ» ёзилмайди', sy.includes('заключение неполное'));
ok('5.35: ёш 1–110 дан ташқарида — рСКФ ҳисобланмайди', sy.includes('age<1||age>110'));

ok('5.37: Word жадвалларида фоизли кенглик йўқ (телефонда йиғилмайди)', ['siydik.js', 'epikriz.js', 'qabul.js'].every((f) => !src(f).includes('WidthType.PERCENTAGE')));
ok('garmonik: modullar brauzerga yozmaydi', !sy.includes('localStorage.'));

// 5.38–5.39: blankani haqiqatan hisoblab tekshiramiz (o'ylab topilgan qiymatlar)
const w = { document: { addEventListener() {}, querySelector: () => null, querySelectorAll: () => [], getElementById: () => null, readyState: 'loading' }, console, setTimeout() {}, clearTimeout() {}, SIYDIK_FILIAL_ID: 'toshkent' };
w.window = w;
require('vm').runInNewContext(sy, w);
const blank = (D, c = {}) => {
  const R = w.SiydikBuyrak.hisob(D, { yosh: 45, ayol: true, cr: 70, ...c }, 'ru');
  const h = w.SiydikBuyrak.blankHtml(R, { name: 'Test', sex: 'аёл' });
  return { R, h, moch: (h.split('Изменения в моче</h2>')[1] || '').split('<h2>')[0], z: (h.split('Заключение</h2>')[1] || '').split('class="sg"')[0] };
};
const low = (ucr, c) => blank({ prot: 0, malb: 5, ucr }, c).R.rows.find((r) => r.k === 'ucr').baho;
ok('5.38: siydik kreatinini referensdan past — «norma» emas', low(4.4) === 'warn' && low(6) === 'ok' && low(6, { ayol: false, erkak: true }) === 'warn');
const full = { rang: 'оч сариқ', tiniq: 'тиниқ', sg: 1.03, ph: 5.5, prot: 3, glu: 28, ucr: 8.8, m_leu: 2, m_ery: 7, cyl_hy: 3 };
const b1 = blank(full, { ayol: false, erkak: true });
ok('5.39: «оч сариқ» — светло-жёлтый va norma', b1.R.rows.some((r) => r.k === 'rang' && r.natija === 'светло-жёлтый' && r.baho === 'ok'));
ok('5.39: asosiy betda to‘liq jadval yo‘q', !b1.h.includes('>Показатель<') && !b1.h.includes('Приложение'));
ok('5.39: xulosada proteinuriya va nefrotik daraja, glyukoza yo‘q', /Протеинурия: белок\/креатинин 340,9/.test(b1.z) && /нефротического уровня/.test(b1.z) && !/глюкоз/i.test(b1.z), b1.z);
ok('5.39: eritrotsit va silindr saqlangan', /ритроцит/.test(b1.moch) && /илиндр/.test(b1.moch) && /ритроцит/.test(b1.z) && /илиндр/.test(b1.z));
w.SIYDIK_ILOVA = true;
const ilova = blank(full).h;
w.SIYDIK_ILOVA = false;
ok('5.39: «Приложение» belgilansa to‘liq jadval chiqadi', ilova.includes('Приложение. Общий анализ мочи') && ilova.includes('>Показатель<'));
const b2 = blank({ rang: 'сариқ', ph: 6 });
ok('garmonik: tekshirilmagan ko‘rsatkich «без изменений» deyilmaydi', !/без изменений/.test(b2.moch) && /не исследованы \(нет данных\): белок, эритроциты, лейкоциты, цилиндры/.test(b2.moch), b2.moch);
const b3 = blank({ prot: 0, leu: 0, ery: 0 });
ok('garmonik: silindr ko‘rilmagan bo‘lsa — shunday yoziladi', /белок, эритроциты, лейкоциты — без изменений; не исследованы \(нет данных\): цилиндры/.test(b3.moch) && /\(белок, эритроциты, лейкоциты\) не выявлено/.test(b3.z), b3.moch + b3.z);

if (bad) { console.log(`XATO: ${bad} ta`); process.exit(1); }
console.log('5.39 — HAMMASI TO‘G‘RI');
