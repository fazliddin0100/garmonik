/** Чекап натижаси (chekap.js): таҳлил матнини ўқиш, хавфли рақамлар «меъёрда» чиқмаслиги, филиал шапкаси, ЭхоКГ. Ўйлаб топилган қийматлар. */
const vm = require('vm'), fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '../../public/gormonik-tashxis/tezkor/chekap.js'), 'utf8');
let bad = 0;
const ok = (n, c, i) => { console.log((c ? '✓ ' : '✗ ') + n + (c || i === undefined ? '' : ' → ' + JSON.stringify(i))); if (!c) bad++; };
const v = {};
const w = { document: { addEventListener() {}, getElementById: () => null, readyState: 'loading', querySelector: (s) => { const m = s.match(/name="(\w+)"/); return m && m[1] in v ? { value: v[m[1]] } : null; } }, console, setTimeout() {}, clearTimeout() {} };
w.window = w;
vm.runInNewContext(src, w);
const C = w.Chekap, parse = (t) => ({ ...C.parseText(t) });
const same = (t, e) => ok('ўқиш: ' + t, JSON.stringify(parse(t)) === JSON.stringify(e), parse(t));
same('Витамин D (25-OH) 18 нг/мл', { vitd: 18 });
same('25-OH витамин D3: 18', { vitd: 18 });
same('Витамин D 16,4', { vitd: 16.4 });
same('Витамин B12: 350', { b12: 350 });
same('Гемоглобин А1с 8,1', { hba1c: 8.1 });
same('Гемоглобин: 85 г/л', { hb: 85 });
same('NT-proBNP: 1 250', { bnp: 1250 });
same('Натрийуретический пептид 400', { bnp: 400 });
same('Глюкоза (норма 3,9-6,1): 7,2', { glu: 7.2 });
same('Инсулин: 12 мкЕд/мл', { ins: 12 });
for (const t of ['Глюкоза через 2 часа 12', 'Инсулин Туджео 24', 'Антитела к инсулину 5', 'Альбумин/креатинин 30', 'Кальций ионлашган 1,1', 'ПСА эркин 0,5']) same(t, {});

const baho = (o, t) => { for (const k in v) delete v[k]; Object.assign(v, { name: 'Синов', sex: 'аёл', byear: '1970', other: t || '' }, o); return Object.fromEntries(C.baho(C.gather()).map((s) => [s.id, s])); };
let b = baho({ glu: '2,4' });
ok('қанд 2,4 — «мақсадда» эмас', b.qand.lv === 'r' && /гипогликемия/.test(b.qand.izoh), b.qand);
b = baho({ glu: '15' }, 'HbA1c 6,8');
ok('HbA1c мақсадда, қанд 15 — қизил', b.qand.lv === 'r', b.qand);
ok('HbA1c 6,8 ва қанд 6 — яшил', baho({ glu: '6' }, 'HbA1c 6,8').qand.lv === 'g');
b = baho({}, 'Натрий 120');
ok('натрий 120 — қизил, номи тўғри', b.elek.lv === 'r' && /^Натрий хавфли/.test(b.elek.izoh), b.elek);
ok('кальций 3,4 — қизил', baho({}, 'Кальций 3,4').elek.lv === 'r');
ok('калий 4,3 / натрий 140 — яшил', baho({}, 'Калий 4,3\nНатрий 140').elek.lv === 'g');
ok('гемоглобин 190, лейкоцит 25 — яшил эмас', baho({}, 'Гемоглобин 190').qon.lv === 'y' && baho({}, 'Лейкоциты 25').qon.lv === 'y');
ok('хулосасиз ЭКГ ва допплер — «меъёрда» дейилмайди', (() => { const x = baho({}, 'ЭКГ: мерцательная аритмия\nДопплер қилинди'); return !x.yurak && !x.dop; })());
ok('допплер: стеноз йўқ — яшил, окклюзия — қизил', baho({}, 'Допплер: кровоток сохранен, стенозов нет').dop.lv === 'g' && baho({}, 'Допплер: окклюзия ПБА').dop.lv === 'r');

const html = (fil, pk) => { w.SIYDIK_FILIAL_ID = fil; baho({ name: '<b>x</b>' }, 'HbA1c 9'); return C.blankHtml(C.hisob(pk)); };
ok('Бухорода «Диабет 360°» — Бухоро шапкаси', /BUXORO FILIALI/.test(html('buxoro', 'd360a')) && !/TOSHKENT/.test(html('buxoro', 'd360a')));
ok('Тошкентда — Тошкент шапкаси', /TOSHKENT FILIALI/.test(html('toshkent', 'd360a')));
ok('бемор исми HTML сифатида бажарилмайди', !/<b>x<\/b>/.test(html('toshkent', 'dsb')));
const e = C.exoMatn([['ЭХОКАРДИОГРАФИЯ'], ['ФВ', 62.4], ['Инд.МЛЖ', 122.7]]);
ok('ЭхоКГ Excel матни', /ФВ 62%/.test(e) && /ИММЛЖ 123/.test(e), e);
ok('ИММЛЖ аёлда 123 — сариқ', baho({}, e).yurak.lv === 'y');
ok('ЭхоКГ бўлмаган жадвал — null', C.exoMatn([['Номи', 'Нарх']]) === null);

// Word: haqiqiy .docx yaratiladi, mazmuni chop etiladigan varaq bilan bir xil
(async () => {
  const docx = require('docx'), JSZip = require('jszip');
  w.docx = { ...docx, Packer: { toBlob: (d) => docx.Packer.toBuffer(d) } };
  const xml = async (fil, pk) => { w.SIYDIK_FILIAL_ID = fil; baho({ name: 'Синов <А> & Б', doctor: 'Синов Шифокор' }, 'HbA1c 9\nНатрий 120\nАЛТ 20'); const z = await JSZip.loadAsync(await C.word(C.hisob(pk))); return (await z.file('word/document.xml').async('string')).replace(/<w:p[ >]/g, '\n$&').replace(/<[^>]+>/g, ''); };
  const t = await xml('buxoro', 'd360a');
  ok('Word: бемор, шифокор, филиал', t.includes('Синов &lt;А&gt; &amp; Б') && t.includes('Синов Шифокор') && t.includes('BUXORO FILIALI') && !t.includes('TOSHKENT'), t.slice(0, 300));
  ok('Word: хавфли натижа ва меъёрдагилар', /Натрий хавфли даражада/.test(t) && /HbA1c 9%/.test(t) && /Меъёрда: жигар/.test(t));
  ok('Word: HTML теглари қолмаган', !/&lt;\/?b/.test(t) && /Қандни тушириш — даво/.test(t));
  ok('Word: админ хизматлари беморга чиқмайди', !/сўм|Админ/.test(t));
  ok('Word: Тошкент шапкаси', (await xml('toshkent', 'dsb')).includes('TOSHKENT FILIALI'));
  tugat();
})().catch((e) => { console.log('✗ Word: ' + e.message); process.exit(1); });
function tugat() {
if (bad) { console.log(`XATO: ${bad} ta`); process.exit(1); }
console.log('Чекап — HAMMASI TO‘G‘RI');
}
