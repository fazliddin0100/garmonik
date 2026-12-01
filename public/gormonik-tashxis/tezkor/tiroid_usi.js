/* 5.15.1: React/Next.js бошқарадиган майдонларга ёзиш — оддий .value= React ҳолатини янгиламайди */
window.tzSetVal=window.tzSetVal||function(el,v){if(!el)return;const pr=el.tagName==='TEXTAREA'?HTMLTextAreaElement.prototype:el.tagName==='SELECT'?HTMLSelectElement.prototype:HTMLInputElement.prototype;const d=Object.getOwnPropertyDescriptor(pr,'value');if(d&&d.set)d.set.call(el,v);else el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}))};
/* ===== ҚАЛҚОНСИМОН БЕЗ — УЗИ КЎРИК (v3.1 / 5.14.1: тасвирий қисқа хулоса ва тавсия, 01.12.2026) =====
   Шифокор: 6–7 та ўлчам + тугун ўлчами + бир неча белги. Қолганини дастур ўзи ёзади.
   Бу УЗИ хулосаси эмас — даво бланкасида битта қатор.
   Созлаш (tezkor_adapter.js): window.USI_MOUNT — тугма қаерда; window.USI_TARGET — қатор ёзиладиган textarea.
   Натижа: window.TIROID_USI = {qisqa, tirads, tugun_mm, kop_tugun, hajm, ait, tab, otkir}
   Word: window.usiWord(run,P,HD) — битта қатор. */
