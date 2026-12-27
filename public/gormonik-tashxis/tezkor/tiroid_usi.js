/* 5.15.1: React/Next.js бошқарадиган майдонларга ёзиш — оддий .value= React ҳолатини янгиламайди */
window.tzSetVal=window.tzSetVal||function(el,v){if(!el)return;const pr=el.tagName==='TEXTAREA'?HTMLTextAreaElement.prototype:el.tagName==='SELECT'?HTMLSelectElement.prototype:HTMLInputElement.prototype;const d=Object.getOwnPropertyDescriptor(pr,'value');if(d&&d.set)d.set.call(el,v);else el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}))};
/* ===== ҚАЛҚОНСИМОН БЕЗ — УЗИ КЎРИК (v4 / 5.16.0: паренхима — тузилиш, эхогенлик, контур, ЦДК; қисқа заключение. Олдин: v3.1 / 5.14.1: тасвирий қисқа хулоса ва тавсия, 01.12.2026) =====
   Шифокор: 6–7 та ўлчам + тугун ўлчами + бир неча белги. Қолганини дастур ўзи ёзади.
   Бу УЗИ хулосаси эмас — даво бланкасида битта қатор.
   Созлаш (tezkor_adapter.js): window.USI_MOUNT — тугма қаерда; window.USI_TARGET — қатор ёзиладиган textarea.
   Натижа: window.TIROID_USI = {qisqa, tirads, tugun_mm, kop_tugun, hajm, ait, tab, otkir}
   Word: window.usiWord(run,P,HD) — битта қатор. */
