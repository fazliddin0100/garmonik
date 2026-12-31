/* ===== ҚАНДЛИ ДИАБЕТЛИ БЕМОР УЧУН ҚАБУЛ ЛИСТИ (v1.3, 22.12.2026) =====
   1.4: чоп/Word — бир бетга сиғади: бемор, объектив ва диабет кўрсаткичлари 3 устунда; тана ҳарорати қўшилди; керак бўлса шрифт автоматик кичраяди.
   1.3: дорилар — тайёр рўйхат: бир босишда қўшилади, доза ва қабул сичқонча ғилдираги билан танланади; кам учрайдиганини ёзиш мумкин.
   1.2: чоп/Word — фақат белгиланган ва ёзилган маълумот (бўш бандлар ва ☐ чиқмайди), йирик шрифт, бўлимларга ажратилган.
        Киритиш — катта чип-тугмалар (бир босишда белгиланади).
   Гормоник Плюс. «🏥 Стационар» бўлимида: бемор оғзидан шикоят ва маълумотлар белгиланади → архив учун Word / чоп этиш.
   Алоҳида модул: Тезкор, протоколлар, дорилар ва бошқа модулларга ТЕГМАЙДИ. Асосий формага фақат
   «Шикоятларни асосий формага қўшиш» тугмаси босилгандагина ёзади (қўшади, ўчирмайди).
   Хулоса қоидалари: ADA Standards of Care 2025 (комплекс тиббий баҳолаш), IWGDF 2023 (диабетик товон),
   ADA/EASD гипогликемия таснифи. Сунъий интеллект ишлатилмайди.
   Созлаш: window.QABUL_MOUNT — қаерга (одатий: '#stat' бўлимининг боши);
           window.QABUL_SAVE(blob, filename, data) — Word ва маълумотни серверда архивлаш (бўлмаса юклаб олинади);
           window.QabulListi.data() — тўлдирилган маълумот (JSON) — базада сақлаш учун. */