(function(){
/* garmonik: «русча» танлови браузерда эмас — қабул билан базада (X.usi.ru); одатий — русча (5.15.5) */const S={ru:true,on:false,o:['','',''],c:['','',''],b:'',ait:{exo:0,soxta:0,qon:0},otkir:0,limfa:'',tug:[]};
const AIT=[['exo','эхогенлик пасайган'],['soxta','сохта тугунлар (псевдотугун)'],['qon','қон оқими кучайган']];
const f=x=>String(Math.round(x*10)/10).replace('.',',');
const A=s=>String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const num=s=>{const v=+String(s||'').replace(',','.');return v>0?v:null};
// тугун ўлчами: «см»/«мм» ёзилса — шу; 6 дан катта сон бор (13,8) — мм; ўнлик сон бор (1,3) — см; бутун сонлар 1–3 — см; бошқа бутун сонлар (7, 10, 13) — мм
const dims=s=>{const t=String(s||'').toLowerCase().replace(/,/g,'.');const n=t.match(/\d+(\.\d+)?/g);if(!n)return null;let v=n.slice(0,3).map(Number);
  const cm=/см|cm/.test(t)?true:/мм|mm/.test(t)?false:(Math.max(...v)<=6&&(v.some(x=>!Number.isInteger(x))||Math.max(...v)<=3))/* 5.12.2: 13,8×16,1 — 6 дан катта бўлса мм */;if(cm)v=v.map(x=>Math.round(x*100)/10);return v};
let JOVR=null;const jins=()=>{if(JOVR)return JOVR;try{return (typeof val==='function'?val('sex'):'')==='эркак'?'erkak':'ayol'}catch(e){return 'ayol'}};
// ACR TI-RADS — қисқартирилган: таркиб + эхогенлик + шубҳали белгилар
const TAR=[['кистоз',0],['аралаш',1],['солид',2]],EXO=[['изо/гипер',1],['гипо',2],['кескин гипо',3]],SH=[['баланд>кенг',3],['нотекис чегара',2],['микрокальцинат',3],['макрокальцинат',1]];
const newT=()=>({o:'',bolak:'ўнг',tar:2,exo:0,sh:[],avval:''});
function tirads(t){if(t.tar===0)return {b:0,tr:1};const b=TAR[t.tar][1]+EXO[t.exo][1]+t.sh.reduce((a,i)=>a+SH[i][1],0);return {b,tr:b<=2?2:b===3?3:b<=6?4:5}}
function tav(tr,m){const R={3:[25,15],4:[15,10],5:[10,5]}[tr];if(!R||!m)return '';if(m>=R[0])return 'ТАБ тавсия';if(m>=R[1])return 'УЗИ назорати';return ''}
/* ===== 5.14: ҚИСҚА ХУЛОСА (ЗАКЛЮЧЕНИЕ) — DOM сиз, соф функция; Next.js / React дан ҳам чақирилади =====
   TiroidUSI.xulosa(D) → {uz, ru, tavsiya_uz, tavsiya_ru, nom_uz, nom_ru, hajm, katta, tirads, tab}
   D = {jins:'ayol'|'erkak', ong:[эни,қалинлиги,узунлиги], chap:[...], boyincha, ait:{exo,soxta,qon}, otkir:0|1, limfa:''|'norma'|'katta'|'shubha',
        tugunlar:[{olcham:'13,8*16,1', bolak:'ўнг'|'чап'|'бўйинча', tarkib:0 кистоз|1 аралаш|2 солид, exo:0 изо/гипер|1 гипо|2 кескин гипо, belgi:[0 баланд>кенг,1 нотекис чегара,2 микрокальцинат,3 макрокальцинат], avval:''|'ha'|'yoq'}]} */
const TRN=[null,['хавфсиз','доброкачественный'],['шубҳасиз','не подозрительный'],['кам шубҳали','слабоподозрительный'],['ўртача шубҳали','умеренно подозрительный'],['юқори шубҳали','высокоподозрительный']];
const ACR={3:[25,15],4:[15,10],5:[10,5]};
function xulosa(D){D=D||{};const fr=x=>String(Math.round(x*10)/10).replace('.',',');
  const lob=a=>{let d=(a||[]).map(num);if(d.length<3||!d.every(Boolean))return null;if(Math.max(...d)<=8)d=d.map(x=>x*10);return d[0]*d[1]*d[2]*0.479/1000};
  const vo=lob(D.ong),vc=lob(D.chap),h=vo!=null&&vc!=null?vo+vc:null,nr=D.jins==='erkak'?25:18,katta=h!=null&&h>nr,kichik=h!=null&&h<5;
  const A3=D.ait||{},an=['exo','soxta','qon'].filter(k=>A3[k]),aU={exo:'эхогенлик пасайган',soxta:'сохта тугунлар',qon:'қон оқими кучайган'},aR={exo:'снижение эхогенности',soxta:'псевдоузлы',qon:'усиление кровотока'};
  const BU={'ўнг':'ўнг бўлак','чап':'чап бўлак','бўйинча':'бўйинча'},BR={'ўнг':'правой доли','чап':'левой доли','бўйинча':'перешейка'};
  const T=(D.tugunlar||[]).map(t=>{const d=dims(t.olcham);if(!d)return null;const tt={tar:t.tarkib??2,exo:t.exo??0,sh:t.belgi||[]};const r=tirads(tt);const m=Math.max(...d);const R=ACR[r.tr];
     return {d:d.map(v=>Math.round(v)),m,tr:r.tr,kista:tt.tar===0,bolak:t.bolak||'ўнг',tab:!!(R&&m>=R[0]),naz:!!(R&&m>=R[1]&&m<R[0]),yangi:t.avval==='yoq'}}).filter(Boolean)
     .sort((a,b)=>b.tr-a.tr||b.m-a.m);
  const real=T.filter(t=>!t.kista),cyst=T.filter(t=>t.kista);
  /* 5.15.5: ЭКСПЕРТ ДАРАЖАСИДАГИ ҚИСҚА ХУЛОСА — 2–4 жумла: ҳажм → паренхима → тугунлар → лимфа тугунлари. Касаллик номисиз (тасвирий) */
  let nU,nR;if(katta){nU='Қалқонсимон без диффуз катталашган';nR='Диффузное увеличение щитовидной железы'}else if(kichik){nU='Қалқонсимон без ҳажми кичрайган';nR='Уменьшение объёма щитовидной железы'}else if(h!=null){nU='Қалқонсимон без ўлчами нормада';nR='Размеры щитовидной железы в норме'}/* garmonik: ўлчам тўлиқ эмас — «нормада» дейилмайди */else if(vo!=null||vc!=null){nU='Қалқонсимон без (бир бўлак ўлчанган — ҳажм ҳисобланмади)';nR='Щитовидная железа (измерена одна доля — объём не рассчитан)'}else{nU='Қалқонсимон без (ўлчамлар киритилмаган)';nR='Щитовидная железа (размеры не указаны)'}
  const RU=[],UZ=[],jR=D.jins==='erkak'?'для мужчин':'для женщин',jU=D.jins==='erkak'?'эркакларда':'аёлларда';
  /* garmonik: ўлчамсиз «обычных размеров… изменений нет» ёзилмайди */const allOk=h!=null&&!an.length&&!D.otkir&&!T.length&&D.limfa!=='shubha'&&D.limfa!=='katta'&&!katta&&!kichik;
  if(allOk){RU.push(`Щитовидная железа обычных размеров${h!=null?` (объём ${fr(h)} мл)`:''}, структура однородная, эхогенность обычная; узловые образования не выявлены. Эхографических изменений щитовидной железы нет.`);
    UZ.push(`Қалқонсимон без ўлчами нормада${h!=null?` (ҳажми ${fr(h)} мл)`:''}, тузилиши бир хил, эхогенлиги одатий; тугунлар аниқланмади. Эхографик ўзгаришлар йўқ.`);nU='Қалқонсимон без эхографик ўзгаришсиз';nR='Щитовидная железа без эхографических изменений'}
  else{
   if(h==null){if(vo!=null||vc!=null){RU.push('Измерена одна доля — объём щитовидной железы не рассчитан.');UZ.push('Битта бўлак ўлчанган — без ҳажми ҳисобланмади.')}else{RU.push('Размеры щитовидной железы не указаны.');UZ.push('Қалқонсимон без ўлчамлари киритилмаган.')}}
   if(h!=null){if(katta){RU.push(`Щитовидная железа диффузно увеличена: объём ${fr(h)} мл (норма ${jR} — до ${nr} мл).`);UZ.push(`Қалқонсимон без диффуз катталашган: ҳажми ${fr(h)} мл (${jU} норма — ${nr} мл гача).`)}
     else if(kichik){RU.push(`Объём щитовидной железы уменьшен — ${fr(h)} мл.`);UZ.push(`Қалқонсимон без ҳажми кичрайган — ${fr(h)} мл.`)}
     else{RU.push(`Объём щитовидной железы в пределах нормы — ${fr(h)} мл.`);UZ.push(`Қалқонсимон без ҳажми нормада — ${fr(h)} мл.`)}}
   if(an.length){RU.push(`Паренхима диффузно неоднородная${A3.exo?', со сниженной эхогенностью':''}${A3.soxta?', с псевдоузловыми изменениями':''}${A3.qon?'; при ЦДК — усиление интрапаренхиматозного кровотока':''}.`);
     UZ.push(`Паренхима диффуз нотекис${A3.exo?', эхогенлиги пасайган':''}${A3.soxta?', сохта тугунлар билан':''}${A3.qon?'; ЦДК да паренхима ичидаги қон оқими кучайган':''}.`)}
   else{RU.push('Структура паренхимы однородная, эхогенность обычная.');UZ.push('Паренхима тузилиши бир хил, эхогенлиги одатий.')}
   if(D.otkir){RU.push('Определяются болезненные при компрессии датчиком гипоэхогенные участки с нечёткими контурами (УЗ-признаки подострого тиреоидита).');UZ.push('Датчик билан босганда оғрийдиган, чегараси ноаниқ гипоэхоген соҳалар бор (ярим ўткир тиреоидитнинг УЗ белгилари).')}
   const TR_R=['кистозный','смешанной (солидно-кистозной) структуры','солидный'],TR_U=['кистоз','аралаш (солид-кистоз) тузилишли','солид'],EX_R=['изо-/гиперэхогенный','гипоэхогенный','выраженно гипоэхогенный'],EX_U=['изо/гиперэхоген','гипоэхоген','кескин гипоэхоген'];
   const SH_R=['вертикальной ориентации («выше, чем шире»)','с неровным/нечётким контуром','с микрокальцинатами','с макрокальцинатами'],SH_U=['вертикал жойлашган («бўйи энидан катта»)','чегараси нотекис/ноаниқ','микрокальцинатлар билан','макрокальцинатлар билан'];
   const BLR={'ўнг':'В правой доле','чап':'В левой доле','бўйинча':'В перешейке'},BLU={'ўнг':'Ўнг бўлакда','чап':'Чап бўлакда','бўйинча':'Бўйинчада'};
   const src=(D.tugunlar||[]).map(t=>({t,d:dims(t.olcham)})).filter(x=>x.d);
   T.slice(0,3).forEach(t=>{const o=(src.find(x=>x.d.map(v=>Math.round(v)).join('×')===t.d.join('×'))||{t:{}}).t,tar=o.tarkib??2,ex=o.exo??0,sh=o.belgi||[],dd=t.d.join('×')+' мм';
     if(t.kista){RU.push(`${BLR[t.bolak]||'В железе'} — анэхогенное кистозное образование ${dd} с ровным контуром (ACR TI-RADS 1, доброкачественное)${t.yangi?', выявлено впервые':''}.`);UZ.push(`${BLU[t.bolak]||'Безда'} — ${dd} ли анэхоген киста, чегараси текис (ACR TI-RADS 1, хавфсиз)${t.yangi?', биринчи марта аниқланди':''}.`)}
     else{RU.push(`${BLR[t.bolak]||'В железе'} — узел ${dd}, ${TR_R[tar]}${tar?', '+EX_R[ex]:''}, ${sh.length?sh.map(i=>SH_R[i]).join(', '):'без подозрительных УЗ-признаков'} — ACR TI-RADS ${t.tr} (${TRN[t.tr][1]})${t.yangi?', выявлен впервые':''}.`);
       UZ.push(`${BLU[t.bolak]||'Безда'} — ${dd} ли ${TR_U[tar]}${tar?', '+EX_U[ex]:''} тугун, ${sh.length?sh.map(i=>SH_U[i]).join(', '):'шубҳали белгиларсиз'} — ACR TI-RADS ${t.tr} (${TRN[t.tr][0]})${t.yangi?', биринчи марта аниқланди':''}.`)}});
   if(T.length>3){RU.push(`Также определяются ещё ${T.length-3} мелких узла.`);UZ.push(`Яна ${T.length-3} та майда тугун бор.`)}
   if(!T.length){RU.push('Узловые образования не выявлены.');UZ.push('Тугунлар аниқланмади.')}
   if(D.limfa==='norma'){RU.push('Регионарные лимфоузлы не изменены.');UZ.push('Бўйин лимфа тугунлари ўзгармаган.')}
   else if(D.limfa==='katta'){RU.push('Шейные лимфоузлы увеличены, с сохранённой дифференцировкой (вероятно реактивные).');UZ.push('Бўйин лимфа тугунлари катталашган, тузилиши сақланган (реактив бўлиши мумкин).')}
   else if(D.limfa==='shubha'){RU.push('Шейные лимфоузлы с подозрительными признаками (округлая форма, утрата ворот, микрокальцинаты/кистозный компонент).');UZ.push('Бўйин лимфа тугунлари шубҳали (юмалоқ, дарвозаси йўқолган, микрокальцинат/кистоз).')}}
  const uz=UZ.join(' '),ru=RU.join(' ');
  // 2) тавсия
  const tu=[],tr=[];const tabT=T.filter(t=>t.tab&&!t.kista),nazT=T.filter(t=>t.naz&&!t.kista);
  if(tabT.length){tu.push('ТАБ: '+tabT.map(t=>`${BU[t.bolak]} тугуни (TI-RADS ${t.tr}, ${Math.round(t.m)} мм)`).join(', '));tr.push('ТАБ: '+tabT.map(t=>`узел ${BR[t.bolak]} (TI-RADS ${t.tr}, ${Math.round(t.m)} мм)`).join(', '))}
  if(D.limfa==='shubha'){tu.push('шубҳали лимфа тугунидан ТАБ (тиреоглобулин ювиндиси билан)');tr.push('ТАБ подозрительного лимфоузла (со смывом на тиреоглобулин)')}
  if(nazT.length&&!tabT.length){const mx=Math.max(...nazT.map(t=>t.tr));tu.push(`УЗИ назорати 12 ойда${mx===3?' (кейин 3 ва 5 йилда)':mx===5?' (5 йил ҳар йили)':' (кейин 2, 3, 5 йилда)'}`);tr.push(`УЗИ-контроль через 12 мес${mx===3?' (далее через 3 и 5 лет)':mx===5?' (ежегодно 5 лет)':' (далее через 2, 3, 5 лет)'}`)}
  if(real.length&&!tabT.length&&!nazT.length){tu.push('ТАБ ва махсус УЗИ назорати шарт эмас');tr.push('ТАБ не показана, специального УЗ-контроля не требуется')}
  if(cyst.length&&!real.length){tu.push('киста — ТАБ шарт эмас (катта бўлиб босса — пункция)');tr.push('киста — ТАБ не показана (при компрессии — пункция)')}
  /* 5.14: таҳлил аллақачон топширилган бўлса (D.lab) — тавсияда сўралмайди */
  const LB=D.lab||{},need=(arr)=>arr.filter(([,,k])=>LB[k]==null||LB[k]==='');const put=(arr,suf)=>{const a=need(arr);if(a.length){tu.push('гормонал кўрсаткичлар билан солиштириш: '+a.map(x=>x[0]).join(', ')+(suf?suf[0]:''));tr.push('сопоставить с гормональным профилем: '+a.map(x=>x[1]).join(', ')+(suf?suf[1]:''))}};
  const TSH=['ТТГ','ТТГ','tsh'],FT4=['эркин Т4','св. Т4','ft4'],TPO=['анти-ТПО','АТ-ТПО','tpo'],TRAB=['рТТГ га антитело','АТ к рТТГ','trab'],ESR=['ЭЧТ','СОЭ','esr'],CRP=['СРБ','СРБ','crp'];
  if(D.otkir){const a=need([ESR,CRP,TSH,FT4]);if(a.length){tu.push('лаборатор тасдиқлаш: '+a.map(x=>x[0]).join(', '));tr.push('лабораторное подтверждение: '+a.map(x=>x[1]).join(', '))}}
  else if(an.length||katta||kichik){const g=an.includes('qon')&&katta;put(g?[TSH,FT4,TPO,TRAB]:[TSH,FT4,TPO],g&&(LB.trab==null||LB.trab==='')?[' (қон оқими кучайган)',' (усиление кровотока)']:null)}
  if(real.length&&!D.otkir&&!an.length&&!katta)put([TSH]);
  const gU=katta&&real.length?'Диффуз-тугунли буқоқ':katta?'Диффуз буқоқ':real.length?(real.length>1?'Кўп тугунли буқоқ':'Бир тугунли буқоқ'):cyst.length?'Қалқонсимон без кистаси':null;
  return {buqoq_uz:gU,uz,ru,tavsiya_uz:[...new Set(tu)].join('; '),tavsiya_ru:[...new Set(tr)].join('; '),nom_uz:nU,nom_ru:nR,hajm:h!=null?Math.round(h*10)/10:null,katta,tirads:T.length?T[0].tr:null,tab:tabT.length>0}}
/* hisob(D): DOM сиз тўлиқ натижа (calc билан бир хил объект) — Next.js/React компонентидан: window.TIROID_USI = TiroidUSI.hisob(D) */
/* garmonik: hisob(D) да D.lab ҳам ҳисобга олинади (олдин фақат формадан ўқиларди — 11-файлдаги қабул шарти ўтмасди) */let LABOVR=null;
function hisob(D){D=D||{};const bak=JSON.stringify(S);try{JOVR=D.jins||null;LABOVR=D.lab&&typeof D.lab==='object'?D.lab:null;S.o=(D.ong||['','','']).map(x=>String(x??''));S.c=(D.chap||['','','']).map(x=>String(x??''));S.b=String(D.boyincha??'');S.ait={exo:+!!(D.ait||{}).exo,soxta:+!!(D.ait||{}).soxta,qon:+!!(D.ait||{}).qon};S.otkir=D.otkir?1:0;S.limfa=D.limfa||'';S.ru=D.ru!==false;
  S.tug=(D.tugunlar||[]).map(t=>({o:String(t.olcham||''),bolak:t.bolak||'ўнг',tar:t.tarkib??2,exo:t.exo??0,sh:t.belgi||[],avval:t.avval||''}));const r=calc();r.qator=`[УЗИ] Қалқонсимон без: ${r.qisqa} Хулоса: ${r.xulosa}${r.tavsiya?' Тавсия: '+r.tavsiya+'.':''}`;return r}
  finally{const b=JSON.parse(bak);Object.assign(S,b);JOVR=null;LABOVR=null}}
function labFromForm(){const L={};try{const g=n=>{const all=[...document.querySelectorAll(`[name="${n}"]`)];const e=all.find(x=>String(x.value||'').trim()!=='');return e?String(e.value).trim():''};{['tsh','ft4','tpo'].forEach(k=>{const v=g(k);if(v!=='')L[k]=v});const o=g('other');const m=o.match(/(?:рттг|trab|ттг\s*рецептор)[^:\d\n]{0,25}:?\s*(\d+[.,]?\d*)/i);if(m)L.trab=m[1];if(/(?:^|\n)\s*(ЭЧТ|СОЭ)\s*:/i.test(o))L.esr=1;if(/(?:^|\n)\s*СРБ\s*:/i.test(o))L.crp=1}}catch(e){}return L}
function dataFromState(){return {lab:LABOVR||labFromForm(),jins:jins(),ong:S.o,chap:S.c,boyincha:S.b,ait:S.ait,otkir:S.otkir,limfa:S.limfa,tugunlar:S.tug.map(t=>({olcham:t.o,bolak:t.bolak,tarkib:t.tar,exo:t.exo,belgi:t.sh,avval:t.avval}))}}
function calc(){
  const lob=a=>{let d=a.map(num);if(!d.every(Boolean))return null;if(Math.max(...d)<=8)d=d.map(x=>x*10);return {d,v:d[0]*d[1]*d[2]*0.479/1000}};          // бўлак: учаласи ≤8 бўлса — см
  const o=lob(S.o),c=lob(S.c),h=(o?o.v:0)+(c?c.v:0),nr=jins()==='erkak'?25:18,big=o&&c&&h>nr;
  const ait=Object.values(S.ait).filter(Boolean).length;
  const T=S.tug.map(t=>{const d=dims(t.o);const m=d?Math.max(...d):0;const r=tirads(t);return {...t,d,m,...r,tv:tav(r.tr,m)}}).filter(t=>t.d);
  const Q=[];
  const L=(n,x)=>x?`${n} ${x.d.map(v=>Math.round(v)).join('×')} мм`:'';
  const lb=[L('ўнг',o),L('чап',c),num(S.b)?`бўйинча ${f(num(S.b)<1?num(S.b)*10:num(S.b))} мм`:''].filter(Boolean);
  if(lb.length)Q.push(lb.join(', ')+(o&&c?`, ҳажм ${f(h)} мл${big?' (катталашган)':''}`:''));
  const ap=AIT.filter(([k])=>S.ait[k]).map(([,t])=>t);
  if(ap.length)Q.push('паренхимада диффуз ўзгаришлар: '+ap.join(', '));/* 5.14.1: УЗИ касаллик номини қўймайди */
  else Q.push('тузилиши бир хил');
  Q.push(S.otkir?'⚠ оғриқли ноаниқ гипоэхоген ўчоқлар — ярим ўткир тиреоидит шубҳаси':'ўткир тиреоидит белгилари йўқ');
  T.forEach(t=>Q.push(`${t.bolak} бўлакда тугун ${t.d.map(v=>f(v/10)).join('×')} см${t.avval==='ha'?' (олдин ҳам бор)':t.avval==='yoq'?' (янги)':''}, ${TAR[t.tar][0]}${t.tar?', '+EXO[t.exo][0]+'эхоген':''}${t.sh.length?', '+t.sh.map(i=>SH[i][0]).join(', '):''} — TI-RADS ${t.tr}${t.tv?', '+t.tv:''}`));
  if(!T.length)Q.push('тугун йўқ');
  /* 5.14.3: ўлчамлар қатори рус тилида */
  const QR=[],LR=(n,x)=>x?`${n} ${x.d.map(v=>Math.round(v)).join('×')} мм`:'';const lr=[LR('правая доля',o),LR('левая доля',c),num(S.b)?`перешеек ${f(num(S.b)<1?num(S.b)*10:num(S.b))} мм`:''].filter(Boolean);
  if(lr.length)QR.push(lr.join(', ')+(o&&c?`, объём ${f(h)} мл${big?' (увеличен)':''}`:''));
  const apR={exo:'снижение эхогенности',soxta:'псевдоузлы',qon:'усиление кровотока'};const aR2=AIT.filter(([k])=>S.ait[k]).map(([k])=>apR[k]);
  /* 5.15.5: рус Word да ўлчамлар қатори — фақат ўлчамлар; тасвир ЗАКЛЮЧЕНИЕ да */

  const mx=T.reduce((a,t)=>!a||t.tr>a.tr||(t.tr===a.tr&&t.m>a.m)?t:a,null);
  const X=xulosa(dataFromState());
  return {ru:!!S.ru,qisqa_ru:QR.join('; ').replace(/^./,x=>x.toUpperCase())+'.',xulosa:X.uz,xulosa_ru:X.ru,tavsiya:X.tavsiya_uz,tavsiya_ru:X.tavsiya_ru,qisqa:Q.join('; ').replace(/^./,x=>x.toUpperCase())+'.',hajm:o&&c?Math.round(h*10)/10:null,tirads:mx?mx.tr:null,tugun_mm:mx?Math.round(mx.m):null,
    kop_tugun:T.length>1,ait:ait>=2,tab:T.some(t=>t.tv==='ТАБ тавсия'),otkir:!!S.otkir,T}}
const MK='[УЗИ]';
function sync(){const has=S.on&&(S.o.some(Boolean)||S.c.some(Boolean)||S.tug.some(t=>dims(t.o))||Object.values(S.ait).some(Boolean)||S.otkir||S.limfa);const r=calc();window.TIROID_USI=has?r:null;
  const ta=document.querySelector(window.USI_TARGET||'textarea[name="other"]');
  if(ta){const line=`${MK} Қалқонсимон без: ${r.qisqa} Хулоса: ${r.xulosa}${r.tavsiya?' Тавсия: '+r.tavsiya+'.':''}`;
    let nv;if(ta.tagName==='INPUT'){const base=ta.value.replace(/\s*\|?\s*\[УЗИ\].*$/,'').trim();nv=has?(base?base+' | ':'')+line:base}   // бир қаторли майдон (масалан «Объектив»)
    else{const rest=ta.value.split('\n').filter(l=>!l.startsWith(MK)).join('\n').trim();nv=(has?line+'\n':'')+rest}
    if(nv!==ta.value)tzSetVal(ta,nv)}
  const pv=document.getElementById('usiPrev');if(pv)pv.innerHTML=has?`<div><b>Ўлчамлар:</b> ${A(r.qisqa)}</div><div style="margin-top:6px;font-size:14px"><b>ХУЛОСА:</b> ${A(r.xulosa)}</div>${r.tavsiya?`<div style="margin-top:3px"><b>Тавсия:</b> ${A(r.tavsiya)}.</div>`:''}<details style="margin-top:6px"><summary class="hint">Заключение (рус)</summary><div><b>ЗАКЛЮЧЕНИЕ:</b> ${A(r.xulosa_ru)}</div>${r.tavsiya_ru?`<div><b>Рекомендовано:</b> ${A(r.tavsiya_ru)}.</div>`:''}</details><div style="margin-top:6px"><button type="button" id="usiCpU">📋 Хулосадан нусха</button> <button type="button" id="usiCpR">📋 Копия (рус)</button></div>`:'<span style="color:#888">Ўлчамларни ёзинг — бланка қатори ўзи тузилади</span>';
  const cp=(id,t)=>{const b=document.getElementById(id);if(b)b.onclick=()=>{try{navigator.clipboard.writeText(t);b.textContent='✓ нусха олинди'}catch(e){}}};
  if(has){cp('usiCpU',`ХУЛОСА: ${r.xulosa}${r.tavsiya?'\nТавсия: '+r.tavsiya+'.':''}`);cp('usiCpR',`ЗАКЛЮЧЕНИЕ: ${r.xulosa_ru}${r.tavsiya_ru?'\nРекомендовано: '+r.tavsiya_ru+'.':''}`)}
  try{document.dispatchEvent(new CustomEvent('tiroid-usi',{detail:r}))}catch(e){}}
const chip=(on,label,attr)=>`<button type="button" ${attr} style="padding:3px 9px;border-radius:14px;font-size:13px;margin:2px;${on?'background:var(--brand,#0B6B4A);color:#fff;border-color:var(--brand,#0B6B4A)':''}">${A(label)}</button>`;
const box3=(k)=>['эни','қалинлиги','узунлиги'].map((p,i)=>`<input data-usl="${k}${i}" value="${A(S[k][i])}" placeholder="${p}" inputmode="decimal" style="width:74px">`).join('×');
function draw(){const box=document.getElementById('usiBox');if(!box)return;
  if(!S.on){box.innerHTML='';return}
  box.innerHTML=`<div style="border:1.5px solid var(--brand,#0B6B4A);border-radius:12px;padding:10px 12px;margin-top:8px">
   <div class="hint" style="margin-bottom:4px">мм ёки см — фарқи йўқ</div>
   <div style="display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center"><span>Ўнг ${box3('o')}</span><span>Чап ${box3('c')}</span><span>Бўйинча <input data-usb placeholder="мм" value="${A(S.b)}" inputmode="decimal" style="width:60px"></span></div>
   <div style="margin-top:8px"><b style="font-size:13px">АИТ белгилари:</b> ${AIT.map(([k,t])=>chip(S.ait[k],t,`data-usa="${k}"`)).join('')}</div>
   <div><b style="font-size:13px">Ўткир тиреоидит:</b> ${chip(!S.otkir,'белгилари йўқ','data-uso="0"')}${chip(S.otkir,'оғриқли ноаниқ ўчоқлар бор','data-uso="1"')}</div>
   <div><b style="font-size:13px">Бўйин лимфа тугунлари:</b> ${[['norma','ўзгармаган'],['katta','катталашган'],['shubha','шубҳали (юмалоқ, микрокальцинат, кистоз)']].map(([k,t])=>chip(S.limfa===k,t,`data-usly="${k}"`)).join('')}</div>
   ${S.tug.map((t,k)=>{const r=tirads(t),d=dims(t.o);return `<div style="border:1px solid #ddd;border-radius:10px;padding:6px 8px;margin-top:8px">
     <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center"><b>Тугун ${k+1}</b><input data-ust="${k}" value="${A(t.o)}" placeholder="2×2 ёки 20×18" style="width:120px">
      ${['ўнг','чап','бўйинча'].map(b=>chip(t.bolak===b,b,`data-usn="${k}" data-f="bolak" data-v="${b}"`)).join('')}
      ${d?`<b style="color:${r.tr>=4?'#b42318':'inherit'}">TI-RADS ${r.tr}</b> ${A(tav(r.tr,Math.max(...d)))}`:''}<button type="button" data-usd="${k}" style="margin-left:auto">✕</button></div>
     <div>${TAR.map((x,i)=>chip(t.tar===i,x[0],`data-usn="${k}" data-f="tar" data-v="${i}"`)).join('')} · ${EXO.map((x,i)=>chip(t.exo===i,x[0],`data-usn="${k}" data-f="exo" data-v="${i}"`)).join('')}</div>
     <div><span class="hint">Шубҳали:</span> ${SH.map((x,i)=>chip(t.sh.includes(i),x[0],`data-usn="${k}" data-f="sh" data-v="${i}"`)).join('')} · <span class="hint">Олдин бормиди:</span> ${chip(t.avval==='ha','ҳа',`data-usn="${k}" data-f="avval" data-v="ha"`)}${chip(t.avval==='yoq','йўқ (янги)',`data-usn="${k}" data-f="avval" data-v="yoq"`)}</div></div>`}).join('')}
   <div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap"><button type="button" id="usiAdd">+ Тугун</button><button type="button" id="usiOff">Олиб ташлаш</button><label style="margin-left:auto;font-size:13px;cursor:pointer" title="Word бланкада УЗИ блоки рус тилида чиқади (ташхис ва даво ўзбекча қолади)"><input type="checkbox" id="usiRu" style="width:auto;margin-right:4px" ${S.ru?'checked':''}>УЗИ заключение — рус тилида (Word)</label></div>
   <div id="usiPrev" style="margin-top:8px;padding:8px;background:#F3FAF6;border-radius:8px;font-size:13px"></div></div>`;
  bind();sync()}
function bind(){const box=document.getElementById('usiBox');const later=()=>setTimeout(()=>{const a=document.activeElement;if(a&&box.contains(a)&&a.tagName==='INPUT')sync();else draw()},0);/* 5.14: кейинги майдонга ўтганда фокус йўқолмайди */
  box.querySelectorAll('[data-usl]').forEach(e=>e.onchange=()=>{const k=e.dataset.usl;S[k[0]][+k[1]]=e.value.trim();later()});
  const bb=box.querySelector('[data-usb]');if(bb)bb.onchange=()=>{S.b=bb.value.trim();later()};
  box.querySelectorAll('[data-usa]').forEach(e=>e.onclick=()=>{const k=e.dataset.usa;S.ait[k]=S.ait[k]?0:1;draw()});
  box.querySelectorAll('[data-uso]').forEach(e=>e.onclick=()=>{S.otkir=+e.dataset.uso;draw()});
  box.querySelectorAll('[data-usly]').forEach(e=>e.onclick=()=>{S.limfa=S.limfa===e.dataset.usly?'':e.dataset.usly;draw()});
  box.querySelectorAll('[data-ust]').forEach(e=>e.onchange=()=>{S.tug[+e.dataset.ust].o=e.value.trim();later()});
  box.querySelectorAll('[data-usn]').forEach(e=>e.onclick=()=>{const t=S.tug[+e.dataset.usn],fld=e.dataset.f,v=e.dataset.v;
    if(fld==='sh'){const i=+v;t.sh=t.sh.includes(i)?t.sh.filter(x=>x!==i):[...t.sh,i]}else if(fld==='avval')t.avval=t.avval===v?'':v;else t[fld]=fld==='bolak'?v:+v;draw()});
  box.querySelectorAll('[data-usd]').forEach(e=>e.onclick=()=>{S.tug.splice(+e.dataset.usd,1);draw()});
  const a=document.getElementById('usiAdd');if(a)a.onclick=()=>{S.tug.push(newT());draw()};
  const ru=document.getElementById('usiRu');if(ru)ru.onchange=()=>{S.ru=ru.checked;sync()};
  const o=document.getElementById('usiOff');if(o)o.onclick=()=>{S.on=false;S.o=['','',''];S.c=['','',''];S.b='';S.ait={exo:0,soxta:0,qon:0};S.otkir=0;S.limfa='';S.tug=[];draw();sync()}}
function mount(){if(document.getElementById('usiBtn'))return;
  const anchor=document.querySelector(window.USI_MOUNT||'textarea[name="other"]');if(!anchor)return;
  const host=anchor.closest('label')||anchor;const w=document.createElement('div');
  w.innerHTML=`<button type="button" id="usiBtn" style="margin-top:8px;border-color:var(--brand,#0B6B4A);color:var(--brand,#0B6B4A);font-weight:700">🦋 Қалқонсимон без — УЗИ кўрик</button><div id="usiBox"></div>`;
  host.parentNode.insertBefore(w,host);
  document.getElementById('usiBtn').onclick=()=>{S.on=!S.on;draw();sync()}}
// 4.3: «[УЗИ] Қалқонсимон без: …» қаторидан маълумотни қайта тиклаш (саҳифа қайта очилганда, қабул сақланганда, қўлда ёзилганда)
function fromText(t){t=String(t||'');const i=t.search(/\[УЗИ\]|Қалқонсимон без \(УЗИ|УЗИ[^:\n]{0,20}қалқонсимон/i);if(i<0)return null;const line=t.slice(i).split('\n')[0];
  const nm=x=>+String(x).replace(',','.');const h=line.match(/ҳажм[иа]?\s*(\d+(?:[.,]\d+)?)\s*мл/i);
  const T=[...line.matchAll(/тугун[иа]?\s*(\d+(?:[.,]\d+)?(?:\s*[×xх*]\s*\d+(?:[.,]\d+)?){0,2})\s*(см|мм)/gi)].map(m=>{const v=m[1].split(/\s*[×xх*]\s*/).map(nm);return Math.max(...v)*(m[2].toLowerCase()==='см'?10:1)});
  const TR=[...line.matchAll(/TI-?RADS\s*(\d)/gi)].map(m=>+m[1]);const tug=/тугун йўқ/i.test(line)?[]:T;
  const xm=line.match(/Хулоса:\s*(.*?)(?:\s*Тавсия:\s*(.*?)\.?)?$/);
  return {xulosa:xm?xm[1].trim():'',tavsiya:xm&&xm[2]?xm[2].trim():'',qisqa:line.replace(/^.*?Қалқонсимон без[^:]*:\s*/i,'').replace(/\s*Хулоса:.*$/,'').trim(),hajm:h?nm(h[1]):null,tirads:TR.length?Math.max(...TR):null,tugun_mm:tug.length?Math.round(Math.max(...tug)):null,
    kop_tugun:tug.length>1,ait:/АИТ га хос|аутоиммун тиреоидит/i.test(line)||['эхогенлик пасайган','сохта тугунлар','қон оқими кучайган'].filter(w=>line.includes(w)).length>=2,tab:/ТАБ тавсия/i.test(line),otkir:/ярим ўткир тиреоидит шубҳаси/i.test(line),matndan:true}}
window.TiroidUSI={fromText,mount,calc,xulosa,hisob,dataFromState,draw,sync,state:S,reset(){S.on=false;S.o=['','',''];S.c=['','',''];S.b='';S.ait={exo:0,soxta:0,qon:0};S.otkir=0;S.limfa='';S.tug=[];draw();sync()}};
function usiNow(){if(window.TIROID_USI)return window.TIROID_USI;try{const t=[...document.querySelectorAll('textarea,input[type=text],input:not([type])')].filter(e=>!e.closest('#out,#usiBox')).map(e=>e.value).join('\n');return fromText(t)}catch(e){return null}}
window.usiWord=function(run,P,HD){const r=usiNow();if(!r)return [];if(r.ru&&r.xulosa_ru)return [P([run('Щитовидная железа (УЗИ), размеры: ',{b:true}),run(r.qisqa_ru)],{before:2,after:2}),P([run('ЗАКЛЮЧЕНИЕ: ',{b:true}),run(r.xulosa_ru+(r.tavsiya_ru?' Рекомендовано: '+r.tavsiya_ru+'.':''))],{before:0,after:4})];const o=[P([run('Қалқонсимон без (УЗИ кўрик): ',{b:true}),run(r.qisqa)],{before:2,after:2})];if(r.xulosa)o.push(P([run('Хулоса: ',{b:true}),run(r.xulosa+(r.tavsiya?' Тавсия: '+r.tavsiya+'.':''))],{before:0,after:4}));return o};
if(typeof render==='function'){const _r=render;render=function(){_r.apply(this,arguments);try{const r=usiNow();const o=document.getElementById('out');
  if(r&&o){const h=r.ru&&r.xulosa_ru?`<div style="margin:6px 0"><b>Щитовидная железа (УЗИ):</b> ${A(r.qisqa_ru)}<br><b>ЗАКЛЮЧЕНИЕ:</b> ${A(r.xulosa_ru)}${r.tavsiya_ru?` <b>Рекомендовано:</b> ${A(r.tavsiya_ru)}.`:''}</div>`:`<div style="margin:6px 0"><b>Қалқонсимон без (УЗИ кўрик):</b> ${A(r.qisqa)}${r.xulosa?`<br><b>Хулоса:</b> ${A(r.xulosa)}${r.tavsiya?` <b>Тавсия:</b> ${A(r.tavsiya)}.`:''}`:''}</div>`;
    const dx=[...o.querySelectorAll('.sec')].find(x=>/Ташхис|ТАШХИС/.test((x.querySelector('h3')||{}).textContent||''))||o.querySelector('.main-dx');if(dx)dx.insertAdjacentHTML('beforebegin',h);else o.insertAdjacentHTML('afterbegin',h)}}catch(e){}}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);else mount();
})();