(function(){
/* garmonik: «русча» танлови браузерда эмас — қабул билан базада (X.usi.ru); одатий — русча (5.15.5) */const S={ru:true,on:false,o:['','',''],c:['','',''],b:'',ait:{exo:0,soxta:0,qon:0},par:{str:'',exo:'',kont:'',qon:'',soxta:0},otkir:0,limfa:'',tug:[]};
/* 5.16.0: паренхима — касаллик номисиз 4 белги (тузилиш, эхогенлик, контур, ЦДК) + сохта тугунлар. Эски D.ait ҳам қабул қилинади */
const P0=()=>({str:'',exo:'',kont:'',qon:'',soxta:0});
const parOf=D=>{const p={...P0(),...(D&&D.par||{})};const a=(D&&D.ait)||{};if(a.exo&&!p.exo)p.exo='past';if(a.soxta)p.soxta=1;if(a.qon&&!p.qon)p.qon='kuchli';if((a.exo||a.soxta||a.qon)&&!p.str&&!(D&&D.par))p.str='notekis'/* фақат эски API (D.ait) учун */;return p};
const aitOf=p=>({exo:p.exo==='past'?1:0,soxta:p.soxta?1:0,qon:p.qon==='kuchli'?1:0});
const difOf=p=>p.str==='notekis'||p.exo==='past'||p.exo==='yuqori'||p.kont==='notekis'||!!p.soxta||p.qon==='kuchli';
const FR=p=>[p.kont==='notekis'&&'неровные контуры',p.str==='notekis'&&'диффузно неоднородная структура',p.exo==='past'&&'сниженная эхогенность',p.exo==='yuqori'&&'повышенная эхогенность',p.soxta&&'псевдоузловые изменения',p.qon==='kuchli'&&'усиление кровотока при ЦДК'].filter(Boolean);
const FU=p=>[p.kont==='notekis'&&'контури нотекис',p.str==='notekis'&&'тузилиши диффуз нотекис',p.exo==='past'&&'эхогенлиги пасайган',p.exo==='yuqori'&&'эхогенлиги ошган',p.soxta&&'сохта тугунлар',p.qon==='kuchli'&&'ЦДК да қон оқими кучайган'].filter(Boolean);
const AIT=[['exo','эхогенлик пасайган'],['soxta','сохта тугунлар (псевдотугун)'],['qon','қон оқими кучайган']];
const f=x=>String(Math.round(x*10)/10).replace('.',',');
const A=s=>String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const num=s=>{const v=+String(s||'').replace(',','.');return v>0?v:null};
// тугун ўлчами: «см»/«мм» ёзилса — шу; 6 дан катта сон бор (13,8) — мм; ўнлик сон бор (1,3) — см; бутун сонлар 1–3 — см; бошқа бутун сонлар (7, 10, 13) — мм
const dims=s=>{const t=String(s||'').toLowerCase().replace(/,/g,'.');const n=t.match(/\d+(\.\d+)?/g);if(!n)return null;let v=n.slice(0,3).map(Number);
  const cm=/см|cm/.test(t)?true:/мм|mm/.test(t)?false:(Math.max(...v)<=6&&(v.some(x=>!Number.isInteger(x))||Math.max(...v)<=3))/* 5.12.2: 13,8×16,1 — 6 дан катта бўлса мм */;if(cm)v=v.map(x=>Math.round(x*100)/10);return v};
let JOVR=null;const jins=()=>{if(JOVR)return JOVR;try{return (typeof val==='function'?val('sex'):'')==='эркак'?'erkak':'ayol'}catch(e){return 'ayol'}};
// ACR TI-RADS — қисқартирилган: таркиб + эхогенлик + шубҳали белгилар
/* 5.17.0: ACR TI-RADS 2017 тўлиқ — губкасимон (0, бошқа балл қўшилмайди), периферик кальцинат (2), без ташқарисига чиқиш (3) */
const TAR=[['кистоз',0],['аралаш',1],['солид',2],['губкасимон',0]],EXO=[['изо/гипер',1],['гипо',2],['кескин гипо',3]],SH=[['баланд>кенг',3],['нотекис чегара',2],['микрокальцинат',3],['макрокальцинат',1],['периферик кальцинат',2],['без ташқарисига чиқади',3]];
const newT=()=>({o:'',bolak:'ўнг',tar:2,exo:0,sh:[],avval:''});
function tirads(t){if(t.tar===0||t.tar===3)return {b:0,tr:1};const b=TAR[t.tar][1]+EXO[t.exo][1]+t.sh.reduce((a,i)=>a+SH[i][1],0);return {b,tr:b<=2?2:b===3?3:b<=6?4:5}}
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
  const PP=parOf(D),A3=aitOf(PP),dif=difOf(PP),an=dif?['d']:[];
  const BU={'ўнг':'ўнг бўлак','чап':'чап бўлак','бўйинча':'бўйинча'},BR={'ўнг':'правой доли','чап':'левой доли','бўйинча':'перешейка'};
  const T=(D.tugunlar||[]).map(t=>{const d=dims(t.olcham);if(!d)return null;const tt={tar:t.tarkib??2,exo:t.exo??0,sh:t.belgi||[]};const r=tirads(tt);const m=Math.max(...d);const R=ACR[r.tr];
     return {d:d.map(v=>Math.round(v)),m,tr:r.tr,kista:tt.tar===0,bolak:t.bolak||'ўнг',tab:!!(R&&m>=R[0])||(t.belgi||[]).includes(5)/* 5.17.0: без ташқарисига чиқиш — ўлчамдан қатъи назар */,naz:!!(R&&m>=R[1]&&m<R[0])&&!(t.belgi||[]).includes(5),ete:(t.belgi||[]).includes(5),yangi:t.avval==='yoq'}}).filter(Boolean)
     .sort((a,b)=>b.tr-a.tr||b.m-a.m);
  const real=T.filter(t=>!t.kista),cyst=T.filter(t=>t.kista);
  /* 5.15.5: ЭКСПЕРТ ДАРАЖАСИДАГИ ҚИСҚА ХУЛОСА — 2–4 жумла: ҳажм → паренхима → тугунлар → лимфа тугунлари. Касаллик номисиз (тасвирий) */
  let nU,nR;if(katta){nU='Қалқонсимон без диффуз катталашган';nR='Диффузное увеличение щитовидной железы'}else if(kichik){nU='Қалқонсимон без ҳажми кичрайган';nR='Уменьшение объёма щитовидной железы'}else{nU='Қалқонсимон без ўлчами нормада';nR='Размеры щитовидной железы в норме'}
  const RU=[],UZ=[];
  /* 5.23: ЗАКЛЮЧЕНИЕ — УЗИ мутахассиси услубида (синдромал хулоса): «Эхо-признаки АИТ», «Многоузловой зоб», «Диффузный зоб»; белгилар қавсда. Тавсифий белгилар фақат асос сифатида */
  const hv=h!=null?fr(h):null,fR=FR(PP),fU=FU(PP);
  const aitP=!D.otkir&&((PP.exo==='past'&&(PP.str==='notekis'||!!PP.soxta||PP.kont==='notekis'))||(!!PP.soxta&&PP.str==='notekis'));
  const qonK=PP.qon==='kuchli';
  const TR_R=['кистозный','солидно-кистозный','солидный','губчатый'],TR_U=['кистоз','солид-кистоз','солид','губкасимон'],EX_R=['изо-/гиперэхогенный','гипоэхогенный','выраженно гипоэхогенный'],EX_U=['изо/гиперэхоген','гипоэхоген','кескин гипоэхоген'];
  const SH_R=['«выше, чем шире»','неровный контур','микрокальцинаты','макрокальцинаты','периферическая кальцинация','экстратиреоидное распространение'],SH_U=['«бўйи энидан катта»','чегараси нотекис','микрокальцинат','макрокальцинат','периферик кальцинат','без ташқарисига чиқади'];
  const BLR={'ўнг':'правой доли','чап':'левой доли','бўйинча':'перешейка'},BLU={'ўнг':'ўнг бўлак','чап':'чап бўлак','бўйинча':'бўйинча'};
  const src=(D.tugunlar||[]).map(t=>({t,d:dims(t.olcham)})).filter(x=>x.d);
  const nd=t=>{const sx=src.find(x=>x.d.map(v=>Math.round(v)).join('×')===t.d.join('×'))||{t:{}},o=sx.t,tar=o.tarkib??2,ex=o.exo??0,sh=o.belgi||[],dd=(sx.d&&(Math.max(...sx.d)<10||sx.d.some(v=>v%1))?sx.d.map(v=>fr(v)):t.d).join('×')+' мм';
    if(t.kista)return [`киста ${BLR[t.bolak]||''} ${dd} — TI-RADS 1${t.yangi?', впервые':''}`.replace('  ',' '),`${BLU[t.bolak]||'без'} кистаси ${dd} — TI-RADS 1${t.yangi?', янги':''}`];
    return [`узел ${BLR[t.bolak]||''} ${dd} (${TR_R[tar]}${tar===1||tar===2?', '+EX_R[ex]:''}${sh.length?'; '+sh.map(i=>SH_R[i]).join(', '):''}) — TI-RADS ${t.tr}${t.yangi?', впервые':''}`.replace('  ',' '),
      `${BLU[t.bolak]||'без'} тугуни ${dd} (${TR_U[tar]}${tar===1||tar===2?', '+EX_U[ex]:''}${sh.length?'; '+sh.map(i=>SH_U[i]).join(', '):''}) — TI-RADS ${t.tr}${t.yangi?', янги':''}`]};
  let volSaid=false;const volR=()=>{volSaid=true;return katta?`объём увеличен — ${hv} мл (норма ${D.jins==='erkak'?'для мужчин':'для женщин'} до ${nr} мл)`:kichik?`объём уменьшен — ${hv} мл`:`объём в норме — ${hv} мл`},
    volU=()=>katta?`ҳажми катталашган — ${hv} мл (норма ${nr} мл гача)`:kichik?`ҳажми кичрайган — ${hv} мл`:`ҳажми нормада — ${hv} мл`;
  /* 5.24.2: ЗАКЛЮЧЕНИЕ — фақат стандарт рўйхатдан БИТТА жумла (УЗИ шифокори услуби) + TI-RADS ўнг/чап + ТАПБ кўрсатмаси.
     Тасвир (белгилар, тугунлар) — «описание» қаторида (tasvir_ru). «АИТ» ташхиси УЗИ хулосасида ЁЗИЛМАЙДИ — «по типу аутоиммунного генеза».
     Аутоиммун генез: ЦДК да қон оқими кучайган ЁКИ эхогенлик пасайган + (нотекис структура / сохта тугун / нотекис контур). */
  const allOk=!dif&&!D.otkir&&!T.length&&D.limfa!=='shubha'&&D.limfa!=='katta'&&!katta&&!kichik;
  const aiG=!D.otkir&&(qonK||aitP);
  const trS=b=>{const x=T.filter(t=>t.bolak===b);return x.length?Math.max(...x.map(t=>t.tr)):0};
  const trTxt=T.length?` TI-RADS ${trS('ўнг')}/${trS('чап')}${T.some(t=>t.bolak==='бўйинча')?` (перешеек ${trS('бўйинча')})`:''}`:'';
  const tabB=T.some(t=>t.tab&&!t.kista);
  let k;
  if(allOk)k=0;else if(D.otkir)k=9;else if(real.length>1)k=(katta||dif)?7:6;else if(real.length===1)k=(katta||dif)?7:5;
  else if(cyst.length&&!katta&&!dif)k=8;else if(kichik)k=10;else if(katta)k=aiG?4:3;else if(dif)k=aiG?2:1;else k=0;
  const STR=[['Эхографических изменений щитовидной железы не выявлено','Қалқонсимон безда эхографик ўзгаришлар йўқ'],
   ['Эхопризнаки диффузных изменений щитовидной железы','Қалқонсимон безда диффуз ўзгаришлар эхо-белгилари'],
   ['Эхопризнаки диффузных изменений щитовидной железы по типу аутоиммунного генеза','Қалқонсимон безда аутоиммун генездаги диффуз ўзгаришлар эхо-белгилари'],
   ['Эхопризнаки диффузного зоба','Диффуз буқоқ эхо-белгилари'],
   ['Эхопризнаки диффузного зоба по типу аутоиммунного генеза','Аутоиммун генездаги диффуз буқоқ эхо-белгилари'],
   ['Эхопризнаки узлового зоба','Тугунли буқоқ эхо-белгилари'],
   ['Эхопризнаки многоузлового зоба','Кўп тугунли буқоқ эхо-белгилари'],
   ['Эхопризнаки диффузно-узлового зоба','Диффуз-тугунли буқоқ эхо-белгилари'],
   [cyst.length>1?'Эхопризнаки кист щитовидной железы':'Эхопризнаки кисты щитовидной железы',cyst.length>1?'Қалқонсимон без кисталари эхо-белгилари':'Қалқонсимон без кистаси эхо-белгилари'],
   ['Эхопризнаки подострого тиреоидита','Ярим ўткир тиреоидит эхо-белгилари'],
   [aiG?'Эхопризнаки уменьшения объёма щитовидной железы по типу аутоиммунного генеза':'Эхопризнаки гипоплазии щитовидной железы',aiG?'Аутоиммун генездаги қалқонсимон без ҳажми кичрайиши эхо-белгилари':'Қалқонсимон без гипоплазияси эхо-белгилари']];
  let [cR,cU]=STR[k];if(k===7&&aiG){cR+=' на фоне изменений по типу аутоиммунного генеза';cU=cU.replace(' эхо-белгилари','')+' (аутоиммун генездаги ўзгаришлар фонида) эхо-белгилари'}
  /* garmonik: ўлчам киритилмаган (ёки битта бўлак ўлчанган) бўлса «изменений не выявлено» ёзилмайди */
  if(k===0&&h==null){if(vo!=null||vc!=null){cR='Измерена одна доля — объём щитовидной железы не рассчитан';cU='Битта бўлак ўлчанган — без ҳажми ҳисобланмади'}else{cR='Размеры щитовидной железы не указаны';cU='Қалқонсимон без ўлчамлари киритилмаган'}}
  nR=cR;nU=cU;
  RU.push(`${cR}.${trTxt}${tabB?' (показание к ТАПБ)':''}`.replace('..','.'));UZ.push(`${cU}.${trTxt}${tabB?' (ТАБ кўрсатма)':''}`.replace('..','.'));
  if(D.limfa==='katta'){RU.push('Реактивные шейные лимфоузлы.');UZ.push('Бўйин лимфа тугунлари реактив катталашган.')}
  else if(D.limfa==='shubha'){RU.push('Шейные лимфоузлы с подозрительными эхопризнаками.');UZ.push('Бўйин лимфа тугунларида шубҳали эхо-белгилар.')}
  /* тасвир (описание) — ЗАКЛЮЧЕНИЕ дан алоҳида */
  const tasR=[],tasU=[];if(fR.length){tasR.push(fR.join(', '))}else if(hv)tasR.push('структура однородная');if(fU.length)tasU.push(fU.join(', '));else if(hv)tasU.push('тузилиши бир хил');
  T.forEach(t=>{const x=nd(t);tasR.push(x[0]);tasU.push(x[1])});
  /* 5.23: ўлчам назорати — тугун бўлакдан катта бўлиши мумкин эмас (51×54 мм тугун 50 мм бўлакда) */
  const lobMax={'ўнг':Math.max(...(D.ong||[]).map(num).filter(Boolean).map(x=>x<=8?x*10:x),0),'чап':Math.max(...(D.chap||[]).map(num).filter(Boolean).map(x=>x<=8?x*10:x),0)};
  const xato=T.filter(t=>lobMax[t.bolak]>0&&t.m>lobMax[t.bolak]+2).map(t=>`${BLU[t.bolak]} тугуни ${t.d.join('×')} мм бўлакнинг ўзидан (${Math.round(lobMax[t.bolak])} мм) катта — ўлчамни текширинг (мм/см?)`);
  const uz=UZ.join(' '),ru=RU.join(' ');
  // 2) тавсия
  const tu=[],tr=[];const tabT=T.filter(t=>t.tab&&!t.kista),nazT=T.filter(t=>t.naz&&!t.kista);
  if(tabT.length){tu.push('ТАБ: '+tabT.map(t=>`${BU[t.bolak]} тугуни (TI-RADS ${t.tr}, ${Math.round(t.m)} мм)`).join(', '));tr.push('ТАБ: '+tabT.map(t=>`узел ${BR[t.bolak]} (TI-RADS ${t.tr}, ${Math.round(t.m)} мм)`).join(', '))}
  if(tabT.some(t=>t.ete)){tu.push('без ташқарисига чиқиш — онколог/эндокрин жарроҳ кўриги');tr.push('экстратиреоидное распространение — консультация онколога/эндокринного хирурга')}
  if(D.limfa==='shubha'){tu.push('шубҳали лимфа тугунидан ТАБ (тиреоглобулин ювиндиси билан)');tr.push('ТАБ подозрительного лимфоузла (со смывом на тиреоглобулин)')}
  if(nazT.length&&!tabT.length){const mx=Math.max(...nazT.map(t=>t.tr));tu.push(`УЗИ назорати 12 ойда${mx===3?' (кейин 3 ва 5 йилда)':mx===5?' (5 йил ҳар йили)':' (кейин 2, 3, 5 йилда)'}`);tr.push(`УЗИ-контроль через 12 мес${mx===3?' (далее через 3 и 5 лет)':mx===5?' (ежегодно 5 лет)':' (далее через 2, 3, 5 лет)'}`)}
  /* 5.24.2: УЗИ хулосасида гормонал/лаборатор тавсия йўқ — буни эндокринолог ўзи белгилайди */
  const gU=katta&&real.length?'Диффуз-тугунли буқоқ':katta?'Диффуз буқоқ':real.length?(real.length>1?'Кўп тугунли буқоқ':'Бир тугунли буқоқ'):cyst.length?'Қалқонсимон без кистаси':null;
  return {xato,buqoq_uz:gU,uz,ru,tavsiya_uz:[...new Set(tu)].join('; '),tavsiya_ru:[...new Set(tr)].join('; '),nom_uz:nU,nom_ru:nR,tasvir_ru:tasR,tasvir_uz:tasU,hajm:h!=null?Math.round(h*10)/10:null,katta,tirads:T.length?T[0].tr:null,tab:tabT.length>0}}
/* hisob(D): DOM сиз тўлиқ натижа (calc билан бир хил объект) — Next.js/React компонентидан: window.TIROID_USI = TiroidUSI.hisob(D) */
function hisob(D){D=D||{};const bak=JSON.stringify(S);try{JOVR=D.jins||null;S.o=(D.ong||['','','']).map(x=>String(x??''));S.c=(D.chap||['','','']).map(x=>String(x??''));S.b=String(D.boyincha??'');S.par=parOf(D);S.ait=aitOf(S.par);S.otkir=D.otkir?1:0;S.limfa=D.limfa||'';S.ru=D.ru!==false;
  S.tug=(D.tugunlar||[]).map(t=>({o:String(t.olcham||''),bolak:t.bolak||'ўнг',tar:t.tarkib??2,exo:t.exo??0,sh:t.belgi||[],avval:t.avval||''}));const r=calc();r.qator=`[УЗИ] Қалқонсимон без: ${r.qisqa} Хулоса: ${r.xulosa}${r.tavsiya?' Тавсия: '+r.tavsiya+'.':''}`;return r}
  finally{const b=JSON.parse(bak);Object.assign(S,b);JOVR=null}}
function labFromForm(){const L={};try{const g=n=>{const all=[...document.querySelectorAll(`[name="${n}"]`)];const e=all.find(x=>String(x.value||'').trim()!=='');return e?String(e.value).trim():''};{['tsh','ft4','tpo'].forEach(k=>{const v=g(k);if(v!=='')L[k]=v});const o=g('other');const m=o.match(/(?:рттг|trab|ттг\s*рецептор)[^:\d\n]{0,25}:?\s*(\d+[.,]?\d*)/i);if(m)L.trab=m[1];if(/(?:^|\n)\s*(ЭЧТ|СОЭ)\s*:/i.test(o))L.esr=1;if(/(?:^|\n)\s*СРБ\s*:/i.test(o))L.crp=1}}catch(e){}return L}
function dataFromState(){return {lab:labFromForm(),jins:jins(),ong:S.o,chap:S.c,boyincha:S.b,par:S.par,ait:aitOf(S.par),otkir:S.otkir,limfa:S.limfa,tugunlar:S.tug.map(t=>({olcham:t.o,bolak:t.bolak,tarkib:t.tar,exo:t.exo,belgi:t.sh,avval:t.avval}))}}
function calc(){
  const lob=a=>{let d=a.map(num);if(!d.every(Boolean))return null;if(Math.max(...d)<=8)d=d.map(x=>x*10);return {d,v:d[0]*d[1]*d[2]*0.479/1000}};          // бўлак: учаласи ≤8 бўлса — см
  const o=lob(S.o),c=lob(S.c),h=(o?o.v:0)+(c?c.v:0),nr=jins()==='erkak'?25:18,big=o&&c&&h>nr;
  const ait=Object.values(aitOf(S.par)).filter(Boolean).length,dfs=difOf(S.par);
  const T=S.tug.map(t=>{const d=dims(t.o);const m=d?Math.max(...d):0;const r=tirads(t);return {...t,d,m,...r,tv:tav(r.tr,m)}}).filter(t=>t.d);
  const Q=[];
  const L=(n,x)=>x?`${n} ${x.d.map(v=>Math.round(v)).join('×')} мм`:'';
  const lb=[L('ўнг',o),L('чап',c),num(S.b)?`бўйинча ${f(num(S.b)<1?num(S.b)*10:num(S.b))} мм`:''].filter(Boolean);
  if(lb.length)Q.push(lb.join(', ')+(o&&c?`, ҳажм ${f(h)} мл${big?' (катталашган)':''}`:''));
  const ap=FU(S.par);
  if(ap.length)Q.push('паренхимада диффуз ўзгаришлар: '+ap.join(', '));/* 5.14.1: УЗИ касаллик номини қўймайди */
  else Q.push('тузилиши бир хил');
  if(S.otkir)Q.push('⚠ оғриқли ноаниқ гипоэхоген ўчоқлар — ярим ўткир тиреоидит шубҳаси');
  T.forEach(t=>Q.push(`${t.bolak} бўлакда тугун ${t.d.map(v=>f(v/10)).join('×')} см${t.avval==='ha'?' (олдин ҳам бор)':t.avval==='yoq'?' (янги)':''}, ${TAR[t.tar][0]}${t.tar===1||t.tar===2?', '+EXO[t.exo][0]+'эхоген':''}${t.sh.length?', '+t.sh.map(i=>SH[i][0]).join(', '):''} — TI-RADS ${t.tr}${t.tv?', '+t.tv:''}`));
  if(!T.length)Q.push('тугун йўқ');
  /* 5.14.3: ўлчамлар қатори рус тилида */
  const QR=[],LR=(n,x)=>x?`${n} ${x.d.map(v=>Math.round(v)).join('×')} мм`:'';const lr=[LR('правая доля',o),LR('левая доля',c),num(S.b)?`перешеек ${f(num(S.b)<1?num(S.b)*10:num(S.b))} мм`:''].filter(Boolean);
  if(lr.length)QR.push(lr.join(', ')+(o&&c?`, объём ${f(h)} мл${big?' (увеличен)':''}`:''));
  const apR={exo:'снижение эхогенности',soxta:'псевдоузлы',qon:'усиление кровотока'};
  /* 5.15.5: рус Word да ўлчамлар қатори — фақат ўлчамлар; тасвир ЗАКЛЮЧЕНИЕ да */

  const mx=T.reduce((a,t)=>!a||t.tr>a.tr||(t.tr===a.tr&&t.m>a.m)?t:a,null);
  const X=xulosa(dataFromState());/* 5.24.2: описание — ўлчамлардан кейин белгилар ва тугунлар */try{(X.tasvir_ru||[]).forEach(x=>QR.push(x))}catch(e){}
  return {xato:X.xato,ru:!!S.ru,qisqa_ru:QR.join('; ').replace(/^./,x=>x.toUpperCase())+'.',xulosa:X.uz,xulosa_ru:X.ru,tavsiya:X.tavsiya_uz,tavsiya_ru:X.tavsiya_ru,qisqa:Q.join('; ').replace(/^./,x=>x.toUpperCase())+'.',hajm:o&&c?Math.round(h*10)/10:null,tirads:mx?mx.tr:null,tugun_mm:mx?Math.round(mx.m):null,
    kop_tugun:T.length>1,ait:ait>=2,diffuz:dfs,par:{...S.par},tab:T.some(t=>t.tv==='ТАБ тавсия'),otkir:!!S.otkir,T}}
const MK='[УЗИ]';
function sync(){const has=S.on&&(S.o.some(Boolean)||S.c.some(Boolean)||S.tug.some(t=>dims(t.o))||difOf(S.par)||Object.values(S.par).some(Boolean)||S.otkir||S.limfa);const r=calc();window.TIROID_USI=has?r:null;
  const ta=document.querySelector(window.USI_TARGET||'textarea[name="other"]');
  if(ta){const line=`${MK} Қалқонсимон без: ${r.qisqa} Хулоса: ${r.xulosa}${r.tavsiya?' Тавсия: '+r.tavsiya+'.':''}`;
    let nv;if(ta.tagName==='INPUT'){const base=ta.value.replace(/\s*\|?\s*\[УЗИ\].*$/,'').trim();nv=has?(base?base+' | ':'')+line:base}   // бир қаторли майдон (масалан «Объектив»)
    else{const rest=ta.value.split('\n').filter(l=>!l.startsWith(MK)).join('\n').trim();nv=(has?line+'\n':'')+rest}
    if(nv!==ta.value)tzSetVal(ta,nv)}
  const pv=document.getElementById('usiPrev');if(pv)pv.innerHTML=has?`${(r.xato||[]).map(x=>`<div style="color:#b42318;font-weight:700;margin-bottom:4px">⚠ ${A(x)}</div>`).join('')}<div><b>Ўлчамлар:</b> ${A(r.qisqa)}</div><div style="margin-top:6px;font-size:14px"><b>ХУЛОСА:</b> ${A(r.xulosa)}</div>${r.tavsiya?`<div style="margin-top:3px"><b>Тавсия:</b> ${A(r.tavsiya)}.</div>`:''}<details style="margin-top:6px"><summary class="hint">Заключение (рус)</summary><div><b>ЗАКЛЮЧЕНИЕ:</b> ${A(r.xulosa_ru)}</div>${r.tavsiya_ru?`<div><b>Рекомендовано:</b> ${A(r.tavsiya_ru)}.</div>`:''}</details><div style="margin-top:6px"><button type="button" id="usiCpU">📋 Хулосадан нусха</button> <button type="button" id="usiCpR">📋 Копия (рус)</button></div>`:'<span style="color:#888">Ўлчамларни ёзинг — бланка қатори ўзи тузилади</span>';
  const cp=(id,t)=>{const b=document.getElementById(id);if(b)b.onclick=()=>{try{navigator.clipboard.writeText(t);b.textContent='✓ нусха олинди'}catch(e){}}};
  if(has){cp('usiCpU',`ХУЛОСА: ${r.xulosa}${r.tavsiya?'\nТавсия: '+r.tavsiya+'.':''}`);cp('usiCpR',`ЗАКЛЮЧЕНИЕ: ${r.xulosa_ru}${r.tavsiya_ru?'\nРекомендовано: '+r.tavsiya_ru+'.':''}`)}
  try{document.dispatchEvent(new CustomEvent('tiroid-usi',{detail:r}))}catch(e){}}
const chip=(on,label,attr)=>`<button type="button" ${attr} style="padding:3px 9px;border-radius:14px;font-size:13px;margin:2px;${on?'background:var(--brand,#0B6B4A);color:#fff;border-color:var(--brand,#0B6B4A)':''}">${A(label)}</button>`;
const box3=(k)=>['эни','қалинлиги','узунлиги'].map((p,i)=>`<input data-usl="${k}${i}" value="${A(S[k][i])}" placeholder="${p}" inputmode="decimal" style="width:74px">`).join('×');
function draw(){const box=document.getElementById('usiBox');if(!box)return;
  if(!S.on){box.innerHTML='';return}
  box.innerHTML=`<div style="border:1.5px solid var(--brand,#0B6B4A);border-radius:12px;padding:10px 12px;margin-top:8px">
   <div class="hint" style="margin-bottom:4px">мм ёки см — фарқи йўқ (эни × қалинлиги × узунлиги)</div>
   <div style="display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center"><span>Ўнг ${box3('o')}</span><span>Чап ${box3('c')}</span><span>Бўйинча <input data-usb placeholder="мм" value="${A(S.b)}" inputmode="decimal" style="width:60px"></span></div>
   <div style="margin-top:8px;display:grid;grid-template-columns:max-content 1fr;gap:2px 10px;align-items:center;font-size:13px">
    <b>Тузилиши:</b><div>${[['bir','бир хил'],['notekis','диффуз нотекис']].map(([k,t])=>chip(S.par.str===k,t,`data-usp="str" data-v="${k}"`)).join('')}${chip(S.par.soxta,'сохта тугунлар','data-usp="soxta" data-v="1"')}</div>
    <b>Эхогенлик:</b><div>${[['norma','одатий (изоэхоген)'],['past','пасайган'],['yuqori','ошган']].map(([k,t])=>chip(S.par.exo===k,t,`data-usp="exo" data-v="${k}"`)).join('')}</div>
    <b>Контур:</b><div>${[['tekis','текис'],['notekis','нотекис']].map(([k,t])=>chip(S.par.kont===k,t,`data-usp="kont" data-v="${k}"`)).join('')}</div>
    <b>ЦДК қон оқими:</b><div>${[['norma','одатий'],['kuchli','кучайган']].map(([k,t])=>chip(S.par.qon===k,t,`data-usp="qon" data-v="${k}"`)).join('')}</div>
    <b>Оғриқли ўчоқ:</b><div>${chip(!S.otkir,'йўқ','data-uso="0"')}${chip(S.otkir,'бор (босганда оғрийди)','data-uso="1"')}</div>
   </div>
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
  box.querySelectorAll('[data-usp]').forEach(e=>e.onclick=()=>{const k=e.dataset.usp,v=e.dataset.v;if(k==='soxta')S.par.soxta=S.par.soxta?0:1;else S.par[k]=S.par[k]===v?'':v;S.ait=aitOf(S.par);draw()});
  box.querySelectorAll('[data-uso]').forEach(e=>e.onclick=()=>{S.otkir=+e.dataset.uso;draw()});
  box.querySelectorAll('[data-usly]').forEach(e=>e.onclick=()=>{S.limfa=S.limfa===e.dataset.usly?'':e.dataset.usly;draw()});
  box.querySelectorAll('[data-ust]').forEach(e=>e.onchange=()=>{S.tug[+e.dataset.ust].o=e.value.trim();later()});
  box.querySelectorAll('[data-usn]').forEach(e=>e.onclick=()=>{const t=S.tug[+e.dataset.usn],fld=e.dataset.f,v=e.dataset.v;
    if(fld==='sh'){const i=+v;t.sh=t.sh.includes(i)?t.sh.filter(x=>x!==i):[...t.sh,i]}else if(fld==='avval')t.avval=t.avval===v?'':v;else t[fld]=fld==='bolak'?v:+v;draw()});
  box.querySelectorAll('[data-usd]').forEach(e=>e.onclick=()=>{S.tug.splice(+e.dataset.usd,1);draw()});
  const a=document.getElementById('usiAdd');if(a)a.onclick=()=>{S.tug.push(newT());draw()};
  const ru=document.getElementById('usiRu');if(ru)ru.onchange=()=>{S.ru=ru.checked;sync()};
  const o=document.getElementById('usiOff');if(o)o.onclick=()=>{S.on=false;S.o=['','',''];S.c=['','',''];S.b='';S.ait={exo:0,soxta:0,qon:0};S.par=P0();S.otkir=0;S.limfa='';S.tug=[];draw();sync()}}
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
window.TiroidUSI={fromText,mount,calc,xulosa,hisob,dataFromState,draw,sync,state:S,reset(){S.on=false;S.o=['','',''];S.c=['','',''];S.b='';S.ait={exo:0,soxta:0,qon:0};S.par=P0();S.otkir=0;S.limfa='';S.tug=[];draw();sync()}};
function usiNow(){if(window.TIROID_USI)return window.TIROID_USI;try{const t=[...document.querySelectorAll('textarea,input[type=text],input:not([type])')].filter(e=>!e.closest('#out,#usiBox')).map(e=>e.value).join('\n');return fromText(t)}catch(e){return null}}
window.usiWord=function(run,P,HD){const r=usiNow();if(!r)return [];if(r.ru&&r.xulosa_ru)return [P([run('Щитовидная железа (УЗИ): ',{b:true}),run(r.qisqa_ru)],{before:2,after:2}),P([run('ЗАКЛЮЧЕНИЕ: ',{b:true}),run(r.xulosa_ru+(r.tavsiya_ru?' Рекомендовано: '+r.tavsiya_ru+'.':''))],{before:0,after:4})];const o=[P([run('Қалқонсимон без (УЗИ кўрик): ',{b:true}),run(r.qisqa)],{before:2,after:2})];if(r.xulosa)o.push(P([run('Хулоса: ',{b:true}),run(r.xulosa+(r.tavsiya?' Тавсия: '+r.tavsiya+'.':''))],{before:0,after:4}));return o};
if(typeof render==='function'){const _r=render;render=function(){_r.apply(this,arguments);try{const r=usiNow();const o=document.getElementById('out');
  if(r&&o){const h=r.ru&&r.xulosa_ru?`<div style="margin:6px 0"><b>Щитовидная железа (УЗИ):</b> ${A(r.qisqa_ru)}<br><b>ЗАКЛЮЧЕНИЕ:</b> ${A(r.xulosa_ru)}${r.tavsiya_ru?` <b>Рекомендовано:</b> ${A(r.tavsiya_ru)}.`:''}</div>`:`<div style="margin:6px 0"><b>Қалқонсимон без (УЗИ кўрик):</b> ${A(r.qisqa)}${r.xulosa?`<br><b>Хулоса:</b> ${A(r.xulosa)}${r.tavsiya?` <b>Тавсия:</b> ${A(r.tavsiya)}.`:''}`:''}</div>`;
    const dx=[...o.querySelectorAll('.sec')].find(x=>/Ташхис|ТАШХИС/.test((x.querySelector('h3')||{}).textContent||''))||o.querySelector('.main-dx');if(dx)dx.insertAdjacentHTML('beforebegin',h);else o.insertAdjacentHTML('afterbegin',h)}}catch(e){}}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);else mount();
})();
