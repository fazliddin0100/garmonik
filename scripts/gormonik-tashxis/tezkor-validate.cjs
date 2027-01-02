/**
 * «Тезкор» маълумотларини текшириш (Tezkor_dasturchi/validate.js — шу лойиҳа йўлларига мосланган, 5.22.3).
 * Ишга тушириш: node scripts/gormonik-tashxis/tezkor-validate.cjs   (ёки npm run tezkor:check)
 * «ХАММАСИ ТЎҒРИ» чиқмаса — серверга чиқарманг.
 */
const fs = require('fs');
const path = require('path');
const dir = path.resolve(__dirname, '..', '..', 'public/gormonik-tashxis/tezkor');
const E = [];
const ok = (c, m) => { if (!c) E.push(m); };
let P, D;
try { P = JSON.parse(fs.readFileSync(path.join(dir, 'protocols.json'), 'utf8')); } catch (e) { console.log('protocols.json бузилган:', e.message); process.exit(1); }
try { D = JSON.parse(fs.readFileSync(path.join(dir, 'drugs.json'), 'utf8')); } catch (e) { console.log('drugs.json бузилган:', e.message); process.exit(1); }
const ids = new Set(D.dorilar.map((d) => d.id));
const walk = (c, f) => { if (!c || typeof c !== 'object') return; if (Array.isArray(c)) return c.forEach((x) => walk(x, f)); f(c); Object.values(c).forEach((v) => walk(v, f)); };
const seen = new Set();
for (const q of P.protokollar) {
  ok(q.id && q.nomi && Array.isArray(q.tashxislar) && Array.isArray(q.dorilar), `протокол тузилмаси: ${q.id}`);
  ok(!seen.has(q.id), `такрор протокол: ${q.id}`); seen.add(q.id);
  q.dorilar.forEach((x) => ok(ids.has(x.dori), `${q.id}: базада йўқ дори ${x.dori}`));
  q.tashxislar.forEach((t) => ok(t.matn && t.mkb, `${q.id}: ташхис матни/МКБ йўқ`));
  walk([q.tashxislar, q.dorilar, q.yozilmaydi || []], (c) => {
    if (c.belgi) ok(P.belgilar[c.belgi], `${q.id}: белги йўқ ${c.belgi}`);
    if (c.lab) ok(P.laboratoriya[c.lab], `${q.id}: таҳлил номи йўқ ${c.lab}`);
    if (c.diagnoz_bor) ok(P.protokollar.some((z) => z.id === c.diagnoz_bor), `${q.id}: diagnoz_bor ${c.diagnoz_bor}`);
    if (c.dori_bor) ok(ids.has(c.dori_bor), `${q.id}: dori_bor ${c.dori_bor}`);
  });
}
for (const t of P.tomchi_shablonlari) {
  ok(t.id && (t.nomi || t.tugma), `томчи тузилмаси ${t.id}`);
  (t.dorilar || []).forEach((x) => ok(ids.has(x), `томчи ${t.id}: базада йўқ ${x}`));
  ok(t.preparat, `томчи ${t.id}: таркиби йўқ`);
}
(P.bad_bloki || []).forEach((x) => ok(ids.has(x), `БАД блоки: базада йўқ ${x}`));
let cards = 0;
for (const d of D.dorilar) {
  const b = d.bemor; if (!b) continue; cards++;
  [...(b.nega || []), ...(b.alt || [])].forEach((x) => { try { if (x.dx) new RegExp(x.dx, 'i'); if (x.dori) new RegExp(x.dori); } catch (e) { E.push(`${d.id}: regex хато ${e.message}`); } });
  ok(b.inn, `${d.id}: йўриқномада номи йўқ`); ok(b.y !== undefined, `${d.id}: йўриқнома майдони йўқ`);
}
// ҳисоблаш модули ҳар бир протокол билан ишга тушади
const T = require(path.join(dir, 'tezkor_engine.js'));
try {
  for (const q of P.protokollar) {
    T.buildPlan(P, D, { lab: {}, belgi: {}, qolda: {}, jins: 'ayol', yosh: 40, protokollar: [q.id] });
    T.buildPlan(P, D, { lab: { hba1c: 8, glucose: 9, tsh: 6, ferritin: 10, vitd: 10, weight: 90, height: 170, egfr: 40, uric: 500, tscore: -3 }, belgi: { homilador: false }, qolda: {}, jins: 'erkak', yosh: 55, protokollar: [q.id] });
  }
} catch (e) { E.push('Ҳисоблаш модули хатоси: ' + e.message); }
// браузер файллари синтаксиси (tezkor_ui.js ва бошқалар new Function орқали юкланади — хато бўлса Тезкор очилмайди)
const vm = require('vm');
for (const f of ['tezkor_ui.js', 'memo.js', 'tiroid_usi.js', 'anamnez.js', 'lab_pdf.js', 'siydik.js', 'chekap.js', 'qabul.js', 'lab_panel.js', 'ru_word.js', 'epikriz.js']) {
  try { new vm.Script(fs.readFileSync(path.join(dir, f), 'utf8'), { filename: f }); } catch (e) { E.push(`${f}: синтаксис хатоси — ${e.message}`); }
}
// гармоник патчлари жойида турибдими (янгилашда йўқолиб қолмасин)
const ui = fs.readFileSync(path.join(dir, 'tezkor_ui.js'), 'utf8');
for (const k of ['tezkorState', 'TEZ_NORMS_SAVE', 'GARMONIK_TASDIQ', 'TEZ_DX_RAQAM', 'tzAiCheck', 'tzSig', 'TEZ_PAKET']) ok(ui.includes(k), `tezkor_ui.js: «${k}» йўқ — garmonik патчи ёки 5.19.2 қисми йўқолган`);
ok(!/localStorage\.(getItem|setItem|removeItem)\s*\(\s*['"]tz_/.test(ui), 'tezkor_ui.js: нормалар/танловлар браузерда (localStorage) сақланмоқда — базада бўлиши керак');
// 5.22: siydik.js / qabul.js — филиал ва қоралама браузерда (localStorage) эмас, серверда (garmonik патчи)
for (const f of ['siydik.js', 'chekap.js', 'qabul.js']) {
  const src = fs.readFileSync(path.join(dir, f), 'utf8');
  ok(!/localStorage\.(getItem|setItem|removeItem)\s*\(/.test(src), `${f}: localStorage ишлатилмоқда — garmonik патчи йўқолган`);
}
ok(fs.readFileSync(path.join(dir, 'qabul.js'), 'utf8').includes('QABUL_DRAFT'), 'qabul.js: «QABUL_DRAFT» патчи йўқ');
ok(ui.includes('SiydikBuyrak'), 'tezkor_ui.js: 5.20+ (SiydikBuyrak) эмас');
// shifokor sahifasidagi versiya belgisi: paket yangilanganda versiya.json ham yangilansin
const num = (x) => { const [a, b] = String(x).split('.').map(Number); return a * 1000 + (b || 0); };
let paket = '';
try { paket = JSON.parse(fs.readFileSync(path.join(dir, 'versiya.json'), 'utf8')).paket; } catch (e) { E.push('versiya.json: ' + e.message); }
ok(/^\d+\.\d+$/.test(paket) && num(paket) >= num((ui.match(/TEZKOR_VERSIYA='(\d+\.\d+)/) || [])[1]), `versiya.json (${paket}) tezkor_ui.js версиясидан эски — янгиланг`);
const ver = (ui.match(/TEZKOR_VERSIYA='([^']+)'/) || [])[1] || '?';
console.log(`Тезкор ${ver} · протоколлар: ${P.protokollar.length}, дорилар: ${D.dorilar.length}, йўриқномаси бор: ${cards}, томчи шаблонлари: ${P.tomchi_shablonlari.length}`);
if (E.length) { console.log('ХАТОЛАР:'); E.forEach((x) => console.log(' ✗ ' + x)); process.exit(1); } else console.log('ХАММАСИ ТЎҒРИ');
