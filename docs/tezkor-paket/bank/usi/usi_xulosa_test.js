// 5.24.2: УЗИ заключение — стандарт рўйхатдан битта жумла + TI-RADS ўнг/чап. node bank/usi/usi_xulosa_test.js
const {chromium}=require('playwright');const path=require('path');
(async()=>{const b=await chromium.launch();const p=await b.newPage();await p.route(/fonts|cdnjs|jsdelivr/,x=>x.abort());await p.goto('file://'+path.resolve(__dirname,'../../namuna_ishlaydigan_tashxis.html'));await p.waitForTimeout(300);
const C={
 ait:{jins:'ayol',ong:[16,21,49],chap:[17,20,46],boyincha:6.7,par:{str:'notekis',exo:'past',soxta:1,qon:'kuchli'}},
 ait_noqon:{jins:'ayol',ong:[16,21,49],chap:[17,20,46],par:{str:'notekis',exo:'past',soxta:1}},
 kop_xato:{jins:'ayol',ong:[17,18,50],chap:[13,18,48],boyincha:6.4,par:{str:'notekis'},tugunlar:[{olcham:'51×54',bolak:'ўнг',tarkib:2,exo:0},{olcham:'5×6',bolak:'ўнг',tarkib:2,exo:0}]},
 kop:{jins:'ayol',ong:[17,18,50],chap:[13,18,48],tugunlar:[{olcham:'5,1×5,4 мм',bolak:'ўнг',tarkib:2,exo:0},{olcham:'9×7',bolak:'чап',tarkib:2,exo:1}]},
 bir:{jins:'ayol',ong:[15,16,45],chap:[14,15,44],tugunlar:[{olcham:'28×22',bolak:'чап',tarkib:2,exo:0}]},
 norma:{jins:'ayol',ong:[12,23,47],chap:[12,18,46],boyincha:4.9},
 dtz:{jins:'ayol',ong:[22,25,60],chap:[21,24,58],par:{qon:'kuchli'}},
 kista:{jins:'ayol',ong:[12,23,47],chap:[12,18,46],tugunlar:[{olcham:'6×5',bolak:'ўнг',tarkib:0}]},
 bobir:{jins:'ayol',ong:[23,21,52],chap:[20,21,46],boyincha:7.5,par:{kont:'notekis',str:'notekis'}},
 difuz_tugun:{jins:'ayol',ong:[16,18,48],chap:[15,17,46],par:{str:'notekis'},tugunlar:[{olcham:'10×7,4',bolak:'чап',tarkib:2,exo:0}]},
 qon_faqat:{jins:'ayol',ong:[14,16,45],chap:[13,15,44],par:{qon:'kuchli'}}};
const R=await p.evaluate(C=>{const o={};for(const k in C)o[k]=TiroidUSI.xulosa(C[k]);return o},C);
for(const k in R)console.log(k.padEnd(9),'|',R[k].ru,'| Рек:',R[k].tavsiya_ru,R[k].xato&&R[k].xato.length?'| ⚠ '+R[k].xato.join(';'):'');
const noAIT=x=>!/тиреоидит|АИТ|Аутоиммун тиреоидит/.test(x.ru+' '+x.uz);const one=x=>x.ru.split(/\.\s/).length<=2;
const T=[['ЦДК кучайган + эхо паст — аутоиммун генез',/^Эхопризнаки диффузных изменений щитовидной железы по типу аутоиммунного генеза\./.test(R.ait.ru)&&noAIT(R.ait)],
 ['фақат ЦДК кучайган — аутоиммун генез',/по типу аутоиммунного генеза/.test(R.qon_faqat.ru)&&noAIT(R.qon_faqat)],
 ['қон оқимисиз эхо паст + сохта тугун — аутоиммун генез',/по типу аутоиммунного генеза/.test(R.ait_noqon.ru)],
 ['кўп тугун — многоузловой зоб, TI-RADS ўнг/чап',/^Эхопризнаки многоузлового зоба\. TI-RADS \d\/\d/.test(R.kop.ru)],
 ['ўлчам хатоси топилди',R.kop_xato.xato.length===1&&R.kop.xato.length===0],
 ['бир тугун — узловой зоб, TI-RADS 0/3, ТАПБ',/^Эхопризнаки узлового зоба\. TI-RADS 0\/3 \(показание к ТАПБ\)/.test(R.bir.ru)&&/ТАБ/.test(R.bir.tavsiya_ru)],
 ['норма',/^Эхографических изменений щитовидной железы не выявлено\.$/.test(R.norma.ru)],
 ['катта + ЦДК — диффузный зоб по типу аутоиммунного генеза',/^Эхопризнаки диффузного зоба по типу аутоиммунного генеза/.test(R.dtz.ru)],
 ['киста',/^Эхопризнаки кисты щитовидной железы\. TI-RADS 1\/0/.test(R.kista.ru)],
 ['Бобир ака мисоли (21,4 мл, нотекис) — диффузный зоб',/^Эхопризнаки диффузного зоба\.$/.test(R.bobir.ru)],
 ['диффуз + тугун — диффузно-узловой зоб 0/3',/^Эхопризнаки диффузно-узлового зоба\. TI-RADS 0\/3/.test(R.difuz_tugun.ru)],
 ['гормонал профил тавсияси йўқ',!Object.values(R).some(x=>/гормональн|ТТГ|АТ-ТПО/.test(x.tavsiya_ru))],
 ['хулоса — битта жумла (тугунлар тасвирда)',Object.values(R).every(one)&&R.kop.tasvir_ru.some(x=>/узел/.test(x))]];
let bad=0;for(const[n,ok]of T){console.log((ok?'✅ ':'❌ ')+n);if(!ok)bad++}console.log(bad?'УЗИ ХУЛОСА: ХАТО '+bad:'УЗИ ХУЛОСА: ҲАММАСИ ЎТДИ');await b.close()})()