(function(){
'use strict';
const VER='1.4 (22.12.2026)';
const esc=s=>String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const nf=x=>{if(x==null||x==='')return null;const v=parseFloat(String(x).replace(',','.'));return isNaN(v)?null:v};
const F=(x,d=1)=>x==null||isNaN(x)?'':String(Math.round(x*10**d)/10**d).replace('.',',');

/* ---------- 1. Шикоятлар рўйхати (қоғоз варақдан кенгайтирилган) ---------- */
const SH=[
 ['umumiy','Асосий шикоятлар (юқори қанд)',[['chanqash','Чанқаш'],['ogiz','Оғиз қуриши'],['kop_siy','Кўп пешоб қилиш'],['tun_siy','Тунда кўп пешоб қилиш'],['holsiz','Чарчаш / ҳолсизлик'],['vazn_kam','Вазн камайиши'],['vazn_osh','Вазн ошиши'],['ishtaha','Иштаҳа ошиши'],['qichish','Тери қичишиши'],['yara_sekin','Яралар секин битиши'],['infeksiya','Тез-тез инфекция (тери, жинсий аъзо)'],['koz_hira0','Кўз хиралашиши']]],
 ['gipo','Гипогликемия (қанд тушиши) белгилари',[['titrash','Қалтираш, титраш'],['ter','Тер босиши'],['gipo_yurak','Юрак тез уриши (оч қолганда)'],['ochlik','Кучли очлик'],['bosh_ayl','Бош айланиши'],['tun_ter','Тунда терлаш, даҳшатли туш'],['hush','Ҳушдан кетиш / бировнинг ёрдами керак бўлган'],['sezmaydi','Қанд тушганини сезмайди']]],
 ['nerv','Оёқ ва нерв шикоятлари',[['oyoq_ogriq','Оёқда оғриқ'],['sanchish','Санчиш'],['kuyish','Куйиш, ачишиш'],['uvishish','Увишиш'],['sezgi_kam','Сезги камайиши'],['sezmaslik','Умуман сезмаслик'],['issiq_sovuq','Муздек / иссиқни сезмаслик'],['tunda_kuch','Кечаси кучаяди'],['yurish','Юриш қийинлашиши, гандираклаш'],['tirish','Тиришиш (судорога)'],['qol_uvish','Қўлларда увишиш']]],
 ['tovon','Оёқда хавфли белгилар (диабетик товон)',[['yara','Яра'],['mozol','Мозол / тери чатнаши'],['qizarish','Қизариш'],['shish_oyoq','Оёқ шиши (бир томонлама)'],['irik','Ириң (ажралма)'],['forma','Оёқ формаси ўзгарган (Шарко)'],['tirnoq','Тирноқ замбуруғи, ўсиб кирган тирноқ'],['sovuq_oyoq','Оёқ совуқ / рангпар'],['hromota','Юрганда болдир оғриғи, тўхтаб дам олади'],['amputatsiya','Ампутация / яра анамнезида бор']]],
 ['yurak','Юрак ва қон томир',[['yurak_ogriq','Юрак соҳасида оғриқ'],['nafas','Нафас қисиши'],['yurak_tez','Юрак тез ёки нотекис уриши'],['shish_ikki','Иккала оёқда шиш'],['bosh_ogriq','Бош оғриғи'],['orto','Ўрнидан турганда кўз қоронғилашиши, бош айланиши']]],
 ['buyrak','Буйрак ва пешоб',[['b_kop','Кўп пешоб'],['achish','Пешобда ачишиш'],['qon_siy','Пешобда қон'],['ushlay','Пешобни ушлаб туролмаслик'],['kopik','Пешоб кўпикланади'],['yuz_shish','Эрталаб юз, қовоқ шиши'],['bel','Бел соҳасида оғриқ']]],
 ['oshqozon','Ошқозон-ичак',[['kongil','Кўнгил айниши'],['qusish','Қусиш'],['qorin','Қорин оғриғи'],['toyish','Тез тўйиш, ошқозонда оғирлик'],['ich_qot','Ич қотиши'],['ich_ket','Ич кетиши (айниқса тунда)']]],
 ['koz','Кўз шикоятлари',[['hira','Хира кўриш'],['qorongi','Кўз олди қоронғилашиши, доғлар, «пашша»'],['koz_ogriq','Кўзда оғриқ'],['tusatdan','Тўсатдан кўриш пасайиши']]],
 ['jinsiy','Жинсий ва урологик',[['erek','Эрекция заифлиги'],['libido','Жинсий хоҳиш пасайиши'],['qin','Аёлларда қин қуриши, қичишиш'],['hayz','Ҳайз бузилиши']]],
 ['teri','Тери ва оғиз бўшлиғи',[['milk','Милк қонаши, тиш қимирлаши'],['teri_inf','Тери йирингли тошмалари'],['akantoz','Бўйин, қўлтиқ терисининг қорайиши'],['qurugi','Тери қуруқлиги, ёрилиши']]],
 ['ruhiy','Руҳий ҳолат ва уйқу',[['kayfiyat','Кайфият тушкунлиги'],['uyqu','Уйқу бузилиши'],['xotira','Хотира пасайиши'],['tashvish','Диабетдан доимий ташвиш, чарчоқ'],['xurrak','Хуррак, кечаси нафас тўхташи']]]];
const DN=[['ag','Артериал гипертония'],['ibs','Ишемик юрак касаллиги'],['infarkt','Инфаркт / инсульт / стент анамнезида'],['ye','Юрак етишмовчилиги'],['sbk','Сурункали буйрак касаллиги'],['gep','Гепатит B / C'],['jigar','Жигар ёғланиши'],['qalqon','Қалқонсимон без касаллиги'],['podagra','Подагра'],['anemiya','Анемия'],['sil','Сил'],['onko','Онкология']];
const XF=[['chekish','Чекади / носвой'],['alkogol','Алкоголь'],['kamharakat','Кам ҳаракат'],['oila','Оилада диабет'],['gdm','Ҳомиладорликда диабет бўлган'],['katta_bola','4 кг дан оғир бола туққан']];
const DAVO=[['insulin','Инсулин олади'],['tabletka','Таблетка олади'],['glp','ГПП-1 (Оземпик ва б.)'],['davosiz','Даво олмайди'],['glukometr','Глюкометри бор']];
const TUR=['','1-тур','2-тур','LADA','Ҳомиладорлик диабети','Бошқа тури','Аниқланмаган'];

/* 1.3: тез-тез учрайдиган дорилар: [ном, [дозалар], [қабул], стандарт доза индекси, стандарт қабул индекси] */
const QE='эрталаб',QK='кечқурун',Q2='2 марта (эрталаб, кечқурун)',QO='овқат билан',QH='ҳафтада 1 марта';
const DDB=[
 ['Қанд туширувчи',[
  ['Глюкофаж (метформин)',['500 мг','850 мг','1000 мг','Лонг 500 мг','Лонг 750 мг','Лонг 1000 мг'],['1 марта кечқурун '+QO,Q2+' '+QO,'3 марта '+QO],2,1],
  ['Диабетон MR (гликлазид)',['30 мг','60 мг','90 мг','120 мг'],['эрталаб нонушта билан'],1,0],
  ['Амарил (глимепирид)',['1 мг','2 мг','3 мг','4 мг'],['эрталаб овқатдан олдин'],1,0],
  ['Галвус (вилдаглиптин)',['50 мг'],['1 марта '+QE,Q2],0,1],
  ['Галвус Мет',['50/500 мг','50/850 мг','50/1000 мг'],[Q2+' '+QO],2,0],
  ['Янумет (ситаглиптин/метформин)',['50/500 мг','50/850 мг','50/1000 мг'],[Q2+' '+QO],2,0],
  ['Янувия (ситаглиптин)',['50 мг','100 мг'],['1 марта '+QE],1,0],
  ['Форсига (дапаглифлозин)',['10 мг'],['1 марта '+QE],0,0],
  ['Жардинс (эмпаглифлозин)',['10 мг','25 мг'],['1 марта '+QE],0,0],
  ['Пиоглитазон',['15 мг','30 мг'],['1 марта '+QE],1,0]]],
 ['Инсулин',[
  ['Лантус (гларгин)',['6 Б','8 Б','10 Б','12 Б','14 Б','16 Б','18 Б','20 Б','22 Б','24 Б','26 Б','28 Б','30 Б','34 Б','40 Б'],['22:00 да','эрталаб'],2,0],
  ['Туджео (гларгин 300)',['10 Б','12 Б','14 Б','16 Б','18 Б','20 Б','24 Б','28 Б','32 Б','40 Б'],['22:00 да','эрталаб'],0,0],
  ['Тресиба (деглудек)',['8 Б','10 Б','12 Б','14 Б','16 Б','18 Б','20 Б','24 Б','28 Б','32 Б'],['бир вақтда, кунига 1 марта'],1,0],
  ['НовоРапид (аспарт)',['2 Б','4 Б','6 Б','8 Б','10 Б','12 Б','14 Б'],['3 марта овқатдан олдин','овқатдан олдин (қандга қараб)'],2,0],
  ['Хумалог (лизпро)',['2 Б','4 Б','6 Б','8 Б','10 Б','12 Б','14 Б'],['3 марта овқатдан олдин','овқатдан олдин (қандга қараб)'],2,0],
  ['НовоМикс 30',['8 Б','10 Б','12 Б','14 Б','16 Б','18 Б','20 Б','24 Б','28 Б'],['2 марта (нонушта ва кечки овқатдан олдин)'],2,0],
  ['Хумулин НПХ / Протафан',['6 Б','8 Б','10 Б','12 Б','14 Б','16 Б','20 Б'],[Q2,'22:00 да'],2,0]]],
 ['ГПП-1 / тирзепатид',[
  ['Оземпик (семаглутид)',['0,25 мг','0,5 мг','1 мг','2 мг'],[QH],1,0],
  ['Орсема (семаглутид)',['0,25 мг','0,5 мг','1 мг','2 мг'],[QH],1,0],
  ['Мунжаро (тирзепатид)',['2,5 мг','5 мг','7,5 мг','10 мг','12,5 мг','15 мг'],[QH],1,0],
  ['Виктоза (лираглутид)',['0,6 мг','1,2 мг','1,8 мг'],['кунига 1 марта'],1,0]]],
 ['Босим ва юрак',[
  ['Лозартан',['25 мг','50 мг','100 мг'],['1 марта '+QE,'1 марта '+QK,Q2],1,0],
  ['Валсартан',['80 мг','160 мг','320 мг'],['1 марта '+QE,Q2],0,0],
  ['Периндоприл (Престариум)',['2,5 мг','5 мг','10 мг'],['1 марта '+QE],1,0],
  ['Лизиноприл (Диротон)',['5 мг','10 мг','20 мг'],['1 марта '+QE],1,0],
  ['Амлодипин',['5 мг','10 мг'],['1 марта '+QE,'1 марта '+QK],0,0],
  ['Индап (индапамид)',['1,5 мг ретард','2,5 мг'],['1 марта '+QE],0,0],
  ['Бисопролол (Конкор)',['2,5 мг','5 мг','10 мг'],['1 марта '+QE],1,0],
  ['Торасемид',['5 мг','10 мг','20 мг'],['1 марта '+QE],0,0],
  ['Спиронолактон (Верошпирон)',['25 мг','50 мг'],['1 марта '+QE],0,0]]],
 ['Холестерин ва қон',[
  ['Розувастатин',['5 мг','10 мг','20 мг','40 мг'],['1 марта '+QK],1,0],
  ['Аторвастатин',['10 мг','20 мг','40 мг','80 мг'],['1 марта '+QK],1,0],
  ['Тромбопол / Кардиомагнил (аспирин)',['75 мг','100 мг','150 мг'],['1 марта '+QK+' овқатдан кейин'],0,0],
  ['Клопидогрел',['75 мг'],['1 марта'],0,0]]],
 ['Қалқонсимон без',[
  ['Эутирокс (левотироксин)',['25 мкг','50 мкг','75 мкг','88 мкг','100 мкг','112 мкг','125 мкг','150 мкг'],['эрталаб нонуштадан 30 дақ. олдин'],1,0],
  ['Тирозол (тиамазол)',['5 мг','10 мг','15 мг','20 мг','30 мг'],['1 марта '+QE,Q2],1,0]]],
 ['Бошқа',[
  ['Берлитион (тиоктик кислота)',['300 мг','600 мг'],['1 марта нонуштадан 30 дақ. олдин'],1,0],
  ['Витамин D3',['1000 МЕ','2000 МЕ','5000 МЕ','10 000 МЕ','50 000 МЕ'],['кунига 1 марта '+QO,QH],1,0],
  ['Прегабалин (Лирика)',['75 мг','150 мг'],[Q2,'1 марта '+QK],0,0],
  ['Омепразол',['20 мг','40 мг'],['1 марта нонуштадан олдин'],0,0]]]];
const DMAP={};DDB.forEach(([,L])=>L.forEach(d=>DMAP[d[0]]=d));
const OTHER='✎ бошқа…';
/* ҳужайра: базада бўлса — select (ғилдирак билан), бўлмаса — эркин матн */
function dCell(i,j,r){const d=DMAP[r[0]];const st='padding:5px 6px;width:100%;font-size:14px';
  if(!d||j===0){return j===0?`<input data-qd="${i},0" value="${esc(r[0])}" list="qlDL" placeholder="ном ёзинг ёки юқоридан танланг" style="${st}">`:`<input data-qd="${i},${j}" value="${esc(r[j])}" style="${st}" ${j===2?'placeholder="эрталаб / кечқурун"':''}>`}
  const L=d[j];const v=r[j];const isL=!v||L.includes(v);
  if(!isL||S.dEd[i+','+j])return `<input data-qd="${i},${j}" value="${esc(v)}" style="${st}">`;
  return `<select data-qds="${i},${j}" style="${st}">${L.map(o=>`<option ${o===v?'selected':''}>${esc(o)}</option>`).join('')}<option>${OTHER}</option></select>`}
function dChips(){const has=new Set(S.dori.map(r=>r[0]));return DDB.map(([g,L])=>`<div class="qgr"><div>${esc(g)}</div><div>${L.map(d=>`<span class="qch qdc${has.has(d[0])?' on':''}" data-qadd="${esc(d[0])}">${esc(d[0])}</span>`).join('')}</div></div>`).join('')}

/* ---------- 2. Ҳолат ---------- */
const S={on:false,v:{},c:{},dori:[['','','']],xul:{},xulTouched:{},sig:'',dEd:{}};
/* garmonik: ҳар босишда навбатдаги бемор чиқади. Қоралама браузерда эмас, серверда (window.QABUL_DRAFT {get,set,del}) ва ҲАР БЕМОР УЧУН АЛОҲИДА:
   {m:{калит:{v,c,dori,xul,xulTouched,at}}}. Калит: 'n:<навбат id>' | 'f:<исм>' (асосий формадаги бемор) | 'a:<архив id>' | 'bosh' (қўлда ёзилган). */
Object.assign(S,{key:'bosh',manba:'bosh',navbatId:null,id:null,tegdi:false,yozilmoqda:false});
let NAVBAT=[],NAV_ERR='';
const QD=()=>window.QABUL_DRAFT&&typeof window.QABUL_DRAFT==='object'?window.QABUL_DRAFT:null;
function dAll(){let d=null;try{const q=QD();d=q&&q.get?q.get():null}catch(e){}const m={};if(d&&d.m)Object.keys(d.m).forEach(k=>{if(d.m[k]&&Date.now()-d.m[k].at<7*864e5)m[k]=d.m[k]});else if(d&&d.v&&Date.now()-d.at<7*864e5)m.bosh=d;/* эски (битта) қоралама */return m}
function dPut(m){try{const q=QD();if(!q)return;const ks=Object.keys(m).sort((a,b)=>m[b].at-m[a].at).slice(0,20);if(!ks.length){if(q.del)q.del();return}const o={};ks.forEach(k=>o[k]=m[k]);if(q.set)q.set({m:o})}catch(e){}}
function dSave(){if(!S.tegdi)return;/* шифокор ҳеч нарса ўзгартирмаган бўлса қоралама ёзилмайди */const m=dAll();m[S.key]={v:S.v,c:S.c,dori:S.dori,xul:S.xul,xulTouched:S.xulTouched,at:Date.now()};dPut(m)}
function dDel(k){const m=dAll();if(m[k||S.key]){delete m[k||S.key];dPut(m)}}
const VAL=id=>{const e=document.getElementById(id);return e?String(e.value||'').trim():''};
const FV=k=>{const e=document.querySelector(`#f [name="${k}"]`);return e?String(e.value||'').trim():''};
const NM=s=>String(s||'').toLowerCase().replace(/[ʻʼ‘’'`]/g,'').replace(/\s+/g,' ').trim();
/* Асосий форма / «Бемор» блокидан фақат ШУ беморники олинади — бошқа беморнинг вазни, босими, дориси аралашмайди */
function prefill(){const v=S.v,set=(k,x)=>{if((v[k]==null||v[k]==='')&&x)v[k]=x};if(!v.sana)v.sana=new Date().toISOString().slice(0,10);
  const T=NM(v.name);if(!T||S.manba==='arxiv')return;const st=NM(VAL('st_name'))===T,fy=nf(FV('byear')),fo=NM(FV('name'))===T&&!(fy&&nf(v.byear)&&fy!==nf(v.byear));if(!st&&!fo)return;
  const A=id=>st?VAL(id):'',B=k=>fo?FV(k):'';
  set('byear',B('byear'));const ag=nf(A('st_age'));if(!v.byear&&ag)v.byear=String(new Date().getFullYear()-ag);
  const sx=B('sex')||A('st_sex');set('sex',/^f|аёл/i.test(sx)?'аёл':/^m|эркак/i.test(sx)?'эркак':'');
  set('weight',A('st_w')||B('weight'));set('height',B('height'));set('bp',A('st_bp')||B('bp'));set('pulse',A('st_hr'));set('glu',A('st_glu')||B('glu'));set('hba1c',B('hba1c'));
  set('alg',A('ku_alg'));if(!S.dori.some(r=>r[0])&&A('ku_home'))S.dori=A('ku_home').split(/[;,]\s*/).filter(Boolean).map(x=>[x,'','']).concat([['','','']])}
const bosh=()=>({v:{},c:{},dori:[['','','']],xul:{},xulTouched:{},dEd:{}});
function yukla(x,meta){Object.assign(S,bosh(),{navbatId:null,id:null,tegdi:false},meta,JSON.parse(JSON.stringify(x||{})));if(!Array.isArray(S.dori)||!S.dori.length)S.dori=[['','','']]}
/* навбатдаги беморни варақага қўйиш; шу беморнинг тугалланмаган қораламаси бўлса — ўша давом этади */
function navQoy(p){const d=dAll()['n:'+p.id];const v={name:p.name,byear:p.birthYear,sex:p.sex,manzil:p.address,tel:p.phone,pasport:p.passport,muammo:p.note};Object.keys(v).forEach(k=>{if(!v[k])delete v[k]});
  yukla(d?{v:Object.assign({},v,d.v),c:d.c,dori:d.dori,xul:d.xul,xulTouched:d.xulTouched}:{v},{key:'n:'+p.id,manba:'navbat',navbatId:p.id});return !!d}
const formaNom=()=>FV('name')||VAL('st_name');
function formaQoy(){const n=formaNom(),k='f:'+NM(n),d=dAll()[k];yukla(d?{v:d.v,c:d.c,dori:d.dori,xul:d.xul,xulTouched:d.xulTouched}:{v:{name:n}},{key:k,manba:'forma'});return !!d}
/* архив ёзуви (data() натижаси) → ҳолат */
function yozuvdan(q){const c={},xul={},xt={};(q.belgilar||[]).forEach(k=>c[k]=true);S_XK.forEach(k=>{xul[k]=false;xt[k]=true});(q.xulosa||[]).forEach(x=>{xul[x.k]=true});return {v:q.v||{},c,dori:(q.dorilar||[]).length?q.dorilar:[['','','']],xul,xulTouched:xt}}
const S_XK=['dekomp','tovon','ney','pad','yurak','buyrak','koz','avt','gipo','ruhiy','apnoe','shosh'];
async function navOl(){NAV_ERR='';try{NAVBAT=typeof window.QABUL_NAVBAT==='function'?(await window.QABUL_NAVBAT())||[]:[]}catch(e){NAVBAT=[];NAV_ERR='Навбат юкланмади: '+((e&&e.message)||'хато')}}
async function navOch(){await navOl();const p=NAVBAT.find(x=>!x.saved);if(p)return navQoy(p)?'Бу беморнинг тугалланмаган варағи давом эттирилди':'Навбатдаги бемор қўйилди: '+p.name;
  yukla({},{key:'bosh',manba:'bosh'});return NAV_ERR||(NAVBAT.length?'Навбатдаги ҳамма беморларнинг варағи сақланган':'Стационарга ўтказиш навбатида бемор йўқ')}
function navHtml(){const d=dAll().bosh,fn=formaNom(),cur=S.manba==='navbat'?S.key:S.manba==='forma'?'forma':S.manba==='arxiv'?'arxiv':'bosh';const o=(v,t)=>`<option value="${esc(v)}" ${v===cur?'selected':''}>${esc(t)}</option>`;
  const n=NAVBAT.filter(p=>!p.saved).length;
  return `<label style="font-size:12px;display:flex;flex-direction:column;margin:8px 0;max-width:640px">Стационарга ўтказиш навбати (${n} та бемор кутмоқда)<select id="qlNav" style="padding:6px">${NAVBAT.map((p,i)=>o('n:'+p.id,`${i+1}. ${p.name}${p.birthYear?', '+p.birthYear:''} · ${p.paid?'хона тўланган':'хона тўлови кутилмоқда'}${p.requestedBy?' · '+p.requestedBy:''}${p.saved?' · варағи сақланган':''}`)).join('')}${S.manba==='arxiv'?o('arxiv','Архивдан очилган: '+(S.v.name||'—')):''}${fn?o('forma','Асосий формадаги бемор: '+fn):''}${o('bosh','Бўш варақ (қўлда ёзиш)')}${d&&cur!=='qoralama'&&d.v&&d.v.name&&S.key!=='bosh'?o('qoralama','Сақланмаган қоралама: '+d.v.name):''}</select></label>`}
function navTanla(x){let m='';if(x.startsWith('n:')){const p=NAVBAT.find(q=>'n:'+q.id===x);if(!p)return;m=navQoy(p)?'Тугалланмаган варақ давом эттирилди':''}else if(x==='forma'){if(formaQoy())m='Тугалланмаган варақ давом эттирилди'}
  else if(x==='qoralama'){const d=dAll().bosh;yukla({v:d.v,c:d.c,dori:d.dori,xul:d.xul,xulTouched:d.xulTouched},{key:'bosh',manba:'bosh'})}else if(x==='bosh')yukla({},{key:'bosh',manba:'bosh'});else return;draw();msgEl().textContent=m}
let XABAR=null;/* архив жадвалидан чақирилганда хабар жадвал тагига ёзилади */
const msgEl=()=>document.getElementById(XABAR||'qlMsg')||{};

/* ---------- 3. Хулоса (автоматик таклиф — шифокор ўзгартиради) ---------- */
function hisob(){const c=S.c,v=S.v,on=k=>!!c[k];const yosh=nf(v.byear)?new Date().getFullYear()-nf(v.byear):null;
  const w=nf(v.weight),h=nf(v.height),w1=nf(v.w1),glu=nf(v.glu),hb=nf(v.hba1c);const bmi=w&&h?w/Math.pow(h/100,2):null;
  const bp=String(v.bp||'').match(/(\d{2,3})\s*\/\s*(\d{2,3})/);const sbp=bp?+bp[1]:null,dbp=bp?+bp[2]:null;
  const nerv=['oyoq_ogriq','sanchish','kuyish','uvishish','sezgi_kam','sezmaslik','issiq_sovuq','tunda_kuch','qol_uvish'].filter(on).length;
  const sezgisiz=on('sezgi_kam')||on('sezmaslik')||on('issiq_sovuq');
  const pad=on('hromota')||on('sovuq_oyoq');const def=on('forma')||on('mozol')||on('tirnoq');const tarix=on('amputatsiya');
  const tovonAkt=on('yara')&&(on('qizarish')||on('irik')||on('shish_oyoq'));
  // IWGDF 2023 хавф тоифаси (тахминий — монофиламент билан тасдиқланади)
  let iw=0;if(sezgisiz||pad)iw=1;if((sezgisiz&&pad)||((sezgisiz||pad)&&def))iw=2;if(tarix||on('yara'))iw=3;
  const X=[];const add=(k,t,why)=>X.push({k,t,why});
  if(nerv>=2||sezgisiz)add('ney','Полинейропатияга шубҳа','оёқда '+nerv+' та нейропатик белги'+(sezgisiz?', сезги камайган':''));
  if(iw>=1||on('yara')||on('forma'))add('tovon',`Диабетик товон хавфи — IWGDF ${iw}-тоифа${iw>=2?' (юқори)':''}`,['сезги камайиши','қон айланиши бузилиши','оёқ деформацияси','яра/ампутация анамнези'].filter((x,i)=>[sezgisiz,pad,def,tarix||on('yara')][i]).join(', ')||'белгилар');
  const cvr=on('yurak_ogriq')||on('nafas')||on('yurak_tez')||on('shish_ikki')||c.ag||c.ibs||c.infarkt||c.ye||c.chekish||(sbp&&sbp>=140)||(yosh&&yosh>=55);
  if(cvr)add('yurak','Юрак-қон томир хавфи',[c.ibs||c.infarkt?'ИЮК/инфаркт/инсульт':'',c.ag||(sbp&&sbp>=140)?'гипертония':'',c.chekish?'чекиш':'',on('yurak_ogriq')?'юрак оғриғи':'',on('nafas')?'ҳансираш':'',yosh&&yosh>=55?yosh+' ёш':''].filter(Boolean).join(', '));
  if(['kopik','yuz_shish','qon_siy'].some(on)||c.sbk)add('buyrak','Буйрак асоратига шубҳа',[c.sbk?'СБК':'',on('kopik')?'пешоб кўпикланади':'',on('yuz_shish')?'эрталабки шиш':'',on('qon_siy')?'пешобда қон':''].filter(Boolean).join(', '));
  if(['hira','qorongi','koz_ogriq','tusatdan','koz_hira0'].some(on))add('koz','Кўз асоратига (ретинопатия) шубҳа','кўз шикоятлари');
  const avt=['toyish','ich_ket','orto','erek','ushlay'].filter(on).length;if(avt>=2)add('avt','Автоном нейропатияга шубҳа',avt+' та белги (гастропарез, ортостатик, эректил ва б.)');
  const hypo=['titrash','ter','gipo_yurak','ochlik','tun_ter','hush','sezmaydi'].filter(on).length;
  if(hypo>=2||on('hush')||on('sezmaydi'))add('gipo',on('hush')?'Оғир гипогликемия анамнези (3-даража)':on('sezmaydi')?'Гипогликемияни сезмаслик':'Гипогликемия эпизодлари',(c.insulin?'инсулин':'')+(c.tabletka?' / сульфонилмочевина бўлиши мумкин':''));
  const hiper=['chanqash','ogiz','kop_siy','tun_siy','vazn_kam'].filter(on).length;
  if((hiper>=3&&(glu==null||glu>=10))||(glu&&glu>=13.9)||(hb&&hb>=9))add('dekomp','Диабет декомпенсацияси белгилари',[hiper>=3?hiper+' та гипергликемия белгиси':'',glu?'қанд '+F(glu):'',hb?'HbA1c '+F(hb)+'%':''].filter(Boolean).join(', '));
  if(['kayfiyat','tashvish','xotira'].filter(on).length>=2)add('ruhiy','Депрессия / диабет дистрессига скрининг керак (PHQ-9)','руҳий шикоятлар');
  if(on('xurrak')&&bmi&&bmi>=30)add('apnoe','Уйқуда апноэга шубҳа','хуррак + семизлик');
  // Шошилинч
  const Q=[];if(tovonAkt)Q.push('Оёқда яра + қизариш/ириң/шиш — инфекцияланган диабетик товон: шу куни жарроҳ/подиатр');
  if(on('yurak_ogriq')&&(on('nafas')||on('ter')))Q.push('Юрак оғриғи + ҳансираш/тер — ЭКГ ва тропонин шу заҳоти');
  if(glu&&glu>=16.7&&(on('qusish')||on('qorin')||on('kongil')))Q.push('Қанд ≥16,7 + қусиш/қорин оғриғи — кетоацидоз: қонда кетон, КЩС');
  if(glu!=null&&glu<3.9)Q.push('Қанд <3,9 — гипогликемия: 15 г тез углевод, 15 дақиқада қайта ўлчаш');
  if(on('tusatdan'))Q.push('Тўсатдан кўриш пасайиши — шу куни окулист');
  if(sbp&&(sbp>=180||(dbp&&dbp>=120)))Q.push(`Босим ${v.bp} — гипертензив криз хавфи`);
  if(Q.length)add('shosh','Шошилинч кўрик керак',Q.length+' та қизил белги');
  // Тавсия этиладиган текширувлар (ADA 2025 комплекс баҳолаш)
  const T=['HbA1c, оч қоринга қанд','Липидлар спектри','Қонда креатинин (eGFR), калий','Сийдикда альбумин/креатинин (А/К)','АЛТ, АСТ','Умумий қон таҳлили','ЭКГ'];
  if(X.some(x=>x.k==='ney'||x.k==='tovon')||true)T.push('Оёқ кўриги: 10 г монофиламент, вибрация (128 Гц), оёқ пульси');
  if(pad||(yosh&&yosh>=50))T.push('Тўпиқ-елка индекси (ТЕИ)');
  T.push('Окулист: кўз туби (кенгайтирилган қорачиқ билан)');
  if(c.tabletka&&/метформин|глюкофаж|сиофор|янумет|галвус ?мет|дапамет|синджарди/i.test(S.dori.map(r=>r[0]).join(' ')))T.push('B12 витамини (метформин узоқ ичилган)');
  if(c.qalqon||on('vazn_osh')||on('holsiz'))T.push('ТТГ');
  if(X.some(x=>x.k==='yurak')&&(on('nafas')||on('shish_ikki')))T.push('ЭхоКГ, NT-proBNP');
  if(X.some(x=>x.k==='avt'))T.push('Ортостатик синама (ётиб/туриб босим)');
  if(on('xurrak'))T.push('STOP-BANG сўровномаси');
  return {yosh,bmi,dw:w&&w1?w-w1:null,iw,X,Q,T}}

/* ---------- 4. Экранда ---------- */
const box=()=>document.getElementById('qlBox');
const inp=(k,lab,ph,w)=>`<label style="font-size:12px;display:flex;flex-direction:column;${w?'grid-column:span '+w:''}">${esc(lab)}<input data-qv="${k}" value="${esc(S.v[k]??'')}" placeholder="${esc(ph||'')}" style="padding:4px 6px"></label>`;
/* 1.2: катта чип-тугма — бир босиш билан белгиланади */
const QCSS=`#qlBox .qch{display:inline-flex;align-items:center;gap:0;font-size:14px;margin:3px 6px 3px 0;padding:6px 12px;border:1.5px solid #cfd8d3;border-radius:18px;cursor:pointer;user-select:none;background:#fff;width:auto}
#qlBox .qch input{position:absolute;opacity:0;width:0;height:0;margin:0}#qlBox .qch:has(input:checked){background:var(--brand,#0B6B4A);border-color:var(--brand,#0B6B4A);color:#fff;font-weight:600}
#qlBox .qch:hover{border-color:var(--brand,#0B6B4A)}#qlBox .qgr{display:grid;grid-template-columns:190px 1fr;gap:6px;align-items:start;padding:6px 0;border-bottom:1px dashed #e5e7eb}#qlBox .qgr>div:first-child{font-size:13px;font-weight:700;color:#333;padding-top:8px}
#qlBox .qdc.on{background:var(--brand,#0B6B4A);border-color:var(--brand,#0B6B4A);color:#fff;font-weight:600}#qlBox .qdt td{padding:3px 4px}#qlBox .qdt select{cursor:pointer}
@media(max-width:700px){#qlBox .qgr{grid-template-columns:1fr}}`;
const cb=(k,t)=>`<label class="qch"><input type="checkbox" data-qc="${k}" ${S.c[k]?'checked':''}>${esc(t)}</label>`;
function draw(){const b=box();if(!b)return;if(!S.on){b.innerHTML='';return}prefill();if(!document.getElementById('qlCss')){const st=document.createElement('style');st.id='qlCss';st.textContent=QCSS;document.head.appendChild(st)}
  const G=(t,inner)=>`<div style="border-top:1px solid var(--line,#e5e7eb);padding:8px 0"><div style="font-weight:700;font-size:13px;margin-bottom:4px">${t}</div>${inner}</div>`;
  b.innerHTML=`<div class="card" style="padding:14px 16px;margin-bottom:16px;border:1.5px solid var(--brand,#0B6B4A)">
  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap"><h3 style="margin:0">📝 Қандли диабетли бемор учун қабул листи</h3><span class="hint">v${VER} · бемор оғзидан белгиланг → «Сақлаш» (архив) ёки Word</span></div>
  ${navHtml()}
  ${G('Бемор',`<div class="grid" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:6px">${inp('name','Ф.И.Ш.','',2)}${inp('sana','Сана','йййй-оо-кк')}${inp('byear','Туғилган йили','1960')}
    <label style="font-size:12px;display:flex;flex-direction:column">Жинси<select data-qv="sex" style="padding:4px"><option value=""></option><option ${S.v.sex==='эркак'?'selected':''}>эркак</option><option ${S.v.sex==='аёл'?'selected':''}>аёл</option></select></label>
    ${inp('manzil','Яшаш манзили','',2)}${inp('tel','Телефон')}${inp('pasport','Паспорт')}
    <label style="font-size:12px;display:flex;flex-direction:column">Мурожаат<select data-qv="nech" style="padding:4px">${['','Биринчи марта','Такрорий','Стационарга қайта ётқизиш'].map(o=>`<option ${S.v.nech===o?'selected':''}>${o}</option>`).join('')}</select></label>
    ${inp('muammo','Ҳозирги асосий муаммо','масалан: оёқ оғриғи, қанд баланд',3)}</div>`)}
  ${G('Объектив',`<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:6px">${inp('height','Бўйи, см')}${inp('weight','Ҳозирги вазн, кг')}${inp('w1','1 йил олдинги вазн')}${inp('bel','Бел айланаси, см')}${inp('bp','А/Б','130/80')}${inp('pulse','Пульс')+inp('temp','Тана ҳарорати, °C','36,6')}${inp('glu','Қанд (глюкометр)')}${inp('hba1c','Охирги HbA1c, %')}</div>
    <div style="margin-top:6px">${cb('ekg','ЭКГ олинди')}${cb('qon','Қон олинди')}${cb('siydik','Сийдик олинди')}</div>`)}
  ${G('Диабет',`<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:6px"><label style="font-size:12px;display:flex;flex-direction:column">Тури<select data-qv="tur" style="padding:4px">${TUR.map(o=>`<option ${S.v.tur===o?'selected':''}>${o}</option>`).join('')}</select></label>${inp('davom','Давомийлиги, йил')}${inp('gipo_son','Гипо: 3 ойда неча марта')}${inp('dka','ДКА / госпитализация (қачон)')}</div>
    <div style="margin-top:6px">${DAVO.map(([k,t])=>cb(k,t)).join('')}</div>`)}
  ${G('Шикоятлар (бемор оғзидан)',SH.map(([g,t,L])=>`<div class="qgr"><div>${esc(t)}</div><div>${L.map(([k,tt])=>cb(k,tt)).join('')}<input data-qv="b_${g}" value="${esc(S.v['b_'+g]??'')}" placeholder="бошқа..." style="padding:5px 8px;font-size:13px;width:220px;margin-top:3px"></div></div>`).join(''))}
  ${G('Д-назоратда турадиган касалликлар',DN.map(([k,t])=>cb(k,t)).join('')+`<input data-qv="dn_boshqa" value="${esc(S.v.dn_boshqa??'')}" placeholder="бошқа..." style="padding:3px 6px;font-size:12px;width:260px">`)}
  ${G('Хавф омиллари ва аллергия',XF.map(([k,t])=>cb(k,t)).join('')+`<div style="margin-top:4px">${inp('alg','Аллергия (дори, овқат)','йўқ')}</div>`)}
  ${G('Ичаётган дорилари',`<div style="font-size:12px;color:#555;margin-bottom:2px">Бир босинг — дори қўшилади (яна босинг — олиб ташланади). Доза ва қабулни рўйхатдан сичқонча ғилдираги билан танланг.</div>${dChips()}<datalist id="qlDL">${Object.keys(DMAP).map(n=>`<option value="${esc(n)}">`).join('')}</datalist><table class="qdt" style="width:100%;border-collapse:collapse;font-size:14px;margin-top:6px"><tr><th style="text-align:left;width:42%">Номи</th><th style="text-align:left;width:20%">Доза</th><th style="text-align:left">Қабул</th><th></th></tr>${S.dori.map((r,i)=>`<tr><td>${dCell(i,0,r)}</td><td>${dCell(i,1,r)}</td><td>${dCell(i,2,r)}</td><td><button type="button" data-qdel="${i}" title="ўчириш" style="padding:4px 9px">×</button></td></tr>`).join('')}</table><button type="button" id="qlAddDori" style="margin-top:4px">+ бошқа дори (қўлда ёзиш)</button>`)}
  ${G('Ҳозирча берилди / тавсия',`<textarea data-qv="berildi" rows="2" style="width:100%">${esc(S.v.berildi??'')}</textarea>`)}
  <div id="qlXul"></div>
  <div class="actions" style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px"><button type="button" class="primary" id="qlWord">📄 Қабул листи (Word)</button><button type="button" class="primary" id="qlSave">💾 Сақлаш</button><button type="button" id="qlPrint">🖨 Чоп этиш</button><button type="button" id="qlClear">↺ Тозалаш</button><span class="hint" id="qlMsg" role="status"></span></div></div>`;
  b.querySelectorAll('[data-qv]').forEach(e=>e.addEventListener('input',()=>{S.v[e.dataset.qv]=e.value;drawXul()}));
  b.querySelectorAll('select[data-qv]').forEach(e=>e.addEventListener('change',()=>{S.v[e.dataset.qv]=e.value;drawXul()}));
  b.querySelectorAll('[data-qc]').forEach(e=>e.addEventListener('change',()=>{S.c[e.dataset.qc]=e.checked;drawXul()}));
  b.querySelectorAll('[data-qd]').forEach(e=>e.addEventListener('input',()=>{const[i,j]=e.dataset.qd.split(',').map(Number);S.dori[i][j]=e.value;drawXul()}));
  b.querySelectorAll('[data-qdel]').forEach(e=>e.addEventListener('click',()=>{S.dori.splice(+e.dataset.qdel,1);S.dEd={};if(!S.dori.length)S.dori=[['','','']];draw()}));
  /* 1.3: тайёр дорилар */
  b.querySelectorAll('[data-qadd]').forEach(e=>e.addEventListener('click',()=>{const n=e.dataset.qadd,d=DMAP[n];const ix=S.dori.findIndex(r=>r[0]===n);if(ix>=0){S.dori.splice(ix,1);if(!S.dori.length)S.dori=[['','','']]}else{const row=[n,d[1][d[3]]||'',d[2][d[4]]||''];const em=S.dori.findIndex(r=>!r[0]&&!r[1]&&!r[2]);if(em>=0)S.dori[em]=row;else S.dori.push(row)}S.dEd={};draw()}));
  b.querySelectorAll('[data-qds]').forEach(e=>e.addEventListener('change',()=>{const[i,j]=e.dataset.qds.split(',').map(Number);if(e.value===OTHER){S.dEd[i+','+j]=1;S.dori[i][j]='';draw();const x=b.querySelector(`[data-qd="${i},${j}"]`);if(x)x.focus();return}S.dori[i][j]=e.value;drawXul()}));
  b.querySelectorAll('[data-qds]').forEach(e=>e.addEventListener('wheel',ev=>{/* 1.3: сичқонча ғилдираги — рўйхатни очмасдан айлантириш */const n=e.options.length-1;if(n<2)return;ev.preventDefault();let k=e.selectedIndex+(ev.deltaY>0?1:-1);k=Math.max(0,Math.min(n-1,k));if(k!==e.selectedIndex){e.selectedIndex=k;const[i,j]=e.dataset.qds.split(',').map(Number);S.dori[i][j]=e.value;dSave()}},{passive:false}));
  b.querySelectorAll('input[data-qd$=",0"]').forEach(e=>e.addEventListener('change',()=>{const i=+e.dataset.qd.split(',')[0],d=DMAP[e.value];if(d&&!S.dori[i][1]&&!S.dori[i][2]){S.dori[i]=[d[0],d[1][d[3]],d[2][d[4]]];draw()}}));
  document.getElementById('qlAddDori').onclick=()=>{S.dori.push(['','','']);draw()};
  document.getElementById('qlWord').onclick=()=>wordSave();document.getElementById('qlPrint').onclick=()=>chop();
  document.getElementById('qlSave').onclick=()=>saqla();document.getElementById('qlNav').onchange=e=>navTanla(e.target.value);
  /* garmonik: белгиларни тозалаш — навбатдаги беморнинг ўзи (исми, йили…) қолади */
  document.getElementById('qlClear').onclick=()=>{dDel();const p=S.manba==='navbat'&&NAVBAT.find(x=>x.id===S.navbatId);const id=S.id;if(p){navQoy(p);S.id=id}else yukla({},{key:'bosh',manba:'bosh'});draw()};
  drawXul()}
function drawXul(){const el=document.getElementById('qlXul');if(!el)return;dSave();const H=hisob();
  H.X.forEach(x=>{if(!S.xulTouched[x.k])S.xul[x.k]=true});
  el.innerHTML=`<div style="border-top:1px solid var(--line,#e5e7eb);padding:8px 0"><div style="font-weight:700;font-size:13px">Қисқача хулоса <span class="hint" style="font-weight:400">(белгилар асосида таклиф — шифокор тасдиқлайди)</span></div>
   ${H.X.length?H.X.map(x=>`<label style="display:flex;flex-direction:row;gap:6px;align-items:flex-start;font-size:13px;margin:3px 0;cursor:pointer"><input type="checkbox" data-qx="${x.k}" ${S.xul[x.k]?'checked':''} style="width:auto;margin-top:3px"><span><b>${esc(x.t)}</b> <span class="hint">— ${esc(x.why)}</span></span></label>`).join(''):'<div class="hint">Белгиланган шикоятлар бўйича асорат шубҳаси йўқ</div>'}
   ${H.Q.length?`<div class="al red" style="margin-top:6px;padding:6px 10px;border-radius:8px;background:#FDECEC;border:1px solid #F3A6A6"><b>🔴 Шошилинч:</b><ul style="margin:4px 0 0 18px;padding:0">${H.Q.map(q=>`<li>${esc(q)}</li>`).join('')}</ul></div>`:''}
   <div style="margin-top:6px;font-size:13px"><b>Тавсия этиладиган текширувлар (ADA 2025):</b> ${esc(H.T.join('; '))}</div>
   ${H.bmi?`<div class="hint" style="margin-top:4px">ТМИ ${F(H.bmi)} кг/м²${H.dw!=null?` · вазн 1 йилда ${H.dw>0?'+':''}${F(H.dw)} кг`:''}${H.yosh?` · ${H.yosh} ёш`:''}</div>`:''}</div>`;
  el.querySelectorAll('[data-qx]').forEach(e=>e.addEventListener('change',()=>{S.xul[e.dataset.qx]=e.checked;S.xulTouched[e.dataset.qx]=true}))}

/* ---------- 5. Маълумот (JSON) ---------- */
function data(){const H=hisob();return {ver:VER,navbatId:S.navbatId||undefined,v:Object.assign({},S.v),belgilar:Object.keys(S.c).filter(k=>S.c[k]),dorilar:S.dori.filter(r=>r[0]),
  xulosa:H.X.filter(x=>S.xul[x.k]).map(x=>({k:x.k,t:x.t,why:x.why})),shoshilinch:H.Q,tekshiruv:H.T,bmi:H.bmi,iwgdf:H.iw,yosh:H.yosh}}
function shTxt(){const out=[];SH.forEach(([g,t,L])=>{const a=L.filter(([k])=>S.c[k]).map(([,tt])=>tt.toLowerCase());if(S.v['b_'+g])a.push(S.v['b_'+g]);if(a.length)out.push(a.join(', '))});return out.join('; ')}
function toForm(){const e=document.querySelector('#f [name="complaint"]');const m=msgEl();const t=shTxt();if(!e||!t){if(m)m.textContent=!t?'Шикоят белгиланмаган':'Асосий формада «Шикоят» майдони топилмади';return}
  const cur=String(e.value||'').trim();if(cur.includes(t)){if(m)m.textContent='Аллақачон қўшилган';return}const nv=(cur?cur+(/[.;]$/.test(cur)?' ':'; '):'')+'Шикоятлари: '+t+'.';
  if(typeof window.tzSetVal==='function')window.tzSetVal(e,nv);else{e.value=nv;e.dispatchEvent(new Event('input',{bubbles:true}))}if(m)m.textContent='✓ Асосий формага қўшилди'}

/* ---------- 5б. Стационар курсига ўтказиш (фақат тугма босилганда; бўш майдонларга ёзади, бор ёзувни ўчирмайди) ---------- */
function setIf(id,v){const e=document.getElementById(id);if(!e||v==null||v==='')return false;if(String(e.value||'').trim())return false;if(typeof window.tzSetVal==='function')window.tzSetVal(e,String(v));else{e.value=String(v);e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))}return true}
function kursDx(){const H=hisob(),k=H.X.filter(x=>S.xul[x.k]).map(x=>x.k),c=S.c,bp=String(S.v.bp||'').match(/(\d{2,3})\s*\/\s*(\d{2,3})/);const L=[];
  if(k.includes('dekomp')||(nf(S.v.hba1c)>=9))L.push('Декомпенсацияланган қандли диабет');if(k.includes('buyrak')||c.sbk)L.push('Диабетик нефропатия / СБК');if(k.includes('ney'))L.push('Диабетик полинейропатия');
  if(c.yara)L.push('Диабетик тўпиқ / тери яраси');if(c.ye)L.push('Диабетик кардиомиопатия / юрак етишмовчилиги');if(c.ag||(bp&&(+bp[1]>=140||+bp[2]>=90)))L.push('Артериал гипертензия');
  if(c.jigar)L.push('Жигар ёғли гепатози');if(H.bmi&&H.bmi>=30)L.push('Семизлик');if(c.anemiya)L.push('Анемия');if(k.includes('koz'))L.push('Диабетик ретинопатия');return L}
function toKurs(){const m=msgEl();const dx=document.getElementById('ku_dx');if(!dx){if(m)m.textContent='«Стационар курси» бўлими топилмади';return}
  const want=kursDx();let n=0;const cnt=dx.querySelectorAll('button[data-ku]').length;for(let i=0;i<cnt;i++){const bt=document.querySelector(`#ku_dx button[data-ku="${i}"]`);/* чиплар ҳар босишда қайта чизилади — ҳар сафар янгидан топилади */if(!bt)continue;const t=bt.textContent.trim();const sel=bt.getAttribute('aria-pressed')==='true'||/var\(--brand\)/.test(bt.getAttribute('style')||'');if(!sel&&want.some(w=>t.startsWith(w))){bt.click();n++}}
  const v=S.v,H=hisob();const yosh=H.yosh;let f=0;
  f+=setIf('st_name',v.name);f+=setIf('st_age',yosh);f+=setIf('st_w',v.weight);f+=setIf('st_glu',v.glu);f+=setIf('st_bp',v.bp);f+=setIf('st_hr',v.pulse);
  const sx=document.getElementById('st_sex');if(sx&&v.sex&&!sx.dataset.qlSet){const nv=v.sex==='аёл'?'f':'m';if(sx.value!==nv){if(typeof window.tzSetVal==='function')window.tzSetVal(sx,nv);else{sx.value=nv;sx.dispatchEvent(new Event('change',{bubbles:true}))}}sx.dataset.qlSet='1'}
  f+=setIf('ku_alg',v.alg);f+=setIf('ku_home',S.dori.filter(r=>r[0]).map(r=>[r[0],r[1],r[2]].filter(Boolean).join(' ')).join('; '));
  const xs=H.X.filter(x=>S.xul[x.k]).map(x=>x.t).join('; ');const sh=shTxt();const note='Қабул листидан: '+[v.tur?v.tur+' диабет'+(v.davom?' '+v.davom+' йил':''):'',sh?'шикоятлар — '+sh:'',xs?'хулоса — '+xs:'',H.Q.length?'ШОШИЛИНЧ — '+H.Q.join('; '):''].filter(Boolean).join('. ');
  const ne=document.getElementById('ku_note');if(ne&&!String(ne.value||'').includes('Қабул листидан:')){const cur=String(ne.value||'').trim();const nv=(cur?cur+'. ':'')+note;if(typeof window.tzSetVal==='function')window.tzSetVal(ne,nv);else{ne.value=nv;ne.dispatchEvent(new Event('input',{bubbles:true}))}f++}
  if(m)m.textContent=`✓ Стационар курсига ўтди: ${n} та касаллик белгиланди, ${f} та майдон тўлдирилди. Пастда «Даволаш режасини тузиш» ни босинг`;
  const go=document.getElementById('ku_go');if(go&&go.scrollIntoView)go.scrollIntoView({behavior:'smooth',block:'center'})}

/* ---------- 6. Word / чоп этиш ---------- */
const FIL={toshkent:{sub:'GORMON VA DIABET MARKAZI · TOSHKENT FILIALI',manzil:"Manzil: Toshkent shahri, Shayxontohur tumani, General Uzoqov ko'chasi, 145-uy · Murojaat uchun: +998 99 708-88-68, +998 55 550-80-80"},
 buxoro:{sub:'GORMON VA DIABET MARKAZI · BUXORO FILIALI',manzil:"Manzil: Buxoro shahri, Severniy mavzesi, G'azli shossesi, 4-uy (Sadaf to'yxonasi yonida) · Murojaat uchun: +998 99 708-88-68"}};
function fil(){let id=window.SIYDIK_FILIAL_ID||window.__sbFil;/* garmonik: localStorage ўқилмайди */return FIL[id]||FIL.toshkent}
const dstr=s=>{const d=new Date(s);return isNaN(d)?String(s||''):d.toLocaleDateString('ru-RU')};
/* 1.2: чиқиш модели — фақат тўлдирилган. [{h:'бўлим', r:[[ном,қиймат]], t:'матн', dori:[...]}] */
function model(){const D=data(),v=D.v,H=hisob(),g=k=>String(v[k]??'').trim(),on=L=>L.filter(([k])=>S.c[k]).map(([,t])=>t);const O=[];
  const sec=(h,r,x)=>{r=(r||[]).filter(q=>q&&String(q[1]??'').trim());if(r.length||(x&&(x.t||x.dori&&x.dori.length)))O.push(Object.assign({h,r},x||{}))};
  sec('Бемор',[['Ф.И.Ш.',g('name')],['Туғилган йили',g('byear')?g('byear')+(H.yosh?' ('+H.yosh+' ёш)':''):''],['Жинси',g('sex')],['Манзил',g('manzil')],['Телефон',g('tel')],['Паспорт',g('pasport')],['Мурожаат',g('nech')],['Асосий муаммо',g('muammo')]],{g:3});
  const bvt=[g('height')&&g('height')+' см',g('weight')&&g('weight')+' кг',H.bmi&&'ТМИ '+F(H.bmi)+' кг/м²'].filter(Boolean).join(' / ');
  sec('Объектив',[['Бўйи / вазн',bvt],['1 йил олдинги вазн',g('w1')?g('w1')+' кг'+(H.dw!=null?' ('+(H.dw>0?'+':'')+F(H.dw)+' кг)':''):''],['Бел айланаси',g('bel')&&g('bel')+' см'],['А/Б',g('bp')&&g('bp')+' мм сим. уст.'],['Пульс',g('pulse')&&g('pulse')+' /дақ'],['Ҳарорат',g('temp')&&g('temp').replace('.',',')+' °C'],['Қанд (глюкометр)',g('glu')&&g('glu')+' ммоль/л'],['Охирги HbA1c',g('hba1c')&&g('hba1c')+' %'],['Олинди',on([['ekg','ЭКГ'],['qon','қон'],['siydik','сийдик']]).join(', ')]],{g:3});
  sec('Диабет',[['Тури',g('tur')],['Давомийлиги',g('davom')&&g('davom')+' йил'],['Гипогликемия (3 ойда)',g('gipo_son')],['Даволаниш',on(DAVO).join(', ')],['ДКА / госпитализация',g('dka')]],{g:3});
  sec('Шикоятлар',SH.map(([gk,t,L])=>{const a=on(L).map((x,i)=>i?x.toLowerCase():x);if(g('b_'+gk))a.push(g('b_'+gk));return [t,a.join(', ')]}));
  const dn=on(DN);if(g('dn_boshqa'))dn.push(g('dn_boshqa'));if(dn.length)sec('Д-назоратдаги касалликлар',[],{t:dn.join(', ')});
  const xf=on(XF);sec('Хавф омиллари ва аллергия',[['Хавф омиллари',xf.join(', ')],['Аллергия',g('alg')]],{g:2});
  if(D.dorilar.length)sec('Ичаётган дорилари',[],{dori:D.dorilar});
  const xu=H.X.filter(x=>S.xul[x.k]).map(x=>x.t);if(xu.length)sec('Хулоса',[],{t:xu.join('; ')});
  if(g('berildi'))sec('Берилди / тавсия',[],{t:g('berildi')});
  return {O,v,Fl:fil()}}
function blankHtml(){const {O,v,Fl}=model();
  const css=`@page{size:A4;margin:9mm 10mm 9mm 12mm}*{box-sizing:border-box}body{font-family:Arial,'Segoe UI',sans-serif;font-size:10.5pt;color:#111;margin:0;line-height:1.3}
   .hd{border-bottom:2px solid #1F4D3A;padding-bottom:4px;display:flex;justify-content:space-between;align-items:flex-end}.br{font:700 15pt Arial;color:#1F4D3A;letter-spacing:1.4px}.bs{font:600 8.5pt Arial;color:#1F4D3A;letter-spacing:.7px}.ad{font-size:8pt;color:#555}
   h1{font-size:13pt;text-align:center;margin:6px 0 2px;letter-spacing:.6px}h2{font-size:10.5pt;margin:7px 0 2px;padding:2px 8px;background:#E8EFEB;border-left:4px solid #1F4D3A;text-transform:uppercase;letter-spacing:.4px}
   table{width:100%;border-collapse:collapse}td{padding:2px 6px;vertical-align:top;border-bottom:1px solid #ddd}td.k{width:24%;font-weight:700;color:#333}.d td,.d th{border:1px solid #bbb;padding:2px 6px;text-align:left}.d th{background:#f2f2f2}
   .gr td{width:auto;border-bottom:1px solid #e3e3e3}.gr td.k{width:1%;white-space:nowrap;font-size:9.5pt;color:#555;font-weight:700;padding-right:4px}.gr td.v{padding-right:12px}
   .t{padding:1px 6px}.sg{display:flex;justify-content:space-between;margin-top:14px;font-size:10.5pt}`;
  const grid=(r,n)=>{const rows=[];for(let i=0;r.length>i;i+=n)rows.push(r.slice(i,i+n));return `<table class="gr">${rows.map(x=>`<tr>${x.map(([k,v])=>`<td class="k">${esc(k)}:</td><td class="v">${esc(v)}</td>`).join('')}${'<td></td><td></td>'.repeat(n-x.length)}</tr>`).join('')}</table>`};
  const body=O.map(s=>`<h2>${esc(s.h)}</h2>`+(s.r.length&&s.g?grid(s.r,s.g):s.r.length?`<table>${s.r.map(([k,x])=>`<tr><td class="k">${esc(k)}</td><td>${esc(x)}</td></tr>`).join('')}</table>`:'')+(s.t?`<div class="t">${esc(s.t).replace(/\n/g,'<br>')}</div>`:'')+(s.dori?`<table class="d"><tr><th style="width:45%">Номи</th><th style="width:22%">Доза</th><th>Қабул</th></tr>${s.dori.map(r=>`<tr><td><b>${esc(r[0])}</b></td><td>${esc(r[1])}</td><td>${esc(r[2])}</td></tr>`).join('')}</table>`:'')).join('');
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Қабул листи — ${esc(v.name||'')}</title><style>${css}</style></head><body>
<div class="hd"><div><div class="br">GORMONIK PLUS</div><div class="bs">${esc(Fl.sub)}</div><div class="ad">${esc(Fl.manzil)}</div></div><div style="text-align:right;font-size:10pt">Сана: <b>${esc(dstr(v.sana))}</b></div></div>
<h1>ҚАНДЛИ ДИАБЕТЛИ БЕМОР УЧУН ҚАБУЛ ЛИСТИ</h1>${body}
<div class="sg"><div>Шифокор: ____________________ (имзо)</div><div>Бемор маълумотлари тўғри: ____________</div></div>
${String.fromCharCode(60)+'script>'}/* 1.4: бир бетга сиғдириш (A4: ~1030px) */(function(){try{const B=document.body,w=B.style.width;B.style.width='186mm';const H=1035,h=B.scrollHeight;B.style.width=w;if(h>H)B.style.zoom=Math.max(.7,(H/h)-.01).toFixed(3)}catch(e){}})()${String.fromCharCode(60)+'/script>'}
</body></html>`}
function chop(){const f=document.createElement('iframe');f.style.cssText='position:fixed;right:0;bottom:0;width:0;height:0;border:0';document.body.appendChild(f);const d=f.contentWindow.document;d.open();d.write(blankHtml());d.close();setTimeout(()=>{try{f.contentWindow.focus();f.contentWindow.print()}catch(e){}setTimeout(()=>f.remove(),60000)},300)}
async function word(){const X=window.docx;if(!X)throw new Error('docx');const {Document,Packer,Paragraph,TextRun,Table,TableRow,TableCell,WidthType,AlignmentType,ShadingType,BorderStyle}=X;const {O,v,Fl}=model();
  /* 1.4: бир бетга сиғиши учун ҳажмга қараб шрифт */const _L=O.reduce((n,s)=>n+1.3+(s.g?Math.ceil(s.r.length/s.g):s.r.reduce((m,[k,x])=>m+Math.max(1,Math.ceil(String(x).length/85)),0))+(s.dori?s.dori.length+1:0)+(s.t?Math.ceil(String(s.t).length/110):0),0);const WS=_L>52?8:_L>44?8.5:_L>38?9:10;
  const run=(t,o={})=>new TextRun({text:String(t??''),bold:!!o.b,size:Math.round((o.size||WS)*2),color:o.color,font:'Arial'});
  const P=(r,o={})=>new Paragraph({children:Array.isArray(r)?r:[run(r,o)],spacing:{before:(o.before||0)*20,after:(o.after??2)*20},alignment:o.center?AlignmentType.CENTER:undefined,shading:o.fill?{type:ShadingType.CLEAR,fill:o.fill,color:'auto'}:undefined,border:o.left?{left:{style:BorderStyle.SINGLE,size:24,color:'1F4D3A',space:4}}:(o.line?{bottom:{style:BorderStyle.SINGLE,size:8,color:'1F4D3A',space:1}}:undefined)});
  const NB={top:{style:BorderStyle.NONE,size:0,color:'FFFFFF'},left:{style:BorderStyle.NONE,size:0,color:'FFFFFF'},right:{style:BorderStyle.NONE,size:0,color:'FFFFFF'},bottom:{style:BorderStyle.SINGLE,size:4,color:'DDDDDD'}};
  /* garmonik: устун кенглиги фоизда бўлса, iPhone/Telegram да жадвал йиғилиб қолади — twip (DXA) да берилади */const PW=10620,TW=p=>Math.round(PW*p/100);
  const cell=(c,o={})=>{const C=new TableCell({children:[new Paragraph({children:Array.isArray(c)?c:[run(c,{b:o.b,size:o.size,color:o.color})],spacing:{after:0}})],borders:o.grid?undefined:NB,shading:o.fill?{type:ShadingType.CLEAR,fill:o.fill,color:'auto'}:undefined,width:o.w?{size:TW(o.w),type:WidthType.DXA}:undefined,margins:{top:20,bottom:20,left:90,right:90}});C._w=o.w||0;return C};
  const T=rows=>new Table({width:{size:PW,type:WidthType.DXA},columnWidths:rows[0].map(c=>TW(c._w||100/rows[0].length)),layout:'fixed',rows:rows.map(r=>new TableRow({children:r}))});const K=[];
  K.push(P([run('GORMONIK PLUS',{b:true,size:15,color:'1F4D3A'}),run('        Сана: '+dstr(v.sana),{size:10})],{after:0}));
  K.push(P([run(Fl.sub,{b:true,size:8.5,color:'1F4D3A'})],{after:0}));K.push(P([run(Fl.manzil,{size:8,color:'555555'})],{line:true,after:4}));
  K.push(P('ҚАНДЛИ ДИАБЕТЛИ БЕМОР УЧУН ҚАБУЛ ЛИСТИ',{b:true,size:12.5,center:true,before:3,after:2}));
  const gW=n=>n===3?[13,20]:[17,33];
  O.forEach(s=>{K.push(P([run(s.h.toUpperCase(),{b:true,size:10.5})],{fill:'E8EFEB',left:true,before:5,after:1}));
    if(s.r.length&&s.g){const n=s.g,[a,b2]=gW(n),rows=[];for(let i=0;s.r.length>i;i+=n){const x=s.r.slice(i,i+n);const c=[];x.forEach(([k,v])=>{c.push(cell(k+':',{b:true,w:a,size:9,color:'555555'}));c.push(cell(v,{w:b2}))});for(let j=x.length;n>j;j++){c.push(cell('',{w:a}));c.push(cell('',{w:b2}))}rows.push(c)}K.push(T(rows))}
    else if(s.r.length)K.push(T(s.r.map(([k,x])=>[cell(k,{b:true,w:24,color:'333333'}),cell(x,{w:76})])));
    if(s.t)String(s.t).split('\n').forEach(l=>K.push(P(l,{after:1})));
    if(s.dori)K.push(T([[cell('Номи',{b:true,fill:'F2F2F2',w:45,grid:true}),cell('Доза',{b:true,fill:'F2F2F2',w:22,grid:true}),cell('Қабул',{b:true,fill:'F2F2F2',w:33,grid:true})]].concat(s.dori.map(r=>[cell(r[0],{b:true,grid:true,w:45}),cell(r[1],{grid:true,w:22}),cell(r[2],{grid:true,w:33})]))))});
  K.push(P('Шифокор: ____________________ (имзо)          Бемор маълумотлари тўғри: ____________',{before:10}));
  return Packer.toBlob(new Document({sections:[{properties:{page:{margin:{top:500,bottom:450,left:680,right:600}}},children:K}]}))}
/* garmonik: Word доим компьютерга юклаб олинади; архивга сақлаш — алоҳида «Сақлаш» тугмаси. Хато сабаби яширилмайди. */
async function docxTayyor(){if(!window.docx&&typeof window.QABUL_DOCX==='function')await window.QABUL_DOCX();if(!window.docx)throw new Error('Word кутубхонаси юкланмади — интернетни текшириб, қайта босинг')}
const wordNom=()=>`Qabul_listi_${String(S.v.name||'bemor').replace(/[^\wа-яёўқғҳА-ЯЁЎҚҒҲ]+/g,'_')}_${String(S.v.sana||new Date().toISOString().slice(0,10))}.docx`;
async function wordSave(){const m=msgEl(),bt=document.getElementById('qlWord');bt.disabled=true;m.textContent='Word тайёрланмоқда…';try{await docxTayyor();const b=await word();
  const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=wordNom();document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500);m.textContent='✓ Word юклаб олинди'}
  catch(e){m.textContent='Word тузилмади: '+((e&&e.message)||'хато')}finally{bt.disabled=false}}
async function saqla(){const m=msgEl(),bt=document.getElementById('qlSave');if(S.yozilmoqda)return;if(!String(S.v.name||'').trim()){m.textContent='Аввал бемор Ф.И.Ш. ни ёзинг';return}
  if(typeof window.QABUL_SAVE!=='function'){m.textContent='Серверга уланмаган — сақланмади';return}
  S.yozilmoqda=true;bt.disabled=true;m.textContent='Сақланмоқда…';const key=S.key,nav=S.navbatId;
  try{let b=null;try{await docxTayyor();b=await word()}catch(e){}/* Word тузилмаса ҳам маълумот сақланади */
    const r=await window.QABUL_SAVE(b,wordNom(),data(),S.id);dDel(key);if(S.key===key){S.id=(r&&r.id)||S.id;S.tegdi=false}
    const p=NAVBAT.find(x=>x.id===nav);if(p)p.saved=true;m.textContent='✓ Сақланди — «АРХИВ» да кўринади';if(ARX)arxiv()}
  catch(e){m.textContent='Сақланмади: '+((e&&e.message)||'хато')}finally{S.yozilmoqda=false;bt.disabled=false}}

/* ---------- 6б. АРХИВ — сақланган беморлар жадвали ---------- */
let ARX=false,ARX_SEQ=0;
async function arxiv(){const b=document.getElementById('qlArx');if(!b)return;if(!ARX){b.innerHTML='';return}const seq=++ARX_SEQ;if(!b.firstChild)b.innerHTML='<div class="hint">Юкланмоқда…</div>';
  let L;try{L=await window.QABUL_ARXIV.list()}catch(e){if(seq===ARX_SEQ)b.innerHTML=`<div class="err">Архив юкланмади: ${esc((e&&e.message)||'хато')}</div>`;return}if(seq!==ARX_SEQ||!ARX)return;
  const Y=new Date().getFullYear();const td='padding:7px 6px;border-bottom:1px solid var(--line,#e5e7eb);vertical-align:top;text-align:left';
  b.innerHTML=`<div class="card" style="padding:14px 16px;margin-bottom:16px"><h3 style="margin:0 0 8px">🗂 АРХИВ — сақланган қабул листлари (${L.length})</h3>${L.length?`<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:13.5px"><thead><tr>${['№','Бемор','Туғилган йили','Телефон','Диабет / асосий муаммо','Кўрсаткичлар','Сақланган','Амалиёт'].map(h=>`<th style="${td}">${h}</th>`).join('')}</tr></thead><tbody>${L.map((d,i)=>{const q=d.brief||{};const k=[q.bp&&'А/Б '+q.bp,q.glu&&'қанд '+q.glu,q.hba1c&&'HbA1c '+q.hba1c+'%',q.weight&&q.weight+' кг'].filter(Boolean).join(', ');
    return `<tr data-arx="${esc(d.id)}"><td style="${td}">${i+1}</td><td style="${td}">${d.unreadable?'(ўқиб бўлмади — шифрлаш калити ўзгарган)':`<button type="button" data-arxop="och" title="Варақни очиш" style="text-align:left;font-weight:700;padding:0;min-height:0;border:0;background:none;box-shadow:none;color:var(--brand,#0B6B4A);text-decoration:underline">${esc(d.patientName||'—')}</button>`}</td><td style="${td}">${esc(q.byear||'—')}${nf(q.byear)?` (${Y-nf(q.byear)} ёш)`:''}${q.sex?', '+esc(q.sex):''}</td><td style="${td};white-space:nowrap">${esc(q.tel||'—')}</td><td style="${td}">${esc([q.tur,q.muammo].filter(Boolean).join(' · ')||'—')}</td><td style="${td}">${esc(k||'—')}</td><td style="${td}">${d.updatedAt?esc(new Date(d.updatedAt).toLocaleString('ru-RU',{dateStyle:'short',timeStyle:'short'})):''}<br><span class="hint">${esc(d.doctorName||'')}</span></td><td style="${td}">${d.unreadable?'':`<div style="display:flex;flex-wrap:nowrap;gap:6px;align-items:center"><button type="button" class="primary" data-arxop="kurs" title="Стационар даволаш режасига ўтказиш" aria-label="Стационар даволаш режасига ўтказиш" style="padding:4px 8px;font-size:12px;line-height:1.3;min-height:0;border-radius:8px;white-space:nowrap;box-shadow:none">➜ Даволаш режаси</button><button type="button" data-arxop="forma" title="Шикоятларни асосий формага қўшиш" aria-label="Шикоятларни асосий формага қўшиш" style="padding:4px 8px;font-size:12px;line-height:1.3;min-height:0;border-radius:8px;white-space:nowrap;box-shadow:none">➜ Шикоятлар</button></div>`}</td></tr>`}).join('')}</tbody></table></div>`:'<div class="hint">Ҳали сақланган бемор йўқ. Қабул листини тўлдириб, «Сақлаш» ни босинг.</div>'}<div class="hint" id="qlArxMsg" role="status" style="margin-top:8px"></div></div>`}
/* бошқа бемор устига ёзиб юбормаслик: 1-босиш огоҳлантиради, 2-босиш бажаради */
let TASDIQ='';
function tasdiq(k,matn){if(TASDIQ===k){TASDIQ='';return true}TASDIQ=k;setTimeout(()=>{if(TASDIQ===k)TASDIQ=''},6000);msgEl().textContent=matn+' Давом этиш учун яна бир марта босинг.';return false}
async function arxAmal(id,op){XABAR='qlArxMsg';let d;try{d=await window.QABUL_ARXIV.get(id)}catch(e){msgEl().textContent='Очилмади: '+((e&&e.message)||'хато');XABAR=null;return}
  const q=d&&d.data&&d.data.qabul;if(!q||d.unreadable){msgEl().textContent='Бу ёзувда маълумот йўқ';XABAR=null;return}
  if(op==='och'){XABAR=null;await navOl();yukla(yozuvdan(q),{key:'a:'+id,manba:'arxiv',id,navbatId:q.navbatId||null});S.on=true;draw();msgEl().textContent='Архивдан очилди — ўзгартирсангиз «Сақлаш» ни босинг';box().scrollIntoView({behavior:'smooth',block:'start'});return}
  /* амал пайтида очиқ варақ ҳолати ўзгармайди: вақтинча архив ёзуви қўйилади, кейин қайтарилади (ҳаммаси синхрон) */
  const keep=Object.assign({},S);try{Object.assign(S,bosh(),JSON.parse(JSON.stringify(yozuvdan(q))));const n=S.v.name||'';
    if(op==='kurs'){const cur=VAL('st_name'),bor=cur||VAL('st_w')||VAL('st_age')||VAL('ku_note');if(NM(cur)!==NM(n)&&bor){if(!tasdiq('k'+id,`Стационар бўлимида бошқа варақ очиқ${cur?' ('+cur+')':''} — у тозаланади.`))return;if(typeof window.QABUL_YANGI_KURS==='function')window.QABUL_YANGI_KURS();const sx=document.getElementById('st_sex');if(sx)delete sx.dataset.qlSet}toKurs()}
    else{const cur=FV('name');if(cur&&NM(cur)!==NM(n)&&!tasdiq('f'+id,`Асосий формада бошқа бемор: ${cur}. Шикоятлар ${n} дан олинади.`))return;toForm()}}
  finally{Object.assign(S,keep);XABAR=null}}

/* ---------- 7. Ўрнатиш ---------- */
function mount(){if(document.getElementById('qlBtn'))return;let host=null,before=null;
  if(window.QABUL_MOUNT){host=document.querySelector(window.QABUL_MOUNT);if(!host)return}else{host=document.getElementById('stat');if(!host)return;before=host.firstElementChild}
  const w=document.createElement('div');w.id='qlWrap';w.innerHTML=`<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px"><button type="button" id="qlBtn" aria-expanded="false" style="border-color:var(--brand,#0B6B4A);color:var(--brand,#0B6B4A);font-weight:700">📝 Қандли диабет — қабул листи</button><button type="button" id="qlArxBtn" aria-expanded="false" style="border-color:var(--brand,#0B6B4A);color:var(--brand,#0B6B4A);font-weight:700">🗂 АРХИВ</button></div><div id="qlArx"></div><div id="qlBox"></div>`;
  host.insertBefore(w,before);const bt=document.getElementById('qlBtn'),ab=document.getElementById('qlArxBtn');
  bt.onclick=async()=>{if(S.on){S.on=false;bt.setAttribute('aria-expanded','false');draw();return}bt.disabled=true;try{const t=await navOch();S.on=true;bt.setAttribute('aria-expanded','true');draw();msgEl().textContent=t}finally{bt.disabled=false}};
  ab.onclick=()=>{ARX=!ARX;ab.setAttribute('aria-expanded',String(ARX));arxiv()};
  document.getElementById('qlArx').addEventListener('click',e=>{const x=e.target.closest('[data-arxop]');if(!x)return;const r=x.closest('[data-arx]');x.disabled=true;arxAmal(r.dataset.arx,x.dataset.arxop).finally(()=>{x.disabled=false})});
  /* шифокор тегинганини белгилаш (қоралама фақат шунда ёзилади); навбат танлаш бундан мустасно */
  const teg=e=>{if(e.target&&e.target.id!=='qlNav')S.tegdi=true},qb=document.getElementById('qlBox');qb.addEventListener('input',teg,true);qb.addEventListener('change',teg,true);qb.addEventListener('click',e=>{if(e.target.closest('[data-qadd],[data-qdel]'))S.tegdi=true},true)}
const go=()=>{try{mount()}catch(e){}};if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',go);else go();
window.QabulListi={ver:VER,toKurs,kursDx,data,model,blankHtml,word,hisob,mount,open(){S.on=true;mount();draw()},saqla,arxiv,arxAmal,navOch,state:S,SH,DN};
})();
