// Тезкор маълумотларини текшириш: node validate.js
// Янгиланишдан олдин ва кейин ишга туширинг. «ХАММАСИ ТЎҒРИ» чиқмаса — серверга чиқарманг.
const fs=require('fs');const E=[];const ok=(c,m)=>{if(!c)E.push(m)};
let P,D;try{P=JSON.parse(fs.readFileSync(__dirname+'/protocols.json','utf8'))}catch(e){console.log('protocols.json бузилган:',e.message);process.exit(1)}
try{D=JSON.parse(fs.readFileSync(__dirname+'/drugs.json','utf8'))}catch(e){console.log('drugs.json бузилган:',e.message);process.exit(1)}
const ids=new Set(D.dorilar.map(d=>d.id));
const walk=(c,f)=>{if(!c||typeof c!=='object')return;if(Array.isArray(c))return c.forEach(x=>walk(x,f));f(c);Object.values(c).forEach(v=>walk(v,f))};
const seen=new Set();
for(const q of P.protokollar){ok(q.id&&q.nomi&&Array.isArray(q.tashxislar)&&Array.isArray(q.dorilar),`протокол тузилмаси: ${q.id}`);ok(!seen.has(q.id),`такрор протокол: ${q.id}`);seen.add(q.id);
  q.dorilar.forEach(x=>ok(ids.has(x.dori),`${q.id}: базада йўқ дори ${x.dori}`));
  q.tashxislar.forEach(t=>ok(t.matn&&t.mkb,`${q.id}: ташхис матни/МКБ йўқ`));
  walk([q.tashxislar,q.dorilar,q.yozilmaydi||[]],c=>{if(c.belgi)ok(P.belgilar[c.belgi],`${q.id}: белги йўқ ${c.belgi}`);if(c.lab)ok(P.laboratoriya[c.lab],`${q.id}: таҳлил номи йўқ ${c.lab}`);if(c.diagnoz_bor)ok(P.protokollar.some(z=>z.id===c.diagnoz_bor),`${q.id}: diagnoz_bor ${c.diagnoz_bor}`);if(c.dori_bor)ok(ids.has(c.dori_bor),`${q.id}: dori_bor ${c.dori_bor}`)})}
for(const t of P.tomchi_shablonlari){ok(t.id&&(t.nomi||t.tugma),`томчи тузилмаси ${t.id}`);(t.dorilar||[]).forEach(x=>ok(ids.has(x),`томчи ${t.id}: базада йўқ ${x}`));ok(t.preparat,`томчи ${t.id}: таркиби йўқ`)}
(P.bad_bloki||[]).forEach(x=>ok(ids.has(x),`БАД блоки: базада йўқ ${x}`));
let cards=0;for(const d of D.dorilar){const b=d.bemor;if(!b)continue;cards++;
  [...(b.nega||[]),...(b.alt||[])].forEach(x=>{try{if(x.dx)new RegExp(x.dx,'i');if(x.dori)new RegExp(x.dori)}catch(e){E.push(`${d.id}: regex хато ${e.message}`)}});
  ok(b.inn,`${d.id}: йўриқномада номи йўқ`);ok(b.y!==undefined,`${d.id}: йўриқнома майдони йўқ`)}
// ҳисоблаш модулини ишга тушириш
const T=require(__dirname+'/tezkor_engine.js');
try{for(const q of P.protokollar){T.buildPlan(P,D,{lab:{},belgi:{},qolda:{},jins:'ayol',yosh:40,protokollar:[q.id]});T.buildPlan(P,D,{lab:{hba1c:8,glucose:9,tsh:6,ferritin:10,vitd:10,weight:90,height:170,egfr:40,uric:500,tscore:-3},belgi:{homilador:false},qolda:{},jins:'erkak',yosh:55,protokollar:[q.id]})}}catch(e){E.push('Ҳисоблаш модули хатоси: '+e.message)}
console.log(`Протоколлар: ${P.protokollar.length}, дорилар: ${D.dorilar.length}, йўриқномаси бор: ${cards}, томчи шаблонлари: ${P.tomchi_shablonlari.length}`);
if(E.length){console.log('ХАТОЛАР:');E.forEach(x=>console.log(' ✗ '+x));process.exit(1)}else console.log('ХАММАСИ ТЎҒРИ');
