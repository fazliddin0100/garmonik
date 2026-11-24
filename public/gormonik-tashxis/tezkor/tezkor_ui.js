/* ===== ТЕЗКОР — Гормоник протокол (v2, 18.11.2026) =====
   v2: беморга йўриқнома (вақт, овқатга нисбатан) дори базасидан; жинс фильтри;
       ташхис етишмаса — қайси таҳлил етишмаслиги ва «Ташхис асоси» саволлари;
       қўшимча ташхис; томчилар тўлиқ ёзилади; ҳар бир қаторни шифокор таҳрирлайди. */
window.TEZKOR_VERSIYA='4.2 (23.11.2026)';
(function(){
let TP,TD,T,DR;
function init(){if(DR)return true;TP=window.TEZ_P;TD=window.TEZ_D;T=window.Tezkor;if(!TP||!TD||!T)return false;DR=Object.fromEntries(TD.dorilar.map(d=>[d.id,d]));return true}
const MAP={hba1c:'hba1c',glucose:'glu',insulin:'ins',tsh:'tsh',ft4:'ft4',anti_tpo:'tpo',ferritin:'ferr',hb:'hb',mcv:'mcv',b12:'b12',k:'k',na:'na',
  acr:'acr',ldl:'ldl',alt:'alt',ast:'ast',plt:'plt',testosterone:'testo',prolactin:'prl',hct:'hct',vitd:'vitd',weight:'weight',height:'height',
  tg:'tg',uric:'uric',e2:'e2',ggt:'ggt',pbf:'pbf',vfl:'vfl',smm:'smm',whr:'whr',bmr:'bmr',smi:'smi'};
try{Object.assign(MAP,window.TEZ_MAP||{})}catch(e){}   // сервер майдон номлари бошқача бўлса — tezkor_adapter.js да window.TEZ_MAP={pbf:'inbody_fat',...}
const ONLY_F=['coc','estradiol_mht','progesterone','mastodynon','primrose_oil'],ONLY_M=['nebido','testosterone','tadalafil','dapoxetine','tongkat_ali','hcg','clomiphene'];
const ORD=['diabetes_t1','diabetes_t2','gdm','preg_thyroid','dm_nephropathy','dm_neuropathy','dm_retinopathy','thyrotox','thyroid_hypo','nodular_goiter','addison','hyperprolactinemia','pcos','infertility','obesity','hypertension','male_hypogonadism','osteoporosis','gout','insulin_resistance','lipid_liver','masld','hair_loss','anemia','menopause','vegetative','vitd','fatigue'];
const EXCL={diabetes_t1:['diabetes_t2','insulin_resistance'],gdm:['diabetes_t2','insulin_resistance','obesity'],preg_thyroid:['thyroid_hypo','obesity','insulin_resistance']};
const onForm=k=>{const f=MAP[k];if(!f)return false;try{return !!document.querySelector(`#f [name="${f}"],[name="${f}"]`)}catch(e){return false}};
const DERIVED=['homa_ir','bmi','egfr','fib4','age','sex','sbp','dbp'];
// 4.0: бир гуруҳдаги алмаштириладиган дорилар (шифокор танлайди)
const BRAND_OK=['semaglutide','tirzepatide','empagliflozin','sglt2'];
const ALT={levothyroxine:['lt4_lt3'],lt4_lt3:['levothyroxine'],semaglutide:['tirzepatide'],tirzepatide:['semaglutide'],sglt2:['empagliflozin'],empagliflozin:['sglt2']};
// 4.0: вазн камайтириш йўли — ТМИ, ёндош касаллик ва беморнинг хоҳишига қараб
const OZ={turmush:{t:'🍽 Фақат турмуш тарзи',d:[]},tabletka:{t:'💊 Уколсиз (таблетка + БАД)',d:['metformin','psyllium','berberine']},sema:{t:'💉 Семаглутид',d:['semaglutide']},tirz:{t:'💉 Тирзепатид',d:['tirzepatide']}};
const PREG_NO=['lt4_lt3','empagliflozin','berberine','perindopril','losartan','amlessa','noliprel','vamloset','lortenza','ekvator','co_amlessa','co_vamloset','ekvapress','torasemide','sglt2','semaglutide','tirzepatide','statin','acei_arb','spironolactone','allopurinol','febuxostat','alendronate','minoxidil','nebido','testosterone','dpp4','gliclazide','insulin_glp1','amlodipine','bisoprolol','carvedilol','levofloxacin','cabergoline','coc','estradiol_mht','dapoxetine','tadalafil'];
const OMIL=['chekadi','alkogol','xurrak'];
let TZ;const reset=()=>{TZ={sel:[],belgi:{},qolda:{},off:{},on:{},extra:[],tomchi:[],ack:{},lab:{},edit:{},dx:[],plan:null,htn:null,doza:{},oz:null,alt:{},brand:{},glpYomon:0}};reset();
/* Бемор карточкаси: «Тезкор» ойнасидаги танловлар ҳам базага сақланади ва қабул қайта очилганда тикланади */
window.tezkorState={get:()=>{try{if(!TZ||!TZ.open)return null;return JSON.parse(JSON.stringify(Object.assign({},TZ,{plan:null})))}catch(e){return null}},
  set:s=>{try{reset();if(s&&typeof s==='object'&&init()){Object.assign(TZ,JSON.parse(JSON.stringify(s)),{plan:null});draw()}}catch(e){}}};
const A=s=>String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const f=x=>String(x).replace('.',',');

// «Бошқа натижалар» ва бошқа матн майдонларидан таҳлилларни олиш (ТГ, сийдик кислотаси, ГГТ, эстрадиол, InBody)
function parseText(){let t='';try{t=[...document.querySelectorAll('#f textarea')].map(e=>e.value).join(' \n ')}catch(e){}if(!t)return {};
  const o={},n=s=>+String(s).replace(',','.');
  const g=(re,k,fn)=>{const all=[...t.matchAll(new RegExp(re.source,re.flags.includes('g')?re.flags:re.flags+'g'))],m=all[all.length-1];if(m){const v=fn?fn(m):n(m[1]);if(!isNaN(v)&&v>0)o[k]=Math.round(v*100)/100}};
  g(/триглицерид[а-яё]*[^0-9\n]{0,25}?(\d+[.,]?\d*)/i,'tg');
  g(/сийдик кислота[а-яё]*[^0-9\n]{0,25}?(\d+[.,]?\d*)\s*(мг\/дл|mg\/dl|мкмоль)?/i,'uric',m=>{const v=n(m[1]);return Math.round(/мг|mg/i.test(m[2]||'')||v<20?v*59.48:v)});
  g(/\bГГТ[^0-9\n]{0,15}?(\d+[.,]?\d*)/i,'ggt');
  g(/эстрадиол[^0-9\n]{0,20}?(\d+[.,]?\d*)\s*(пмоль|pmol)?/i,'e2',m=>/пмоль|pmol/i.test(m[2]||'')?n(m[1])/3.67:n(m[1]));
  g(/(бел-сон нисбати|WHR)[^0-9\n]{0,25}?(\d[.,]\d+)/i,'whr',m=>n(m[2]));
  g(/(асосий алмашинув|BMR)[^0-9\n]{0,25}?(\d{3,4})/i,'bmr',m=>n(m[2]));
  g(/(скелет-мушак индекси|SMI)[^0-9\n]{0,30}?(\d+[.,]\d+)/i,'smi',m=>n(m[2]));
  g(/(ёғ фоизи|PBF)[^0-9\n]{0,25}?(\d+[.,]?\d*)/i,'pbf',m=>n(m[2]));
  g(/(висцерал ёғ[а-яё ]*|VFL)[^0-9\n]{0,25}?(\d+)/i,'vfl',m=>n(m[2]));
  g(/(ишқорий фосфатаза|ALP)[^0-9\n]{0,20}?(\d+[.,]?\d*)/i,'alp',m=>n(m[2]));
  // 3.9.2: гормонлар — лаборатория PDF и ёки AI «Бошқа натижалар» га ёзганидан Тезкор ўзи олади
  const W='(?:^|[^А-ЯЁа-яёA-Za-z])',E='(?![А-ЯЁа-яёA-Za-z])';
  g(new RegExp(W+'ЛГ'+E+'(?!\\s*\\/)[^0-9\\n]{0,20}?(\\d+[.,]?\\d*)'),'lh');
  g(new RegExp('(?:^|[^А-ЯЁа-яёA-Za-z/])ФСГ'+E+'(?![^\\n]*нисбат)[^0-9\\n]{0,20}?(\\d+[.,]?\\d*)'),'fsh');
  g(/(ГСПГ|SHBG)[^0-9\n]{0,20}?(\d+[.,]?\d*)/i,'shbg',m=>n(m[2]));
  g(/^(?![^\n]*(?:сўлак|сийдик|слюн|моч|суткал))[^\n]*?(?:^|[^а-яё])кортизол[^0-9\n]{0,20}?(\d+[.,]?\d*)\s*(нмоль|мкг\/дл|мкг\/dl|ug\/dl)?/im,'cortisol',m=>/мкг|ug/i.test(m[2]||'')?n(m[1])*27.59:n(m[1]));
  g(/АКТГ[^0-9\n]{0,20}?(\d+[.,]?\d*)/i,'acth');
  g(/(рТТГ|TRAb|TSHR)[^0-9\n]{0,20}?(\d+[.,]?\d*)/i,'trab',m=>n(m[2]));
  g(/(ПСА умумий|умумий ПСА|PSA total|\bPSA\b)[^0-9\n]{0,20}?(\d+[.,]?\d*)/i,'psa',m=>n(m[2]));
  g(/(эркин Т3|fT3|FT3)[^0-9\n]{0,20}?(\d+[.,]?\d*)\s*(пг\/мл|pg\/ml)?/i,'ft3',m=>/пг|pg/i.test(m[3]||'')?n(m[2])*1.536:n(m[2]));
  g(/(АМГ|AMH)[^0-9\n]{0,20}?(\d+[.,]?\d*)/i,'amg',m=>n(m[2]));
  g(/ОГТТ 2 соат[^0-9\n]{0,15}?(\d+[.,]?\d*)/i,'ogtt2');
  g(/ОГТТ 0 соат[^0-9\n]{0,15}?(\d+[.,]?\d*)/i,'ogtt0');
  g(/FSS[^0-9\n]{0,30}?(\d+)/i,'fss');g(/PHQ-2[^0-9\n]{0,20}?(\d+)/i,'phq2');g(/GAD-2[^0-9\n]{0,20}?(\d+)/i,'gad2');
  return o}
window.tezkorParse=parseText;
function ctx(){
  const lab={};for(const[k,fl]of Object.entries(MAP)){const v=num(fl);if(v!=null&&!isNaN(v))lab[k]=v}
  const U=window.TIROID_USI;if(U){if(U.tirads)lab.tirads=U.tirads;if(U.tugun_mm)lab.tugun=U.tugun_mm;if(U.hajm)lab.usi_hajm=U.hajm}
  try{Object.entries(parseText()).forEach(([k,v])=>{if(lab[k]==null)lab[k]=v})}catch(e){}
  for(const[k,v]of Object.entries(TZ.lab))if(v!==''&&v!=null&&!isNaN(+v))lab[k]=+v;
  const e=egfr();if(e)lab.egfr=Math.round(e);
  const pu=num('pulse');if(pu!=null&&lab.pulse==null)lab.pulse=pu;
  const bp=String(val('bp')||'').match(/(\d{2,3})\s*\/\s*(\d{2,3})/);if(bp){if(lab.sbp==null)lab.sbp=+bp[1];if(lab.dbp==null)lab.dbp=+bp[2]}
  const sx=val('sex');const belgi={...TZ.belgi};if(window.TIROID_USI&&window.TIROID_USI.kop_tugun)belgi.kop_tugun=true;if(TZ.sel.includes('hypertension'))belgi.ag=true;
  return {lab,belgi,qolda:TZ.qolda,jins:sx==='аёл'?'ayol':sx==='эркак'?'erkak':null,yosh:ageNow()||null,protokollar:TZ.sel};
}
const protoOk=(p,c)=>!p.jins||!c.jins||p.jins===c.jins;
function suggest(c){const l=c.lab,s=new Set();
  try{const tx=[...document.querySelectorAll('#f textarea')].map(e=>e.value).join(' ');if(/чарча|ҳолсиз|холсиз|ҳолдан той|холдан той|charcha|holsiz|усталость|слабость/i.test(tx))s.add('fatigue')}catch(e){}
  if(l.fss>=36)s.add('fatigue');
  if(l.tsh>4||l.anti_tpo>34)s.add('thyroid_hypo');if(l.tsh!=null&&l.tsh<0.1)s.add('thyrotox');
  if(l.hba1c>=6.5||l.glucose>=7)s.add('diabetes_t2');else if(l.hba1c>=5.7||(l.glucose&&l.insulin&&l.glucose*l.insulin/22.5>2.7))s.add('insulin_resistance');
  const bmi=l.weight&&l.height?l.weight/Math.pow(l.height/100,2):null;if(bmi>=25)s.add('obesity');
  if(l.vitd<30)s.add('vitd');if(l.ferritin<30||(l.hb&&l.hb<(c.jins==='erkak'?130:120)))s.add('anemia');
  if(l.ldl>3)s.add('lipid_liver');if(c.jins==='erkak'&&l.testosterone<12)s.add('male_hypogonadism');if(l.sbp>=140||l.dbp>=90)s.add('hypertension');if(l.alt>40)s.add('masld');if(l.pbf>(c.jins==='ayol'?32:25)||l.vfl>=10)s.add('obesity');if(l.uric>(c.jins==='ayol'?360:420))s.add('gout');if(l.tugun||(l.usi_hajm>(c.jins==='erkak'?25:18)))s.add('nodular_goiter');if(window.TIROID_USI&&window.TIROID_USI.ait&&l.tsh>4)s.add('thyroid_hypo');
  // қайта ташриф: олдинги ташхислар ҳам таклиф қилинади (назоратга олинган касаллик тушиб қолмасин)
  try{const pt=prevDxText();[[/E11/,'diabetes_t2'],[/E10/,'diabetes_t1'],[/I1[0-5]/,'hypertension'],[/E66/,'obesity'],[/E0[36]|гипотиреоз|АИТ/,'thyroid_hypo'],[/E05/,'thyrotox'],[/E78/,'lipid_liver'],[/E55/,'vitd'],[/D5[0-3]|D64/,'anemia'],[/E28\.2/,'pcos'],[/M10|E79/,'gout'],[/E04/,'nodular_goiter'],[/K7[06]/,'masld'],[/E23\.0|E29/,'male_hypogonadism'],[/E27\.1/,'addison'],[/E22\.1/,'hyperprolactinemia'],[/M8[01]/,'osteoporosis']].forEach(([re,id])=>{if(re.test(pt))s.add(id)})}catch(e){}
  return s}
const walkQ=(c,b,q)=>{if(!c||typeof c!=='object')return;if(Array.isArray(c))return c.forEach(x=>walkQ(x,b,q));if(c.belgi)b.add(c.belgi);if(c.qolda)q.add(c.qolda);Object.values(c).forEach(v=>typeof v==='object'&&walkQ(v,b,q))};
// 2-бўлим: фақат дори шартларидаги саволлар (ташхис саволлари — 3-бўлимда, протокол ичида)
function questions(){const b=new Set(),q=new Set();
  TP.protokollar.filter(p=>TZ.sel.includes(p.id)).forEach(p=>{walkQ(p.dorilar,b,q);(p.savollar||[]).forEach(x=>q.add(x))});
  TZ.tomchi.forEach(id=>{const t=TP.tomchi_shablonlari.find(x=>x.id===id);if(t)walkQ(t.shart,b,q)});
  TP.protokollar.filter(p=>TZ.sel.includes(p.id)).forEach(p=>{const tb=new Set(),tq=new Set();walkQ(p.tashxislar.map(t=>t.shart),tb,tq);tq.forEach(x=>q.delete(x))});
  return {b:[...b],q:[...q]}}
function dxQuestions(p){const b=new Set(),q=new Set();walkQ(p.tashxislar.map(t=>t.shart),b,q);return {b:[...b],q:[...q]}}

// ---------- Гипертензия: гуруҳлар ва тавсия ----------
const HC={ACE:/^(perindopril|amlessa|noliprel|ekvator|co_amlessa|ekvapress|acei_arb)$/,ARB:/^(losartan|vamloset|lortenza|co_vamloset)$/,
  CCB:/^(amlodipine|amlessa|vamloset|lortenza|ekvator|co_amlessa|co_vamloset|ekvapress)$/,TZD:/^(noliprel|co_amlessa|co_vamloset|ekvapress)$/};
function htnRec(c,dxt){const l=c.lab;const q=c.qolda;
  if(c.belgi.homilador)return {ids:['methyldopa'],t:'ҳомиладорлик — метилдопа (ИАПФ/АРБ мумкин эмас)'};
  const g=l.sbp>=180||l.dbp>=110?3:l.sbp>=160||l.dbp>=100?2:1;
  const hi=/E1[01]|диабет|N18|нефропат|R80|альбуминур/i.test(dxt)||(c.yosh||0)>=65&&g>1;
  let st=g>=3?3:(g===2||hi)?2:1;if((c.yosh||0)>=80&&g===1)st=1;
  if(q['Олдинги даво: 1 та дори билан мақсадга етмаган'])st=Math.max(st,2);
  if(q['Олдинги даво: 2 та дори билан мақсадга етмаган'])st=Math.max(st,3);
  if(q['Олдинги даво: 3 та дори билан мақсадга етмаган (резистент)'])st=4;
  const gout=/M10|E79|подагра|гиперурикем/i.test(dxt)||l.uric>420,ckd=l.egfr<30;
  let ids,t;
  if(gout){ids=st===1?['losartan']:['lortenza'];if(st>=3)ids.push('bisoprolol');t='подагра — лозартан асосида, тиазидсиз'}
  else if(ckd){ids=st===1?['perindopril']:['amlessa'];if(st>=3)ids.push('torasemide');t='eGFR <30 — тиазид ўрнига торасемид'}
  else{ids=[[,'perindopril','amlessa','co_amlessa','co_amlessa'][st]];t=['','1 даража, хавф паст — битта дори','иккита дори битта таблеткада (ESH 2023)','учта дори битта таблеткада','резистент — учта дори + спиронолактон'][st]}
  if(st===4&&!gout&&!ckd){if(!(l.k>=4.5)&&!(l.egfr<45))ids.push('spironolactone');else ids.push('bisoprolol')}
  return {ids,t:`${st}-қадам: ${t}`,st}}
// ---------- беморга йўриқнома ----------
function card(id,c,dxt,ids){const b=(DR[id]||{}).bemor;if(!b)return null;
  const ok=x=>(!x.dx||new RegExp(x.dx,'i').test(dxt))&&(!x.qolda||c.qolda[x.qolda])&&(!x.jins||x.jins===c.jins)&&(!x.dori||[...ids].some(i=>new RegExp('^('+x.dori+')$').test(i)))&&(!x.yosh_min||(c.yosh||0)>=x.yosh_min);
  let y=b.y,m=b.m;const al=(b.alt||[]).filter(ok);const ay=al.find(x=>x.y),am=al.find(x=>x.m),an=al.find(x=>x.inn);if(ay)y=ay.y;if(am)m=am.m;
  return {inn:an?an.inn:b.inn,savdo:an?an.savdo:(b.savdo??''),nega:((b.nega||[]).find(ok)||{}).t||'',y,m}}
function special(id,c,k){const l=c.lab;const S=x=>TZ.sel.includes(x);const w=l.weight||70;
  if(S('diabetes_t1')&&(id==='insulin_basal'||id==='insulin_bolus')){const old=c.qolda['1-тур диабет аввал тасдиқланган, инсулинда'];const tdd=Math.round(0.5*w),ba=Math.round(tdd*0.45),bo=Math.max(2,Math.round(tdd*0.55/3));
    if(id==='insulin_basal')return {...k,inn:'Инсулин деглудек',savdo:'Тресиба',y:`${old?'___':ba} бирлик ҳар куни бир вақтда (22:00), сон терисига. Ҳар 3 кунда эрталабки қанд 7 дан юқори бўлса — 1–2 бирлик қўшинг; 4 дан паст бўлса — 2 бирлик камайтиринг`,m:'умрбод',doza:old};
    return {...k,y:`Ҳар асосий овқатдан 10–15 дақиқа олдин ${old?'___':bo} бирлик (нонушта, тушлик, кечки овқат), қорин терисига. Овқатдан олдинги қанд 10 дан юқори бўлса — ҳар 2 ммоль/л учун 1 бирлик қўшинг; овқат кам бўлса — камайтиринг`,m:'умрбод',doza:old}}
  if(S('gdm')&&id==='insulin_basal')return {...k,inn:'Инсулин детемир',savdo:'Левемир',y:'4 бирлик кечқурун 22:00 да, тери остига. Ҳар 3 кунда оч қоринга қанд 5,1 дан юқори бўлса — 2 бирлик қўшинг; 3,5 дан паст бўлса — 2 бирлик камайтиринг',m:'туғруққача'};
  if(S('gdm')&&id==='insulin_bolus')return {...k,y:'2 бирлик энг катта овқатдан 10 дақиқа олдин. Ҳар 3 кунда шу овқатдан 1 соат кейинги қанд 7,0 дан юқори бўлса — 1–2 бирлик қўшинг',m:'туғруққача'};
  if(S('preg_thyroid')&&id==='levothyroxine'){if(c.qolda['Ҳомиладорликдан олдин Эутирокс ичарди'])return {...k,savdo:'Эутирокс',y:'___ мкг (олдинги дозадан 25–30% кўп): 1 таблетка ҳар куни эрталаб оч қоринга, ярим стакан сув билан; нонушта — 40 дақиқадан кейин',m:'туғруққача; туғруқдан кейин олдинги дозага қайтилади',doza:true};
    const d=l.tsh>10?Math.max(75,Math.min(150,Math.round(1.6*w/25)*25)):l.tsh>4?50:25;
    return {...k,savdo:`Эутирокс ${d} мкг`,y:'1 таблетка ҳар куни эрталаб оч қоринга, ярим стакан сув билан; нонушта, чой ва кофе — 40 дақиқадан кейин',m:'туғруққача; ҳар 4 ҳафтада ТТГ'}}
  if((S('preg_thyroid')||c.belgi.homilador)&&id==='potassium_iodide')return {...k,m:'ҳомиладорлик ва эмизиш даврида'};
  if(id==='levothyroxine'&&c.qolda['Гипотиреоз аввал тасдиқланган, Эутирокс ичяпти'])return {...k,savdo:'Эутирокс',y:'___ мкг: 1 таблетка ҳар куни эрталаб оч қоринга, ярим стакан сув билан. Нонушта, чой ва кофе — 40 дақиқадан кейин',m:'доимий; 6–8 ҳафтада ТТГ',doza:true};
  if(id==='thiamazole'&&c.qolda['Тиреотоксикоз аввал тасдиқланган, Тирозол ичяпти'])return {...k,y:'___ таблетка эрталаб нонуштадан кейин',m:'4 ҳафтадан кейин таҳлил; жами 12–18 ой',doza:true};
  if(id==='levothyroxine'){const w=l.weight||70,old=(c.yosh||0)>=60||c.belgi.yukqtk;let d;
    if(old)d=25;else if(l.tsh>10||c.qolda['Тиреоидэктомиядан кейин'])d=Math.max(50,Math.min(150,Math.round(1.6*w/25)*25));else d=w>=60?50:25;
    return {...k,savdo:`Эутирокс ${d} мкг`,y:'1 таблетка ҳар куни эрталаб оч қоринга, ярим стакан сув билан. Нонушта, чой ва кофе — 40 дақиқадан кейин',m:'доимий; 6–8 ҳафтада ТТГ га қараб доза тўғриланади'}}
  if(id==='thiamazole'){const r=l.ft4?l.ft4/22:null;let y,mg;
    if(r==null||r<=1.5){mg=10;y='1 таблетка эрталаб нонуштадан кейин'}else if(r<=2){mg=15;y='1½ таблетка эрталаб нонуштадан кейин'}
    else if(r<=3){mg=20;y='2 таблетка эрталаб нонуштадан кейин'}else{mg=30;y='2 таблетка эрталаб ва 1 таблетка кечқурун, овқатдан кейин'}
    return {...k,savdo:'Тирозол 10 мг',y:`${y} (${mg} мг кунига)`,m:'4 ҳафтадан кейин таҳлил, доза шифокор томонидан камайтирилади; жами 12–18 ой',noft4:r==null}}
  return k}
function tomchiLines(t){const tark=t.eritma?`${t.eritma} + ${t.preparat}`:t.preparat;const yub=[t.yol,t.tezlik].filter(Boolean).join(', ');
  return {y:[`Таркиби: ${tark}`,yub?`Юбориш: ${yub}`:'',t.vaqt?`Вақти: ${t.vaqt}`:'',t.izoh?'Эслатма: '+t.izoh:''].filter(Boolean).join('\n'),m:t.kurs||''}}

// Шошилинч ҳолатлар (бланка тузилмайди)

/* ===== 4.2: ЧАРЧОҚ САВОЛНОМАСИ — FSS (Krupp, 9 савол), PHQ-2, GAD-2 ===== */
const FSSQ=['Чарчаганимда ғайратим пасаяди','Жисмоний ҳаракат мени чарчатади','Мен осон чарчайман','Чарчоқ жисмоний фаолиятимга халақит беради','Чарчоқ менга тез-тез муаммо туғдиради',
 'Чарчоқ узоқ жисмоний фаолиятга йўл бермайди','Чарчоқ вазифаларимни бажаришга халақит беради','Чарчоқ — мени безовта қилаётган 3 та асосий белгидан бири','Чарчоқ ишим, оилам ёки ижтимоий ҳаётимга халақит беради'];
const PHQ=[['phq2','Охирги 2 ҳафтада: ҳеч нарсага қизиқиш ёки завқ йўқ'],['phq2','Кайфият тушкун, умидсизлик'],['gad2','Асабийлик, хавотир, ўзини қўйиб юбора олмаслик'],['gad2','Хавотирни тўхтата олмаслик']];
function fatSync(){const a=TZ.fssA||[],b=TZ.phqA||[];const done=a.filter(x=>x>0).length===9;const fss=done?a.reduce((x,y)=>x+y,0):null;
  const ph=b[0]!=null&&b[1]!=null?b[0]+b[1]:null,ga=b[2]!=null&&b[3]!=null?b[2]+b[3]:null;
  if(fss!=null)TZ.lab.fss=fss;else delete TZ.lab.fss;if(ph!=null)TZ.lab.phq2=ph;else delete TZ.lab.phq2;if(ga!=null)TZ.lab.gad2=ga;else delete TZ.lab.gad2;
  const set=(n,v,u)=>{if(window.LabPanel&&LabPanel.set)LabPanel.set(n,u,v==null?'':String(v))};      // архивга тушсин — кейинги кўрикда солиштирилади
  set('FSS чарчоқ шкаласи',fss,'балл');set('PHQ-2',ph,'балл');set('GAD-2',ga,'балл')}
function fatigueBox(){const a=TZ.fssA||(TZ.fssA=Array(9).fill(0)),b=TZ.phqA||(TZ.phqA=[null,null,null,null]);const done=a.filter(x=>x>0).length;const fss=a.reduce((x,y)=>x+y,0);
  const sel=(i,v)=>`<select data-tzfss="${i}" style="width:auto;padding:2px 4px">${['—',1,2,3,4,5,6,7].map((x,k)=>`<option value="${k}" ${k===v?'selected':''}>${x}</option>`).join('')}</select>`;
  const sel2=(i,v)=>`<select data-tzphq="${i}" style="width:auto;padding:2px 4px"><option value="" ${v==null?'selected':''}>—</option>${['Йўқ','Бир неча кун','Кунларнинг ярмидан кўпи','Деярли ҳар куни'].map((x,k)=>`<option value="${k}" ${k===v?'selected':''}>${k} — ${x}</option>`).join('')}</select>`;
  const ph=b[0]!=null&&b[1]!=null?b[0]+b[1]:null,ga=b[2]!=null&&b[3]!=null?b[2]+b[3]:null;
  return `<div class="sec"><h3>Чарчоқ саволномаси</h3><div class="hint">FSS — бемор ҳар бир жумлага 1 (умуман қўшилмайман) дан 7 (тўлиқ қўшиламан) гача баҳо беради. 36 ва юқори — сезиларли чарчоқ.</div>
   <div style="display:grid;grid-template-columns:1fr auto;gap:3px 10px;margin-top:6px;font-size:13px">${FSSQ.map((q,i)=>`<span>${i+1}. ${esc(q)}</span>${sel(i,a[i])}`).join('')}</div>
   <div style="margin-top:6px"><b>FSS: ${done===9?fss+' балл'+(fss>=36?' — сезиларли чарчоқ':' — норма чегарасида'):done+'/9 жавоб'}</b></div>
   <div class="hint" style="margin-top:8px">Сурункали чарчоқ синдроми мезонлари (IOM 2015) — биринчи учтаси + охирги иккитасидан биттаси; ТТГ, Hb, қанд нормал бўлиши шарт:</div>
   <div style="display:flex;flex-direction:column;gap:2px;margin-top:4px;font-size:13px">${['ch_6oy','ch_pem','ch_uyqu','ch_kogn','ch_ortost'].map(k=>`<label style="flex-direction:row;align-items:center;gap:6px"><input type="checkbox" data-tzb="${k}" ${TZ.belgi[k]?'checked':''} style="width:auto">${esc(TP.belgilar[k]||k)}</label>`).join('')}</div>
   <div class="hint" style="margin-top:8px">Кайфият ва хавотир (охирги 2 ҳафта):</div>
   <div style="display:grid;grid-template-columns:1fr auto;gap:3px 10px;margin-top:4px;font-size:13px">${PHQ.map(([,q],i)=>`<span>${esc(q)}</span>${sel2(i,b[i])}`).join('')}</div>
   <div style="margin-top:4px"><b>PHQ-2: ${ph??'—'}${ph>=3?' ⚠ депрессия скрининги мусбат':''} · GAD-2: ${ga??'—'}${ga>=3?' ⚠ хавотир':''}</b></div></div>`}
function ozRec(c){const l=c.lab,b=l.bmi||0,S=x=>TZ.sel.includes(x);
  const kasal=S('hypertension')||c.belgi.ag||S('diabetes_t2')||S('insulin_resistance')||S('masld')||S('lipid_liver')||c.belgi.xurrak||(l.homa_ir>2.7)||(l.hba1c>=5.7)||(l.ldl>=3.4)||(l.tg>=1.7)||(l.sbp>=130);
  let id,t;
  if(b<27){id='turmush';t='ТМИ <27 — дори кўрсатмаси йўқ: овқатланиш, ҳаракат, уйқу. 3 ойда −5%'}
  else if(b<30&&!kasal){id='turmush';t='ТМИ 27–29,9, ёндош касаллик йўқ — аввал 3 ой турмуш тарзи; натижа бўлмаса дори'}
  else if(b>=35){id='tirz';t='ТМИ ≥35 — энг кучли самара: тирзепатид (ўртача −15–20%); семаглутид ҳам мумкин'}
  else{id='sema';t=b<30?'ТМИ 27–29,9 + ёндош касаллик — семаглутид (ўртача −10–15%); укол хоҳламаса — уколсиз йўл':'ТМИ 30–34,9 — семаглутид (ўртача −10–15%); укол хоҳламаса — уколсиз йўл'}
  return {id,t,kasal}}
function respBox(p){const glp=p.rows.some(r=>r.glp||(/^(semaglutide|tirzepatide)$/.test(r.dori)&&r.davom));if(!(p.resp&&p.resp.length)&&!glp)return '';
  const ch=(v,t)=>`<button type="button" data-tzglp="${v}" style="padding:2px 8px;font-size:12px;${(TZ.glpYomon||0)===v?'background:var(--brand);color:#fff;border-color:var(--brand)':''}">${t}</button>`;
  return `<div style="margin:6px 0 4px;padding:8px 10px;border:1.5px solid var(--brand);border-radius:8px;background:#F3FAF6"><b>Даво самараси (олдинги кўрикка нисбатан)</b>${(p.resp||[]).map(x=>`<div style="font-size:13px">• ${esc(x)}</div>`).join('')}
   ${glp?`<div style="margin-top:4px;font-size:13px">Уколга чидамлилик: ${ch(0,'яхши')} ${ch(1,'ноқулайлик бор')} ${ch(2,'кўнгил айниш/қусиш кучли')}</div>`:''}</div>`}
function ozPanel(o){return `<div style="margin-top:10px;padding:8px 10px;border:1px solid var(--line);border-radius:8px"><b>Вазн камайтириш йўли</b> <span class="hint">${o.prev?'Давом':'Тавсия'}: ${esc(OZ[o.prev||o.id].t)} — ${esc(o.t)}</span>${TZ.oz?' <button type="button" data-tzozreset style="padding:0 8px">Тавсияга қайтариш</button>':''}
   <div style="display:flex;flex-wrap:wrap;gap:5px;margin-top:6px">${Object.entries(OZ).map(([k,v])=>{const on=o.ch===k;return `<button type="button" data-tzoz="${k}" style="padding:3px 9px;${on?'background:var(--brand);color:#fff;border-color:var(--brand)':''}">${on?'✓ ':''}${esc(v.t)}${k===(o.prev||o.id)?' ⭐':''}</button>`}).join('')}</div>
   <div class="hint" style="margin-top:4px">Бемор укол хоҳламаса — «Уколсиз» (метформин, псиллиум, берберин — ўртача −3–5%); кам вазн ортиқча бўлса — «Фақат турмуш тарзи». Ҳар бир йўл бўйича эслатма ўзи ўзгаради.</div></div>`}
function compute(){
  Object.entries(EXCL).forEach(([k,v])=>{if(TZ.sel.includes(k))TZ.sel=TZ.sel.filter(x=>!v.includes(x))});
  if(TZ.belgi.homilador)TZ.sel=TZ.sel.filter(x=>!['obesity','insulin_resistance','menopause'].includes(x));
  const c=ctx();const p=T.buildPlan(TP,TD,c);
  const dxs=[...p.tashxislar,...TZ.dx.map(x=>({matn:x.t,mkb:x.icd,qolda:true}))];
  const dxt=dxs.map(t=>t.matn+' '+(t.mkb||'')).join(' | ');
  let rows=p.dorilar.filter(d=>!TZ.off[d.dori]);
  // вазн камайтириш йўли
  let oz=null;if(TZ.sel.includes('obesity')){oz=ozRec(c);const pg=prevDrugs().map(d=>(d.inn+' '+(d.savdo||'')).toLowerCase()).join(' ');
    const prevCh=/тирзепат|седжаро|мунджаро|тирзетта/.test(pg)?'tirz':/семаглут|оземпик|орсема|семавик|велгия|квинсента/.test(pg)?'sema':null;
    if(prevCh&&!TZ.oz){oz.prev=prevCh;oz.t='олдинги даво давом эттирилмоқда'+(oz.id!==prevCh?'; бошқа вариант: '+OZ[oz.id].t.replace(/^\S+\s/,'').toLowerCase():'')}
    const ch=TZ.oz||prevCh||oz.id;oz.ch=ch;const dm=TZ.sel.includes('diabetes_t2');
    const glp=/^(semaglutide|tirzepatide)$/;
    if(ch==='turmush'||ch==='tabletka'){if(!dm)rows=rows.filter(r=>!glp.test(r.dori)&&r.dori!=='udca')}
    if(ch==='tabletka'){const l=c.lab,ay=c.jins==='ayol',add=(id,a)=>{if(DR[id]&&!rows.some(r=>r.dori===id))rows.push({dori:id,nomi:DR[id].nomi,asosiy:!!a,protokol:'obesity'})};
      const ir=(l.homa_ir>2.7)||(l.hba1c>=5.7)||(l.glucose>=5.6)||['insulin_resistance','pcos','diabetes_t2'].some(x=>TZ.sel.includes(x));
      if(ir&&!(l.egfr<30))add('metformin',true);                       // исботланган: −2–3 кг, диабет олдини олади
      add('psyllium',!ir);                                             // клетчатка: тўйиш, қанд ва холестерин
      if(!c.belgi.homilador&&!c.belgi.emizish&&(ir||l.ldl>=3||l.tg>=1.7||TZ.sel.includes('masld')||TZ.sel.includes('lipid_liver')))add('berberine');
      if(ay&&ir&&(TZ.sel.includes('pcos')||c.belgi.sikl_buzilgan))add('myo_inositol')}
    if(ch==='sema'||ch==='tirz'){const want=ch==='sema'?'semaglutide':'tirzepatide',other=ch==='sema'?'tirzepatide':'semaglutide';
      rows=rows.filter(r=>r.dori!==other);if(!rows.some(r=>r.dori===want))rows.push({dori:want,nomi:DR[want].nomi,asosiy:true,protokol:'obesity'})}}
  // алмаштириш (масалан: дапаглифлозин → эмпаглифлозин)
  rows=rows.map(r=>{const a=TZ.alt[r.dori];return a&&DR[a]&&!rows.some(x=>x.dori===a)?{...r,dori:a,nomi:DR[a].nomi,sxema:DR[a].odatiy_sxema,alt_from:r.dori}:r});
  p.ochiq.filter(d=>TZ.on[d.dori]).forEach(d=>rows.push({...d,qolda:true}));
  TZ.extra.forEach(id=>{if(!rows.some(r=>r.dori===id))rows.push({dori:id,nomi:DR[id].nomi,sxema:DR[id].odatiy_sxema,qolda:true,extra:true})});
  let htn=null;if(TZ.sel.includes('hypertension')){const rec=htnRec(c,dxt);const ph=prevHtnIds();const ch=TZ.htn||(ph.length?ph:rec.ids);if(ph.length&&!TZ.htn)rec.t='олдинги босим дориси давом эттирилди (мақсадда бўлмаса — тавсияга қайтаринг) · '+(rec.t||'');htn={rec,ch};
    if(ch.some(x=>HC.ACE.test(x)||HC.ARB.test(x)))rows=rows.filter(r=>r.dori!=='acei_arb');
    if(ch.some(x=>HC.CCB.test(x)))rows=rows.filter(r=>r.dori!=='amlodipine');
    ch.forEach(id=>{if(DR[id]&&!rows.some(r=>r.dori===id))rows.push({dori:id,nomi:DR[id].nomi,asosiy:true,protokol:'hypertension',htn:true})})}
  const ids=new Set(rows.map(r=>r.dori));
  rows=rows.map(r=>{const key=r.dori;let k=card(r.dori,c,dxt,ids);const d=DR[r.dori]||{};
    if(!k)k={inn:(d.nomi||r.nomi).replace(/\s*\(.*\)$/,''),savdo:((d.savdo_nomlari||[])[0]||''),nega:'',y:r.sxema||d.odatiy_sxema||'',m:'',nocard:true};
    k=special(r.dori,c,k);if(d.dozalar&&String(k.savdo||'').startsWith(d.savdo_asos)){const dd=TZ.doza[r.dori]||d.doza_def||d.dozalar[0];k={...k,savdo:`${d.savdo_asos} ${dd} мг`,dz:dd}}if(TZ.brand[r.dori]&&BRAND_OK.includes(r.dori)){const sf=(String(k.savdo||'').match(/\s+\d.*$/)||[''])[0];k={...k,savdo:TZ.brand[r.dori]+sf}}const e=TZ.edit[key]||{};return {...r,key,...k,y:e.y??k.y,m:e.m??k.m,edited:!!(e.y||e.m)}});
  TZ.tomchi.forEach(tid=>{const t=TP.tomchi_shablonlari.find(x=>x.id===tid);if(!t)return;const r=T.evalCond(t.shart,{...c,rejadagi:ids});
    const L=tomchiLines(t);const key='t:'+tid;const e=TZ.edit[key]||{};const k=card(t.dorilar[0],c,dxt,ids)||{};
    rows.push({dori:t.dorilar[0],key,tid,nomi:t.nomi||t.tugma,inn:t.nomi||t.tugma,savdo:'',nega:k.nega||'',y:e.y??L.y,m:e.m??L.m,tomchi:t.tur!=='таблетка',tab:t.tur==='таблетка',shart_ok:r})});
  // огоҳлантиришлар
  const W=[...p.ogohlantirish.filter(w=>w.kod!=='R7'&&w.kod!=='R8'&&!/ташхис қўйилмади/.test(w.matn))];
  const protoDrugs=new Set();TP.protokollar.filter(q=>TZ.sel.includes(q.id)).forEach(q=>q.dorilar.forEach(x=>protoDrugs.add(x.dori)));
  rows.forEach(r=>{
    if(r.tomchi&&r.shart_ok!==true){const t=TP.tomchi_shablonlari.find(x=>x.id===r.tid);W.push({daraja:t.shart_bajarilmasa,matn:`${r.nomi}: шарт бажарилмаган — ташхисни қўшинг ёки асосини ёзинг`})}
    if(c.jins==='erkak'&&ONLY_F.includes(r.dori))W.push({daraja:'red',matn:`${r.nomi}: эркакка ёзилмайди`});
    if(c.jins==='ayol'&&ONLY_M.includes(r.dori))W.push({daraja:'red',matn:`${r.nomi}: аёлга ёзилмайди`});
    if(r.extra&&protoDrugs.has(r.dori)){const o=p.ochiq.find(x=>x.dori===r.dori);if(o&&o.sabab)W.push({daraja:'amber',matn:`${r.inn}: протокол шарти бажарилмаган (${o.sabab}) — асосини саволларда белгиланг ёки ташхис қўшинг`})}
    if(r.extra&&!protoDrugs.has(r.dori)&&!r.tomchi)W.push({daraja:'amber',matn:`${r.inn}: танланган ташхисларда бу дорининг сабаби йўқ — тегишли ташхисни қўшинг`});
    if(r.dori==='neuropathic_pain'&&!c.belgi.ogriqli_neyropatiya&&!/нейропат|E11\.4/i.test(dxt))W.push({daraja:'amber',matn:'Дулоксетин: ташхисда нейропатия йўқ — саволлардан «Оғриқли нейропатия» ни белгиланг'});
    if(r.nocard&&!r.edited)W.push({daraja:'amber',matn:`${r.inn}: қачон ва овқатга нисбатан қандай ичилиши ёзилмаган — қаторни тўлдиринг`});
    if(/\bёки\b/i.test(r.y))W.push({daraja:'amber',matn:`${r.inn}: «ёки» бор — беморга битта вариант қолдиринг`});
    if(r.doza&&/___/.test(r.y))W.push({daraja:'red',matn:`${r.inn}: даво фонида — ҳозирги дозани «___» ўрнига ёзинг`});
    if(/^(nebido|testosterone)$/.test(r.dori)){
      if(c.lab.weight&&c.lab.height&&c.lab.weight/Math.pow(c.lab.height/100,2)>=35)W.push({daraja:'amber',matn:'Тестостерон: семизликда гипогонадизм кўпинча функционал — аввал вазн ташлаш (семаглутид); тестостерон — белгилар бўлса ва эрталабки тестостерон 2 марта паст бўлса'});
      if(c.lab.hct==null)W.push({daraja:'amber',matn:'Тестостерон бошлашдан олдин: гематокрит, ПСА, ЛГ/ФСГ топширилсин'});
      if(c.lab.sbp>=160||c.lab.dbp>=100)W.push({daraja:'amber',matn:'Тестостерон: босим назоратсиз — аввал босимни туширинг'});
      if(c.belgi.xurrak)W.push({daraja:'amber',matn:'Тестостерон: хуррак/апноэ бор — даволанмаган апноэда тестостерон эҳтиёт'});
      W.push({daraja:'amber',matn:'Тестостерон: фарзанд режаси сўралсин — Небидо сперматогенезни тўхтатади'});}
    if(c.belgi.homilador&&PREG_NO.includes(r.dori))W.push({daraja:'red',matn:`${r.inn}: ҳомиладорликда мумкин эмас`});
    if(c.belgi.homilador&&r.dori==='thiamazole'&&!(c.lab.hafta>=16))W.push({daraja:'red',matn:'Тиамазол: ҳомиладорликнинг 16-ҳафтасигача пропилтиоурацил'});
    if(c.belgi.homilador&&r.dori==='metformin')W.push({daraja:'amber',matn:'Метформин ҳомиладорликда биринчи танлов эмас — инсулин'});
    if(r.dori==='metformin'&&c.lab.egfr<30)W.push({daraja:'red',matn:'Метформин: eGFR <30 — мумкин эмас'});
    else if(r.dori==='metformin'&&c.lab.egfr<45)W.push({daraja:'amber',matn:'Метформин: eGFR 30–44 — кунига 1000 мг дан кўп эмас'});
    if(r.dori==='lt4_lt3'){W.push({daraja:'amber',matn:'Битирон (Т4+Т3): фақат Эутироксда ТТГ нормал бўлиб белгилар сақланса (ETA 2012). Биринчи танлов — левотироксин'});
      if((c.yosh||0)>=60||c.belgi.yukqtk)W.push({daraja:'red',matn:'Битирон (Т4+Т3): 60+ ёш ёки юрак касаллигида мумкин эмас — левотироксин'})}
    if(r.dori==='empagliflozin'&&c.lab.egfr<20)W.push({daraja:'red',matn:'Эмпаглифлозин: eGFR <20 — бошланмайди'});
    if(r.dori==='sglt2'&&c.lab.egfr<20)W.push({daraja:'red',matn:'иНГЛТ2: eGFR <20 — бошланмайди'});
    if(r.dori==='allopurinol'&&c.lab.egfr<60)W.push({daraja:'amber',matn:'Аллопуринол: eGFR <60 — 50 мг дан бошланг'});
    if(r.dori==='alendronate'&&c.lab.egfr<35)W.push({daraja:'red',matn:'Алендронат: eGFR <35 — мумкин эмас'});
    if(/^(semaglutide|tirzepatide)$/.test(r.dori)&&c.belgi.proliferativ)W.push({daraja:'amber',matn:'Пролифератив ретинопатияда ГПП-1 эҳтиёт — қанд тез тушса ретинопатия кучаяди; окулист назорати'});
    if(r.dori==='htp5'&&rows.some(x=>/^(escitalopram|paroxetine|fluvoxamine|neuropathic_pain|depress20|ssri_vasomotor)$/.test(x.dori)))W.push({daraja:'red',matn:'5-HTP антидепрессант билан — серотонин синдроми хавфи'});
    if(r.tid==='t_zoledronic'&&rows.some(x=>x.dori==='alendronate'))W.push({daraja:'red',matn:'Золедрон кислота ва алендронат бирга берилмайди — биттасини қолдиринг'});
    if(r.dori==='nebido'&&rows.some(x=>x.dori==='testosterone'))W.push({daraja:'red',matn:'Небидо ва Омнадрен бирга — иккита тестостерон препарати; биттасини қолдиринг'});
    if(/^(nebido|testosterone)$/.test(r.dori)&&c.lab.hct>=54)W.push({daraja:'red',matn:`Гематокрит ${c.lab.hct}% (≥54) — тестостерон мумкин эмас`});
    else if(/^(nebido|testosterone)$/.test(r.dori)&&c.lab.hct>=50)W.push({daraja:'amber',matn:`Гематокрит ${c.lab.hct}% (≥50) — тестостерон бошлашда эҳтиёт; чекиш ва апноэ гематокритни оширади`});
    if(/^(nebido|testosterone)$/.test(r.dori)&&c.lab.e2>60)W.push({daraja:'red',matn:'Эстрадиол юқори — тестостерон бермасдан олдин сабабини аниқланг'});
    if(r.dori==='semaglutide'&&c.lab.tg>=5.6)W.push({daraja:'amber',matn:`Триглицерид ${c.lab.tg} (≥5,6) — панкреатит хавфи; алкоголь тўхтатилсин, омега-3 4 г/кун ёки фенофибрат`});
    if(r.noft4)W.push({daraja:'amber',matn:'Тиамазол: эркин Т4 киритилмаган — доза 10 мг деб олинди'});
  });
  if(oz){const b=c.lab.bmi||0;
    if(oz.ch!=='turmush'&&b<27)W.push({daraja:'amber',matn:`ТМИ ${String(Math.round(b*10)/10).replace('.',',')} (<27) — вазн учун дори кўрсатмаси йўқ; «Фақат турмуш тарзи» тавсия этилади. Дори берилса, сабабини ёзинг`});
    else if(oz.ch!=='turmush'&&b<30&&!oz.kasal)W.push({daraja:'amber',matn:'ТМИ 27–29,9 ва ёндош касаллик йўқ — дори кўрсатмаси чегарада; аввал 3 ой турмуш тарзи'});
    if(b>=40||(b>=35&&oz.kasal))W.push({daraja:'info',matn:'ТМИ ≥40 (ёки ≥35 + ёндош касаллик) — бариатрик жарроҳ маслаҳати ҳам таклиф қилинсин'})}
  if(TZ.sel.includes('hypertension')&&!TZ.qolda['Гипертензия аввал тасдиқланган, дори ичяпти']&&!/I1[0-5]/.test(prevDxText()))W.push({daraja:'amber',matn:'Гипертензия бир марталик ўлчовда — уйда 1 ҳафта ўлчаб тасдиқлансин (эслатмада ёзилади)'});
  {const tm=rows.filter(r=>r.tomchi&&/томчилаб/.test(r.y));if(tm.length>3)W.push({daraja:'amber',matn:`Бир кунда ${tm.length} та томчи — 3 тадан кўп; кунларга бўлинг ёки энг кераклисини қолдиринг`});
   const bl=rows.filter(r=>/^(pentoxifylline|sulodexide|aspirin|clopidogrel|dipyridamole)$/.test(r.dori)||/^t_(trental|vessel|kurantil)$/.test(r.tid||''));if(bl.length>=2)W.push({daraja:'amber',matn:'Қон суюлтирувчилар бирга ('+bl.map(r=>r.inn).join(', ')+') — қон кетиш хавфи; яра, ретинопатия ва операция режасини сўранг'})}
  {const all=rows.map(r=>r.dori);const n=re=>all.filter(x=>re.test(x)).length;
   if(n(HC.ACE)+n(HC.ARB)>1)W.push({daraja:'red',matn:'Иккита ИАПФ/АРБ бирга (комбинация таркибини текширинг) — мумкин эмас'});
   if(n(HC.CCB)>1)W.push({daraja:'red',matn:'Амлодипин икки марта (комбинация ичида бор)'});
   if(n(HC.TZD)>1)W.push({daraja:'red',matn:'Тиазид диуретик икки марта'});
   if(n(HC.TZD)&&(/M10|E79|подагра|гиперурикем/i.test(dxt)||c.lab.uric>420))W.push({daraja:'amber',matn:'Тиазид/индапамид сийдик кислотасини оширади — подаграда лозартан+амлодипин (Лортенза) афзал'});
   if(n(HC.TZD)&&c.lab.egfr<30)W.push({daraja:'red',matn:'eGFR <30: тиазид ишламайди — торасемид'});
   if(all.includes('spironolactone')&&c.lab.k>5)W.push({daraja:'red',matn:'Спиронолактон: калий >5,0'});
   if(all.includes('spironolactone')&&n(HC.ACE)+n(HC.ARB)&&c.lab.k==null)W.push({daraja:'amber',matn:'Спиронолактон + ИАПФ/АРБ: калий ва креатинин 1–2 ҳафтада'});
   if(htn&&htn.rec.st>=2&&htn.ch.length===1&&/^(perindopril|losartan|amlodipine)$/.test(htn.ch[0]))W.push({daraja:'amber',matn:'Босим 2–3 даража ёки юқори хавф — битта дори кам; комбинация (2-қадам) тавсия этилади'});
   if(htn&&(c.lab.pulse>80)&&!all.includes('bisoprolol'))W.push({daraja:'info',matn:'Пульс >80 — бисопролол қўшиш мумкин (астма бўлмаса)'})}
  if(c.jins==='erkak'&&c.lab.e2>60)W.push({daraja:'amber',matn:`Эстрадиол ${c.lab.e2} пг/мл — эркакда жуда юқори: бирлигини текширинг (пмоль/л ÷3,67 = пг/мл). Ҳақиқатан >100 пг/мл бўлса — мояк УЗИ, буйрак усти КТ, ХГЧ (эстроген ишлаб чиқарувчи ўсма); семизликдаги ароматизация одатда 40–60 дан ошмайди`});
  if(c.lab.alt>120)W.push({daraja:'amber',matn:`АЛТ ${c.lab.alt} (>3 баравар) — HBsAg, анти-HCV, ГГТ натижасигача статин дозасини оширманг`});
  if(c.lab.tg>=10)W.push({daraja:'red',matn:`Триглицерид ${c.lab.tg} ≥10 — ўткир панкреатит хавфи юқори: зудлик билан пасайтириш`});
  if(c.lab.acr>3&&!TZ.sel.includes('dm_nephropathy')&&!rows.some(r=>HC.ACE.test(r.dori)||HC.ARB.test(r.dori)))W.push({daraja:'amber',matn:`Альбуминурия (А/К ${c.lab.acr}) — ИАПФ ёки АРБ буюрилиши керак`});
  if(TZ.sel.includes('nodular_goiter')){const g=goiter(c);if(g)W.push({daraja:g.tab?'amber':'info',matn:'Тугун: '+g.t})}
  T.checkGlobal({tashxislar:dxs,dorilar:rows.filter(r=>!r.tomchi)},c,DR).filter(w=>['R7','R8'].includes(w.kod)).forEach(w=>W.push(w));
  emergency(c).forEach(w=>W.unshift(w));
  const seen=new Set();const W2=W.filter(w=>!seen.has(w.matn)&&seen.add(w.matn));
  // қайта ташриф: олдин ичилаётган дори — титрлаш ўрнига «давом эттиринг»; режадан тушиб қолган олдинги дори — огоҳлантириш
  {const pd=prevDrugs();if(pd.length){const TITR=/\d+\s*[–-]\s*\d+\s*(кун|ҳафта)|\d+-(кун|ҳафта)дан|(кундан|ҳафтадан):/i;
    const key=x=>String(x||'').toLowerCase().replace(/[^а-яёўқғҳa-z0-9]+/g,' ').split(' ').filter(w=>w.length>3)[0]||'';
    rows.forEach(r=>{const k1=key(r.inn),k2=key(r.savdo);const hit=pd.find(d=>{const a=(d.inn+' '+(d.savdo||'')).toLowerCase();return (k1&&a.includes(k1))||(k2&&a.includes(k2))});if(!hit)return;r.davom=hit;
      if(TITR.test(r.y||'')){const sn=String(r.y).split(/(?<=\.)\s+/);const tm=(sn.find(x=>TITR.test(x))||'').split(' — ').slice(1).join(' — ').trim();const keep=sn.filter(x=>!TITR.test(x));
        r.y=`Олдинги дозада давом эттиринг${hit.doza?' ('+hit.doza+')':''}${tm?' — '+tm.replace(/\.$/,''):''}.${keep.length?' '+keep.join(' '):''}`}});
    pd.forEach(d=>{if(!rows.some(r=>r.davom===d))W2.push({daraja:'amber',matn:`Олдинги даво: ${d.inn}${d.savdo?' ('+d.savdo+')':''}${d.doza?' '+d.doza:''} — ҳозирги режада йўқ. Тўхтатилдими? Керак бўлса қўшинг`})})}}

  // 4.1: ҲАР ОЙЛИК КЎРИК — ГПП-1 дозасини натижага қараб танлаш, даво самараси
  const resp=[];{const pv=prevVisit();const H=(typeof HIST!=='undefined'&&Array.isArray(HIST)?HIST:[]).filter(v=>v&&v.f&&!v.pending);
    const num=x=>{const v=parseFloat(String(x??'').replace(',','.'));return isNaN(v)?null:v},F1=x=>String(Math.round(x*10)/10).replace('.',',');
    const w=num(val('weight')),pw=pv?num(pv.f.weight):null,b0=H.find(v=>num(v.f.weight)!=null),w0=b0?num(b0.f.weight):null;
    const mon=d=>{const t=new Date(d);return isNaN(t)?null:Math.max(0,(Date.now()-t)/2629800000)};
    if(w&&w0&&b0!==undefined&&H.length){const tot=(w0-w)/w0*100,mo=mon(b0.at);resp.push(`Вазн: ${F1(w0)} → ${F1(w)} кг (${Math.abs(tot)<0.05?'ўзгармади':(tot>=0?'−':'+')+F1(Math.abs(tot))+'%'}) — ${mo!=null?Math.round(mo)+' ойда':''}${tot>=10?' · жуда яхши':tot>=5?' · яхши (≥5%)':mo>=3?' · кам (<5% 3 ойда)':''}`)}
    if(pw&&w){const d=(pw-w)/pw*100;resp.push(Math.abs(d)<0.05?'Охирги кўрикдан бери: вазн ўзгармади':`Охирги кўрикдан бери: ${d>=0?'−':'+'}${F1(Math.abs(pw-w))} кг (${d>=0?'−':'+'}${F1(Math.abs(d))}%)`)}
    const a=num(val('hba1c')),pa=pv?num(pv.f.hba1c):null;if(a!=null&&pa!=null){const tg=(c.yosh>=70?7.5:7);resp.push(`HbA1c: ${F1(pa)} → ${F1(a)}%${a<=tg?' · мақсадда ✓':a<pa-0.3?' · яхшиланмоқда, мақсад <'+F1(tg):' · мақсадга етмади — давони кучайтиринг'}`);
      if(a>tg&&a>=pa-0.3&&TZ.sel.includes('diabetes_t2'))W2.push({daraja:'amber',matn:`HbA1c ${F1(pa)} → ${F1(a)}% — 3 ойда сезиларли тушмади: дозани ошириш ёки дори қўшиш (ГПП-1/тирзепатид, иНГЛТ2) кўриб чиқилсин`})}
    const STEP={semaglutide:[0.25,0.5,1,2],tirzepatide:[2.5,5,7.5,10,12.5,15]};
    const doseOf=d=>{const m=[...String((d.qanday||'')+' '+(d.doza||'')+' '+(d.savdo||'')).matchAll(/(\d+(?:[.,]\d+)?)\s*мг/g)].map(x=>+x[1].replace(',','.'));return m.length?Math.max(...m):null};
    rows.forEach(r=>{if(!STEP[r.dori])return;const st=STEP[r.dori];const prevD=r.davom?doseOf(r.davom):null;if(prevD==null||!pv)return;
      let i=st.findIndex(x=>Math.abs(x-prevD)<0.01);if(i<0)i=st.findIndex(x=>x>prevD)-1;if(i<0)i=0;
      const loss=pw&&w?(pw-w)/pw*100:null,tot=w0&&w?(w0-w)/w0*100:null,max=i>=st.length-1,nm=r.dori==='semaglutide'?'семаглутид':'тирзепатид';
      let ni=i,why;
      if(TZ.glpYomon){ni=Math.max(0,i-(TZ.glpYomon===2?1:0));why=TZ.glpYomon===2?'кўнгил айниш/қусиш кучли — доза 1 поғона камайтирилди':'ноқулайлик бор — доза оширилмайди'}
      else if(tot!=null&&tot>=15){why='вазн ≥15% камайди — сақловчи доза, оширилмайди'}
      else if(loss!=null&&loss<2&&!max){ni=i+1;why=`ойлик камайиш ${F1(Math.max(0,loss))}% (<2%) — доза оширилади`}
      else if(loss!=null&&loss>=2){why=`ойлик камайиш ${F1(loss)}% — шу дозада давом`}
      else if(max){why='максимал доза'}
      else{ni=i+1;why='режа бўйича кейинги доза'}
      const nd=String(st[ni]).replace('.',','),od=String(st[i]).replace('.',',');
      r.y=`${ni>i?`Дозани оширинг: ${od} мг → ${nd} мг`:ni<i?`Дозани камайтиринг: ${od} мг → ${nd} мг`:`Шу дозада давом этинг: ${nd} мг`} — тери остига ҳафтада 1 марта, бир хил кунда, овқатдан қатъи назар. Кейинги дозани шифокор кўрикда белгилайди`;
      r.glp={od,nd,why};resp.push(`${nm[0].toUpperCase()+nm.slice(1)}: ${od} → ${nd} мг (${why})`);
      if(max&&tot!=null&&tot<5&&mon(b0&&b0.at)>=3&&!TZ.glpYomon)W2.push({daraja:'amber',matn:`${nm[0].toUpperCase()+nm.slice(1)} максимал дозада, 3 ойдан кўп — вазн <5% камайди: ${r.dori==='semaglutide'?'тирзепатидга ўтиш (↔ Алмаштириш)':'ташхисни қайта кўриб чиқиш (эндокрин сабаблар, овқатланиш, бариатрик маслаҳат)'}`})})}
  TZ.plan={...p,dxs,dxt,rows,W:W2,c,htn,oz,resp};return TZ.plan}

function draw(){
  let PT={};try{PT=parseText()}catch(e){}
  if(!init()){$('#out').innerHTML='<div class="al amber">Тезкор маълумотлари юкланмади</div>';return}
  const c=ctx();const sug=suggest(c);const o=[];
  TZ.open=true;const em=emergency(c).filter(w=>w.daraja==='red');if(em.length)o.push(`<div class="al red" style="font-size:15px;font-weight:700">${em.map(w=>esc(w.matn)).join('<br>')}<div style="font-weight:400;font-size:13px;margin-top:4px">Тезкор — амбулатор протокол; бу ҳолатда амбулатор бланка тузилмайди.</div></div>`);
  o.push(`<span class="mode">⚡ Тезкор — Гормоник протокол</span> <span class="hint">версия ${esc(window.TEZKOR_VERSIYA||'')} · база ${esc(TP.versiya||'')}</span> <button type="button" id="tzSelf" style="padding:1px 8px;font-size:12px">🔎 Ўрнатилганини текшириш</button><div id="tzSelfOut"></div>`);
  {const dn=dinamika(c),pd=prevDrugs(),pv=prevVisit();if(pv){const dt=new Date(pv.at);
    o.push(`<div class="sec"><h3>Динамика — олдинги ташриф ${isNaN(dt)?'':esc(dt.toLocaleDateString('ru-RU'))}</h3>${dn.length?`<div class="tw"><table class="t"><tr><th>Кўрсаткич</th><th>Олдин</th><th>Ҳозир</th><th>Баҳо</th></tr>${dn.map(m=>`<tr><td>${esc(m.k)}</td><td>${esc(m.oldin)}</td><td><b>${esc(m.hozir)}</b></td><td style="color:${/ёмонлаш/.test(m.baho)?'#b42318':/✓|яхшилан/.test(m.baho)?'#0B6B4A':'inherit'}">${esc(m.baho)}</td></tr>`).join('')}</table></div>`:'<div class="hint">Солиштириладиган кўрсаткич йўқ — олдинги ва ҳозирги таҳлилларда бир хил кўрсаткич киритилмаган.</div>'}
    ${pd.length?`<div style="margin-top:6px"><b>Олдинги даво:</b> ${esc(pd.map(d=>`${d.inn}${d.savdo?' ('+d.savdo+')':''}${d.doza?' '+d.doza:''}`).join('; '))}</div><div class="hint">Давом эттириладиган дориларни қуйида белгиланг; дозани динамикага қараб ўзгартиринг.</div>`:''}</div>`)}}
  o.push(`<div class="sec"><h3>1. Ташхисни танланг</h3><div style="display:flex;flex-wrap:wrap;gap:6px">${TP.protokollar.filter(p=>protoOk(p,c)).map(p=>{const on=TZ.sel.includes(p.id);
    return `<button type="button" data-tzp="${p.id}" style="${on?'background:var(--brand);color:#fff;border-color:var(--brand)':sug.has(p.id)?'border-color:var(--brand);color:var(--brand)':''}">${on?'✓ ':sug.has(p.id)?'● ':''}${esc(p.nomi)}</button>`}).join('')}</div>
    <div class="hint" style="margin-top:6px">● — таҳлилларга қараб мос келиши мумкин. ${c.jins?'':'Жинс киритилмаган — аёл/эркак протоколлари иккаласи кўрсатилди. '}Протокол бўлмаса: «Ташхис ва давони тузиш» (сунъий интеллект).</div></div>`);
  if(!TZ.sel.length){$('#out').innerHTML=o.join('');bind();return}
  const qs=questions();qs.b=[...OMIL.filter(k=>TP.belgilar[k]),...qs.b.filter(k=>!OMIL.includes(k))];
  if(qs.b.length||qs.q.length)o.push(`<div class="sec"><h3>2. Хавф омиллари ва даво учун саволлар</h3><div style="display:flex;flex-wrap:wrap;gap:6px 14px">${qs.b.map(k=>`<label style="flex-direction:row;align-items:center;gap:6px;min-width:0"><input type="checkbox" data-tzb="${k}" ${TZ.belgi[k]?'checked':''} style="width:auto">${esc(TP.belgilar[k]||k)}</label>`).join('')}</div>
    ${qs.q.map(k=>yn(k)).join('')}</div>`);
  if(TZ.sel.includes('fatigue'))o.push(fatigueBox());
  const p=compute();
  // 3. Ташхис
  const sel=TP.protokollar.filter(q=>TZ.sel.includes(q.id));
  o.push(`<div class="sec main-dx"><h3>3. Ташхис</h3>${p.tashxislar.map(t=>`<div class="item"><span class="t">${esc(t.matn)}${isAsos(t)?' <span class="pill">шифокор асоси</span>':''}</span><span class="icd">${esc(t.mkb)}</span></div>`).join('')}
    ${TZ.dx.map((x,i)=>`<div class="item"><span class="t">${esc(x.t)} <span class="pill">қўлда</span> <button type="button" data-tzdxdel="${i}" style="padding:0 6px">✕</button></span><span class="icd">${esc(x.icd)}</span></div>`).join('')}
    ${sel.map(q=>{const no=(p.tashxis_yoq||[]).find(x=>x.protokol===q.id);const dq=dxQuestions(q);
      const allLab=new Set();const wl=x=>{if(!x||typeof x!=='object')return;if(Array.isArray(x))return x.forEach(wl);if(x.lab&&!DERIVED.includes(x.lab)&&!onForm(x.lab))allLab.add(x.lab);if(x.lab_yoq&&!DERIVED.includes(x.lab_yoq)&&!onForm(x.lab_yoq))allLab.add(x.lab_yoq);Object.values(x).forEach(v=>typeof v==='object'&&wl(v))};wl(q.tashxislar.map(t=>t.shart));wl(q.dorilar.map(t=>t.shart));q.tashxislar.forEach(t=>(String(t.matn).match(/\{(\w+)\}/g)||[]).forEach(x=>{const k=x.slice(1,-1);if(TP.laboratoriya[k]&&!DERIVED.includes(k)&&!onForm(k))allLab.add(k)}));
      const labs=[...new Set([...(no?T.missingLabs(q.tashxislar.map(t=>t.shart),c):[]),...allLab])];
      if(!no&&!dq.q.length&&!dq.b.length&&!labs.length)return '';
      const tag=no?'div':'details';
      return `<${tag} style="margin-top:8px;padding:8px 10px;border-radius:8px;${no?'background:#FFF7E6;border:1px solid #F5C26B':'border:1px dashed var(--line)'}">
        ${no?`<b>${esc(q.nomi)}</b> — <span style="color:#9A5B00">ташхис қўйилмади</span>${q.mezon?`<div class="hint">Мезон: ${esc(q.mezon)}${labs.length?'':' — киритилган таҳлиллар мезонга тўғри келмади'}</div>`:''}`:`<summary><b>${esc(q.nomi)}</b> — аниқлаштириш</summary>`}
        ${labs.length?`<div style="margin-top:4px">${no?'Етишмайди — шу ерга киритинг:':'Формада йўқ таҳлиллар:'}</div><div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:4px">${labs.map(k=>`<label style="min-width:150px;flex:1">${esc(TP.laboratoriya[k]||k)}<input type="number" step="any" data-tzlab="${k}" value="${A(TZ.lab[k]??(PT[k]!=null?String(PT[k]):''))}"></label>`).join('')}</div>`:''}
        ${dq.b.map(k=>`<label style="flex-direction:row;align-items:center;gap:6px;margin-top:4px"><input type="checkbox" data-tzb="${k}" ${TZ.belgi[k]?'checked':''} style="width:auto">${esc(TP.belgilar[k]||k)}</label>`).join('')}
        ${dq.q.length?`<div style="margin-top:6px;font-weight:600">${no?'Ёки ташхис асоси (шифокор хулосаси):':'Ташхис асоси:'}</div>${dq.q.map(k=>yn(k)).join('')}`:''}
      </${tag}>`}).join('')}
    <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:10px;align-items:flex-end">
      <label style="flex:3;min-width:200px">+ Бошқа ташхис (қўлда)<input id="tzDxT" placeholder="масалан: Диабетик дистал полинейропатия"></label>
      <label style="flex:1;min-width:90px">МКБ<input id="tzDxI" placeholder="E11.4"></label>
      <button type="button" id="tzDxAdd">Қўшиш</button></div></div>`);
  // 4. Даволаш
  o.push(`<div class="sec"><h3>4. Даволаш</h3>${respBox(p)}${p.oz?ozPanel(p.oz):''}<div class="hint">Ҳар бир қатор бланкага шундай чиқади. Ўзгартириш мумкин: биринчи майдон — қандай ичилади, иккинчиси — муддат.</div>${p.rows.map(r=>{const d=DR[r.dori]||{};const tag=(r.davom?'↻ олдин ҳам · ':'')+(r.tomchi?'томчи/укол':r.asosiy?'асосий':r.qolda?'шифокор':'протокол');
      return `<div class="drug" style="display:flex;gap:10px;align-items:flex-start"><input type="checkbox" checked data-tzoff="${A(r.key)}" style="width:auto;margin-top:4px"><div style="flex:1;min-width:0">
        <b>${esc(r.inn)}${r.savdo?' ('+esc(r.savdo)+')':''}</b>${r.dz&&d.dozalar?`<span style="margin-left:6px">${d.dozalar.map(x=>`<button type="button" data-tzdoza="${A(r.dori)}|${A(x)}" style="padding:1px 7px;margin:1px;font-size:12px;${x===r.dz?'background:var(--brand);color:#fff;border-color:var(--brand)':''}">${esc(x)}</button>`).join('')}</span>`:''}${d.bad?'<span class="bad">БАД</span>':''}${r.nega?` <i style="color:var(--muted)">— ${esc(r.nega)}</i>`:''}
        ${(()=>{const br=BRAND_OK.includes(r.dori)&&(d.savdo_nomlari||[]).length>1?d.savdo_nomlari.map(x=>String(x).replace(/\s+\d.*$/,'').trim()).filter((x,i,a)=>x&&a.indexOf(x)===i):[];
          const base=r.alt_from||r.dori,al=[...(ALT[base]||[]),base].filter(x=>x!==r.dori&&DR[x]);const cur=String(r.savdo||'').replace(/\s+\d.*$/,'').trim();
          if(br.length<2&&!al.length)return '';
          return `<div style="margin-top:3px;font-size:12px">${br.length>1?`<span class="hint">Савдо номи:</span> ${br.map(x=>`<button type="button" data-tzbrand="${A(r.dori)}|${A(x)}" style="padding:1px 7px;margin:1px;font-size:12px;${x===cur?'background:var(--brand);color:#fff;border-color:var(--brand)':''}">${esc(x)}</button>`).join('')}`:''}
            ${al.length?` <span class="hint">Алмаштириш:</span> ${al.map(x=>`<button type="button" data-tzalt="${A(r.dori)}>${A(x)}" style="padding:1px 7px;margin:1px;font-size:12px">↔ ${esc(((DR[x].bemor||{}).inn)||DR[x].nomi)}</button>`).join('')}`:''}</div>`})()}
        <div style="display:flex;gap:6px;margin-top:4px;flex-wrap:wrap"><textarea data-tzey="${A(r.key)}" rows="${Math.min(4,Math.max(2,Math.ceil((r.y||'').length/70)+((r.y||'').split('\n').length-1)))}" style="flex:3;min-width:220px">${esc(r.y)}</textarea><input data-tzem="${A(r.key)}" value="${A(r.m)}" placeholder="муддат" style="flex:1;min-width:110px"></div>
      </div><span class="pill" style="white-space:nowrap">${esc(tag)}</span></div>`}).join('')}
    ${p.ochiq.filter(d=>!TZ.on[d.dori]&&!p.rows.some(r=>r.dori===d.dori)).map(r=>`<div class="drug" style="display:flex;gap:10px;align-items:flex-start;opacity:.55"><input type="checkbox" data-tzon="${r.dori}" style="width:auto;margin-top:4px"><div style="flex:1">${esc(r.nomi)}<div class="how">${esc(r.holat)}${r.holat==='маълумот етишмайди'?' — таҳлил киритилмаган':''}</div></div><span class="pill">ёзилмайди</span></div>`).join('')}
    ${p.htn?htnPanel(p.htn):''}
    <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:10px">
      <select id="tzTom" style="width:auto"><option value="">+ Томчи / укол</option>${TP.tomchi_shablonlari.map(t=>`<option value="${t.id}">${esc(t.nomi||t.tugma)}</option>`).join('')}</select>
      <select id="tzBad" style="width:auto"><option value="">+ БАД</option>${TP.bad_bloki.filter(id=>sexOk(id,c)).map(id=>`<option value="${id}">${esc(DR[id]?.nomi||id)}</option>`).join('')}</select>
      <select id="tzAny" style="width:auto;max-width:260px"><option value="">+ Базадан дори</option>${TD.dorilar.filter(d=>!d.bad&&d.holat!=='ishlatilmaydi'&&sexOk(d.id,c)).map(d=>`<option value="${d.id}">${esc(d.nomi)}</option>`).join('')}</select>
    </div></div>`);
  const red=p.W.filter(w=>w.daraja==='red'),amb=p.W.filter(w=>w.daraja!=='red');
  o.push(`<div class="sec"><h3>5. Текширув</h3>${!p.W.length?'<div class="al" style="background:var(--brand-soft);color:var(--brand)">✓ Хато топилмади</div>':''}
    ${red.map(w=>`<div class="al red">⚠ <span>${esc(w.matn)}</span></div>`).join('')}
    ${amb.map(w=>`<div class="al amber">• <span>${esc(w.matn)}</span> ${TZ.ack[w.matn]?'<b>✓ кўрилди</b>':`<button type="button" data-tzack="${A(w.matn)}" style="margin-left:6px">Кўрдим</button>`}</div>`).join('')}</div>`);
  const block=!p.tashxislar.length&&!TZ.dx.length?'камида битта ташхис керак':red.length?'қизил огоҳлантиришни ҳал қилинг':amb.some(w=>!TZ.ack[w.matn])?'сариқ огоҳлантиришларга «Кўрдим» босинг':'';
  o.push(`<div class="actions"><button type="button" class="primary" id="tzGo" ${block?'disabled':''}>Бланкага ўтказиш</button><button type="button" id="tzAi">Сунъий интеллект билан излаш</button><span class="hint">${block?'Бланка учун: '+block:''}</span></div>`);
  $('#out').innerHTML=o.join('');bind();
}
function htnPanel(h){const q=TP.protokollar.find(x=>x.id==='hypertension');
  return `<div style="margin-top:10px;padding:8px 10px;border:1px solid var(--line);border-radius:8px"><b>Босим дорилари</b> <span class="hint">Тавсия: ${esc(h.rec.ids.map(id=>DR[id].savdo_asos||(DR[id]||{}).bemor?.savdo||DR[id].nomi).join(' + '))} — ${esc(h.rec.t)}</span>
   ${TZ.htn?' <button type="button" data-tzhtnreset style="padding:0 8px">Тавсияга қайтариш</button>':''}
   ${(q.guruhlar||[]).map(g=>`<div style="margin-top:6px"><div class="hint">${esc(g.nomi)}</div><div style="display:flex;flex-wrap:wrap;gap:5px;margin-top:3px">${g.dorilar.filter(id=>DR[id]).map(id=>{const on=h.ch.includes(id),b=DR[id].bemor||{};
     return `<button type="button" data-tzhtn="${id}" style="padding:3px 9px;${on?'background:var(--brand);color:#fff;border-color:var(--brand)':''}">${on?'✓ ':''}${esc(DR[id].savdo_asos||b.savdo||DR[id].nomi)}<span style="opacity:.7;font-size:.85em"> ${esc(b.inn&&b.savdo?b.inn:'')}</span></button>`}).join('')}</div></div>`).join('')}</div>`}
const isAsos=t=>TP.protokollar.some(q=>q.id===t.protokol&&q.tashxislar.some(x=>x.shifokor_asosi&&x.matn===t.matn&&TZ.qolda[x.shart.qolda]));
const sexOk=(id,c)=>!(c.jins==='erkak'&&ONLY_F.includes(id))&&!(c.jins==='ayol'&&ONLY_M.includes(id))&&!(c.jins==='erkak'&&/Аёллар/.test((DR[id]||{}).guruh||'')&&id!=='spironolactone'&&id!=='dhea'&&id!=='myo_inositol')&&!(c.jins==='ayol'&&/Эркаклар/.test((DR[id]||{}).guruh||'')&&id!=='l_arginine');
function yn(k){return `<div style="display:flex;align-items:center;gap:6px;margin-top:6px"><span style="flex:1">${esc(k)}</span><button type="button" data-tzq="${A(k)}" data-v="1" style="${TZ.qolda[k]===true?'background:var(--brand);color:#fff':''}">Ҳа</button><button type="button" data-tzq="${A(k)}" data-v="0" style="${TZ.qolda[k]===false?'background:var(--line)':''}">Йўқ</button></div>`}
function bind(){
  const q=s=>document.querySelectorAll(s);
  q('[data-tzp]').forEach(b=>b.onclick=()=>{const id=b.dataset.tzp;TZ.sel=TZ.sel.includes(id)?TZ.sel.filter(x=>x!==id):[...TZ.sel,id];draw()});
  q('[data-tzb]').forEach(b=>b.onchange=()=>{TZ.belgi[b.dataset.tzb]=b.checked;draw()});
  q('[data-tzq]').forEach(b=>b.onclick=()=>{TZ.qolda[b.dataset.tzq]=b.dataset.v==='1';draw()});
  q('[data-tzlab]').forEach(b=>b.onchange=()=>{const k=b.dataset.tzlab,br={lh:['ЛГ','мМЕ/мл'],fsh:['ФСГ','мМЕ/мл'],shbg:['ГСПГ','нмоль/л'],cortisol:['Кортизол','нмоль/л'],acth:['АКТГ','пг/мл'],trab:['Анти-рТТГ','МЕ/мл'],psa:['ПСА умумий','нг/мл'],amg:['АМГ','нг/мл'],e2:['Эстрадиол','пг/мл'],ogtt0:['ОГТТ 0 соат','ммоль/л'],ogtt2:['ОГТТ 2 соат','ммоль/л'],tg:['Триглицеридлар','ммоль/л'],ggt:['ГГТ','Б/л']}[k];
    if(br&&window.LabPanel&&LabPanel.set&&document.querySelector(`[data-lx="${br[0]}"]`)){LabPanel.set(br[0],br[1],b.value);delete TZ.lab[k]}else TZ.lab[k]=b.value;draw()});
  q('[data-tzey]').forEach(b=>b.onchange=()=>{const k=b.dataset.tzey;TZ.edit[k]={...(TZ.edit[k]||{}),y:b.value};draw()});
  q('[data-tzem]').forEach(b=>b.onchange=()=>{const k=b.dataset.tzem;TZ.edit[k]={...(TZ.edit[k]||{}),m:b.value};draw()});
  q('[data-tzdxdel]').forEach(b=>b.onclick=()=>{TZ.dx.splice(+b.dataset.tzdxdel,1);draw()});
  q('[data-tzoff]').forEach(b=>b.onchange=()=>{const k=b.dataset.tzoff;
    if(TZ.plan&&TZ.plan.htn&&TZ.plan.htn.ch.includes(k)){TZ.htn=TZ.plan.htn.ch.filter(x=>x!==k);draw();return}
    if(k.startsWith('t:'))TZ.tomchi=TZ.tomchi.filter(x=>x!==k.slice(2));
    else if(TZ.extra.includes(k))TZ.extra=TZ.extra.filter(x=>x!==k);else if(TZ.on[k])delete TZ.on[k];else TZ.off[k]=true;draw()});
  q('[data-tzon]').forEach(b=>b.onchange=()=>{TZ.on[b.dataset.tzon]=true;draw()});
  q('[data-tzhtn]').forEach(b=>b.onclick=()=>{const id=b.dataset.tzhtn;const ch=[...(TZ.plan&&TZ.plan.htn?TZ.plan.htn.ch:[])];TZ.htn=ch.includes(id)?ch.filter(x=>x!==id):[...ch,id];draw()});
  q('[data-tzdoza]').forEach(b=>b.onclick=()=>{const [id,x]=b.dataset.tzdoza.split('|');TZ.doza[id]=x;draw()});
  q('[data-tzhtnreset]').forEach(b=>b.onclick=()=>{TZ.htn=null;draw()});
  q('[data-tzoz]').forEach(b=>b.onclick=()=>{TZ.oz=b.dataset.tzoz;draw()});
  q('[data-tzfss]').forEach(b=>b.onchange=()=>{TZ.fssA[+b.dataset.tzfss]=+b.value;fatSync();draw()});
  q('[data-tzphq]').forEach(b=>b.onchange=()=>{TZ.phqA[+b.dataset.tzphq]=b.value===''?null:+b.value;fatSync();draw()});
  q('[data-tzglp]').forEach(b=>b.onclick=()=>{TZ.glpYomon=+b.dataset.tzglp;draw()});
  q('[data-tzozreset]').forEach(b=>b.onclick=()=>{TZ.oz=null;draw()});
  q('[data-tzalt]').forEach(b=>b.onclick=()=>{const[from,to]=b.dataset.tzalt.split('>');const orig=Object.keys(TZ.alt).find(k=>TZ.alt[k]===from)||from;if(to===orig)delete TZ.alt[orig];else TZ.alt[orig]=to;draw()});
  q('[data-tzbrand]').forEach(b=>b.onclick=()=>{const[id,nm]=b.dataset.tzbrand.split('|');TZ.brand[id]=nm;draw()});
  q('[data-tzack]').forEach(b=>b.onclick=()=>{TZ.ack[b.dataset.tzack]=true;draw()});
  const s=(id,fn)=>{const e=$('#'+id);if(e)e.onchange=()=>{if(e.value)fn(e.value);draw()}};
  s('tzTom',v=>{if(!TZ.tomchi.includes(v))TZ.tomchi.push(v)});s('tzBad',v=>{if(!TZ.extra.includes(v))TZ.extra.push(v)});s('tzAny',v=>{delete TZ.off[v];if(!TZ.extra.includes(v))TZ.extra.push(v)});
  const da=$('#tzDxAdd');if(da)da.onclick=()=>{const t=$('#tzDxT').value.trim(),i=$('#tzDxI').value.trim();if(t){TZ.dx.push({t,icd:i});draw()}};
  const g=$('#tzGo');if(g)g.onclick=toBlank;const a=$('#tzAi');if(a)a.onclick=()=>generate();
}
// ACR TI-RADS бўйича ТАБ / кузатув
function goiter(c){const t=c.lab.tirads,s=c.lab.tugun;if(!t||!s)return null;
  const R={3:[25,15],4:[15,10],5:[10,5]}[Math.min(5,Math.round(t))];if(!R)return {t:`TI-RADS ${t} — ТАБ керак эмас, кузатув шарт эмас (УЗИ 2 йилда)`,uzi:24};
  if(s>=R[0])return {t:`TI-RADS ${t}, ${s} мм — ТАБ (ингичка игнали биопсия) керак`,tab:true,uzi:12};
  if(s>=R[1])return {t:`TI-RADS ${t}, ${s} мм — ТАБ ҳозир шарт эмас; УЗИ ${t>=5?'1 йилдан кейин (5 йил ҳар йили)':t==4?'1 йилдан кейин':'1 йилдан кейин, кейин 3 ва 5 йилда'}`,uzi:12};
  return {t:`TI-RADS ${t}, ${s} мм — кузатув чегарасидан кичик; УЗИ 1–2 йилда`,uzi:t>=4?12:24}}
function missingForDrugs(p,c){const out=new Set();
  TP.protokollar.filter(q=>TZ.sel.includes(q.id)).forEach(q=>q.dorilar.forEach(d=>{if(p.ochiq.some(o=>o.dori===d.dori&&o.holat==='маълумот етишмайди'))T.missingLabs([d.shart],c).forEach(k=>out.add(TP.laboratoriya[k]||k))}));
  return [...out].filter(x=>!/ҳисобланади/.test(x))}
// Шошилинч ҳолатлар (ABCDE даражаси): амбулатор протокол ўрнига стационар
function emergency(c){const l=c.lab,W=[];let txt='';
  // Фақат шу бемор формасининг кўринадиган майдонлари (созламалар, AI натижаси, Тезкор панели, яширин майдонлар — ўқилмайди)
  try{const sel=window.TEZ_TEXT_FIELDS||(document.getElementById('f')?'#f textarea, #f input[type=text], #f input:not([type])':'textarea, input[type=text], input:not([type])');
    const own=e=>[...e.attributes].some(a=>/^data-(tz|us|anam)/.test(a.name))||/^(tz|usi|anam)/.test(e.id||'')||!!e.closest('#out,[id^="tz"],#usiBox,#anamBox,#extractOut');
    txt=[...document.querySelectorAll(sel)].filter(e=>!own(e)&&!e.readOnly&&!e.disabled&&e.offsetParent!==null&&e.value).map(e=>e.value).join(' \n ')}catch(e){}
  // «йўқ / бўлмаган / нет» билан инкор қилинган сўз ҳисобланмайди
  const NEG=/(йўқ|йук|бўлмаган|булмаган|кузатилмаган|аниқланмаган|инкор|манфий|нет|не было|не выявлен|отриц|отсутств)/i;
  const find=re=>{const m=[...txt.matchAll(new RegExp(re.source,'gi'))].find(m=>{const a=txt.slice(Math.max(0,m.index-25),m.index),b=txt.slice(m.index,m.index+m[0].length+30);return !NEG.test(a.split(/[.;\n]/).pop())&&!NEG.test(b.split(/[.;\n]/)[0])});
    return m?txt.slice(Math.max(0,m.index-30),m.index+m[0].length+30).replace(/\s+/g,' ').trim():null};
  // Шифокор илтимосига кўра қанд/калий/натрий/босим/кетоацидоз бўйича шошилинч огоҳлантиришлар чиқарилмайди (garmonik, 1356cfb).
  void find;void l;
  const U=window.TIROID_USI;if(U&&U.otkir)W.push({daraja:'amber',matn:'⚠ УЗИда ярим ўткир тиреоидит шубҳаси: СОЭ, СРБ, ТТГ, эркин Т4 топширинг. Тиамазол бермаслик — тиреотоксикоз вақтинча (без яллиғланиши); оғриқ учун НЯҚВ, кучли бўлса преднизолон.'});
  return W}
document.addEventListener('tiroid-usi',()=>{try{if(TZ.open&&TZ.sel)draw()}catch(e){}});

/* ===== ДИНАМИКА (3.9): қайта ташрифда олдинги ташриф билан солиштириш — AI сиз ===== */
function prevVisit(){try{const H=(typeof HIST!=='undefined'&&Array.isArray(HIST)?HIST:[]).filter(v=>v&&v.f&&!v.pending);return H.length?H[H.length-1]:null}catch(e){return null}}
function dinamika(c){const pv=prevVisit();if(!pv)return [];const F2=x=>String(Math.round(x*100)/100).replace('.',',');
  const n=x=>{const v=parseFloat(String(x??'').replace(',','.'));return isNaN(v)?null:v};
  const bp=s=>{const m=String(s||'').match(/(\d{2,3})\s*\/\s*(\d{2,3})/);return m?[+m[1],+m[2]]:null};
  const ay=c.jins==='ayol',bmi=c.lab.bmi||(()=>{const w=n(val('weight')),h=n(val('height'));return w&&h?w/((h/100)**2):0})(),lt4=TZ.sel.includes('thyroid_hypo')||/левотирок|эутирокс/i.test(JSON.stringify(pv.r&&pv.r.dori||[]));
  // [майдон, ном, бирлик, йўналиш (-1 паст яхши, 1 юқори яхши, 0 — фақат мақсад), сезиларли фарқ, мақсад (x)=>true/false, мақсад матни]
  const K=[['hba1c','HbA1c','%',-1,0.2,x=>x<7,'<7'],['glu','Қанд (оч қоринга)','ммоль/л',-1,0.5,x=>x>=4.4&&x<=7,'4,4–7'],
   ['weight','Вазн','кг',bmi>=25?-1:0,1,null,''],['waist','Бел айланаси','см',-1,2,x=>x<(ay?80:94),ay?'<80':'<94'],
   ['pbf','Ёғ %','%',-1,1,x=>x<(ay?32:25),ay?'<32':'<25'],['vfl','Висцерал ёғ','',-1,1,x=>x<10,'<10'],['smm','Мушак массаси','кг',1,0.5,null,''],
   ['ldl','ЛПНП','ммоль/л',-1,0.2,x=>x<(TZ.sel.includes('diabetes_t2')||TZ.sel.includes('diabetes_t1')?1.8:2.6),(TZ.sel.includes('diabetes_t2')||TZ.sel.includes('diabetes_t1'))?'<1,8':'<2,6'],
   ['tsh','ТТГ','мМЕ/л',0,0.3,x=>lt4?x>=0.5&&x<=2.5:x>=0.4&&x<=4,lt4?'0,5–2,5':'0,4–4'],['alt','АЛТ','Б/л',-1,5,x=>x<=40,'≤40'],
   ['hb','Гемоглобин','г/л',1,5,x=>x>=(ay?120:130),ay?'≥120':'≥130'],['ferr','Ферритин','нг/мл',1,5,x=>x>=50,'≥50'],
   ['vitd','D витамин','нг/мл',1,3,x=>x>=30&&x<=70,'30–70'],['testo','Тестостерон','нмоль/л',1,1,x=>x>=12,'≥12'],['acr','Альбумин/креатинин','мг/ммоль',-1,1,x=>x<3,'<3'],['fss','Чарчоқ (FSS)','балл',-1,3,x=>x<36,'<36'],['phq2','Кайфият (PHQ-2)','балл',-1,1,x=>x<3,'<3']];
  const d=new Date(pv.at),ds=isNaN(d)?'':` (${String(d.getDate()).padStart(2,'0')}.${String(d.getMonth()+1).padStart(2,'0')})`;const out=[];
  const baho=(a,b,dir,tol,ok)=>{const df=b-a;const inT=ok?ok(b):null;
    const tr=Math.abs(df)<tol?'ўзгармади':dir===0?(ok?(ok(b)&&!ok(a)?'яхшиланди':!ok(b)&&ok(a)?'ёмонлашди':'ўзгарди'):'ўзгарди'):(df*dir>0?'яхшиланди':'ёмонлашди');
    return inT===true?(tr==='ёмонлашди'?'мақсадда, лекин ёмонлашди':'мақсадда ✓'):tr};
  const TXT={fss:/FSS[^0-9\n]{0,30}?(\d+)/i,phq2:/PHQ-2[^0-9\n]{0,20}?(\d+)/i};const fromO=(f,k)=>{const m=TXT[k]&&String(f.other||'').match(TXT[k]);return m?+m[1]:null};
  const curO={other:(document.querySelector('[name="other"]')||{}).value||''};
  for(const[k,nm,u,dir,tol,ok,tg]of K){const a=TXT[k]?fromO(pv.f,k):n(pv.f[k]),b=TXT[k]?fromO(curO,k):n(val(k));if(a==null||b==null)continue;
    out.push({k:nm+(u?', '+u:''),oldin:F2(a)+ds,hozir:F2(b),baho:baho(a,b,dir,tol,ok)+(tg&&ok&&!ok(b)?` (мақсад ${tg})`:''),_k:k,_a:a,_b:b,_u:u})}
  const A=bp(pv.f.bp),B=bp(val('bp'));if(A&&B){const ok=B[0]<130&&B[1]<80,okA=A[0]<130&&A[1]<80,df=B[0]-A[0];
    out.push({k:'Қон босими',oldin:A.join('/')+ds,hozir:B.join('/'),baho:ok?'мақсадда ✓':Math.abs(df)<5?'ўзгармади (мақсад <130/80)':df<0?'яхшиланди (мақсад <130/80)':'ёмонлашди (мақсад <130/80)',_k:'bp',_a:A[0],_b:B[0],_u:'',_s:[A.join('/'),B.join('/')]})}
  return out}
window.tezkorDinamika=()=>{try{return dinamika(ctx())}catch(e){return []}};
function prevHtnIds(){const pd=prevDrugs();if(!pd.length)return [];const out=[];const key=x=>String(x||'').toLowerCase().replace(/[^а-яёўқғҳa-z0-9]+/g,' ').split(' ').filter(w=>w.length>3)[0]||'';
  for(const d of pd){const ks=[key(d.savdo),key(d.inn)].filter(Boolean);for(const[id,x]of Object.entries(DR)){if(!/Гипертензия|Юрак-қон томир/.test(x.guruh||''))continue;const a=((x.savdo_nomlari||[]).join(' ')+' '+(x.savdo_asos||'')).toLowerCase();if(ks[0]&&a.includes(ks[0])||(!d.savdo&&ks[0]&&String(x.nomi||'').toLowerCase()===String(d.inn).toLowerCase())){if(!out.includes(id))out.push(id);break}}}
  return out}
function prevDxText(){const pv=prevVisit();if(!pv||!pv.r)return '';const r=pv.r;return [r.asosiy,...(r.asorat||[]),...(r.yondosh||[])].filter(Boolean).map(x=>(x.icd||'')+' '+(x.t||'')).join(' ')}
function prevDrugs(){const pv=prevVisit();return pv&&pv.r&&Array.isArray(pv.r.dori)?pv.r.dori.filter(d=>d&&d.inn):[]}
function toBlank(){TZ.open=false;
  const p=TZ.plan;if(!p)return;const c=p.c;
  const isAs=t=>(TP.protokollar.find(q=>q.id===t.protokol)||{}).asorat;const t1=TZ.sel.includes('diabetes_t1');
  const fx=t=>({t:t.matn,icd:t1?String(t.mkb||'').replace(/E11\./g,'E10.'):t.mkb});
  const srt=[...p.tashxislar].sort((a,b)=>ORD.indexOf(a.protokol)-ORD.indexOf(b.protokol));
  const dx=srt.filter(t=>!isAs(t)).map(fx),asr=srt.filter(isAs).map(fx);
  const lb=c.lab;dx.forEach(x=>{if(/E66/.test(x.icd||'')&&lb.smi&&lb.smi<(c.jins==='ayol'?5.7:7.0))x.t+=', саркопеник тип (СМИ '+String(lb.smi).replace('.',',')+')'});
  const extra=TZ.dx.map(x=>({t:x.t,icd:x.icd}));
  if(lb.acr>3&&!TZ.sel.includes('dm_nephropathy'))extra.push({t:`Альбуминурия А${lb.acr>30?3:2} (А/К ${String(lb.acr).replace('.',',')} мг/ммоль)`,icd:'R80'});
  const all=[...dx,...extra];
  const tek=[];TP.protokollar.filter(q=>TZ.sel.includes(q.id)&&q.tekshiruv).forEach(q=>q.tekshiruv.forEach(x=>{if(c.jins==='erkak'&&/^Аёл:|аёлда:/i.test(x))return;if(c.jins==='ayol'&&/^Эркак:/.test(x))return;x=x.replace(/^(Аёл|Эркак):\s*/,'');x.split(/;\s*|,\s*(?![^()]*\))/).forEach(y=>{y=y.trim();const k=y.toLowerCase().replace(/\s*\(.*?\)/g,'');if(y&&!tek.some(z=>z.toLowerCase().replace(/\s*\(.*?\)/g,'')===k))tek.push(y)})}));
  // натижаси формада бор таҳлилни «шу ҳафта топширинг» га қўймаймиз
  const BOR=[[/^ттг/i,'tsh'],[/анти-?тпо/i,'anti_tpo'],[/^эркин т4/i,'ft4'],[/^сийдик кислотаси/i,'uric'],[/^креатинин/i,'egfr'],[/^ферритин/i,'ferritin'],[/^hba1c/i,'hba1c'],[/^липид/i,'ldl'],[/^алт\b/i,'alt'],[/^аст\b/i,'ast'],[/^пролактин/i,'prolactin'],[/^(умумий )?тестостерон/i,'testosterone'],[/^калий/i,'k'],[/^b12/i,'b12'],[/^(25-oh-d|d витамин)/i,'vitd'],[/^ггт/i,'ggt'],[/^гематокрит/i,'hct'],[/^(сийдикда )?альбумин\/креатинин/i,'acr'],[/^триглицерид/i,'tg']];
  for(let i=tek.length-1;i>=0;i--){const b=BOR.find(([re])=>re.test(tek[i]));if(b&&c.lab[b[1]]!=null)tek.splice(i,1)}
  if(c.belgi.homilador&&!all.some(x=>/^O/.test(String(x.icd||''))))all.push({t:'Ҳомиладорлик'+(c.lab.hafta?` ${c.lab.hafta} ҳафта`:''),icd:'Z33'});
  const gp=TZ.sel.includes('nodular_goiter')?goiter(c):null;
  const self=/semaglutide|tirzepatide|insulin|hcg/;
  R={rejim:'Тезкор — Гормоник протокол',asosiy:all[0]||{t:'',icd:''},asorat:asr,yondosh:all.slice(1),
    dori:(()=>{const rank=r=>{let best=99;TP.protokollar.filter(q=>TZ.sel.includes(q.id)).forEach(q=>{const i=ORD.indexOf(q.id);const x=q.dorilar.find(z=>z.dori===r.dori);if(x&&i>=0)best=Math.min(best,i*3+(x.asosiy?0:1)+(/^(myo_inositol|d3|udca|magnesium_b6|selenium|omega3|zinc|vit_c|folic_acid|chromium|berberine|calcium_d3)$/.test(r.dori)?1:0))});return best+(r.tomchi?500:0)};
      return p.rows.map((r,i)=>({r,i,k:rank(r)})).sort((a,b)=>a.k-b.k||a.i-b.i).map(x=>x.r)})().map(r=>{const d=DR[r.dori]||{};
      return {tur:r.tomchi?(/вена|томчи/i.test(r.y)?'томчи':'укол'):/^(nebido|testosterone|b12|milgamma)$/.test(r.dori)?'укол':self.test(r.dori)?'уйда (тери остига)':'',
        inn:r.inn,savdo:r.savdo||'',doza:'',qanday:r.y,muddat:r.m,nima:r.nega||'',bad:!!d.bad}}),
    ogoh:p.W.filter(w=>w.daraja!=='red').map(w=>w.matn),nazorat:'',
    korik:(()=>{const d=new Date();d.setMonth(d.getMonth()+(parseInt(val('period'))||2));return d.toLocaleDateString('ru-RU')})(),xavf:[],
    kerak:[...(gp&&gp.tab?['Қалқонсимон без тугунидан ТАБ (ингичка игнали биопсия)']:[]),...missingForDrugs(p,c).map(x=>x+' — натижаси йўқ, шартли дори учун керак')],tezkor:true,
    tekshiruv:tek,uzi_oy:gp?gp.uzi:null,tab:!!(gp&&gp.tab),homilador:!!c.belgi.homilador,
    omil:OMIL.filter(k=>TZ.belgi[k]).map(k=>TP.belgilar[k]).join('; ')};
  try{const dn=dinamika(c);if(dn.length)R.dinamika=dn.map(({k,oldin,hozir,baho,_k,_a,_b,_u,_s})=>({k,oldin,hozir,baho,_k,_a,_b,_u,_s}))}catch(e){}
  try{if(window.buildNazorat)R.nazorat=window.buildNazorat(R)}catch(e){}
  render();$('#out').insertAdjacentHTML('afterbegin','<div class="note">⚡ Тезкор протоколи бўйича тузилди. Word бланка тугмаси фаол.</div>');
}

/* ===== ЎЗ-ЎЗИНИ ТЕКШИРИШ: шифокор дастурнинг ичидан қайси қисмлар ўрнатилганини кўради ===== */
window.tezkorSelfCheck=function(){const R=[],t=(n,ok,izoh)=>R.push({n,ok:!!ok,izoh:izoh||''});
  try{t('Тезкор версияси',/^4\.2/.test(window.TEZKOR_VERSIYA||''),window.TEZKOR_VERSIYA);
    t('Протоколлар',(TP.protokollar||[]).length>=27,(TP.protokollar||[]).length+' та');t('Дорилар базаси',(TD.dorilar||[]).length>=136,(TD.dorilar||[]).length+' та');
    t('AI жавобини текшириш',typeof window.tezkorCheckAI==='function');t('Беморга эслатма (Word)',typeof window.buildMemo==='function'&&typeof window.memoWord==='function');
    t('Қалқонсимон без УЗИ (охирги)',!!(window.TiroidUSI&&TiroidUSI.state&&TiroidUSI.state.ait)&&!!document.getElementById('usiBtn'));t('УЗИ қатори Word да',typeof window.usiWord==='function');
    t('Тайёр анамнез жумлалари',!!window.ANAMNEZ&&!!document.getElementById('anamG'));t('Лаборатория PDF — AI сиз',!!window.LabPDF);
    t('Бошқа таҳлиллар — гуруҳлар',!!window.LabPanel&&!!document.getElementById('lpWrap'));t('Вазн йўли ва дори алмаштириш',typeof ozRec==='function'&&!!(DR.psyllium&&DR.empagliflozin));t('Ҳар ойлик доза танлови (ГПП-1)',typeof respBox==='function');t('Чарчоқ протоколи ва саволномаси',!!TP.protokollar.find(x=>x.id==='fatigue')&&typeof fatigueBox==='function');t('Эпикриз (ҳамма кўриклар)',!!window.Epikriz&&!!document.getElementById('epiBtn'));t('Word — русча тугмаси',!!window.RuWord&&!!document.getElementById('ruWord'));t('PDF — 15 бетгача',typeof readPdf==='function'&&/numPages,15/.test(String(readPdf)));t('Динамика',typeof window.tezkorDinamika==='function')}catch(e){R.push({n:'Хато: '+e.message,ok:false})}
  return R};
document.addEventListener('click',e=>{if(e.target&&e.target.id==='tzSelf'){const R=window.tezkorSelfCheck(),bad=R.filter(x=>!x.ok).length,o=document.getElementById('tzSelfOut');
  if(o)o.innerHTML=`<div class="note" style="margin-top:6px"><b>${bad?'⚠ Камчилик бор — '+bad+' та қисм ўрнатилмаган':'✅ Ҳаммаси ўрнатилган'}</b><br>${R.map(x=>`${x.ok?'✅':'❌'} ${esc(x.n)}${x.izoh?' <span class="hint">('+esc(x.izoh)+')</span>':''}`).join('<br>')}</div>`}});
window.tezkorOpen=function(){reset();if(!init()){draw();return}const c=ctx();TZ.sel=[...suggest(c)].filter(id=>protoOk(TP.protokollar.find(p=>p.id===id),c));draw();$('#out').scrollIntoView({behavior:'smooth',block:'start'})};
// Сунъий интеллект режимига умумий текширув (қўпол хатолар)
window.tezkorCheckAI=function(r){try{if(!r||r.tezkor||!init())return r;
  const dx=[r.asosiy,...(r.asorat||[]),...(r.yondosh||[])].filter(x=>x&&x.t);const dxt=dx.map(x=>x.t+' '+(x.icd||'')).join(' | ');
  const D=r.dori||[];const nm=d=>(d.inn||'')+' '+(d.savdo||'');const has=re=>D.some(d=>re.test(nm(d)));const W=[],FIX=[];
  // 1) Автоматик тартиблаш (матн мазмуни ўзгармайди)
  D.forEach(d=>{
    // доза — фақат кучи (номда «кунига 1 марта» бўлмасин; қандай ичилиши — qanday да)
    if(d.doza){const s=String(d.doza).match(/^\s*[\d.,]+(?:\s*[\/×x+]\s*[\d.,]+)*\s*(?:мг|мкг|МЕ|ЕД|г|мл|%)/i);if(!s||s[0].trim()!==String(d.doza).trim()){d.doza=s?s[0].trim():''}}
    d.inn=String(d.inn||'').replace(/\s+\d[\d.,]*\s*(мг|мкг|МЕ|ЕД)(?=[\s,)×x]|$).*$/i,'').replace(/\s+(кунига|ҳафтада|кечқурун|эрталаб)(?=\s|$).*$/i,'').trim()||d.inn;
    // уйда қилинадиган укол — «муолажа хонаси» гуруҳига тушмасин
    if(/семаглут|оземпик|орсема|лираглут|тирзепат|мунджаро|инсулин|лантус|туджео|тресиба|новорапид|соликва/i.test(nm(d))&&/укол|томчи/i.test(d.tur||'')){d.tur='уйда (тери остига)';FIX.push(`${d.inn}: уйда қилинадиган укол — «муолажа хонаси» гуруҳидан олинди`)}
    // сурункали дори 2–3 ойга ёзилса — «доимий»
    const chronic=/статин|аторва|розува|роксера|крестор|периндоприл|престариум|лизиноприл|эналаприл|лозартан|валсартан|телмисартан|индапамид|арифон|амлодипин|бисопролол|аллопуринол|фебуксостат|аденурик|левотирокс|эутирокс|дапаглифлоз|форсига|эмпаглифлоз/i;
    const dmDrug=/метформин|глюкофаж|семаглут|оземпик/i;
    if((chronic.test(nm(d))||(dmDrug.test(nm(d))&&/диабет/i.test(dxt)))&&/^\s*\d+([–-]\d+)?\s*(ой|ҳафта|кун)\s*$/i.test(d.muddat||'')){FIX.push(`${d.inn}: муддат «${d.muddat}» → «доимий»`);d.muddat='доимий'}
  });
  // 2) Клиник текширув (экранда шифокорга)
  try{emergency(ctx()).forEach(w=>W.unshift((w.daraja==='red'?'⛔ ':'')+w.matn))}catch(e){}
  checkGlobal_ai(dx,r).forEach(w=>W.push(w));
  dx.forEach(x=>{if(/E1[01]/.test(x.icd||'')&&!/диабет/i.test(x.t))W.push('⛔ «'+x.t+'» — '+x.icd+' диабет коди, ташхисда диабет йўқ. Инсулинорезистентлик: E88.8')});
  if(/E1[01]/.test(dxt)&&/диабет/i.test(dxt)&&num('hba1c')==null&&num('glu')==null)W.push('⛔ Диабет ташхиси бор, лекин HbA1c ва қанд киритилмаган — мезонни текширинг');
  const uric=/M10|E79|подагра|гиперурикем/i.test(dxt);
  if(uric&&has(/индапамид|арифон|гидрохлортиазид|гипотиазид|фуросемид|торасемид/i))W.push('Диуретик сийдик кислотасини оширади (подагра/гиперурикемия) — лозартан ёки амлодипинни кўриб чиқинг');
  if(has(/фебуксостат|аденурик|аллопуринол/i)&&!has(/колхицин/i))W.push('Сийдик кислотасини туширувчи дори бошланганда 3–6 ой колхицин 0,5 мг профилактикаси — акс ҳолда подагра хуружи');
  if(has(/фебуксостат|аденурик/i))W.push('Фебуксостат: биринчи танлов — аллопуринол (100 мг дан); юрак-томир касаллигида фебуксостат эҳтиёт. Бошланғич доза 40 мг');
  if(uric&&!/M10|подагра/i.test(dxt)&&has(/фебуксостат|аденурик|аллопуринол/i))W.push('Подагра хуружи бўлмаган гиперурикемияда дори одатда шарт эмас — анамнезни текширинг');
  if(/M10|подагра/i.test(dxt)&&!/хуруж|артрит|тофус/i.test(dxt))W.push('«Подагра» — бўғим хуружи анамнезда тасдиқланганми? Бўлмаса: гиперурикемия (E79.0)');
  if(/E29\.1/.test(dxt)&&/E66|семизлик/i.test(dxt))W.push('Семизликда тестостерон пастлиги кўпинча функционал (иккиламчи): ЛГ/ФСГ сиз E29.1 (бирламчи) қўйилмайди');
  const txt=JSON.stringify(r);if(/алкогол/i.test(txt)&&has(/семаглут|оземпик|орсема/i))W.push('Алкоголь + семаглутид — панкреатит хавфи: алкоголни тўхтатиш шарт');
  if(FIX.length)W.push('Автоматик тузатилди: '+FIX.join('; '));
  // 3) Хавф белгилари бланкада икки марта чиқмасин — эслатманинг «Дарҳол қўнғироқ қилинг» бўлимига қўшилади
  if(window.buildMemo&&dx.length&&r.xavf&&r.xavf.length){r.xavf_ai=r.xavf;r.xavf=[]}
  if(W.length)r.ogoh=[...W,...(r.ogoh||[])];}catch(e){}return r};
function checkGlobal_ai(dx,r){const W=T.checkGlobal({tashxislar:dx.map(x=>({matn:x.t,mkb:x.icd||''})),dorilar:(r.dori||[]).map(d=>({nomi:(d.inn||'')+' '+(d.savdo||'')}))},ctx(),{});
  return W.map(w=>(w.daraja==='red'?'⛔ ':'')+w.matn)}
})();
