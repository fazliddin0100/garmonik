/**
 * «Тезкор» ҳисоблаш модули синови (Tezkor_dasturchi/test_engine.js — шу лойиҳа йўлларига мосланган).
 * Ишга тушириш: node scripts/gormonik-tashxis/tezkor-test.cjs
 * Кутилган натижа: охирида 4 та огоҳлантириш — R1, R5, R4 қизил; R6 сариқ.
 */
const path = require('path');
const root = path.resolve(__dirname, '..', '..');
const T = require(path.join(root, 'public/gormonik-tashxis/tezkor/tezkor_engine.js'));
const P = require(path.join(root, 'public/gormonik-tashxis/tezkor/protocols.json'));
const D = require(path.join(root, 'public/gormonik-tashxis/tezkor/drugs.json'));
function show(name,ctx){const r=T.buildPlan(P,D,ctx);console.log('\n=== '+name);
r.tashxislar.forEach(t=>console.log('DX',t.matn,'|',t.mkb));
r.dorilar.forEach(d=>console.log('RX',d.nomi,'—',d.sabab||'асосий'));
r.ochiq.forEach(d=>console.log('  --',d.nomi,':',d.holat));
r.ogohlantirish.forEach(o=>console.log('!!',o.daraja,o.matn));console.log('qizil',r.qizil);}
show('A: АИТ',{lab:{tsh:8.6,ft4:11.2,anti_tpo:420,ferritin:18,vitd:14,hb:128},belgi:{},qolda:{},jins:'ayol',yosh:34,protokollar:['thyroid_hypo','vitd','anemia']});
show('B: Бозорова',{lab:{hba1c:5.1,glucose:4.47,insulin:44.2,tsh:1.8,ft4:11.69,hb:102,mcv:77.7,weight:109,height:165,alt:24.8,ast:21.2,plt:418},belgi:{sikl_buzilgan:true},qolda:{},jins:'ayol',yosh:18,protokollar:['obesity','insulin_resistance','anemia']});
show('C: ҚД2 эркак',{lab:{hba1c:8.4,glucose:9.8,egfr:58,acr:12,ldl:3.4,bmi:31,vitd:22},belgi:{neyropatiya:true,ag:true},qolda:{},jins:'erkak',yosh:58,protokollar:['diabetes_t2']});
// AI режими текшируви: Бозорова бланкасидаги хато
const W=T.checkGlobal({tashxislar:[{matn:'Семизлик III даража, оғир даража, субкомпенсация',mkb:'E66.0'},{matn:'Гиперинсулинемия, инсулинга қаршилик',mkb:'E11.9'},{matn:'Лейкоцитоз',mkb:'D72.8'}],
 dorilar:[{nomi:'Семаглутид (Оземпик)'},{nomi:'Мальтофер Фол'}]},{lab:{hba1c:5.1,glucose:4.47},belgi:{},qolda:{},jins:'ayol',yosh:18},{});
console.log('\n=== AI режими (Бозорова асл бланкаси)');W.forEach(o=>console.log('!!',o.daraja,o.kod,o.matn));
