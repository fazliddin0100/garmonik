/* 5.42: танилмаган дори номлари — «Ном 40», «Ном 20 мг», «Ном 1 таб» шаклида, базада ва бошқа мутахассис рўйхатида йўқ */
window.TZ_TANILMAGAN=function(src,known){const t=String(src||'');const SKIP=/^(йил|йилда|йилдан|ёш|кун|кундан|ой|ойдан|ҳафта|марта|махал|маҳал|таб|таблетка|капсула|бирлик|ед|мг|мкг|мл|соат|дақиқа|доза|тип|тур|турдаги|босқич|даража|гр|кг|см|мм|ммоль|мкмоль|нмоль|пмоль|г\/л|гемоглобин|глюкоза|қанд|канд|hba1c|ттг|тсг|холестерин|креатинин|ферритин|витамин|белок|оқсил|окисл|лейкоцит|эритроцит|босим|бўйи|буйи|вазни|вазн|пульс|ад|абп|давлениe|рост|вес|трансплантация|операция|кесарево|туғруқ|ҳомиладорлик|homila|анализ|таҳлил|узи|утт|экг|мрт|кт|эхокг|декабр|январ|феврал|март|апрел|май|июн|июл|август|сентябр|октябр|ноябр|бериб|ичади|ичяпти|ичган|олади|олган|кейин|олдин|эрталаб|кечқурун|кечкурун|тушлик|овқатдан|овкатдан|почка|пересатка|пересадка|ретинопатия|нейропатия|ангиопатия|неврапатия|ангиапатия|сахр|диабет|касаллик|касаллиги|аникланган|аниқланган|бошлаганман|болдим|килинган|қилинган|бюрак|буйрак|кузимга|кўзимга|иккала|икита|битта)$/i;
 const out=[];const re=/([А-Яа-яЁёЎўҚқҒғҲҳA-Za-z][А-Яа-яЁёЎўҚқҒғҲҳA-Za-z-]{3,})\s*(\d+(?:[.,\/–-]\d+)*)\s*(мг|мкг|ед|бирлик|таб|mg|ме|%)?/g;let m;
 const lines=t.split(/\n/).filter(x=>!/^\s*[^:\n]{2,45}:\s*[<>≤≥]?\s*\d/.test(x));
 for(const L of lines){re.lastIndex=0;while((m=re.exec(L))){const w=m[1].toLowerCase();if(SKIP.test(w)||w.length<5||/муддат|белгилан|танланг|масалан/.test(w))continue;const num=parseFloat(m[2]);if(!m[3]&&(num>=1900||/^\d{4}$/.test(m[2])))continue;
   if((known||[]).some(k=>w.startsWith(k.slice(0,5))||k.startsWith(w.slice(0,5))))continue;if(!out.includes(m[1]))out.push(m[1])}}
 return out.slice(0,8)};
/* 5.40: бошқа мутахассис дорилари — режага тегилмайди, лекин танилади ва хавфсизлик текширувида ҳисобга олинади */
window.TZ_BOSHQA=function(src){const t=String(src!=null?src:(typeof symText==='function'?symText():'')).toLowerCase();const L=[
 ['Такролимус','immuno',/програф|адваграф|такролимус|prograf/],['Микофенолат','immuno',/майфортик|селлсепт|микофенол|myfortic|cellcept/],['Циклоспорин','cyclo',/циклоспорин|сандиммун|экорал/],['Эверолимус','immuno',/эверолимус|сертикан/],
 ['Ривароксабан','anti',/ксарелто|реварокс|ривароксабан|xarelto/],['Апиксабан','anti',/эликвис|апиксабан|eliquis/],['Дабигатран','anti',/прадакса|дабигатран/],['Варфарин','anti',/варфарин/],['Клопидогрел','anti',/клопидогрел|плавикс|ноклот/],
 ['Телмисартан','arb',/телм[иа]сартан|микардис|телсартан/],['Валсартан','arb',/валсартан|диован/],['Лозартан','arb',/лозартан|лозап/]];
 const o=[];for(const[n,g,re]of L)if(re.test(t)&&!o.some(x=>x.n===n))o.push({n,g});return o};
/* 5.37: режа муддати — «1 ой…6 ой» ва «10 кун», «2 ҳафта», «3 ҳафта» */window.TZ_PERIOD=function(v){v=String(v||'').trim();let m;if((m=v.match(/(\d+)\s*кун/)))return {d:+m[1],lbl:m[1]+' кундан'};if((m=v.match(/(\d+)\s*ҳафта/)))return {d:+m[1]*7,lbl:m[1]+' ҳафтадан'};const n=parseInt(v)||(v?0:2)||2;return {m:n,lbl:n+' ойдан'}};
window.TZ_PERIOD_DATE=function(v){const p=window.TZ_PERIOD(v),d=new Date();if(p.d)d.setDate(d.getDate()+p.d);else d.setMonth(d.getMonth()+p.m);return d};
/* ===== ТЕЗКОР — Гормоник протокол (v2, 18.11.2026) =====
   v2: беморга йўриқнома (вақт, овқатга нисбатан) дори базасидан; жинс фильтри;
       ташхис етишмаса — қайси таҳлил етишмаслиги ва «Ташхис асоси» саволлари;
       қўшимча ташхис; томчилар тўлиқ ёзилади; ҳар бир қаторни шифокор таҳрирлайди. */
window.TEZKOR_VERSIYA='5.42 (02.01.2027)';
/* 5.15: ЛАБОРАТОРИЯ НОРМАЛАРИ — шифокор ўзгартиради («⚙ Нормалар»), браузерда сақланади; сервер window.TEZ_NORMS беради */
const NORM_DEF=[['alp','Ишқорий фосфатаза (катта ёш)','МЕ/л',null,306],['lh','ЛГ (эркак)','мМЕ/мл',null,12.4],['fsh','ФСГ (эркак)','мМЕ/мл',null,11.8],
 ['ft4','Эркин Т4','пмоль/л',10,22],['ft3','Эркин Т3','пмоль/л',3.1,6.5],['calc_f','Кальцитонин (аёл)','пг/мл',null,6.4],['calc_m','Кальцитонин (эркак)','пг/мл',null,9.52],
 ['tsh','ТТГ','мМЕ/л',0.4,4.5],['testo','Тестостерон (эркак)','нмоль/л',12,null],['prl_f','Пролактин (аёл)','мМЕ/л',null,500],['prl_m','Пролактин (эркак)','мМЕ/л',null,400]];
function NORM(k,i){/* i: 0 — пастки, 1 — юқори */const d=NORM_DEF.find(x=>x[0]===k);/* garmonik: нормалар браузерда эмас — клиника базасида (window.TEZ_NORMS ← settings/lab_norms) */const u=window.TEZ_NORMS||{};const n=j=>{const x=u[k]&&u[k][j];if(x==null||x==='')return null;const y=+String(x).replace(',','.');return isFinite(y)&&y>=0?y:null};const lo=n(0),hi=n(1);/* garmonik: пастки чегара юқорисидан катта бўлса — киритилган қиймат ишлатилмайди */if(lo!=null&&hi!=null&&lo>hi)return d?d[3+i]:null;const v=i?hi:lo;return v!=null?v:(d?d[3+i]:null)}
const ALP_UL_F=()=>NORM('alp',1);let ALP_UL=306;
(function(){
let TP,TD,T,DR;
function init(){if(DR)return true;TP=window.TEZ_P;TD=window.TEZ_D;T=window.Tezkor;if(!TP||!TD||!T)return false;DR=Object.fromEntries(TD.dorilar.map(d=>[d.id,d]));return true}
const MAP={hba1c:'hba1c',glucose:'glu',insulin:'ins',tsh:'tsh',ft4:'ft4',anti_tpo:'tpo',ferritin:'ferr',hb:'hb',mcv:'mcv',b12:'b12',k:'k',na:'na',
  acr:'acr',ldl:'ldl',alt:'alt',ast:'ast',plt:'plt',testosterone:'testo',prolactin:'prl',hct:'hct',vitd:'vitd',weight:'weight',height:'height',
  tg:'tg',uric:'uric',e2:'e2',ggt:'ggt',pbf:'pbf',vfl:'vfl',smm:'smm',whr:'whr',bmr:'bmr',smi:'smi',cpeptid:'cpep',ca:'ca',phos:'p',ket:'ket',gad:'gad'};
try{Object.assign(MAP,window.TEZ_MAP||{})}catch(e){}   // сервер майдон номлари бошқача бўлса — tezkor_adapter.js да window.TEZ_MAP={pbf:'inbody_fat',...}
const ONLY_F=['coc','estradiol_mht','progesterone','femoston_110','femoston_conti','estradiol_tab','tibolone','phyto_climax','mastodynon','primrose_oil'],ONLY_M=['nebido','testosterone','tadalafil','tadalafil_20','sildenafil','dapoxetine','tongkat_ali','hcg','clomiphene'];
const ORD=['diabetes_t1','diabetes_t2','gdm','preg_thyroid','dm_nephropathy','dm_neuropathy','dm_retinopathy','urinary','thyrotox','thyroiditis_sat','infertility','thyroid_hypo','nodular_goiter','addison','parathyroid','hyperprolactinemia','pcos','menopause','obesity','hypertension','male_hypogonadism','male_health','osteoporosis','sarcopenia','gout','insulin_resistance','lipid_liver','masld','hair_loss','anemia','vegetative','vitd','fatigue'];
const EXCL={diabetes_t1:['diabetes_t2','insulin_resistance'],diabetes_t2:['insulin_resistance'],gdm:['diabetes_t2','insulin_resistance','obesity'],preg_thyroid:['thyroid_hypo','obesity','insulin_resistance']};
const onForm=k=>{const f=MAP[k];if(!f)return false;try{return !!document.querySelector(`#f [name="${f}"],[name="${f}"]`)}catch(e){return false}};
const DERIVED=['homa_ir','bmi','egfr','fib4','age','sex','sbp','dbp','ca_k'];
// 4.0: бир гуруҳдаги алмаштириладиган дорилар (шифокор танлайди)
const BRAND_OK=['semaglutide','tirzepatide','empagliflozin','sglt2','insulin_basal','insulin_bolus','insulin_nph','insulin_regular','insulin_premix','gliclazide','glimepiride','pioglitazone','met_dapa','met_sita','dpp4','sildenafil','tadalafil_20'];
const BRINN={'Янувия':'Ситаглиптин','Новусита':'Ситаглиптин','Ситадиаб':'Ситаглиптин','Лантус':'Инсулин гларгин','Базаглар':'Инсулин гларгин','Туджео':'Инсулин гларгин 300 ЕД/мл','Тресиба':'Инсулин деглудек','Левемир':'Инсулин детемир','Новорапид':'Инсулин аспарт','Фиасп':'Инсулин аспарт','Хумалог':'Инсулин лизпро','Апидра':'Инсулин глулизин','НовоМикс':'Инсулин аспарт 30/70 (аралаш)','Хумалог Микс':'Инсулин лизпро 25/75 (аралаш)','Хумулин М3':'Инсулин одам 30/70 (аралаш)','Галвус':'Вилдаглиптин','Янувия':'Ситаглиптин','Новусита':'Ситаглиптин'};
const ALT={levothyroxine:['lt4_lt3'],lt4_lt3:['levothyroxine'],semaglutide:['tirzepatide'],tirzepatide:['semaglutide'],sglt2:['empagliflozin'],empagliflozin:['sglt2'],
  insulin_basal:['insulin_nph'],insulin_nph:['insulin_basal'],insulin_bolus:['insulin_regular'],insulin_regular:['insulin_bolus'],gliclazide:['glimepiride'],glimepiride:['gliclazide'],
  met_dapa:['met_empa'],met_empa:['met_dapa'],met_sita:['met_vilda'],met_vilda:['met_sita'],sildenafil:['tadalafil_20','tadalafil'],tadalafil:['tadalafil_20','sildenafil'],tadalafil_20:['tadalafil','sildenafil']};
// 4.0: вазн камайтириш йўли — ТМИ, ёндош касаллик ва беморнинг хоҳишига қараб
const OZ={turmush:{t:'🍽 Фақат турмуш тарзи',d:[]},tabletka:{t:'💊 Уколсиз (таблетка + БАД)',d:['metformin','psyllium','berberine']},sema:{t:'💉 Семаглутид',d:['semaglutide']},tirz:{t:'💉 Тирзепатид',d:['tirzepatide']}};
const PREG_NO=['lt4_lt3','empagliflozin','berberine','perindopril','losartan','amlessa','noliprel','vamloset','lortenza','ekvator','co_amlessa','co_vamloset','ekvapress','torasemide','sglt2','semaglutide','tirzepatide','statin','acei_arb','spironolactone','allopurinol','febuxostat','alendronate','minoxidil','nebido','testosterone','dpp4','gliclazide','insulin_glp1','amlodipine','bisoprolol','carvedilol','levofloxacin','cabergoline','coc','estradiol_mht','femoston_110','femoston_conti','estradiol_tab','tibolone','dapoxetine','tadalafil','glimepiride','pioglitazone','met_dapa','met_empa','met_sita','met_vilda','sildenafil','tadalafil_20'];
const OMIL=['chekadi','alkogol','xurrak'];
let TZ;const reset=()=>{TZ={sel:[],belgi:{},qolda:{},off:{},on:{},extra:[],tomchi:[],ack:{},lab:{},edit:{},dx:[],plan:null,htn:null,doza:{},oz:null,alt:{},brand:{},glpYomon:0,rx:{},dmo:{},edo:{},mho:{},ust:null,nod:{},t1c:{}}};reset();
/* Бемор карточкаси: «Тезкор» ойнасидаги танловлар ҳам базага сақланади ва қабул қайта очилганда тикланади (garmonik) */
window.tezkorState={get:()=>{try{if(!TZ||!TZ.open)return null;return JSON.parse(JSON.stringify(Object.assign({},TZ,{plan:null})))}catch(e){return null}},
  set:s=>{try{reset();if(s&&typeof s==='object'&&init()){Object.assign(TZ,JSON.parse(JSON.stringify(s)),{plan:null,_sig:tzSig(),_reopen:0});draw()}}catch(e){}}};
const A=s=>String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const f=x=>String(x).replace('.',',');

// «Бошқа натижалар» ва бошқа матн майдонларидан таҳлилларни олиш (ТГ, сийдик кислотаси, ГГТ, эстрадиол, InBody)
function formText(){try{/* 5.19.2: сервер шикоят/анамнезни тўғридан-тўғри бера олади (таб ёпиқ бўлса ҳам) */if(typeof window.TEZ_GET_TEXT==='function'){try{const o=window.TEZ_GET_TEXT();const t=o==null?'':typeof o==='string'?o:Object.entries(o).filter(([k,v])=>v&&!/^(plan|name|doctor|script)$/.test(k)).map(([k,v])=>String(v)).join(' \n ');if(String(t).trim()){TZ._txtSrc='api';TZ._txtCache=[];return t}}catch(e){}}TZ._txtSrc='dom';const own=e=>e.name==='plan'||e.id==='plan'/* 5.15.8: «Даво этаплари» — шифокор режаси, шикоят/анамнез эмас */||!!e.closest('#out,[id^="tz"],#usiBox,#sbBox,#anamBox,#extractOut')||[...e.attributes].some(a=>/^data-(tz|us|anam|lx)/.test(a.name));let t=[...document.querySelectorAll(document.getElementById('f')?'#f textarea':'textarea')].filter(e=>!own(e)&&!tzOutTxt(e.value)).map(e=>e.value).join(' \n ');TZ._txtCache=[];try{const C=window.__tzTxt;if(C&&C.v&&(!C.sig||C.sig===tzSig()))for(const k of TXT_KEYS){if(!document.querySelector(`#f [name="${k}"],[name="${k}"]`)&&C.v[k]){t+=' \n '+C.v[k];TZ._txtCache.push(k)}}}catch(e){}return t}catch(e){return ''}}
function usiData(){if(window.TIROID_USI)return window.TIROID_USI;try{const t=formText()+' \n '+[...document.querySelectorAll((document.getElementById('f')?'#f ':'')+'input[type=text],'+(document.getElementById('f')?'#f ':'')+'input:not([type])')].map(e=>e.value).join(' \n ');return window.TiroidUSI&&TiroidUSI.fromText?TiroidUSI.fromText(t):null}catch(e){return null}}
function parseText(){let t=formText();if(!t)return {};
  const o={},n=s=>+String(s).replace(',','.');
  const g=(re,k,fn)=>{const all=[...t.matchAll(new RegExp(re.source,re.flags.includes('g')?re.flags:re.flags+'g'))],m=all[all.length-1];if(m){const v=fn?fn(m):n(m[1]);if(!isNaN(v)&&v>0)o[k]=Math.round(v*100)/100}};
  g(/триглицерид[а-яё]*[^0-9\n]{0,25}?(\d+[.,]?\d*)/i,'tg');
  g(/сийдик кислота[а-яё]*[^0-9\n]{0,25}?(\d+[.,]?\d*)\s*(мг\/дл|mg\/dl|мкмоль)?/i,'uric',m=>{const v=n(m[1]);return Math.round(/мг|mg/i.test(m[2]||'')||v<20?v*59.48:v)});
  g(/(?<![А-Яа-яЁё])ГГТ[^0-9\n]{0,15}?(\d+[.,]?\d*)/i,'ggt');
  g(/эстрадиол[^0-9\n]{0,20}?(\d+[.,]?\d*)\s*(пмоль|pmol)?/i,'e2',m=>/пмоль|pmol/i.test(m[2]||'')?n(m[1])/3.67:n(m[1]));
  /* 5.17.4: СОЭ, СРБ */g(/(?:^|\n)\s*(?:СОЭ|ЭЧТ|ESR)[^0-9\n]{0,40}?(\d+[.,]?\d*)/i,'esr',m=>n(m[1]));g(/(?:^|\n)\s*(?:СРБ|CRP|С-реактив[а-яё ]*)[^0-9\n]{0,25}?(\d+[.,]?\d*)/i,'crp',m=>n(m[1]));
  /* 5.17.1: аёл гормонлари — 17-ОН прогестерон (нг/мл), прогестерон (нмоль/л), ДГЭА-С */
  g(/17[-\s]?(?:ОН|OH|ГП)[^0-9\n]{0,30}?(\d+[.,]?\d*)\s*(нмоль|nmol)?/i,'ohp',m=>/нмоль|nmol/i.test(m[2]||'')?n(m[1])/3.03:n(m[1]));
  g(/(?:^|\n)\s*прогестерон(?![^\n]{0,6}17)[^0-9\n]{0,25}?(\d+[.,]?\d*)\s*(нг|ng)?/i,'prog',m=>/нг|ng/i.test(m[2]||'')?n(m[1])*3.18:n(m[1]));
  g(/(?:DHEA-?S|ДГЭА-?С|ДГЕА-?С|ДЭА-?С)[^0-9\n]{0,40}?(\d+[.,]?\d*)/i,'dheas',m=>n(m[1]));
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
  g(/^(?![^\n]*(?:сўлак|сийдик|слюн|моч|суткал))[^\n]*?(?:^|[^а-яё])кортизол[^0-9\n]{0,20}?(\d+[.,]?\d*)\s*(нмоль|мкг\/дл|мкг\/dl|ug\/dl|нг\/мл|ng\/ml)?/im,'cortisol',m=>/мкг|ug/i.test(m[2]||'')?n(m[1])*27.59:/нг|ng/i.test(m[2]||'')?Math.round(n(m[1])*2.759):(n(m[1])<60?Math.round(n(m[1])*27.59):n(m[1])));/* 5.15.4: нг/мл ×2,759; бирликсиз <60 — мкг/дл деб олинади (нмоль/л да <60 бўлмайди) */
  g(/АКТГ[^0-9\n]{0,20}?(\d+[.,]?\d*)/i,'acth');
  g(/(рТТГ|TRAb|TSHR)[^0-9\n]{0,20}?(\d+[.,]?\d*)/i,'trab',m=>n(m[2]));
  g(/(ПСА умумий|умумий ПСА|PSA total|\bPSA\b)[^0-9\n]{0,20}?(\d+[.,]?\d*)/i,'psa',m=>n(m[2]));
  g(/(эркин Т3|fT3|FT3)[^0-9\n]{0,20}?(\d+[.,]?\d*)\s*(пг\/мл|pg\/ml)?/i,'ft3',m=>/пг|pg/i.test(m[3]||'')?n(m[2])*1.536:n(m[2]));
  g(/(АМГ|AMH)[^0-9\n]{0,20}?(\d+[.,]?\d*)/i,'amg',m=>n(m[2]));
  /* 5.18.1: «ОГТТ: 0 — 5,6; 1 соат — 10,8; 2 соат — 8,9» */{const og=(t.match(/ОГТТ[^\n]*/i)||[''])[0];if(og){const f=re=>{const m=og.match(re);return m?n(m[1]):null};const a0=f(/(?:[:\s]0\s*(?:соат|ч)?|оч қоринга|натощак)\s*[—–:\-]?\s*(\d+[.,]\d+)/i),a1=f(/(?:^|[^\d])1\s*(?:соат|ч)[^0-9\n]{0,6}(\d+[.,]?\d*)/i),a2=f(/(?:^|[^\d])2\s*(?:соат|ч)[^0-9\n]{0,6}(\d+[.,]?\d*)/i);if(a0>0)o.ogtt0=a0;if(a1>0)o.ogtt1=a1;if(a2>0)o.ogtt2=a2}}
  g(/ОГТТ 2 соат[^0-9\n]{0,15}?(\d+[.,]?\d*)/i,'ogtt2');
  g(/ОГТТ 0 соат[^0-9\n]{0,15}?(\d+[.,]?\d*)/i,'ogtt0');
  // 5.0: КЩС, паратиреоид, мушак, НМГ — «Номи: қиймат» қаторларидан
  /* 5.15.7: КЩС матни нормаллашади — кириллча рСО2/рО2, «Бикарбонат (HCO3-)», cHCO3-(P), ABE/SBE */const tk=t.replace(/(^|[^A-Za-zА-Яа-яЁё])[рpРP]\s*[СCсc]\s*[ОOоo]\s*2/g,'$1pCO2').replace(/(^|[^A-Za-zА-Яа-яЁё])[рpРP]\s*[ОOоo]\s*2/g,'$1pO2').replace(/\(?\s*c?HCO3\s*[\-−]?\s*(?:\((?:P|P,st|st)\)|act|std)?\s*\)?/gi,' HCOx ').replace(/\b(?:ABE|SBE|BE\s*\((?:B|ecf)\)|BEecf|BEb)\b/g,'BE').replace(/\bCl\s*[\-−]/g,'Cl ');
  const g1=(re,k,fn)=>{const m=tk.match(re);if(m){const v=fn?fn(m):n(m[1]);if(!isNaN(v))o[k]=Math.round(v*1000)/1000}};   // биринчи учраган (pH, pCO2 — (T) эмас)
  g1(/(?:^|[^A-Za-z])pH(?!\s*\(T\))[^0-9\n]{0,12}?(\d[.,]\d{1,3})/,'ph');g1(/pCO2(?!\s*\(T\))[^0-9\n]{0,15}?(\d+[.,]?\d*)/i,'pco2');g1(/pO2(?!\s*\(T\))[^0-9\n]{0,15}?(\d+[.,]?\d*)/i,'po2');
  g1(/(?:HCOx|бикарбонат|бикорбанат|гидрокарбонат|\bt?CO2\s*(?:умумий|общ|total)?|(?:умумий|общий)\s*CO2|углекислот[а-я]*|\bTCO2\b)(?![^\n]{0,4}(?:\(T\)|мм\s*рт))[^0-9\n]{0,20}?(\d+[.,]?\d*)/i,'hco3');g1(/(?:\bBE\b|cBase|Base excess|ВЕ\b|ортиқча асос)[^0-9\n\-−]{0,20}?([\-−]?\d+[.,]?\d*)/i,'be',m=>n(m[1].replace('−','-')));
  g1(/(?:лактат|cLac|\bLac\b)[^0-9\n]{0,15}?(\d+[.,]?\d*)/i,'lac');g1(/(?:хлор(?:ид)?(?!\s*натрий)|cCl|\bCl\b)(?!\s*\(T\))[^0-9\n]{0,12}?(\d{2,3}(?:[.,]\d+)?)/i,'cl');
  g1(/(?:\bsO2|сатурация)[^0-9\n]{0,12}?(\d+[.,]?\d*)/i,'so2');g1(/(?:ионлашган кальций|ион(?:изированный)? кальций|cCa2|Ca2\+|Ca\+\+)[^0-9\n]{0,15}?(\d[.,]\d+)/i,'ica');
  g1(/(?:c?Glu)[^0-9a-z\n]{0,10}?(\d+[.,]?\d*)/,'glu_gaz');
  g(/(?:паратгормон|паратиреоид гормон|(?<![А-Яа-яЁё])ПТГ(?![А-Яа-яЁё])|\bPTH\b|iPTH)[^0-9\n]{0,20}?(\d+[.,]?\d*)\s*(пмоль|pmol)?/i,'pth',m=>/пмоль|pmol/i.test(m[2]||'')?n(m[1])*9.43:n(m[1]));
  g(/(?:^|[^а-яё])магний[^0-9\n]{0,15}?(\d[.,]\d+)/i,'mg');g(/(?:^|\n)\s*(?:альбумин(?! ?\/)(?![^\n]*(?:сийдик|моч|креатинин))|умумий оқсил: альбумин)[^0-9\n]{0,15}?(\d+[.,]?\d*)\s*(г\/дл|g\/dl)?/i,'alb',m=>/дл|dl/i.test(m[2]||'')?n(m[1])*10:n(m[1]));
  g(/(?:(?<![А-Яа-яЁё])КФК(?![А-Яа-яЁё])|креатинкиназа|\bCK\b|\bCPK\b)[^0-9\n]{0,15}?(\d+[.,]?\d*)/i,'ck');g(/(?:^|[^а-яё])фосфор[^0-9\n]{0,15}?(\d[.,]\d+)/i,'phos');
  g(/(?:қўл кучи|динамометр|grip)[^0-9\n]{0,25}?(\d+[.,]?\d*)/i,'grip');g(/(?:стулдан туриш|ўтириб-туриш|chair)[^0-9\n]{0,25}?(\d+[.,]?\d*)/i,'chair5');
  g(/(?:юриш тезлиги|gait)[^0-9\n]{0,20}?(\d[.,]\d+)/i,'gait');g(/(?:болдир айланаси|calf)[^0-9\n]{0,20}?(\d+[.,]?\d*)/i,'calf');g(/SARC-F[^0-9\n]{0,20}?(\d+)/i,'sarcf');
  g(/(?:аппендикуляр мушак|ASM)[^0-9\n]{0,25}?(\d+[.,]?\d*)/i,'asm');
  g(/(?:\bTIR\b|диапазонда|целевом диапазоне|time in range)[^0-9\n]{0,30}?(\d+[.,]?\d*)\s*%/i,'tir');
  g(/(?:\bTBR\b|3[.,]9 дан паст|ниже 3[.,]9|<\s*3[.,]9)[^0-9\n]{0,25}?(\d+[.,]?\d*)\s*%/i,'tbr');g(/(?:3[.,]0 дан паст|ниже 3[.,]0|<\s*3[.,]0)[^0-9\n]{0,25}?(\d+[.,]?\d*)\s*%/i,'tbr2');
  g(/(?:\bTAR\b|10 дан юқори|выше 10|>\s*10(?:[.,]0)?\b)(?![.,]\d)[^0-9\n]{0,25}?(\d+[.,]?\d*)\s*%/i,'tar');g(/(?:13[.,]9 дан юқори|выше 13[.,]9|>\s*13[.,]9)[^0-9\n]{0,25}?(\d+[.,]?\d*)\s*%/i,'tar2');
  g(/(?:\bGMI\b|индикатор управления глюкоз)[^0-9\n]{0,25}?(\d+[.,]?\d*)/i,'gmi');g(/(?:\bCV\b|вариабельность|вариабеллик|ўзгарувчанлик)[^0-9\n]{0,25}?(\d+[.,]?\d*)\s*%/i,'cv');
  g(/(?:сенсор фаол|время работы (?:датчика|сенсора)|CGM active)[^0-9\n]{0,25}?(\d+[.,]?\d*)/i,'cgm_act');g(/(?:ўртача глюкоза|средняя глюкоза|mean glucose)[^0-9\n]{0,25}?(\d+[.,]?\d*)/i,'cgm_mean');
  g(/(?:кетон|β-?OHB|бета-гидроксибутират)[^0-9\n]{0,20}?(\d+[.,]?\d*)/i,'ket');g1(/(?:T-?баҳо|T-?критерий|T-?score)[^0-9\n\-−]{0,15}?([\-−]\d+[.,]?\d*)/i,'tscore',m=>n(m[1].replace('−','-')));
  g(/FSS[^0-9\n]{0,30}?(\d+)/i,'fss');g(/PHQ-2[^0-9\n]{0,20}?(\d+)/i,'phq2');g(/GAD-2[^0-9\n]{0,20}?(\d+)/i,'gad2');
  /* 5.15.7: асосий таҳлиллар «Бошқа натижалар»да ёзилган бўлса ҳам ўқилади (формадаги майдон доим устун). Бирлик ёзилган бўлса айлантирилади */
  {const B='(?:^|\\n)\\s*[-•*]?\\s*',V='[^0-9\\n]{0,22}?(\\d+[.,]?\\d*)\\s*([^\\s\\d,;]{0,10})';
   const h=(re,k,fn)=>{if(o[k]!=null)return;const m=t.match(new RegExp(B+'(?:'+re+')'+V,'im'));if(m){const v=n(m[1]);const r=fn?fn(v,(m[2]||'').toLowerCase()):v;if(r!=null&&!isNaN(r)&&r>0)o[k]=Math.round(r*100)/100}};
   h('(?:гликирланган|гликированный|гликозилированный) гемоглобин(?:\\s*\\(?\\s*Hb\\s*A1c\\s*\\)?)?|Hb\\s*A1c|A1C','hba1c',(v,u)=>/ммоль|mmol/.test(u)||v>20?v/10.929+2.15:v);
   h('(?:оч қоринга )?(?:қон )?(?:глюкоза|қанд)(?! сийдик)(?![^\\n]{0,15}(?:сийдик|моч|ОГТТ|соат|час))|глюкоза крови|глюкоза натощак|\\bGLU\\b(?!\\s*\\(?моч)','glucose',(v,u)=>/мг|mg/.test(u)?v/18:v);
   h('ТТГ|\\bTSH\\b|тиреотроп[а-яё]*','tsh');h('(?:эркин|свободный|св\\.?)\\s*Т4|\\bfT4\\b|\\bFT4\\b','ft4',(v,u)=>/нг|ng/.test(u)?v*12.87:v);
   h('(?:холестерин\\s*)?(?:ЛПНП|LDL)(?:-?C)?(?!\\s*\\/)','ldl',(v,u)=>/мг|mg/.test(u)?v/38.67:v);
   h('калий|\\bK\\+?(?=\\s*[:\\s])','k');h('натрий|\\bNa\\+?(?=\\s*[:\\s])','na');
   h('(?:умумий |общий )?кальций(?: умумий| общий)?(?![^\\n]{0,6}ион)','ca',(v,u)=>/мг|mg/.test(u)?v/4.008:v);
   h('гемоглобин(?! ?A1c)(?![^\\n]{0,4}(?:гликир|гликоз|гликиров))|\\bHGB\\b|\\bHb\\b(?!\\s*A1c)','hb',(v)=>v<25?v*10:v);
   h('АЛТ|\\bALT\\b|аланинаминотрансфераза','alt');h('АСТ|\\bAST\\b|аспартатаминотрансфераза','ast');
   h('ферритин','ferritin');h('(?:витамин\\s*)?[BВБ]\\s?12(?![^\\n]{0,15}(?:анкерман|таблет|укол|ампул))','b12',(v,u)=>/пмоль|pmol/.test(u)?v*1.355:v);h('25-?\\s*OH|витамин D|D витамин|25\\(OH\\)D','vitd',(v,u)=>/нмоль|nmol/.test(u)?v/2.496:v);
   h('пролактин','prolactin',(v,u)=>/нг|ng/.test(u)?v*21.2:v);h('(?:умумий |общий )?тестостерон(?! эркин| свобод)','testosterone',(v,u)=>/нг\/мл|ng\/ml/.test(u)?v*3.467:/нг\/дл|ng\/dl/.test(u)?v*0.0347:v);
   /* 5.18.1 */h('[CС]-?\\s*пептид|C-?peptide','cpeptid',(v,u)=>/нмоль|nmol/.test(u)||v<0.2&&/моль/.test(u)?v/0.331:/пмоль|pmol/.test(u)?v/331:v);h('(?:анти-?|anti-?|АТ к )?(?:GAD|ГАД|глутаматдекарбоксилаз[а-яё]*)(?:-?65)?','gad');
   h('креатинин(?!\\s*\\/)(?![^\\n]{0,12}(?:сийдик|моч|нисбат))','_cr',(v,u)=>/мг|mg/.test(u)?v*88.4:v);
  }
  return o}
window.tezkorParse=parseText;
/* ===== 4.9: АСОСИЙ МУАММО (шифокор кўрсатмаси) — ташхис ва даво шу тартибда ===== */
const UST=[['menopause',/климакс|менопауз|қизиш|қизиб кет|прилив|бачадон|тухумдон/],['obesity',/семиз|вазн|озиш|ортиқча ёғ|номутаносиб/],
 ['male_hypogonadism',/жинсий|эрекц|потенц|тестостерон|гипогонад|эрта тўкил/],['male_health',/простат|ПСА|сийиш/],
 ['dm_neuropathy',/(оёқ|оёғ|оёк|оёг|товон|панжа)[^.;,]{0,20}(оғри|увиш|ачиш|куйиш|яра|сезмай|сезги йўқ)|нейропат/],['dm_nephropathy',/буйрак|нефропат|СБК|ХБК|ХБП|альбуминур/],['dm_retinopathy',/ретинопат|кўз туби|кўриш/],
 ['DM',/қанд|диабет|HbA1c|глюкоза/],['thyroid_hypo',/гипотиреоз|АИТ|эутирокс/],['thyrotox',/тиреотоксикоз|гипертиреоз/],['nodular_goiter',/буқоқ|тугун/],
 ['hypertension',/босим|гипертон|гипертенз/],['vegetative',/хавотир|асабий|ваҳима|паник/],['fatigue',/чарчо|ҳолсиз/],['anemia',/анемия|камқон|темир танқ/],
 ['hair_loss',/соч/],['pcos',/ПКОС|ҳайз|гирсут|юзда тук/],['infertility',/бепушт|фарзанд кўр|фарзанд бў?лмаяпти|ҳомиладор бўлмаяпти|бесплод|азооспермия|спермограмма/],['hyperprolactinemia',/пролактин/],['osteoporosis',/остеопороз|суяк/],
 ['gout',/подагра|сийдик кислота/],['urinary',/сийганда ачиш|сийдик ушла|сийдик тута|цистит|пиелонефрит|қовуқ/],['lipid_liver',/холестерин|липид|дислипид/],['masld',/жигар/],['addison',/аддисон|буйрак усти/],['vitd',/D витамин|Д витамин/]];
function ustHint(){let t='';try{const g=document.querySelector('#f [name="goal"],[name="goal"]');if(g)(g.value.match(/асосий (муаммо|шикоят|эътибор)[^:\n]{0,10}:[^\n]*/gi)||[]).forEach(x=>t+=x+'\n')}catch(e){}
  try{(symText().match(/асосий (муаммо|шикоят|эътибор)[^:\n]{0,10}:[^\n]*/gi)||[]).forEach(x=>t+=x+'\n')}catch(e){}return t.trim()}
function ustFrom(t){if(!t)return [];const n=NRM(t).toLowerCase(),hit=[];const t1=/1[- ]?тур|инсулинга богли|LADA/i.test(NRM(symText()));
  for(const[id,re]of UST){const m=n.match(new RegExp(NRM(re.source),'i'));if(m)hit.push([id==='DM'?(t1?'diabetes_t1':'diabetes_t2'):id,m.index])}
  hit.sort((a,b)=>a[1]-b[1]);const out=[];hit.forEach(([id])=>{if(!out.includes(id))out.push(id)});
  return out.slice(0,4)}
function ordIx(id){if(id==='menopause'&&TZ.sel.includes('menopause')&&TZ._smp)return -2;return ORD.indexOf(id)}
function ustList(){return (TZ.ust||TZ._ustAuto||[]).filter(id=>TZ.sel.includes(id))}
function ctx(){ALP_UL=ALP_UL_F();
  const lab={};for(const[k,fl]of Object.entries(MAP)){const v=num(fl);if(v!=null&&!isNaN(v))lab[k]=v}
  const U=usiData();if(U){if(U.tirads)lab.tirads=U.tirads;if(U.tugun_mm)lab.tugun=U.tugun_mm;if(U.hajm)lab.usi_hajm=U.hajm;/* 5.17.4 */if(U.hajm&&lab.tugun==null)lab.tugun=0;lab.usi_otkir=U.otkir?1:0}
  try{Object.entries(parseText()).forEach(([k,v])=>{if(lab[k]==null)lab[k]=v})}catch(e){}
  /* 5.19.2: А/К ҳар доим микроальбумин ÷ сийдик креатинини — лаборатория рақами мос келмаса ҳисобланган олинади */try{const ah=acrHisob();TZ._acrLab=null;if(ah!=null){if(lab.acr!=null&&Math.abs(ah-lab.acr)/Math.max(ah,0.5)>0.3)TZ._acrLab={lab:lab.acr,calc:ah};lab.acr=ah}}catch(e){}
  /* 5.19.3: суюлган сийдик (креатинин <3) — А/К ҳисобланмайди; А/К бўлмаса — ОКН ёки суткалик оқсил */try{const o=okHisob();TZ._ucrLow=o.ucr!=null&&o.ucr<3?o.ucr:null;TZ._acrDrop=null;if(TZ._ucrLow!=null&&lab.acr!=null){TZ._acrDrop=lab.acr;lab.acr=null}lab.a_kat=null;lab.a_src=null;
   if(lab.acr!=null){lab.a_kat=lab.acr<3?1:lab.acr<=30?2:3;lab.a_src='acr'}else if(o.pcr!=null){lab.pcr=o.pcr;lab.a_kat=o.pcr<15?1:o.pcr<=50?2:3;lab.a_src='pcr'}else if(o.p24!=null){lab.p24=o.p24;lab.a_kat=o.p24<150?1:o.p24<=500?2:3;lab.a_src='p24'}
   TZ._protOnly=lab.a_src==null&&o.prot_gL!=null&&o.prot_gL>=0.1?o.prot_gL:null}catch(e){}
  /* 5.20: буйрак — ЯГОНА МАНБА: «Сийдик ва буйрак» модули (siydik.js). А/К, A даражаси, ишончлилик шу ердан */
  TZ._sb=null;try{const SB=window.SiydikBuyrak;if(SB&&typeof SB.gather==='function'){const g=SB.gather();if(Object.keys(g.D||{}).length){const Rs=SB.hisob(g.D,g.c,'uz');TZ._sb=Rs;
    const BND=[3.4,33.9,3.39,33.8];
    if(Rs.acr!=null){lab.acr=Math.round(Rs.acr*10)/10;lab.a_kat=+Rs.A[1];lab.a_src='acr';TZ._acrDrop=null;TZ._protOnly=null}
    else{if(lab.acr!=null&&BND.includes(+lab.acr)&&Rs.D&&(Rs.D.malb!=null||Rs.D.ucr!=null)){TZ._acrBnd=lab.acr;lab.acr=null;if(lab.a_src==='acr'){lab.a_kat=null;lab.a_src=null}}
      if(lab.a_kat==null&&Rs.A&&!Rs.Ataxmin){lab.a_kat=+Rs.A[1];lab.a_src=Rs.pcr!=null?'pcr':'p24';if(Rs.pcr!=null)lab.pcr=Math.round(Rs.pcr*10)/10;TZ._protOnly=null}}
    if(g.c&&g.c.cys&&Rs.eg!=null)lab.egfr=Rs.eg}}}catch(e){TZ._sb=null}
  /* 5.19.2: Фиброскан — «F2-8.3 S3-336», «F2 8,3 кПа», «CAP 336» */try{const ft=String(symText())+'\n'+String(val('other')||'');const fm=ft.match(/(?:^|[^A-Za-zА-Яа-яЁё])F\s*([0-4])\s*[-–:=(]?\s*(\d{1,2}[.,]\d)?\s*(?:кпа|kpa)?/i),sm=ft.match(/(?:^|[^A-Za-zА-Яа-яЁё])S\s*([0-3])\s*[-–:=(]?\s*(\d{3})?/i),cm=ft.match(/CAP[^\d\n]{0,8}(\d{3})/i);const fb=/(фиброскан|фибросcan|эластограф|жигар|печен|fibroscan)/i.test(ft);if(fb&&fm){lab.fib_f=+fm[1];if(fm[2])lab.fib_kpa=+fm[2].replace(',','.')}if(fb&&(sm||cm)){if(sm){lab.cap_s=+sm[1];if(sm[2])lab.cap_db=+sm[2]}else{const v=+cm[1];lab.cap_db=v;lab.cap_s=v>=290?3:v>=260?2:v>=238?1:0}}}catch(e){}
  // формада бор таҳлил — форма қиймати устун; Тезкор катаги фақат формада йўқ таҳлил учун
  for(const[k,v]of Object.entries(TZ.lab))if(v!==''&&v!=null&&!isNaN(+v)&&!(onForm(k)&&lab[k]!=null))lab[k]=+v;
  // бирликлар: С-пептид нмоль/л → нг/мл; пролактин мМЕ/л → нг/мл
  if(lab.cpeptid!=null&&MAP.cpeptid==='cpep'&&val('cpepu')==='nmol')lab.cpeptid=Math.round(lab.cpeptid/0.331*100)/100;
  if(lab.prl_ng==null&&lab.prolactin!=null)lab.prl_ng=Math.round(lab.prolactin/21.2*10)/10;
  let e=egfr();if(!e&&lab._cr&&num('cr')==null){try{const age=ageNow(),sx=val('sex');if(age&&sx){const q=lab._cr/88.4,fm=sx==='аёл',kk=fm?0.7:0.9,aa=fm?-0.241:-0.302;e=142*Math.pow(Math.min(q/kk,1),aa)*Math.pow(Math.max(q/kk,1),-1.2)*Math.pow(0.9938,age)*(fm?1.012:1)}}catch(x){}}if(e)lab.egfr=Math.round(e);
  /* 5.15.6: умумий кальций <1,6 ммоль/л амалда учрамайди — бу ионлашган Ca (КЩС) умумий майдонга тушган */
  if(lab.ca!=null&&lab.ca<1.6&&lab.ca>0.5){if(lab.ica==null)lab.ica=lab.ca;lab.ca_misplaced=lab.ca;lab.ca=null}
  if(lab.ca!=null){lab.ca_k=lab.alb!=null&&lab.alb>10&&lab.alb<60?Math.round((lab.ca+0.02*(40-lab.alb))*100)/100:lab.ca}
  if(lab.smi==null&&lab.asm&&lab.height)lab.smi=Math.round(lab.asm/Math.pow(lab.height/100,2)*10)/10;
  const pu=num('pulse');if(pu!=null&&lab.pulse==null)lab.pulse=pu;
  const bp=String(val('bp')||'').match(/(\d{2,3})\s*\/\s*(\d{2,3})/);if(bp){if(lab.sbp==null)lab.sbp=+bp[1];if(lab.dbp==null)lab.dbp=+bp[2]}
  const sx=val('sex');const AUTO=textBelgi();{const T=String(val('other')||'')+'\n'+symText()+'\n'+exText();/* 5.13: текширув хулосалари ҳам */const pv=T.match(/простата[^\n]{0,30}?(?:ҳажми?|объ[её]м)?\s*[:\-]?\s*(\d+(?:[.,]\d+)?)\s*(мл|см3|см³|cm3)/i);if(pv){lab.prostata_ml=+pv[1].replace(',','.');if(lab.prostata_ml>30)AUTO.prostata_katta='УЗИ: простата '+pv[1]+' мл'}
    if((/(УЗИ|УТТ)[^\n]{0,15}жигар[^\n]{0,40}(ёғланиш|стеатоз|гепатоз)(?![^\n]{0,8}йўқ)|стеатоз|жиров\w* (инфильтрац|гепатоз|дистрофи)\w*[^\n]{0,20}печен|жигар ёғ гепатози/i.test(T)||lab.cap_s>=1)&&TZ.qolda['УЗИда жигар ёғланиши']===undefined)lab.__steatoz=1;
    if(/ўт пуфаги[^\n]{0,25}(тош|лойқа)(?![^\n]{0,6}йўқ)|холелитиаз/i.test(T))AUTO.ut_loyqasi='УЗИ: ўт пуфагида тош/лойқа'}const belgi={};Object.keys(AUTO).forEach(k=>{if(!k.startsWith('__'))belgi[k]=true});if(AUTO.__bachadon_yoq)belgi.bachadon=false;Object.entries(TZ.belgi).forEach(([k,v])=>{if(v!==undefined)belgi[k]=v});{const U2=usiData();if(U2&&U2.kop_tugun)belgi.kop_tugun=true}if(TZ.sel.includes('hypertension'))belgi.ag=true;{const h=NRM(ustHint()).toLowerCase();if(/(оёк|товон|панжа)[^.;,]{0,20}(огри|ачиш|куйиш)|нейропатик огрик/.test(h)&&belgi.ogriqli_neyropatiya===undefined){belgi.ogriqli_neyropatiya=true;/* 5.19.2: «Мақсад» ёзуви — асос эмас */TZ._ustB={ogriqli_neyropatiya:1,neyropatiya:1}}}if((TZ.sel.includes('dm_neuropathy')||belgi.ogriqli_neyropatiya)&&belgi.neyropatiya===undefined)belgi.neyropatiya=true;
  const qolda={...TZ.qolda};{const T=NRM(symText()).toLowerCase().split(/[\n.;]+/).filter(x=>!/(тухтат|ташла|ичмай|ичмаган|ёкмади|аллерг)/.test(x)).join(' ; ')/* 5.19.2: жумлалар қўшилиб кетмасин */;const Q=(k,re)=>{if(qolda[k]===undefined&&re.test(T))qolda[k]=true};
    {const T0=NRM(symText()).toLowerCase();if(qolda['Тиреоидэктомиядан кейин']===undefined&&/тиреоидэктом|калконсимон без[^.;]{0,25}(олиб ташлан|олинган|операц)|букок операцияси/.test(T0))qolda['Тиреоидэктомиядан кейин']=true}if(!qolda['Тиреоидэктомиядан кейин'])Q('Гипотиреоз аввал тасдиқланган, Эутирокс ичяпти',/эутирокс|l-?тироксин|л-?тироксин|левотироксин|баготирокс/);
    Q('Тиреотоксикоз аввал тасдиқланган, Тирозол ичяпти',/тирозол|тиамазол|мерказолил|пропицил/);/* 5.18.1: анамнездаги босим дорилари синфлари — «Олдинги даво» ўзи белгиланади */if(lab.sbp>=140||lab.dbp>=90){const K=[/периндоп|престариум|лизиноп|диротон|эналап|рамиприл|каптоп|амлесса|нолипрел|экватор|экваприл|ко-?амлесса|эквапресс|ко-?дальнева|дальнева/,/лозарт|лориста|валсарт|диован|вальз|телмисарт|микардис|кандесарт|ирбесарт|вамлосет|лортенза|эксфорж/,/амлод|норваск|нифедип|коринфар|фелодип|лерканид|амлесса|экватор|вамлосет|лортенза|эксфорж|ко-?амлесса|эквапресс|дальнева/,/гипотиаз|гидрохлортиаз|индапам|арифон|хлорталид|нолипрел|ко-?амлесса|эквапресс|ко-?вамлосет|ко-?дальнева|лориста н|гизаар/,/бисопрол|конкор|метопрол|беталок|эгилок|небивол|небилет|карведил|атенол/,/спиронол|верошпир|эплерен|торасем|диувер|фуросемид/].filter(r=>r.test(T)).length;if(K>=3)Q('Олдинги даво: 3 та дори билан мақсадга етмаган (резистент)',/./);else if(K===2)Q('Олдинги даво: 2 та дори билан мақсадга етмаган',/./);else if(K===1)Q('Олдинги даво: 1 та дори билан мақсадга етмаган',/./)}
    /* 5.18.1 */Q('Ҳозир ўткир хуруж',/(бош бармо[кг]|бугим|тизза|тупик|панжа)[^.;]{0,40}(шиш|кизар)[^.;]{0,40}огри|тусатдан[^.;]{0,25}(шиш|огри)[^.;]{0,25}(бармо[кг]|бугим|тизза|тупик)/);if(qolda['Ҳозир ўткир хуруж'])Q('Бўғим хуружи бўлган (подагра)',/./);Q('Холестерин аввал юқори, статин ичяпти',/розувастатин|аторвастатин|крестор|роксера|липримар|торвакард|мертенил/);
    {const m=T.match(/фарзанд бу?лмаяпти[^.;]{0,12}?(\d+)\s*йил|(\d+)\s*йил(дан бери)?[^.;]{0,25}фарзанд бу?лмаяпти/);if(m&&+(m[1]||m[2])>=1)Q('12 ой ҳомиладорлик бўлмаган (35+ ёшда 6 ой)',/./)}
    /* 5.17.0: бепуштлик — бирламчи/иккиламчи, спермограмма, анаболик, аменорея матндан */
    {const m2=T.match(/(\d+)(?:\s*[-–]\s*\d+)?\s*йил(?:дан)?\s*(?:бери|буён|буен)?[^.;]{0,30}(?:фарзанд|хомиладор)[^.;]{0,10}(?:бу?л(?:ол|а ол)?ма|курмаяп|кура олмаяп)|(?:фарзанд|хомиладор)[^.;]{0,10}(?:бу?л(?:ол|а ол)?ма|курмаяп|кура олмаяп)[^.;]{0,25}?(\d+)\s*йил/);if(m2&&+(m2[1]||m2[2])>=1)Q('12 ой ҳомиладорлик бўлмаган (35+ ёшда 6 ой)',/./)}
    Q('Бирламчи: аёл ҳеч ҳомиладор бўлмаган',/бирламчи бепушт|хеч (хам )?хомиладор бу?лмаган|умуман хомиладор бу?лмаган|хомиладорлик бу?лмаган|хомиладорлик:?\s*0/);
    if(qolda['Бирламчи: аёл ҳеч ҳомиладор бўлмаган']!==true)Q('Иккиламчи: олдин ҳомиладорлик/туғруқ бўлган',/иккиламчи бепушт|(битта|1 та|бир|икки|2 та) (фарзанд|бола)[^.;]{0,15}(бор|тугган|туккан)|тугган[^.;]{0,20}(\d+)\s*йил|охирги (хомиладорлик|тугрук)[^.;]{0,10}дан|тугрук\s*[1-9]|хомиладорлик\s*[1-9]/);
    Q('Спермограмма: азооспермия',/азооспермия/);Q('Спермограмма: олиго-/астено-/тератозооспермия (ЖССТ 2021)',/(олиго|астено|терато|олигоастено|патозоо)[а-я]*спермия|олиго-|астено-/);
    Q('Бўйин олдида оғриқ (қалқонсимон без соҳаси)',/(буйин|томок)[^.;]{0,12}(олди|олдида|олд кисми)[^.;]{0,15}огри|огри[^.;]{0,25}(кулокка|жагга) (бер|ур|тар)|калконсимон без[^.;]{0,15}огри|тиреоидит/);if(qolda['Бўйин олдида оғриқ (қалқонсимон без соҳаси)']===undefined&&T.length>3)qolda['Бўйин олдида оғриқ (қалқонсимон без соҳаси)']=false;
    /* 5.28: ярим ўткир тиреоидит (де Кервен) — бўйин оғриғи, преднизолон дозаси (мг/кун), қайталаш, атипик белгилар. Матн жумла фильтрисиз (T0) */
    try{const T0=NRM(symText()).toLowerCase(),sB=(k,v)=>{if(v&&TZ.belgi[k]===undefined)belgi[k]=true},sQ=k=>{if(TZ.qolda[k]===undefined)qolda[k]=true};
     if(/(де ?кервен|подостр[а-я]*\s*т[иы]р|ярим уткир тиреоидит)/.test(T0))sQ('Ярим ўткир тиреоидит аввал қўйилган');
     if(/(буйин|томок)[^.;\n]{0,25}огри[^.;\n]{0,60}(энса|кулок|жаг|тиш)|(энса|кулок|жаг|тиш)[а-я]*[^.;\n]{0,10}(тарка|бер|ур)[а-я]*[^.;\n]{0,10}огри|калконсимон без[^.;\n]{0,25}(огри|пайпаслаганда)|без[^.;\n]{0,15}пайпаслаганда огри/.test(T0))sQ('Бўйин олдида оғриқ (қалқонсимон без соҳаси)');
     const PR=/(?:пр[еи]н?днизол|медрол|метипред)[а-я]*/g,STOP=/(диклофенак|ибупрофен|нурофен|найз|нимесулид|мелоксикам|кетонал|кеторол|омепразол|пантопразол|антибиотик|карбамазеп|серрат|холудекс|тирозол|эутирокс|тирокс|диампа|метформин)/;let m,ds=[],dn=[];
     while((m=PR.exec(T0))){const seg=T0.slice(m.index+m[0].length,m.index+m[0].length+90).split(STOP)[0];const re=/(\d+(?:[.,]\d+)?)\s*(таблетка|таб|мг|та(?:га|дан|гача)?(?![а-я]))/g;let x;
       while((x=re.exec(seg))){const v=+x[1].replace(',','.');if(x[2]==='мг'&&v<7.5)continue;const mg=x[2]==='мг'?v:v*5;if(mg>=2.5&&mg<=80)ds.push(mg)}
       const k=T0.slice(Math.max(0,m.index-80),m.index+120).match(/(\d{1,3})\s*кун/);if(k&&+k[1]<=180)dn.push(+k[1])}
     const stop=/(?:пр[еи]н?днизол|медрол|метипред)[а-я]*[^.;\n]{0,15}(тухтат|ичмаяпти|ичмай|ташла)/.test(T0);
     if(ds.length&&!stop){if(lab.pred_mg==null)lab.pred_mg=ds[ds.length-1];if(lab.pred_max==null)lab.pred_max=Math.max(...ds);if(dn.length&&lab.pred_kun==null)lab.pred_kun=Math.max(...dn)}
     if(ds.length)sB('sat_relapse',/(камай|тушир|кам кил)[^.;\n]{0,70}(яна|кайта)|кайталан|рецидив/.test(T0));
     sB('sat_atip',/тиш[а-я]*[^.;\n]{0,12}(огригидан|доктор|шифокор|врач|укол|олдир|даволат)|(?<![а-я])юз(и|ида|ига|им)?(?![а-я])[^.;\n]{0,10}шиш|жаг[^.;\n]{0,15}шиш|юз-жаг/.test(T0));
     sB('sat_nsaid_fail',/(диклофенак|ибупрофен|нурофен|найз|нимесулид|мелоксикам|кетонал|кеторол)[^.;\n]{0,70}(ёрдам берма|фойда (килма|берма)|таъсир килма|наф берма)/.test(T0));
     sB('oshqozon_yara',/(ошкозон|меъда|12 бармок)[^.;\n]{0,15}(яра|язва)|язвен|ошкозон[^.;\n]{0,20}кон кет/.test(T0))}catch(e){}
    /* 5.18.0: сийдик йўли — инфекция ва ушлай олмаслик (матн NRM: у/к/г/х) */
    Q('Сийганда ачишиш / оғриқ (дизурия)',/сийганда[^.;]{0,12}(ачиш|огри|куй)|сийишда[^.;]{0,10}(ачиш|огри|куй)|дизурия|ачишиб сий|сийдик[^.;]{0,12}(ачиш|куйдир)/);
    Q('Иситма ≥38, қалтироқ ёки ёнбош (буйрак) соҳасида оғриқ',/иситма(?![^.;]{0,12}(йук|йўк|булмаган))|харорат(и)? 3[89]|калтирок|ёнбош(и|да|им)?[^.;]{0,12}огри|буйрак (сохаси|атрофи|тарафи)[^.;]{0,12}огри/);
    Q('Тўсатдан кучли сийгиси келади, ушлаб қололмайди (ургент)',/ушлаб кол(ол)?май|етиб бор(ол)?май|чидай ол(май|мас)|тусатдан[^.;]{0,25}сийгиси|сийгиси[^.;]{0,15}(тусатдан|шошилинч|чидаб)/);
    Q('Йўталганда / кулганда / кўтарганда сийдик томади (стресс)',/(йутал|акса|кулга|кулса|кутар|сакра)[^.;]{0,25}(сийдик|томади|томиб|кетиб)/);
    Q('Сийдик оқими суст, тўлиқ бўшамаслик ҳисси',/оким(и)? (суст|кучсиз|ингичка|секин)|тулик бушама|ковук бушама|томчилаб сий|кийналиб сий|кучаниб сий/);
    Q('Сийдик ушлай олмаслик (тури аниқланмаган)',/сийдик[^.;]{0,15}(ушла|ушло|тута|тутол)[^.;]{0,10}ма|узидан сийдик|сийдик (кетиб|оқиб) кол|недержан|энурез/);
    Q('Жинсий аъзода қичишиш / оқ ажралма',/кичиш[^.;]{0,25}(жинсий|кин|оралик|ташки)|(жинсий|кин|оралик)[^.;]{0,20}кичиш|ок ажралма|творогсимон/);
    Q('Кечаси ≥2 марта сийиш',/кечаси[^.;]{0,15}(?<![а-яё])([2-9]|куп|бир неча|икки|уч)(?![а-яё\d])[^.;]{0,12}(марта|махал)?[^.;]{0,8}(сий|туриб|тураман|туради)|никтурия|кечаси[^.;]{0,12}сийгани тур/)/* 5.19.2: «кучаяди» ичидаги «уч» ва «2-тур» даги «тур» эмас */;
    /* 5.19.2: катаболизм — матндаги озиш (кг) ёки сийдикда кетон + юқори қанд */{const K='Сабабсиз озиш, кучли чанқаш ва кўп сийиш (катаболизм)';const kg=ozishKg(T),hb=num('hba1c'),gl=num('glu'),kt=num('ket')!=null?num('ket'):otherNum(/кетон[^:\d\n]{0,20}:?\s*(\d+[.,]?\d*)/i);const hi=(hb!=null&&hb>=8)||(gl!=null&&gl>=11);if(qolda[K]===undefined&&((kg>=5&&(hi||/чанка|куп сий/.test(T)))||(kt!=null&&kt>=1&&hi))){qolda[K]=true;TZ._katWhy=[kg>=5?kg+' кг озган':'',kt>=1?'сийдикда кетон '+String(kt).replace('.',','):''].filter(Boolean).join(', ')}}
    if(T.length>3)['Сийганда ачишиш / оғриқ (дизурия)','Иситма ≥38, қалтироқ ёки ёнбош (буйрак) соҳасида оғриқ','Тўсатдан кучли сийгиси келади, ушлаб қололмайди (ургент)','Йўталганда / кулганда / кўтарганда сийдик томади (стресс)','Сийдик оқими суст, тўлиқ бўшамаслик ҳисси','Сийдик ушлай олмаслик (тури аниқланмаган)','Жинсий аъзода қичишиш / оқ ажралма','Кечаси ≥2 марта сийиш'].forEach(k=>{if(qolda[k]===undefined)qolda[k]=false})/* матнда йўқ = йўқ */;
    Q('Гормонлар ҳайзнинг 2–5-кунида олинган',/(хайз|цикл)[^.;]{0,15}([2-5])[- ]?(чи )?кун|([2-5])[- ]?(чи )?кун(и|ида)?[^.;]{0,15}(хайз|цикл)|фолликуляр фаза/);
    Q('Анаболик стероид / тестостерон ишлатган',/анабол|сустанон|омнадрен|нандролон|ретаболил|туринабол|метан (курс|ичган)|стероид курс/);
    {const m3=T.match(/хайз келмаяпти[^.;]{0,15}?(\d+)\s*(ой|йил)/);if(m3&&(m3[2]==='йил'||+m3[1]>=3))Q('Аменорея ≥3 ой (ҳомиладорлик йўқ)',/./)}
    {const m=T.match(/соч[^.;]{0,6}тукил[^.;]{0,25}?(\d+)\s*(ой|йил)/);if(m&&(m[2]==='йил'||+m[1]>=3))Q('Диффуз тўкилиш 3 ойдан кўп (телоген)',/./)}Q('Тепа/пешонадан сийраклашиш (андрогенетик)',/(тепадан|пешонадан)[^.;]{0,15}сийрак|сийраклаш[^.;]{0,15}(тепа|пешона)/);
    Q('Аддисон аввал тасдиқланган, гидрокортизон ичяпти',/гидрокортизон|кортеф|кортинефф|флудрокортизон/);
    if(/1[- ]?тур/.test(T)&&/тресиба|новорапид|лантус|хумалог|протафан|актрапид|туджео|апидра|левемир|фиасп|инсулин/.test(T))Q('1-тур диабет аввал тасдиқланган, инсулинда',/./);
    if(curFrom(DMRE).length&&!/1[- ]?тур/.test(T))Q('Диабет аввал тасдиқланган, даво фонида',/./)
    /* 5.9: «Тасдиқланган ташхис: …» қатори (Анамнездаги ✅ тугмалар) */
    {const TT=(T.match(/тасдикланган ташхис[^\n]*/g)||[]).join(' ');if(TT){for(const[re,k]of TASDIQ_Q)if(re.test(TT)&&qolda[k]===undefined)qolda[k]=true;if(/нопролифератив ретинопат|препролифератив/.test(TT)&&qolda['Окулист: нопролифератив ретинопатия']===undefined)qolda['Окулист: нопролифератив ретинопатия']=true;if(/(^|[^о])пролифератив ретинопат/.test(TT.replace(/нопролифератив|препролифератив/g,''))&&belgi.proliferativ===undefined)belgi.proliferativ=true}}}if(lab.__steatoz&&qolda['УЗИда жигар ёғланиши']===undefined)qolda['УЗИда жигар ёғланиши']=true;delete lab.__steatoz;
  /* 5.18.1: лабораториядан жавоблар */{const sQ=(k,v)=>{if(qolda[k]===undefined)qolda[k]=v};if(lab.acth!=null&&lab.cortisol!=null&&lab.cortisol<140){if(lab.acth>60){sQ('АКТГ юқори',true);sQ('Бирламчи (Аддисон)',true)}else if(lab.acth<=46)sQ('АКТГ паст/норма',true)}
   if(sx==='аёл'&&lab.testosterone>2.0)sQ('Тестостерон/ЭАИ юқори',true);if(sx==='аёл'&&lab.amg>4.7)sQ('УЗИда ПКО ёки АМГ юқори',true)}
  if(TZ.edo&&TZ.edo.vaz)belgi.vaziyatli=true;if(TZ.edo&&TZ.edo.ertalab)belgi.ertalab_erek=true;
  if(lab.bicarb==null&&lab.hco3!=null)lab.bicarb=lab.hco3;
  if(lab.egfr!=null&&lab.egfr<60&&belgi.xbk===undefined&&TZ.belgi.xbk===undefined)belgi.xbk=true;
  try{const QA=formQA();TZ._mod=null;if(QA.length){const D=dmForm(QA),O=obForm(QA);TZ._mod={w:[...D.w,...O.w],tx:[...D.tx,...O.tx],sel:O.sel,b:{...D.b,...O.b},lab:{...D.lab,...O.lab}};
    Object.entries(TZ._mod.b).forEach(([k,v])=>{if(TZ.belgi[k]===undefined&&belgi[k]===undefined)belgi[k]=v});Object.entries(TZ._mod.lab).forEach(([k,v])=>{if(lab[k]==null)lab[k]=v});Object.keys(D.qolda).forEach(k=>{if(qolda[k]===undefined)qolda[k]=true})}}catch(e){}
  try{const E=sx!=='аёл'?edForm():null;if(E){Object.entries(E.b).forEach(([k,v])=>{if(TZ.belgi[k]===undefined)belgi[k]=v});if(belgi.erektil===undefined&&(E.lab.iief!=null&&E.lab.iief<=21||E.lab.ehs!=null&&E.lab.ehs<=3))belgi.erektil=true;Object.entries(E.lab).forEach(([k,v])=>{if(lab[k]==null)lab[k]=v});TZ._edF=E}else TZ._edF=null}catch(e){}
  return {lab,belgi,qolda,jins:sx==='аёл'?'ayol':sx==='эркак'?'erkak':(AUTO.jarrohlik_menopauza||AUTO.__bachadon_yoq||AUTO.homilador||AUTO.emizish||AUTO.sikl_buzilgan||(AUTO.vazomotor&&!AUTO.erektil&&!AUTO.prostata_katta))?'ayol':(AUTO.erektil||AUTO.prostata_katta||AUTO.kichik_moyak||AUTO.varikotsele)?'erkak':null,jins_matndan:!sx,yosh:ageNow()||null,protokollar:TZ.sel,matn:AUTO.__op_yil?{yil:AUTO.__op_yil+' й.'}:(()=>{const m=NRM(symText()).match(/[^.;\n]*(тиреоидэктом|калконсимон без[^.;]{0,25}(олиб ташлан|олинган|операц))[^.;\n]*/i);const y=m&&m[0].match(/\b(19[5-9]\d|20[0-4]\d)\b/);return y?{yil:y[1]+' й.'}:{}})()};
}
const protoOk=(p,c)=>!p.jins||!c.jins||p.jins===c.jins;
function suggest(c){const l=c.lab,s=new Set();try{TZ._ustAuto=ustFrom(ustHint()).filter(id=>protoOk(TP.protokollar.find(p=>p.id===id)||{},c));TZ._ustAuto.forEach(id=>s.add(id));if(/1[- ]?тур(ли)? (кандли )?диабет|инсулинга богли/i.test(NRM(symText()))&&s.has('diabetes_t2')&&!(l.cpeptid>1.1)){s.delete('diabetes_t2');s.add('diabetes_t1')}if(TZ._ustAuto.some(x=>/^dm_/.test(x))&&!TZ._ustAuto.some(x=>/^diabetes/.test(x)))s.add(/1[- ]?тур/i.test(NRM(symText()))?'diabetes_t1':'diabetes_t2')}catch(e){}
  try{const tx=[...document.querySelectorAll('#f textarea')].map(e=>e.value).join(' ');if(/чарча|ҳолсиз|холсиз|ҳолдан той|холдан той|charcha|holsiz|усталость|слабость/i.test(tx)&&!(l.hba1c>=9||l.glucose>=13.9))s.add('fatigue')}catch(e){}
  if(l.fss>=36)s.add('fatigue');
  /* 5.19.0: ТТГ лаборатория нормасида (≤4,5; 65+ ёшда ≤7) бўлса гипотиреоз протоколи ўзи очилмайди */if((l.tsh>4.5&&((c.yosh||0)<65||l.tsh>7))||(c.belgi&&c.belgi.homilador&&l.tsh>2.5)||(l.anti_tpo>34&&!(l.tsh!=null&&l.tsh<0.4)))s.add('thyroid_hypo');/* 5.12.2: ТТГ паст бўлса анти-ТПО гипотиреоз протоколини очмайди */if(l.tsh!=null&&l.tsh<0.1)s.add('thyrotox');
  if(l.hba1c>=6.5||l.glucose>=7){if(l.cpeptid!=null&&l.cpeptid<0.6)s.add('diabetes_t1');else s.add('diabetes_t2')}   // С-пептид паст — 1-тур/LADA
  if(l.prl_ng!=null&&l.prl_ng>(c.jins==='erkak'?20:25))s.add('hyperprolactinemia');/* 5.19.2 */if(l.cap_s>=1||l.fib_f>=1)s.add('masld');/* 5.19.3 */if(l.acr==null&&l.a_kat>=2&&(s.has('diabetes_t2')||s.has('diabetes_t1')))s.add('dm_nephropathy');
  /* 5.18.0: сийдик йўли белгилари — протокол ўзи танланади */if(['Сийганда ачишиш / оғриқ (дизурия)','Тўсатдан кучли сийгиси келади, ушлаб қололмайди (ургент)','Йўталганда / кулганда / кўтарганда сийдик томади (стресс)','Сийдик ушлай олмаслик (тури аниқланмаган)','Жинсий аъзода қичишиш / оқ ажралма','Сийдик оқими суст, тўлиқ бўшамаслик ҳисси'].some(k=>c.qolda&&c.qolda[k]===true)||(c.jins==='erkak'&&(c.yosh||0)>=50&&c.qolda&&c.qolda['Кечаси ≥2 марта сийиш']===true))s.add('urinary');
  /* 5.28: ярим ўткир тиреоидит — бўйин олди оғриғи, аввалги ташхис ёки УЗИда оғриқли гипоэхоген соҳа */if(c.qolda&&(c.qolda['Бўйин олдида оғриқ (қалқонсимон без соҳаси)']===true||c.qolda['Ярим ўткир тиреоидит аввал қўйилган']===true)||l.usi_otkir>0)s.add('thyroiditis_sat');/* 5.17.0: бепуштлик — анамнездан аниқланса ўзи танланади */if(['12 ой ҳомиладорлик бўлмаган (35+ ёшда 6 ой)','Бирламчи: аёл ҳеч ҳомиладор бўлмаган','Иккиламчи: олдин ҳомиладорлик/туғруқ бўлган','Спермограмма: азооспермия','Спермограмма: олиго-/астено-/тератозооспермия (ЖССТ 2021)'].some(k=>c.qolda&&c.qolda[k]===true))s.add('infertility');
  if(s.has('diabetes_t1'))(EXCL.diabetes_t1||[]).forEach(x=>s.delete(x));else if(!s.has('diabetes_t2')&&l.hba1c>=5.7||(l.glucose&&l.insulin&&l.glucose*l.insulin/22.5>2.7))s.add('insulin_resistance');
  const bmi=l.weight&&l.height?l.weight/Math.pow(l.height/100,2):null;if(bmi>=25)s.add('obesity');/* 5.19.2: аёлда цикл >35 кун + гиперандроген белги / ЛГ:ФСГ ≥2 / инсулинрезистентлик — ПКОС (дастлабки) */if(c.jins==='ayol'&&c.belgi&&c.belgi.sikl_buzilgan&&!c.belgi.homilador&&(c.yosh||30)<45&&(c.belgi.girsutizm||(l.lh&&l.fsh&&l.lh/l.fsh>=2)||l.homa_ir>2.7||bmi>=30))s.add('pcos');if(l.pth>65||l.ca_k>2.6||(l.ca_k!=null&&l.ca_k<2.1)||(l.ica!=null&&(l.ica<1.0||l.ica>1.35)))s.add('parathyroid');if((c.jins==='erkak'&&l.grip<28)||(c.jins==='ayol'&&l.grip<18)||l.chair5>=12||l.sarcf>=4||(c.jins==='erkak'&&l.smi<7)||(c.jins==='ayol'&&l.smi<5.7))s.add('sarcopenia');if(c.jins==='ayol'&&c.belgi.jarrohlik_menopauza)s.add('menopause');if(c.qolda&&c.qolda['УЗИда жигар ёғланиши'])s.add('masld');
  if(l.vitd<30)s.add('vitd');if(l.ferritin<30||(l.hb&&l.hb<(c.jins==='erkak'?130:120)))s.add('anemia');
  if(l.ldl>3)s.add('lipid_liver');if(c.jins==='erkak'&&(l.testosterone<NORM('testo',0)||l.lh>NORM('lh',1)||l.fsh>NORM('fsh',1)))s.add('male_hypogonadism');/* 5.12.2: ЛГ/ФСГ — лаборатория нормаси (0,5–12,43 / 1,5–11,8) */if(c.jins==='erkak'&&(l.psa>4||(l.psa>2.5&&(c.yosh||99)<50)))s.add('male_health');if(l.sbp>=140||l.dbp>=90)s.add('hypertension');if(l.alt>40)s.add('masld');if(l.pbf>(c.jins==='ayol'?32:25)||l.vfl>=10)s.add('obesity');if(l.uric>(c.jins==='ayol'?360:420))s.add('gout');if(l.tugun||(l.usi_hajm>(c.jins==='erkak'?25:18)))s.add('nodular_goiter');{const U3=usiData();if(U3&&U3.ait&&l.tsh>4.5)s.add('thyroid_hypo')}
  /* 5.18.1: энг кўп учрайдиган ҳолатлар ва асоратлар — далил бўлса ўзи танланади */
  {const b=c.belgi||{},q=c.qolda||{},ay=c.jins==='ayol',y=c.yosh||0,ST=NRM(symText()).toLowerCase();
   if(q['Диабет аввал тасдиқланган, даво фонида']===true&&!s.has('diabetes_t1')&&(/диабет|кандли|канд касал|канди баланд/.test(ST)||/диабетон|гликлазид|амарил|глимепирид|манинил|глибенкламид|инсулин|лантус|туджео|тужео|тресиба|новорапид|хумалог|галвус|янувия|вилдаглиптин|ситаглиптин|трулисити/.test(ST)||l.hba1c>=6.5)){s.add('diabetes_t2');s.delete('insulin_resistance')}
   if(l.gad>=10&&(s.has('diabetes_t2')||l.hba1c>=6.5||l.glucose>=7)){s.delete('diabetes_t2');s.add('diabetes_t1')}
   TZ._t2ket=false;{const t2a=(/2[- ]?тур/.test(ST)||/^2(\s*-?\s*тур)?$/i.test(String(val('dmtype')||'').trim())/* garmonik: формада қиймат «2-тур» */)&&!(y&&y<35);if(s.has('diabetes_t2')&&!(l.cpeptid>1.1)&&!t2a&&(b.ketoz||(y&&y<35&&bmi&&bmi<25&&b.ozish_tez&&(l.hba1c>=9||l.glucose>=13.9)))){s.delete('diabetes_t2');s.add('diabetes_t1');TZ._t1gumon=true}else{TZ._t1gumon=false;if(t2a&&s.has('diabetes_t2')&&b.ketoz&&!(l.cpeptid>1.1))TZ._t2ket=true}}
   const DM=s.has('diabetes_t2')||s.has('diabetes_t1');
   if(DM){if(b.retinopatiya||b.proliferativ||q['Окулист: нопролифератив ретинопатия'])s.add('dm_retinopathy');if(b.neyropatiya||b.ogriqli_neyropatiya||b.tovon)s.add('dm_neuropathy');if(l.egfr<60||l.acr>3)s.add('dm_nephropathy')}
   if(b.homilador){['diabetes_t2','insulin_resistance','obesity'].forEach(x=>s.delete(x));if(l.glucose>=5.1||l.ogtt0>=5.1||l.ogtt1>=10||l.ogtt2>=8.5||l.hba1c>=6.5)s.add('gdm')}
   if(ay&&!b.homilador&&((y>=40&&y<=65&&(b.vazomotor||l.fsh>30))||(y&&y<40&&l.fsh>25)))s.add('menopause');
   if(ay&&!b.homilador&&(!y||y<45)&&b.sikl_buzilgan&&(b.girsutizm||(l.lh&&l.fsh&&l.lh/l.fsh>=2)||l.testosterone>2.0||l.amg>4.7))s.add('pcos');
   if(l.tscore<=-1||b.sinish)s.add('osteoporosis');
   if(b.tiroidektomiya||q['Тиреоидэктомиядан кейин']||q['Гипотиреоз аввал тасдиқланган, Эутирокс ичяпти'])s.add('thyroid_hypo');
   if(q['Ҳозир ўткир хуруж']||q['Бўғим хуружи бўлган (подагра)'])s.add('gout');
   if((l.cortisol!=null&&l.cortisol<140)||l.acth>60)s.add('addison');
   if(l.pth>65||l.pth!=null&&l.ca_k!=null&&l.ca_k<2.1)s.add('parathyroid');
   if(b.homilador&&l.tsh!=null&&l.tsh<0.4)s.add('thyrotox')}
  // қайта ташриф: олдинги ташхислар ҳам таклиф қилинади (назоратга олинган касаллик тушиб қолмасин)
  try{const pt=prevDxText();[[/E11/,'diabetes_t2'],[/E10/,'diabetes_t1'],[/I1[0-5]/,'hypertension'],[/E66/,'obesity'],[/E0[36]|гипотиреоз|АИТ/,'thyroid_hypo'],[/E05/,'thyrotox'],[/E78/,'lipid_liver'],[/E55/,'vitd'],[/D5[0-3]|D64/,'anemia'],[/E28\.2/,'pcos'],[/M10|E79/,'gout'],[/E04/,'nodular_goiter'],[/K7[06]/,'masld'],[/E23\.0|E29/,'male_hypogonadism'],[/E27\.1/,'addison'],[/E22\.1/,'hyperprolactinemia'],[/M8[01]/,'osteoporosis']].forEach(([re,id])=>{if(re.test(pt))s.add(id)})}catch(e){}
  if((/1[- ]?тур(ли)? (кандли )?диабет|инсулинга богли/i.test(NRM(symText()))&&!(l.cpeptid>1.1))||l.cpeptid<0.3){s.delete('diabetes_t2');s.add('diabetes_t1')}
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
  const hadRx=prevHtnIds().length>0||/(амлод|норваск|лозарт|лориста|валсарт|периндоп|престариум|амлесса|нолипрел|индапам|арифон|лизиноп|диротон|эналап|бисопрол|конкор|метопрол|торасем|гипотиаз|экватор|вамлосет|лортенза)/i.test(symText());
  if(st>=2&&q['Олдинги даво: '+(st===4?'3 та дори билан мақсадга етмаган (резистент)':st===3?'2 та дори билан мақсадга етмаган':'1 та дори билан мақсадга етмаган')]&&!hadRx){st=Math.min(st,g>=3?3:2);ids=gout?['lortenza']:ckd?['amlessa']:[[,'perindopril','amlessa','co_amlessa'][st]];t=['','','иккита дори битта таблеткада','учта дори битта таблеткада'][st]+' (олдинги босим дориси анамнезда топилмади — «резистент» қабул қилинмади)'}
  if(st===4&&!gout&&!ckd){if(l.k!=null&&l.k<4.5&&!(l.egfr<45))ids.push('spironolactone');else if(l.k==null)t+='; спиронолактон — калий ва креатинин топширилгач (K <4,5)';else ids.push('bisoprolol')}
  return {ids,t:`${st}-қадам: ${t}`,st}}
// ---------- беморга йўриқнома ----------
function card(id,c,dxt,ids){const b=(DR[id]||{}).bemor;if(!b)return null;
  const ok=x=>(!x.dx||new RegExp(x.dx,'i').test(dxt))&&(!x.qolda||c.qolda[x.qolda])&&(!x.jins||x.jins===c.jins)&&(!x.dori||[...ids].some(i=>new RegExp('^('+x.dori+')$').test(i)))&&(!x.yosh_min||(c.yosh||0)>=x.yosh_min);
  let y=b.y,m=b.m;const al=(b.alt||[]).filter(ok);const ay=al.find(x=>x.y),am=al.find(x=>x.m),an=al.find(x=>x.inn);if(ay)y=ay.y;if(am)m=am.m;
  let ng=((b.nega||[]).find(ok)||{}).t||'';const L=c.lab||{};
  /* 5.8: «нега» матни таҳлилга зид бўлмасин */
  if(/D витамин паст/i.test(ng)&&L.vitd!=null&&L.vitd>=30)ng='D витамин даражасини сақлайди — суяк, мушак ва иммунитет учун';
  if(/анти-?ТПО/i.test(ng)&&L.anti_tpo!=null&&L.anti_tpo<35)ng='қалқонсимон без фаолиятини қўллаб-қувватлайди';
  if(/ферритин паст|темир (етишмай|кам)/i.test(ng)&&L.ferritin!=null&&L.ferritin>=50)ng='темир заҳирасини сақлайди';
  return {inn:an?an.inn:b.inn,savdo:an?an.savdo:(b.savdo??''),nega:ng,y,m}}
/* 5.28: ярим ўткир тиреоидит — преднизолон камайтириш жадвали (бугундан санаси билан) ва ибупрофен дозаси */
function satDoza(id,c){const l=c.lab||{},b=c.belgi||{},F=x=>String(x).replace('.',','),tb=mg=>F(mg/5)+' таб';
  const D0=new Date(),dt=n=>{const d=new Date(D0.getTime()+n*864e5);return String(d.getDate()).padStart(2,'0')+'.'+String(d.getMonth()+1).padStart(2,'0')};
  if(id==='ibuprofen_sat'){const red=(l.egfr!=null&&l.egfr<60)||(c.yosh!=null&&c.yosh>=65);if(!red)return null;
    return {y:'1 таблетка (400 мг) кунига 2 марта, овқатдан кейин, сув билан — оғриқ ўтгунча (одатда 1–2 ҳафта), кейин тўхтатинг. 2–3 кунда оғриқ камаймаса — шифокорга',m:'1–2 ҳафта'}}
  if(id!=='prednisolone_sat')return null;
  const cur=l.pred_mg,mx=l.pred_max,rel=!!b.sat_relapse;let st,hold,step,why;
  if(rel){st=Math.min(40,Math.max(30,mx||0));hold=14;step=10;why=`қайталаш: охирги самарали доза ${st} мг га қайтилади, секинроқ камайтирилади`}
  else if(cur>0){st=cur;hold=7;step=7;why=`ҳозирги ${F(cur)} мг дан давом этади`}
  else{st=(l.esr>=80||l.crp>=100)?40:30;hold=7;step=7;why='бошланғич доза'}
  st=Math.max(5,Math.round(st/5)*5);/* 5.37: >10 мг — 2 марта: эрталаб кўпроқ, 14:00 да камроқ */const SPM={8:[5,3],7:[4,3],6:[4,2],5:[3,2],4:[3,1],3:[2,1]},SPL=mg=>{const t=Math.round(mg/5);if(t<=2)return `${mg} мг: эрталаб ${t} таб`;const q=SPM[t]||[Math.ceil(t*0.6),t-Math.ceil(t*0.6)];return `${mg} мг: эрталаб ${q[0]} таб + 14:00 да ${q[1]} таб`};
  const P=[];let day=0;P.push(`${SPL(st)} — ${dt(0)}–${dt(hold-1)}`);day=hold;
  for(let d=st-5;d>=5;d-=5){P.push(`${SPL(d)} — ${dt(day)}–${dt(day+step-1)}`);day+=step}
  return {savdo:'Преднизолон 5 мг',y:`Овқатдан кейин; 10 мг дан юқори дозада кунига 2 марта — эрталаб 8:00 ва 14:00 да, кечқурун ичилмайди; 10 мг ва ундан кам — эрталаб бир марта (${why}). Жадвал: ${P.join('; ')}; ${dt(day)} дан тўхтатилади. Камайтиришдан олдин оғриқ йўқ ва СОЭ/СРБ нормада бўлиши керак; оғриқ қайтса — олдинги дозага қайтинг ва шифокорга хабар беринг. Ўзингизча тўсатдан тўхтатманг`,m:`${Math.round(day/7)} ҳафта (камайтириб)`}}
function special(id,c,k){if(id==='prednisolone_sat'||id==='ibuprofen_sat'){const r=satDoza(id,c);if(r)return {...k,...r}}/* 5.32: сайр — истиснолар */if(id==='sayr'){const b=c.belgi||{},l=c.lab||{},tx=String(symText()||'')+' '+(TZ.dx||[]).map(x=>x.t+' '+(x.icd||'')).join(' ');
  if(b.tovon||/диабетик товон|товон синдром|оёқ(да|даги)? яра|диабетическ\S* стоп|язв|L97/i.test(tx))return {...k,y:'Оёқдаги яра битгунча узоқ юрманг — ўтириб қўл ва елка машқлари (кунига 20–30 дақиқа); яра битгач — ҳар куни 2–4 соат пиёда сайр',m:'яра битгунча, кейин умрбод'};
  /* 5.40: оёқ артериялари касаллиги (яра йўқ) — тақсимланган юриш */if(/E1[01]\.5|I70\.2|ангиопат|окклюз|облитер|оқсоқлан|перемежающ/i.test(tx))return {...k,y:'Тақсимланган юриш: оёқда ўртача оғриқ пайдо бўлгунча юринг, тўхтаб дам олинг, оғриқ кетгач яна юринг — жами 30–45 дақиқа, ҳафтада камида 3–5 марта. Оёқни ҳар куни кўздан кечиринг; иситгич ва иссиқ сув ишлатманг',m:'умрбод'};
  if(b.yurak_yet)return {...k,y:'Ҳар куни сайр — юрак ҳолатига қараб шифокор айтган муддатда, секин; ҳансираш ёки кўкрак оғриғи бўлса тўхтанг',m:'умрбод'};
  if(b.homilador)return {...k,y:'Ҳар куни 1–2 соат тоза ҳавода сайр (бўлиб-бўлиб); оғир юк кўтарманг',m:'туғруққача, кейин умрбод'};
  if(TZ.sel.includes('thyrotox')&&(l.tsh!=null&&l.tsh<0.1||l.pulse>=100))return {...k,y:'Гормон нормага келгунча ҳар куни секин сайр (1 соатгача); нормага келгач — ҳар куни 2–4 соат',m:'умрбод'};
  if((c.yosh||0)>=75||b.gipo_xavf)return {...k,y:'Ҳар куни 2–4 соат сайр — 30–40 дақиқалик бўлакларга бўлиб, дам олиб; овқатдан кейин 15–20 дақиқа юриш айниқса фойдали. Дори каби шарт',m:'умрбод'};
  return k}/* 5.31: Феркаридан кейин таблетка — 1 ҳафтадан сўнг */if(id==='iron_oral'&&TZ._ivIron&&k&&k.y&&!/1 ҳафта/.test(k.y))return {...k,y:'Феркари (томир ичига) юборилгандан 1 ҳафта кейин бошланади: '+k.y.charAt(0).toLowerCase()+k.y.slice(1)};const l=c.lab;const S=x=>TZ.sel.includes(x);const w=l.weight||70;
  if(S('diabetes_t1')&&(id==='insulin_basal'||id==='insulin_bolus')){const old=c.qolda['1-тур диабет аввал тасдиқланган, инсулинда']||curFrom(DMRE).some(x=>/^insulin/.test(x))||/(инсулатард|протафан|актрапид|хумулин|биосулин|инсуман|ринсулин)/i.test(String(symText()));const tdd=Math.round(0.5*w),ba=Math.round(tdd*0.45),bo=Math.max(2,Math.round(tdd*0.55/3));const ST=String(symText());
    /* 5.13.1: одам инсулини (Инсулатард, Актрапид…) ва «20-16», «8*3 марта», «8-6-8» ёзувлари */
    const seg=re=>{const m=ST.match(re);if(!m)return null;let t=ST.slice(m.index+m[0].length).split(/[;\n]|(?:лантус|туджео|тресиба|левемир|базаглар|новорапид|хумалог|апидра|фиасп|актрапид|инсулатард|протафан|хумулин|биосулин|инсуман|ринсулин)/i)[0].slice(0,40);return {nom:m[0],t}};
    const pr=sg=>{if(!sg)return null;let t=sg.t.replace(/,(?=\d)/g,'.');const x=t.match(/(\d{1,3})\s*[*×xх]\s*(\d)\s*(марта|маҳал|махал|раз|мартадан)?/i);if(x&&+x[2]<=4)return {each:[...Array(+x[2])].map(()=>+x[1])};
      const k=(t.match(/(\d)\s*(марта|маҳал|махал|раз)/i)||[])[1];t=t.replace(/(\d)\s*(марта|маҳал|махал|раз)/ig,' ');const n=(t.match(/\d{1,3}/g)||[]).map(Number).filter(v=>v>=1&&v<=150).slice(0,4);if(!n.length)return null;
      if(n.length===1&&k&&+k>1&&+k<=4)return {each:[...Array(+k)].map(()=>n[0])};return {each:n}};
    const B=seg(/(тресиба|лантус|туджео|левемир|базаглар|гларгин|деглудек|детемир|инсулатард|протафан|хумулин\s*(?:нпх|n(?![a-z]))|биосулин\s*н(?![а-яё])|инсуман\s*базал|нпх|изофан)/i),FQ=seg(/(новорапид|хумалог|апидра|фиасп|аспарт|лизпро|глулизин|актрапид|хумулин\s*(?:р(?![а-яё])|регуляр)|биосулин\s*р(?![а-яё])|инсуман\s*рапид|ринсулин\s*р)/i);
    const pb=pr(B),pf=pr(FQ),hum=B&&/(инсулатард|протафан|хумулин|биосулин|инсуман|нпх|изофан)/i.test(B.nom),gipoN=/(кечаси|тунда|тунги)[^.\n]{0,25}(гипо|тер бос|қалтир|калтир)/i.test(ST);
    /* 5.14.3: бемор одам инсулинида бўлса — шу инсулин ва шу доза қолади (аналогга ўтиш — шифокор қарори, «Алмаштириш» тугмаси) */
    const huR=FQ&&/актрапид|хумулин\s*(?:р(?![а-яё])|регуляр)|биосулин\s*р(?![а-яё])|инсуман\s*рапид|ринсулин/i.test(FQ.nom),BR=x=>{const t=x.trim();return t[0].toUpperCase()+t.slice(1).toLowerCase()};
    const mk=(did,brand,y,note)=>{const b=(DR[did]&&DR[did].bemor)||{};return {...k,dori:did,inn:b.inn||(DR[did]||{}).nomi,savdo:brand,nega:b.nega||k.nega,y,m:'умрбод',hozir:true,insNote:note}};
    if(old&&id==='insulin_basal'&&pb&&hum){const e=pb.each,two=e.length>=2;const ev=two?e[1]:null;
      return mk('insulin_nph',BR(B.nom),two?`эрталаб ${e[0]} бирлик, кечқурун 22:00 да ${e[1]} бирлик, сон терисига (ичаётган дозаси). Укол олдидан ручкани 10 марта айлантиринг. Ҳар 3 кунда: эрталабки қанд 7 дан юқори — кечки дозага 1–2 бирлик қўшинг; кечаси ёки эрталаб 4 дан паст — кечки дозани 2 бирлик камайтиринг`:`${e[0]} бирлик ҳар куни 22:00 да, сон терисига (ичаётган дозаси). Укол олдидан ручкани 10 марта айлантиринг`,
        `${BR(B.nom)} ${e.join('-')} бирлик — ичаётган дозаси билан давом этади${gipoN&&ev?`; тунги гипо бор — кечки дозани ${ev}→${Math.max(1,Math.round(ev*0.85))} бирлик (−15%) ёки базал аналогга (Тресиба/Лантус) ўтишни кўриб чиқинг`:''}`)}
    if(old&&id==='insulin_bolus'&&pf&&huR){const e=pf.each,same=e.every(v=>v===e[0]),ml=['нонушта','тушлик','кечки овқат'];const ds=same?`${e[0]} бирлик (нонушта, тушлик, кечки овқат)`:e.slice(0,3).map((v,i)=>`${ml[i]}дан олдин ${v}`).join(', ')+' бирлик';
      return mk('insulin_regular',BR(FQ.nom),`Ҳар асосий овқатдан 30 дақиқа олдин ${ds}, қорин терисига (ичаётган дозаси). 2–3 соатдан кейин енгил тамадди. Овқатдан олдинги қанд 10 дан юқори бўлса — ҳар 2 ммоль/л учун 1 бирлик қўшинг`,`${BR(FQ.nom)} ${e.join('-')} бирлик — ичаётган дозаси билан давом этади`)}
    if(old&&id==='insulin_basal'&&pb){const sum=pb.each.reduce((a,b)=>a+b,0),nd=Math.round(sum*(hum||pb.each.length>1?0.8:1)*(gipoN&&!hum&&pb.each.length===1?0.9:1));const was=`${B.nom.trim()} ${pb.each.join('+')}${pb.each.length>1?'='+sum:''} бирлик`;
      return {...k,inn:'Инсулин деглудек',savdo:/лантус|туджео|базаглар|гларгин/i.test(B.nom)?'Лантус':'Тресиба',y:`${nd} бирлик ҳар куни бир вақтда (22:00), сон терисига. Ҳар 3 кунда эрталабки қанд 7 дан юқори бўлса — 1–2 бирлик қўшинг; 4 дан паст бўлса — 2 бирлик камайтиринг`,m:'умрбод',insNote:`Базал инсулин анамнездан: ${was} → ${nd} бирлик кунига 1 марта${nd!==sum?' (−'+Math.round((1-nd/sum)*100)+'%: '+(hum||pb.each.length>1?'кунига 2 марта НПХ дан 1 марталик аналогга ўтиш':'тунги гипо')+')':' (ҳозирги доза)'}${gipoN?'; тунги гипо бор — 1-ҳафта 03:00 да қанд ўлчансин':''}`}}
    if(old&&id==='insulin_bolus'&&pf){const e=pf.each,same=e.every(v=>v===e[0]),ml=['нонушта','тушлик','кечки овқат'];const ds=same?`${e[0]} бирлик (нонушта, тушлик, кечки овқат)`:e.length===2?`${e[0]}–${e[1]} бирлик (овқат миқдорига қараб; нонушта, тушлик, кечки овқат)`:e.slice(0,3).map((v,i)=>`${ml[i]}дан олдин ${v}`).join(', ')+' бирлик';
      return {...k,y:`Ҳар асосий овқатдан 10–15 дақиқа олдин ${ds}, қорин терисига. Овқатдан олдинги қанд 10 дан юқори бўлса — ҳар 2 ммоль/л учун 1 бирлик қўшинг; овқат кам бўлса — камайтиринг`,m:'умрбод',insNote:`Овқат инсулини анамнездан: ${FQ.nom.trim()} ${e.join('-')} бирлик → аспарт шу дозада (1:1)${/актрапид|хумулин|биосулин|инсуман|ринсулин/i.test(FQ.nom)?'; одам инсулинидан фарқи — овқатдан 30 эмас, 10–15 дақиқа олдин':''}`}}
    if(id==='insulin_basal')return {...k,inn:'Инсулин деглудек',savdo:'Тресиба',y:`${old?'___':ba} бирлик ҳар куни бир вақтда (22:00), сон терисига. Ҳар 3 кунда эрталабки қанд 7 дан юқори бўлса — 1–2 бирлик қўшинг; 4 дан паст бўлса — 2 бирлик камайтиринг`,m:'умрбод',doza:old};
    return {...k,y:`Ҳар асосий овқатдан 10–15 дақиқа олдин ${old?'___':bo} бирлик (нонушта, тушлик, кечки овқат), қорин терисига. Овқатдан олдинги қанд 10 дан юқори бўлса — ҳар 2 ммоль/л учун 1 бирлик қўшинг; овқат кам бўлса — камайтиринг`,m:'умрбод',doza:old}}
  if(S('diabetes_t1')&&(id==='insulin_nph'||id==='insulin_regular')){const old=c.qolda['1-тур диабет аввал тасдиқланган, инсулинда']||curFrom(DMRE).some(x=>/^insulin/.test(x));const tdd=Math.round(0.5*w),ba=Math.round(tdd*0.45),h1=Math.round(ba/2),bo=Math.max(2,Math.round(tdd*0.55/3));
    if(id==='insulin_nph')return {...k,y:`Эрталаб 08:00 да ${old?'___':h1} бирлик ва кечқурун 22:00 да ${old?'___':ba-h1} бирлик, сон терисига. Юборишдан олдин ручкани 10 марта айлантиринг. Эрталаб оч қоринга қанд 7 дан юқори бўлса — кечки дозага 1–2 бирлик қўшинг; тунда гипо бўлса — кечки дозадан 2 бирлик камайтиринг`,m:'умрбод',doza:old};
    return {...k,y:`Ҳар асосий овқатдан 30 дақиқа олдин ${old?'___':bo} бирлик (нонушта, тушлик, кечки овқат), қорин терисига; 2–3 соатдан кейин енгил тамадди. Овқатдан олдинги қанд 10 дан юқори бўлса — ҳар 2 ммоль/л учун 1 бирлик қўшинг`,m:'умрбод',doza:old}}
  if(!S('diabetes_t1')&&(id==='insulin_basal'||id==='insulin_nph')&&c.lab.egfr<30&&!/___/.test(k.y||'')){const d=Math.max(4,Math.round(0.1*w));k={...k,y:String(k.y||'').replace(/^\d+ бирлик/,d+' бирлик').replace(/2 бирлик қўшинг/,'1 бирлик қўшинг').replace(/7 дан юқори/,'8 дан юқори')+' Буйрак етишмовчилигида инсулин секин чиқади — тунги гипо хавфи: 03:00 да қанд'}}
  if(id==='insulin_premix'){const pv=prevDrugs().some(d=>/микс|м3|микстард|инсулин|лантус|тресиба|протафан|инсулатард|левемир|туджео/i.test(d.inn+' '+(d.savdo||'')));const tot=Math.max(10,Math.round(0.2*w)),h=Math.round(tot/2);
    return {...k,y:`Нонуштадан 10–15 дақиқа олдин ${pv?'___':h} бирлик ва кечки овқатдан 10–15 дақиқа олдин ${pv?'___':tot-h} бирлик, қорин терисига. Юборишдан олдин ручкани 10 марта айлантиринг. Ҳар 3 кунда: эрталаб оч қоринга қанд 7 дан юқори — кечки дозага 2 бирлик; кечки овқатдан олдин 7 дан юқори — эрталабки дозага 2 бирлик қўшинг. 4 дан паст — шу дозадан 2 бирлик камайтиринг. Тушликни қолдирманг`,doza:pv}}
  if(S('gdm')&&id==='insulin_basal')return {...k,inn:'Инсулин детемир',savdo:'Левемир',y:'4 бирлик кечқурун 22:00 да, тери остига. Ҳар 3 кунда оч қоринга қанд 5,1 дан юқори бўлса — 2 бирлик қўшинг; 3,5 дан паст бўлса — 2 бирлик камайтиринг',m:'туғруққача'};
  if(S('gdm')&&id==='insulin_bolus')return {...k,y:'2 бирлик энг катта овқатдан 10 дақиқа олдин. Ҳар 3 кунда шу овқатдан 1 соат кейинги қанд 7,0 дан юқори бўлса — 1–2 бирлик қўшинг',m:'туғруққача'};
  if(S('preg_thyroid')&&id==='levothyroxine'){if(c.qolda['Ҳомиладорликдан олдин Эутирокс ичарди'])return {...k,savdo:'Эутирокс',y:'___ мкг (олдинги дозадан 25–30% кўп): 1 таблетка ҳар куни эрталаб оч қоринга, ярим стакан сув билан; нонушта — 40 дақиқадан кейин',m:'туғруққача; туғруқдан кейин олдинги дозага қайтилади',doza:true};
    const d=l.tsh>10?Math.max(75,Math.min(150,Math.round(1.6*w/25)*25)):l.tsh>4?50:25;
    return {...k,savdo:`Эутирокс ${d} мкг`,y:'1 таблетка ҳар куни эрталаб оч қоринга, ярим стакан сув билан; нонушта, чой ва кофе — 40 дақиқадан кейин',m:'туғруққача; ҳар 4 ҳафтада ТТГ'}}
  if((S('preg_thyroid')||c.belgi.homilador)&&id==='potassium_iodide')return {...k,m:'ҳомиладорлик ва эмизиш даврида'};
  if(id==='levothyroxine'&&(c.qolda['Гипотиреоз аввал тасдиқланган, Эутирокс ичяпти']||c.qolda['Тиреоидэктомиядан кейин'])){const dm=String(symText()).match(/(эутирокс|l-?тироксин|л-?тироксин|левотироксин|баготирокс)[^\d\n]{0,20}(\d{2,3}(?:[.,]5)?)\s*(мкг|mcg)?/i);const cur=dm?+dm[2].replace(',','.'):null;
    const old=(c.yosh||0)>=60||c.belgi.yukqtk,hi=old?4:2.5,t=l.tsh;const r5=x=>Math.round(x/12.5)*12.5,f=x=>String(x).replace('.',',');const tail=': ҳар куни эрталаб оч қоринга, ярим стакан сув билан. Нонушта, чой ва кофе — 40 дақиқадан кейин; темир, кальций, омепразол билан 4 соат оралаб';
    if(cur==null)return {...k,savdo:'Эутирокс',y:'___ мкг'+tail,m:'доимий; 6–8 ҳафтада ТТГ',doza:true};
    let nd=cur,why='';if(t==null)why=' (ТТГ йўқ — доза ўзгармайди, 6–8 ҳафтада ТТГ)';else if(t>4){nd=r5(cur+(t>10?25:12.5));why=` (ТТГ ${f(t)} юқори — ${f(cur)} дан оширилди)`}else if(t>hi){why=` (ТТГ ${f(t)} — мақсад 0,5–${f(hi)}: шикоят бўлса +12,5 мкг)`}else if(t<0.1){nd=r5(cur-25);why=` (ТТГ ${f(t)} жуда паст — ${f(cur)} дан камайтирилди, ортиқча доза)`}else if(t<0.4){nd=r5(cur-12.5);why=` (ТТГ ${f(t)} паст — ${f(cur)} дан камайтирилди)`}else why=` (ТТГ ${f(t)} — мақсадда, доза ўзгармайди)`;
    return {...k,savdo:'Эутирокс',y:`${f(nd)} мкг${why}${tail}`,m:nd!==cur?'доимий; 6–8 ҳафтада ТТГ (доза ўзгаргани учун)':'доимий; 6–12 ойда ТТГ'}}
  /* 5.9.2: аввалдан олаётган қанд дорилари — дозаси ва вақти матндан, бошидан титрлаш йўқ */
  {textDrugs();const T=fixT(symText());
   /* 5.40: аввалдан олаётган қисқа инсулин — дозаси сақланади */if(id==='insulin_bolus'){const m=T.match(/(новорапид|хумалог|апидра|аспарт|лизпро|глулизин|актрапид|хумулин р|ринсулин р)[^\d\n]{0,12}(\d{1,2}(?:\s*[-–]\s*\d{1,2})?)\s*(ед|бирлик|бир\b|u\b|ме\b)?/);
      if(m){const br=m[1][0].toUpperCase()+m[1].slice(1),dz=m[2].replace(/\s*[-–]\s*/,'–'),aft=T.slice(m.index,m.index+m[0].length+40),ml=(aft.match(/нонушта|тушлик|кечки/)||[])[0],qa=ml?({'нонушта':'нонуштадан','тушлик':'тушликдан','кечки':'кечки овқатдан'}[ml])+' 10–15 дақиқа олдин':'ҳар асосий овқатдан (нонушта, тушлик, кечки овқат) 10–15 дақиқа олдин';
        return {...k,savdo:/аспарт|лизпро|глулизин/.test(m[1])?k.savdo:br,y:`${dz} бирлик ${qa}, қорин терисига (аввалдан олади). Ҳар 3 кунда овқатдан 2 соат кейинги қанд 10 дан юқори бўлса — шу овқат олдидан 1–2 бирлик қўшинг; 4 дан паст бўлса — 2 бирлик камайтиринг`,hozir:true}}}
   if(id==='insulin_basal'){const m=T.match(/(туджео|лантус|тресиба|базаглар|левемир|гларгин|деглудек)[^\d\n]{0,12}(\d{1,3})\s*(ед|бирлик|бир|u\b|ме\b)?[^\n,;]{0,12}?(эрталаб|кечкурун|кечқурун|кечаси|тушлик)?/);
     if(m){const br=m[1][0].toUpperCase()+m[1].slice(1),tm=(T.slice(m.index,m.index+m[0].length+25).match(/эрталаб|кечкурун|кечқурун|кечаси|тушлик/)||[])[0],vq=tm?({'эрталаб':'эрталаб','кечкурун':'кечқурун','кечқурун':'кечқурун','кечаси':'кечаси 22:00 да','тушлик':'тушликда'}[tm]):'бир вақтда';
       return {...k,savdo:/гларгин|деглудек/.test(m[1])?k.savdo:br,y:`${m[2]} бирлик (аввалдан олади) — ҳар куни ${vq}, қорин терисига. ${(c.lab.hba1c||0)>=10?'Ҳар 3 кунда эрталаб оч қоринга қандга қараб: 10 дан юқори — 4 бирлик қўшинг; 7–10 — 2 бирлик; 5–7 — шу доза; 4 дан паст — 4 бирлик камайтиринг (2 ҳафтада қанд дафтари билан кўрик)':'Ҳар 3 кунда эрталаб оч қоринга қандга қараб: 7 дан юқори — 2 бирлик қўшинг; 5–7 — шу доза; 4 дан паст — 2 бирлик камайтиринг'}`,hozir:true}}}
   if(id==='metformin'&&/галвус\s?мет|янумет|комбоглиз|глюкофаж|сиофор|метформин|синджарди|дапамет/.test(T)){const d=(T.match(/(?:галвус\s?мет|янумет|комбоглиз)\s*\d+\s*\/\s*(\d{3,4})/)||T.match(/(?:глюкофаж|сиофор|метформин)[^\d\n]{0,8}(\d{3,4})/)||[])[1];
     /* 5.19.0: аллақачон 1000 мг × 2 ичаётган бўлса — қайта титрлаш эмас, давом */{const mm=T.match(/(?:глюкофаж|сиофор|метформин)[^\n]{0,30}/);if(d&&+d>=1000&&mm&&/(2|икки)\s*(марта|маҳал|махал|мартадан)|[х×x]\s*2|2\s*[х×x]/.test(mm[0]))return {...k,savdo:`Глюкофаж ${d}`,y:`${d} мг: 1 таблетка эрталаб ва кечқурун, овқат билан — ичаётганини давом эттиради`,hozir:true}}
     return {...k,savdo:'Глюкофаж 1000',y:`1000 мг: 1 таблетка кечки овқат билан; 1 ҳафтадан кейин — кунига 2 марта, нонушта ва кечки овқат билан (аввал метформин${d?' '+d+' мг':''} олган — секин бошлаш шарт эмас)`}}
   if(id==='dpp4'){/* 5.19.0: анамнездаги ситаглиптин (Новусита/Янувия) танилади */const m=T.match(/(новусита|янувия|ситадиаб|ситаглиптин)[^\d\n]{0,6}(25|50|100)?/);if(m){const br=m[1]==='ситаглиптин'?'Новусита':m[1][0].toUpperCase()+m[1].slice(1);const dz=m[2]||'100';return {...k,inn:'Ситаглиптин',savdo:`${br} ${dz} мг`,y:`1 таблетка (${dz} мг) эрталаб — ичаётганини давом эттиради`,hozir:true}}}
  if(id==='empagliflozin'){const m=T.match(/(диампа|джардинс|жарди|эмфлазин|эмпаглифлозин)[^\d\n]{0,6}(10|25)/);if(m){const br=m[1][0].toUpperCase()+m[1].slice(1);/* 5.18.9: «25 мг 1/2 таб» — ярим таблетка */{const hf=T.slice(m.index,m.index+m[0].length+25).match(/(?:мг)?\s*(1\/2|½|ярим)/);if(hf&&m[2]==='25')return {...k,savdo:`${br} 25 мг`,y:'½ таблетка (12,5 мг) эрталаб (аввалдан олади). Кунига 1,5–2 литр сув. Қусиш, ич кетиш ёки операция кунлари — ичманг',hozir:true}}return {...k,savdo:`${br} ${m[2]} мг`,y:`${m[2]} мг: 1 таблетка эрталаб (аввалдан олади). Кунига 1,5–2 литр сув. Қусиш, ич кетиш ёки операция кунлари — ичманг`,hozir:true}}}
   if(id==='sglt2'){const m=T.match(/(форсига|форксига|дапаглифлозин)[^\d\n]{0,6}(5|10)/);if(m)return {...k,y:`${m[2]} мг: 1 таблетка эрталаб (аввалдан олади). Кунига 1,5–2 литр сув. Қусиш, ич кетиш ёки операция кунлари — ичманг`,hozir:true}}}
  /* 5.9.6: вазиятли ЭД — силденафил «ишонч курси» */
  if(id==='tadalafil'&&TZ._edPsy)return {...k,y:'5 мг: 1 таблетка ҳар куни эрталаб, овқатдан қатъи назар — 6 ҳафталик курс, кейин тўхтатилади (қарамлик бермайди). Аввал 2 ҳафта дорисиз машқ ва режим',m:'6 ҳафта, кейин кўрик'};
  if(id==='tadalafil_20'&&(TZ.edo||{}).arzon)return {...k,y:'Ярим таблетка (10 мг) яқинликдан 1–2 соат олдин, овқатдан қатъи назар; таъсири 36 соат. 48 соатда 1 мартадан кўп эмас',m:'3 ой, кейин кўрик'};
  /* 5.9.2: статин интенсивлиги — ҚД + нишон аъзо/≥10 йил/ЛПНП ≥4,9 → 20 мг (осиёликларда розувастатин макс. 20) */
  if(id==='statin'){const L=c.lab,T=NRM(String(symText())).toLowerCase(),dm=TZ.sel.some(x=>/diabetes|dm_/.test(x)),yil=+((T.match(/(\d{1,2})\s*йил\s*(дан)?\s*(бери|буён)/)||[])[1]||0),
     cvd=/инфаркт|инсульт|стент|шунт|каротид[^.;]{0,20}(стеноз|бляшка)/.test(T)||!!(c.belgi&&c.belgi.yukqtk),mv=['dm_neuropathy','dm_nephropathy','dm_retinopathy'].filter(x=>TZ.sel.includes(x)).length,org=(L.egfr!=null&&L.egfr<45)||(L.egfr!=null&&L.egfr<60&&L.acr>=3)||L.acr>30||mv>=3/* 5.19.2: ESC 2023 — оғир нишон аъзо зарарланиши */,vh=cvd||(dm&&(org||yil>=20)),hi=vh||(L.ldl>=4.9)||(dm&&(c.yosh||0)>=40);
     if(hi&&!(L.egfr!=null&&L.egfr<30)){const tg=vh?'1,4':'1,8';return {...k,y:`20 мг: 1 таблетка кечқурун, овқатдан қатъи назар (ЛПНП${L.ldl!=null?' '+String(L.ldl).replace('.',','):''} → мақсад <${tg} ммоль/л; 6–8 ҳафтада ЛПНП, АЛТ)`}}}
  /* 5.8: семаглутид/тирзепатид аввалдан олаётган бўлса — шу дозада давом, титрлаш йўқ */
  if(id==='semaglutide'||id==='tirzepatide'){const re=id==='semaglutide'?/(оземпик|орсема|семаглутид|ozempic|велгия|квинсента|семавик)[^\d\n]{0,25}(0[.,]25|0[.,]50?|1[.,]7|1[.,]0|1|2[.,]4|2)(?![\d.,]*\d)\s*(мг|mg|олади|ҳафтада|хафтада|\b)/i:/(мунджаро|мунжаро|тирзепатид|mounjaro)[^\d\n]{0,25}(2[.,]5|5|7[.,]5|10|12[.,]5|15)(?![\d.,]*\d)\s*(мг|mg|олади|ҳафтада|хафтада|\b)/i;
    textDrugs();const dm=fixT(symText()).match(re);if(dm){const d=dm[2].replace('.',',').replace(/^0,50$/,'0,5').replace(/^1,0$/,'1');return {...k,y:`Тери остига (қорин ёки сон), ҳафтада 1 марта, ҳар доим бир хил кунда, овқатдан қатъи назар. ${d} мг (аввалдан олади — шу дозада давом этади). Кейинги дозани шифокор кўрикда белгилайди`,m:'камида 6 ой',hozir:true}}}
  if(id==='thiamazole'&&c.qolda['Тиреотоксикоз аввал тасдиқланган, Тирозол ичяпти']){const ST=String(symText()),dm=ST.match(/(тирозол|тиамазол|мерказолил)[^\d\n]{0,15}(\d{1,2}(?:[.,]5)?)\s*(мг|mg)([^\n;]{0,25})/i);/* 5.12.2: «5 мг*2 марта» = кунига 10 мг */const mx=dm?(dm[4].match(/^\s*(?:[*×xх]\s*(\d)|[^\d]{0,12}?(\d)\s*(?:марта|маҳал|раз))/i)):null,mul=mx?+(mx[1]||mx[2]):1;const cur=dm?+dm[2].replace(',','.')*(mul>=1&&mul<=3?mul:1):null;
    if(cur==null)return {...k,y:'___ мг эрталаб нонуштадан кейин',m:'4–6 ҳафтада ТТГ ва эркин Т4; жами 12–18 ой',doza:true};
    const ts=l.tsh,f=x=>String(x).replace('.',',');let nd=cur,why='';if(ts==null)why=' (ТТГ йўқ — доза ўзгармайди; ТТГ ва эркин Т4 топширинг)';else if(ts>4){nd=Math.max(2.5,cur-5);why=` (ТТГ ${f(ts)} юқори — медикаментоз гипотиреоз, ${f(cur)} дан камайтирилди)`}else if(ts>=0.4){nd=cur>10?cur-5:cur;why=cur>10?` (эутиреоз — ушлаб турувчи дозага туширилди)`:` (эутиреоз — доза ўзгармайди)`}else{/* 5.12.2: ТТГ паст — эркин Т4 (пмоль/л, юқори чегара 22) ва Т3 га қараб */const r4=l.ft4!=null?l.ft4/NORM('ft4',1):null,r3=l.ft3!=null?l.ft3/NORM('ft3',1):null,r=Math.max(r4||0,r3||0);
      if(r4==null&&r3==null)why=` (ТТГ ${f(ts)} паст, эркин Т4 йўқ — доза ўзгармайди; эркин Т4 топширинг)`;
      else if(r>1){nd=Math.min(30,cur+(r>1.5?10:5));why=` (ТТГ ${f(ts)}, эркин Т4/Т3 юқори — ${f(cur)} мг кунига етмаяпти, оширилди)`}
      else why=` (ТТГ ${f(ts)} паст, эркин Т4 нормада — доза ўзгармайди)`}
    /* 5.14.2: аниқ ичиш схемаси — 20 мг ва ундан кўп иккига бўлинади, таблетка тури номи билан бир хил */
      /* garmonik: эрталаб + кечқурун жами доза ҳар доим nd га тенг; ярим таблетка ва сонлар вергул билан */const tbN=(mg,s)=>{const n=mg/s;return (n===1?'1':f(n))+' таблетка'};
      const sx=nd<=10?{sv:'Тирозол '+(nd===10?'10':'5')+' мг',t:nd===10?'1 таблетка 10 мг эрталаб нонуштадан кейин':`${f(nd/5)} таблетка 5 мг эрталаб нонуштадан кейин`}
        :nd===15?{sv:'Тирозол 5 мг',t:'эрталаб 2 таблетка (10 мг), кечқурун 1 таблетка (5 мг), овқатдан кейин'}
        :nd===30?{sv:'Тирозол 10 мг',t:'1 таблетка кунига 3 марта (эрталаб, тушлик, кечқурун), овқатдан кейин'}
        :nd%20===0?{sv:'Тирозол 10 мг',t:`эрталаб ${nd/20} таблетка (${nd/2} мг), кечқурун ${nd/20} таблетка (${nd/2} мг), овқатдан кейин`}
        :(()=>{const sz=nd%10===0?10:5,st=nd%5===0?sz:2.5,m=Math.ceil(nd/2/st)*st,e=nd-m;return {sv:'Тирозол '+sz+' мг',t:`эрталаб ${tbN(m,sz)} (${f(m)} мг), кечқурун ${tbN(e,sz)} (${f(e)} мг), овқатдан кейин`}})();
      return {...k,savdo:sx.sv,y:`${f(nd)} мг кунига: ${sx.t}${why}`,m:'4–6 ҳафтада ТТГ, эркин Т4, умумий қон таҳлили; жами 12–18 ой'}}
  if(id==='levothyroxine'){const w=l.weight||70,old=(c.yosh||0)>=60||c.belgi.yukqtk;let d;
    if(old)d=25;else if(l.tsh>10||c.qolda['Тиреоидэктомиядан кейин'])d=Math.max(50,Math.min(150,Math.round(1.6*w/25)*25));else d=w>=60?50:25;
    return {...k,savdo:`Эутирокс ${d} мкг`,y:'1 таблетка ҳар куни эрталаб оч қоринга, ярим стакан сув билан. Нонушта, чой ва кофе — 40 дақиқадан кейин',m:'доимий; 6–8 ҳафтада ТТГ га қараб доза тўғриланади'}}
  if(id==='thiamazole'){const r=l.ft4?l.ft4/NORM('ft4',1):null;let y,mg;
    if(r==null||r<=1.5){mg=10;y='1 таблетка эрталаб нонуштадан кейин'}else if(r<=2){mg=15;y='1½ таблетка эрталаб нонуштадан кейин'}
    else if(r<=3){mg=20;y='2 таблетка эрталаб нонуштадан кейин'}else{mg=30;y='2 таблетка эрталаб ва 1 таблетка кечқурун, овқатдан кейин'}
    return {...k,savdo:'Тирозол 10 мг',y:`${y} (${mg} мг кунига)`,m:'4 ҳафтадан кейин таҳлил, доза шифокор томонидан камайтирилади; жами 12–18 ой',noft4:r==null}}
  return k}
function tomchiLines(t){const tark=t.eritma?`${t.eritma} + ${t.preparat}`:t.preparat;const yub=[t.yol,t.tezlik].filter(Boolean).join(', ');
  return {y:[`Таркиби: ${tark}`,yub?`Юбориш: ${yub}`:'',t.vaqt?`Вақти: ${t.vaqt}`:'',t.izoh?'Эслатма: '+t.izoh:''].filter(Boolean).join('\n'),m:t.kurs||''}}

// Шошилинч ҳолатлар (бланка тузилмайди)

/* ===== 4.4: ЧАРЧОҚ — ҚИСҚА САВОЛНОМА (сўзли жавоблар; балл қўйилмайди) ===== */
const FQ=[['ch_6oy','Чарчоқ 6 ойдан кўп давом этяптими ва олдинги ишларини қила олмаяптими?'],['ch_pem','Оддий иш ёки юришдан кейин эртасига ҳам ётиб қоладими?'],
 ['ch_uyqu','Ухлаб турса ҳам ҳордиқ чиқмайдими?'],['ch_kogn','Эсдан чиқариш, фикрни жамлай олмаслик борми?'],['ch_ortost','Тик турганда бош айланади ёки ҳолсизлик кучаядими?']];
const PHQ=[['phq2','Охирги 2 ҳафтада ҳеч нарса қувонтирмаяптими?'],['phq2','Кайфият тушкун, умидсизлик борми?'],['gad2','Асабийлик, хавотир борми?'],['gad2','Хавотирни тўхтата олмаяптими?']];
const PHQW=['Йўқ','Баъзан','Кўпинча','Ҳар куни'];
function fatSync(){const b=TZ.phqA||[];const ph=b[0]!=null&&b[1]!=null?b[0]+b[1]:null,ga=b[2]!=null&&b[3]!=null?b[2]+b[3]:null;
  if(ph!=null)TZ.lab.phq2=ph;else delete TZ.lab.phq2;if(ga!=null)TZ.lab.gad2=ga;else delete TZ.lab.gad2;
  const set=(n,v,u)=>{if(window.LabPanel&&LabPanel.set)LabPanel.set(n,u,v==null?'':String(v))};      // архивга тушсин — кейинги кўрикда солиштирилади
  set('PHQ-2',ph,'балл');set('GAD-2',ga,'балл')}
function fatigueBox(){const b=TZ.phqA||(TZ.phqA=[null,null,null,null]);
  const yb=k=>{const v=BB(k),set=TZ.belgi[k]!==undefined;const st=on=>on?'background:var(--brand);color:#fff;border-color:var(--brand)':'';
    return `<span style="white-space:nowrap"><button type="button" data-tzyb="${k}|1" style="padding:2px 10px;font-size:12px;${st(v)}">Ҳа</button> <button type="button" data-tzyb="${k}|0" style="padding:2px 10px;font-size:12px;${st(set&&!v)}">Йўқ</button></span>`};
  const pw=(i,v)=>`<span style="white-space:nowrap">${PHQW.map((x,k)=>`<button type="button" data-tzphq="${i}|${k}" style="padding:2px 7px;font-size:12px;${k===v?'background:var(--brand);color:#fff;border-color:var(--brand)':''}">${x}</button>`).join(' ')}</span>`;
  const ph=b[0]!=null&&b[1]!=null?b[0]+b[1]:null,ga=b[2]!=null&&b[3]!=null?b[2]+b[3]:null;
  const iom=BB('ch_6oy')&&BB('ch_pem')&&BB('ch_uyqu')&&(BB('ch_kogn')||BB('ch_ortost'));const n=FQ.filter(([k])=>BB(k)).length;
  return `<div class="sec"><h3>Чарчоқ — қисқа сўровнома</h3><div class="hint">Бемордан сўранг ва жавобни босинг. Балл қўйиш шарт эмас.</div>
   <div style="display:grid;grid-template-columns:1fr auto;gap:4px 10px;margin-top:6px;font-size:13px;align-items:center">${FQ.map(([k,q],i)=>`<span>${i+1}. ${esc(q)}${BA(k)}</span>${yb(k)}`).join('')}</div>
   <div style="margin-top:6px;font-size:13px"><b>${iom?'✓ Сурункали чарчоқ синдроми мезонлари бажарилди (таҳлилда бошқа сабаб топилмаса — G93.3)':n?`Мезонлар тўлиқ эмас (${n}/5) — астения (R53.8): сабабини таҳлилларда излаймиз`:'Жавоблар белгиланмаган'}</b></div>
   <div class="hint" style="margin-top:8px">Кайфият ва хавотир (охирги 2 ҳафта):</div>
   <div style="display:grid;grid-template-columns:1fr auto;gap:4px 10px;margin-top:4px;font-size:13px;align-items:center">${PHQ.map(([,q],i)=>`<span>${esc(q)}</span>${pw(i,b[i])}`).join('')}</div>
   <div style="margin-top:4px;font-size:13px"><b>${ph==null?'':ph>=3?'⚠ Депрессия эҳтимоли — чуқурроқ сўраш (PHQ-9) ёки психотерапевт':'Кайфият: депрессия белгиси йўқ'}${ga==null?'':ga>=3?' · ⚠ Хавотир эҳтимоли':' · Хавотир: йўқ'}</b></div></div>`}
/* 5.17.5: Кушинг гумони ва кексаларда саркопения — матн ва таҳлиллардан */
function specFlags(c){const t=(()=>{try{return symText().toLowerCase()}catch(e){return ''}})(),l=c.lab||{};const F=[];
  if(/бинафша|қизил[^.;]{0,12}(стрия|чизиқ)|кенг стрия|стриялар? (қизил|бинафша)/.test(t))F.push('бинафша стриялар');
  if(/юзи? (юмалоқ|ойсимон|қизарган)|ойсимон юз|«ой» юз/.test(t))F.push('ойсимон юз');
  if(/мушак[^.;]{0,15}(заиф|бўшаш|кучсиз)|зинадан чиқиш қийин|ўтирган жойидан туриш қийин/.test(t))F.push('проксимал мушак заифлиги');
  if(/кўкар|осон кўкаради|гематома/.test(t))F.push('осон кўкариш');
  if(l.k!=null&&l.k<3.5)F.push('гипокалиемия');
  let g=null;for(const ln of t.split(/[\n.;]+/)){const m=ln.match(/(\d+[.,]?\d*)\s*йил(?:да)?[^.;]{0,25}?(\d+)\s*кг/);if(m){const y=+m[1].replace(',','.'),k=+m[2];if(y>0&&k/y>(g||0))g=k/y}}
  if(g!=null&&g>=10)F.push('вазн тез ортган');
  const spec=F.filter(x=>/стрия|мушак|кўкариш|гипокалиемия/.test(x)).length;
  const cush=F.length>=3&&spec>=2;
  const sarc=(c.yosh||0)>=65&&/мушак[^.;]{0,15}(заиф|бўшаш|кучсиз|камай)|юриш қийин|йиқил|ўтириб туриш қийин/.test(t)&&!cush;
  return {cush,F,sarc}}
function ozRec(c){const l=c.lab,b=l.bmi||0,S=x=>TZ.sel.includes(x);
  const kasal=S('hypertension')||c.belgi.ag||S('diabetes_t2')||S('insulin_resistance')||S('masld')||S('lipid_liver')||c.belgi.xurrak||(l.homa_ir>2.7)||(l.hba1c>=5.7)||(l.ldl>=3.4)||(l.tg>=1.7)||(l.sbp>=130);
  let id,t;
  if(b<27){id='turmush';t='ТМИ <27 — дори кўрсатмаси йўқ: овқатланиш, ҳаракат, уйқу. 3 ойда −5%'}
  else if(b<30&&!kasal){id='turmush';t='ТМИ 27–29,9, ёндош касаллик йўқ — аввал 3 ой турмуш тарзи; натижа бўлмаса дори'}
  else if(b>=35){id='tirz';t='ТМИ ≥35 — энг кучли самара: тирзепатид (ўртача −15–20%); семаглутид ҳам мумкин'}
  else{id='sema';t=b<30?'ТМИ 27–29,9 + ёндош касаллик — семаглутид (ўртача −10–15%); укол хоҳламаса — уколсиз йўл':'ТМИ 30–34,9 — семаглутид (ўртача −10–15%); укол хоҳламаса — уколсиз йўл'}
  {const SF=specFlags(c);if(/^(sema|tirz)$/.test(id)&&SF.cush){id='turmush';t='Кушинг синдроми гумони ('+SF.F.join(', ')+') — аввал гиперкортицизм истисно қилинади; вазн дориси кейин'}
   else if(/^(sema|tirz)$/.test(id)&&SF.sarc){id='turmush';t='65+ ёш ва мушак заифлиги — саркопеник семизлик эҳтимоли: аввал оқсил 1,0–1,2 г/кг ва куч машқлари, вазн ҳафтада ≤0,5 кг; ГПП-1 керак бўлса — фақат куч машқлари билан ва мушак кузатуви остида (ўзингиз танланг)'}}
  /* 5.17.4: қалқонсимон без компенсацияланмаган (ТТГ >10 ёки манифест тиреотоксикоз) — аввал эутиреоз; вазн қисман ўзгаради */
  if(/^(sema|tirz)$/.test(id)&&((c.lab.tsh>10)||(c.lab.tsh<0.1&&(c.lab.ft4>22||c.lab.ft3>6.8)))){id='turmush';t=(c.lab.tsh>10?'Гипотиреоз компенсацияланмаган (ТТГ >10) — вазннинг бир қисми гормон етишмовчилигидан; ':'Тиреотоксикоз компенсацияланмаган — ')+'аввал 2–3 ойда эутиреоз, кейин вазн қайта баҳоланади; ГПП-1 ни ҳозир бошламанг (хоҳласангиз ўзингиз танланг)'}
  /* 5.17.0: бепуштлик (аёл, ҳозир ҳомиладор бўлишга ҳаракат) — ГПП-1 контрацепция талаб қилади: одатий йўл уколсиз; шифокор хоҳласа семаглутидни ўзи танлайди */
  if(S('infertility')&&c.jins==='ayol'&&/^(sema|tirz)$/.test(id)){id=b>=27?'tabletka':'turmush';t='Бепуштлик: ҳомиладорликка ҳаракат даврида ГПП-1 мумкин эмас (контрацепция шарт, 2 ой олдин тўхтатилади) — уколсиз йўл (метформин) + турмуш тарзи, 5–10% вазн камайиши овуляцияни тиклайди. Аввал 3–6 ой вазн ташлаб, кейин ҳомиладорликни режалаштириш — «💉 Семаглутид» ни ўзингиз танланг'}
  if(c.belgi.glp1_mumkin_emas&&/^(sema|tirz)$/.test(id)){id=b>=27?'tabletka':'turmush';t='ГПП-1/тирзепатид мумкин эмас (MEN2/МТК, панкреатит, ҳомиладорлик/эмизиш) — уколсиз йўл'}
  return {id,t,kasal}}
function respBox(p){const glp=p.rows.some(r=>r.glp||(/^(semaglutide|tirzepatide)$/.test(r.dori)&&r.davom));if(!(p.resp&&p.resp.length)&&!glp)return '';
  const ch=(v,t)=>`<button type="button" data-tzglp="${v}" style="padding:2px 8px;font-size:12px;${(TZ.glpYomon||0)===v?'background:var(--brand);color:#fff;border-color:var(--brand)':''}">${t}</button>`;
  return `<div style="margin:6px 0 4px;padding:8px 10px;border:1.5px solid var(--brand);border-radius:8px;background:#F3FAF6"><b>Даво самараси (олдинги кўрикка нисбатан)</b>${(p.resp||[]).map(x=>`<div style="font-size:13px">• ${esc(x)}</div>`).join('')}
   ${glp?`<div style="margin-top:4px;font-size:13px">Уколга чидамлилик: ${ch(0,'яхши')} ${ch(1,'ноқулайлик бор')} ${ch(2,'кўнгил айниш/қусиш кучли')}</div>`:''}</div>`}
function ozPanel(o){return `<div style="margin-top:10px;padding:8px 10px;border:1px solid var(--line);border-radius:8px"><b>Вазн камайтириш йўли</b> <span class="hint">${o.prev?'Давом':'Тавсия'}: ${esc(OZ[o.prev||o.id].t)} — ${esc(o.t)}</span>${TZ.oz?' <button type="button" data-tzozreset style="padding:0 8px">Тавсияга қайтариш</button>':''}
   <div style="display:flex;flex-wrap:wrap;gap:5px;margin-top:6px">${Object.entries(OZ).map(([k,v])=>{const on=o.ch===k;return `<button type="button" data-tzoz="${k}" style="padding:3px 9px;${on?'background:var(--brand);color:#fff;border-color:var(--brand)':''}">${on?'✓ ':''}${esc(v.t)}${k===(o.prev||o.id)?' ⭐':''}</button>`}).join('')}</div>
   <div class="hint" style="margin-top:4px">Бемор укол хоҳламаса — «Уколсиз» (метформин, псиллиум, берберин — ўртача −3–5%); кам вазн ортиқча бўлса — «Фақат турмуш тарзи». Ҳар бир йўл бўйича эслатма ўзи ўзгаради.</div></div>`}
/* ===== 4.4: ДАВО ЙЎЛЛАРИ — ҚД2 зинапояси, эректил дисфункция, тугун, 1-тур шикоятлари ===== */
const F1x=x=>String(Math.round(x*10)/10).replace('.',',');
// бемор ҳозир ичаётган дорилар: олдинги кўрик + шикоят/анамнез матни («ичмайди», «тўхтатган» қаторлари ҳисобланмайди)
const DMRE=[['met_dapa',/дапамет|ксигдуо/],['met_empa',/синджарди|жардимет|джардинс\s*дуо/],['met_sita',/янумет|ситамет/],['met_vilda',/галвус\s*мет/],
 ['metformin',/метформин|глюкофаж|глюкафаж|сиофор|багомет|формметин|глиформин/],['sglt2',/дапаглифлоз|форсига|дапига/],['empagliflozin',/эмпаглифлоз|джардинс(?!\s*дуо)|жарди\b|диампа|эмфлазин/],
 ['dpp4',/вилдаглипт|галвус(?!\s*мет)|ситаглипт|янувия|новусита|ситадиаб|линаглипт|тражента/],['semaglutide',/семаглут|оземпик|орсема|семавик|велгия|квинсента|ребелсас/],['tirzepatide',/тирзепат|седжаро|тирзетта|мунджаро/],
 ['gliclazide',/гликлазид|диабетон|гликламин/],['glimepiride',/глимепирид|амарил|диамерид/],['pioglitazone',/пиоглит|пиоглар|актос|амальвия/],
 ['insulin_glp1',/соликва/],['insulin_premix',/новомикс|хумалог\s*микс|хумулин\s*м3|микстард/],['insulin_nph',/протафан|инсулатард|хумулин\s*(нпх|н\b)|биосулин\s*н\b|изофан|(?<![А-Яа-яЁё])нпх/],
 ['insulin_basal',/гларгин|лантус|туджео|тужео|туджео|тужеo|тресиба|деглудек|левемир|детемир|базаглар/],['insulin_regular',/актрапид|хумулин\s*(р\b|регуляр)|биосулин\s*р\b|эрувчан инсулин/],['insulin_bolus',/новорапид|хумалог(?!\s*микс)|апидра|аспарт|лизпро|глулизин|фиасп/]];
const EDRE=[['tadalafil_20',/(тадалафил|сиалис)\s*20/],['tadalafil',/тадалафил|сиалис/],['sildenafil',/силденафил|виагра|динамико/],['nebido',/небидо/],['testosterone',/омнадрен|сустанон|тестостерон\s*(энантат|пропионат)/],
 ['clomiphene',/кломифен|клостилбегит/],['hcg',/(?<![А-Яа-яЁё])хгч(?![А-Яа-яЁё])|прегнил|хорагон|гонадотропин/],['dapoxetine',/дапоксетин|прилиджи/]];
const NEGL=/(аллерг|ичмай|ичмаган|тўхтат|тухтат|ташла|ёқмади|ёкмади|бекор|олмаяпти|олмайди|ишлатмай)/i;
function curFrom(RE){const ids=new Set();let src=prevDrugs().map(d=>(d.inn+' '+(d.savdo||'')).toLowerCase());
  try{src=src.concat(symText().split(/\n/).filter(x=>!LABLINE.test(x)).join('\n').toLowerCase().split(/[\n.;]+/).filter(s=>!NEGL.test(s)))}catch(e){}
  for(const s of src)for(const [id,re] of RE)if(re.test(s))ids.add(id);
  if(['met_dapa','met_empa','met_sita','met_vilda'].some(x=>ids.has(x)))ids.delete('metformin');
  if(ids.has('met_sita')||ids.has('met_vilda'))ids.delete('dpp4');if(ids.has('met_dapa'))ids.delete('sglt2');if(ids.has('met_empa'))ids.delete('empagliflozin');
  if(ids.has('tadalafil_20'))ids.delete('tadalafil');
  return [...ids]}
const DMC={MET:['metformin','met_dapa','met_empa','met_sita','met_vilda'],SGLT:['sglt2','empagliflozin','met_dapa','met_empa'],DPP:['dpp4','met_sita','met_vilda'],
  GLP:['semaglutide','tirzepatide','insulin_glp1'],SU:['gliclazide','glimepiride'],TZD:['pioglitazone'],BAS:['insulin_basal','insulin_nph','insulin_glp1','insulin_premix'],BOL:['insulin_bolus','insulin_regular','insulin_premix']};
const DMSET=new Set(Object.values(DMC).flat());
const DMG=[['Метформин ва комбинациялари (битта таблеткада)',DMC.MET],['иНГЛТ2',['sglt2','empagliflozin']],['ГПП-1 (ҳафтада 1 укол)',['semaglutide','tirzepatide']],['иДПП-4',['dpp4']],
  ['Сульфонилмочевина (арзон, гипо хавфи бор)',DMC.SU],['Пиоглитазон (жигар ёғланиши, инсулинорезистентлик)',DMC.TZD],['Инсулин',['insulin_basal','insulin_nph','insulin_bolus','insulin_regular','insulin_premix','insulin_glp1']]];
const dmHas=(ids,k)=>ids.some(x=>DMC[k].includes(x));
function dmTarget(c){if(c.belgi.gipo_xavf)return 8;if((c.yosh||0)>=70)return 7.5;if(c.yosh&&c.yosh<40&&!c.belgi.yukqtk)return 6.5;return 7}
function dmRec(c,dxt){const l=c.lab,b=c.belgi,o=TZ.dmo||{},tg=dmTarget(c),cur=curFrom(DMRE);/* 5.31: темир танқислиги анемиясида HbA1c сохта юқори — қанд маълум бўлса интенсификация қанд бўйича */const a0=l.hba1c,ida=a0!=null&&((l.ferritin!=null&&l.ferritin<15)||(l.hb!=null&&l.hb<120&&l.mcv!=null&&l.mcv<80)),a=(ida&&l.glucose!=null)?null:a0;
  const bmi=l.bmi||(l.weight&&l.height?l.weight/Math.pow(l.height/100,2):0),egfr=l.egfr;
  const gap=a!=null?a-tg:l.glucose!=null?(l.glucose>=13?3:l.glucose>=10?1.6:l.glucose>=7.5?0.6:0):null;
  const ckd=b.xbk||b.nefropatiya||l.acr>3||(egfr!=null&&egfr<60),hf=b.yurak_yet,cvd=b.yukqtk;
  const masld=/K7[06]|MASLD|жигар ёғ/i.test(dxt)||TZ.sel.includes('masld')||(TZ.sel.includes('lipid_liver')&&(l.alt>40||c.qolda['УЗИда жигар ёғланиши']===true))/* 5.17.6: фақат дислипидемия — жигар ёғланиши эмас */;
  const kat=!!c.qolda['Сабабсиз озиш, кучли чанқаш ва кўп сийиш (катаболизм)']||a>10||l.glucose>=16.7;
  const noInj=!!o.ukol,cheap=!!o.arzon,old=(c.yosh||0)>=75||b.gipo_xavf;
  const canMet=!(egfr<30),canSG=!(egfr<20),canPio=!hf&&!b.sinish&&!b.homilador;
  const why=[];let ids=[...cur];const add=(id,w)=>{if(!ids.includes(id)){ids.push(id);if(w)why.push(w)}return true};
  const dropDPP=()=>{ids=ids.flatMap(x=>x==='met_sita'||x==='met_vilda'?['metformin']:x==='dpp4'?[]:[x])};
  if(dmHas(ids,'DPP')&&dmHas(ids,'GLP')){dropDPP();why.push('иДПП-4 ва ГПП-1 бирга ичилган — қўшимча фойдаси йўқ: иДПП-4 олиб ташланди (комбинация ўрнига Глюкофаж)')}
  let st;
  if(kat){st='Инсулин';
    if(!dmHas(ids,'BAS'))add(cheap?'insulin_nph':'insulin_basal',a>10?`HbA1c ${F1x(a)}% (>10) — базал инсулин дарҳол; қанд тушгач (3 ойда) инсулинни камайтириб ГПП-1/таблеткага ўтиш мумкин`:'Юқори қанд ва озиш (катаболизм) — базал инсулин дарҳол');
    else if(gap>0&&!dmHas(ids,'GLP')&&bmi>=27&&!noInj){dropDPP();add('semaglutide','Базал инсулин бор, мақсадга етмаган, ТМИ ≥27 — ГПП-1 қўшилади (вазн ва гипо камаяди)')}
    else if(gap>0&&!dmHas(ids,'BOL')&&cheap){ids=ids.filter(x=>!['insulin_basal','insulin_nph'].includes(x));add('insulin_premix','Базал инсулин етарли эмас — кунига 2 марта аралаш инсулин (арзон); ҳозирги базал доза иккига бўлинади')}
    else if(gap>0&&!dmHas(ids,'BOL'))add('insulin_bolus',cheap?'Базал инсулин етарли эмас — кунига 2 марта аралаш инсулин (арзон, 2 та укол)':'Базал инсулин етарли эмас — энг катта овқатга қисқа инсулин');
    if(canMet&&!dmHas(ids,'MET'))add('metformin');
  }else if(!cur.length){
    if(canMet)add('metformin','Биринчи дори — метформин (ХР, ошқозонга енгил)');
    st=gap!=null&&gap>1.5?'2 та дори (бошидан)':'1 та дори';
    if(gap!=null&&gap>1.5)why.push(`HbA1c мақсаддан ${F1x(gap)}% юқори — бошидан иккита дори (ADA 2025)`);
  }else st=gap==null?'HbA1c керак':gap<=0?'Давом':'Кучайтириш';
  // аъзо ҳимояси — HbA1c дан қатъи назар
  if((ckd||hf)&&canSG&&!dmHas(ids,'SGLT'))add('sglt2',ckd?'Буйрак ҳимояси (eGFR <60 ёки альбуминурия) — иНГЛТ2 HbA1c дан қатъи назар':'Юрак етишмовчилиги — иНГЛТ2 HbA1c дан қатъи назар');
  if(cvd&&!dmHas(ids,'GLP')&&!dmHas(ids,'SGLT')){if(!noInj&&bmi>=25){dropDPP();add('semaglutide','Юрак-қон томир касаллиги — ГПП-1 (инфаркт/инсульт хавфини камайтиради)')}else if(canSG)add('sglt2','Юрак-қон томир касаллиги — иНГЛТ2')}
  /* 5.19.2: МАСЛД фиброз F≥2 — ГПП-1 (жигар ҳимояси); катаболизмда ТМИ ≥30 ва инсулин танқислиги йўқ — базал инсулин билан бирга ГПП-1 */
  if(l.fib_f>=2&&!dmHas(ids,'GLP')&&!noInj&&bmi>=25&&!b.glp1_mumkin_emas){dropDPP();add('semaglutide','Жигар фибрози F≥2 (МАСЛД) — семаглутид: жигар ёғи ва фиброзни камайтиради, вазн ва қанд ҳам')}
  if(kat&&bmi>=30&&!dmHas(ids,'GLP')&&!noInj&&!b.glp1_mumkin_emas&&!(l.ket>=1)&&!(l.cpeptid!=null&&l.cpeptid<1.1)){dropDPP();add('semaglutide','ТМИ ≥30 — базал инсулин билан бирга ГПП-1: инсулин дозаси ва вазн камаяди, юрак ҳимояси')}
  // қанд мақсадга етмаса — кейинги поғона
  const need=kat||gap==null||gap<=0?0:!cur.length?(gap>1.5?1:0):(gap>1.5?2:1);
  const S={
    glp:()=>!dmHas(ids,'GLP')&&!noInj&&(bmi>=27||cvd||(bmi>=23&&gap>1.5))/* 5.17.6: ADA — юқори гликемик самара керак бўлса ТМИ дан қатъи назар */&&(dropDPP(),add(bmi>=35&&!cheap?'tirzepatide':'semaglutide',`ТМИ ${F1x(bmi)} — ${bmi>=35&&!cheap?'тирзепатид':'семаглутид'}: қанд ва вазн бирга тушади`)),
    sglt:()=>!dmHas(ids,'SGLT')&&canSG&&!(egfr<25)&&add('sglt2','иНГЛТ2: қанд, юрак ва буйрак ҳимояси, гипо бермайди'),
    pio:()=>!dmHas(ids,'TZD')&&canPio&&(masld||(l.homa_ir>2.7&&!(l.glucose>=7)))&&add('pioglitazone',masld?'Жигар ёғланиши — пиоглитазон (жигарга ҳам фойда)':'Инсулинга сезувчанлик паст — пиоглитазон'),
    dpp:()=>!dmHas(ids,'DPP')&&!dmHas(ids,'GLP')&&add('dpp4',old?'Кекса/гипо хавфи — иДПП-4 (гипо бермайди)':'иДПП-4 — юмшоқ, гипо бермайди'),
    su:()=>!dmHas(ids,'SU')&&!(dmHas(ids,'GLP')&&!dmHas(cur,'GLP'))/* 5.17.6: ГПП-1 энди бошланса — СМ бир вақтда қўшилмайди */&&!old&&!dmHas(ids,'BOL')&&!dmHas(ids,'BAS')/* 5.17.6: базал инсулинга СМ қўшилмайди (ADA) */&&add('gliclazide','Арзон йўл — гликлазид MR (глимепиридга нисбатан гипо кам)'),
    ins:()=>!dmHas(ids,'BAS')&&add(cheap?'insulin_nph':'insulin_basal','Таблеткалар етарли эмас — базал инсулин')};
  const order=cheap?['su','pio','sglt','dpp','ins']:['glp','sglt','pio','dpp','su','ins'];
  /* 5.18.3: органни ҳимоя учун аввал қўшилган иНГЛТ2/ГПП-1 ҳам поғона ҳисобланади; HbA1c <10 да инсулин ўзи қўшилмайди — кейинги босқич сифатида ёзилади */
  {const pre=ids.filter(x=>!cur.includes(x)&&(dmHas([x],'SGLT')||dmHas([x],'GLP'))).length;let nd=Math.max(0,need-pre);const ins0=S.ins;S.ins=()=>{if(a!=null&&a<10&&!kat){why.push('3 ойда HbA1c мақсадга етмаса — кейинги босқич: базал инсулин');return true}return ins0()};
   for(let i=0;i<nd;i++)for(const k of order)if(S[k]())break}
  if(!canMet){ids=ids.flatMap(x=>x==='metformin'?[]:x==='met_dapa'?['sglt2']:x==='met_empa'?['empagliflozin']:x==='met_sita'||x==='met_vilda'?['dpp4']:[x]);why.push('eGFR <30 — метформин тўхтатилади')}
  else if(egfr<45)ids=ids.flatMap(x=>x==='met_dapa'?['metformin','sglt2']:x==='met_empa'?['metformin','empagliflozin']:x==='met_sita'?['metformin','dpp4']:x==='met_vilda'?['metformin','dpp4']:[x]);
  else{const sw=(p,q,to)=>{if(ids.includes(p)&&ids.includes(q)&&!(cur.includes(p)&&cur.includes(q))){ids=ids.filter(x=>x!==p&&x!==q);ids.push(to);why.push(`${(DR[to].bemor||{}).savdo||DR[to].nomi} — иккита дори битта таблеткада`)}};
    sw('metformin','sglt2','met_dapa');sw('metformin','empagliflozin','met_empa');sw('metformin','dpp4','met_sita')}
  if(dmHas(ids,'BAS')&&ids.includes('pioglitazone')&&!cur.includes('pioglitazone')){ids=ids.filter(x=>x!=='pioglitazone');why.push('Базал инсулин бошланди — пиоглитазон қўшилмайди (шиш ва юрак етишмовчилиги хавфи)')}
  if(dmHas(ids,'BOL')&&dmHas(ids,'SU')){ids=ids.filter(x=>!DMC.SU.includes(x));why.push('Овқат инсулини бошланди — сульфонилмочевина тўхтатилади')}
  /* 5.19.2: сийдикда кетон ёки (катаболизм + С-пептид паст) — иНГЛТ2 берилмайди (эугликемик кетоацидоз); инсулин танқислигида СМ тўхтатилади */TZ._sgltKet=null;TZ._dmDrop=[];{const ket=l.ket!=null&&l.ket>=1,cpl=l.cpeptid!=null&&l.cpeptid<1.1&&((l.glucose||0)>=10||(a||0)>=9);
   if(ket||(kat&&cpl)){const sg=ids.filter(x=>dmHas([x],'SGLT'));if(sg.length){const was=sg.some(x=>cur.includes(x));sg.forEach(x=>TZ._dmDrop.push({id:x,w:'сийдикда кетон — эугликемик кетоацидоз хавфи'}));ids=ids.flatMap(x=>x==='met_dapa'||x==='met_empa'?['metformin']:dmHas([x],'SGLT')?[]:[x]);TZ._sgltKet=ket?'Сийдикда кетон '+F1x(l.ket):'С-пептид паст + юқори қанд';why.push(`${TZ._sgltKet} — иНГЛТ2 ${was?'тўхтатилади':'берилмайди'} (эугликемик кетоацидоз хавфи); кетон йўқолиб, қанд барқарорлашгач қайта кўриб чиқилади`)}}
   if(kat&&cpl&&dmHas(ids,'BAS')&&dmHas(ids,'SU')){ids.filter(x=>DMC.SU.includes(x)).forEach(x=>TZ._dmDrop.push({id:x,w:'инсулин танқислиги (С-пептид паст), базал инсулин бошланди'}));ids=ids.filter(x=>!DMC.SU.includes(x));why.push('Инсулин танқислиги (С-пептид паст) — базал инсулин бошланди, сульфонилмочевина тўхтатилади')}}
  const t=`${st}: мақсад HbA1c <${F1x(tg)}%${a!=null?`, ҳозир ${F1x(a)}%`:l.glucose!=null?`, HbA1c йўқ (қанд ${F1x(l.glucose)})`:', HbA1c киритилмаган'}`;
  if(st==='Давом'&&!(ida&&a==null))why.unshift('HbA1c мақсадда — ҳозирги даво ўзгармайди');
  if(ida){why.unshift(`HbA1c ${F1x(a0)}% ишончсиз — темир танқислиги анемияси (${l.ferritin!=null&&l.ferritin<15?'ферритин '+F1x(l.ferritin):''}${l.hb!=null&&l.hb<120?(l.ferritin!=null&&l.ferritin<15?', ':'')+'Hb '+Math.round(l.hb):''}) HbA1c ни сохта оширади. ${a==null?'Даво оч қоринга қанд ('+F1x(l.glucose)+') бўйича танланди; ':''}гликемик профиль (оч қоринга + овқатдан 2 соат кейин, 3 кун) ёки фруктозамин; овқат инсулини фақат профилда овқатдан кейин мунтазам >10 бўлса. HbA1c — темир тўлдирилгач 3 ойда`)}
  return {ids,t:ida&&a==null?`${st}: мақсад HbA1c <${F1x(tg)}%, ҳозир ${F1x(a0)}% (ишончсиз — темир танқислиги; оч қоринга қанд ${F1x(l.glucose)})`:t,why,cur}}


/* ===== 5.9.7: «Жинсий заифлик» мавзу модули формасини ўқиш (сервер формаси, ёрлиқ матни бўйича; эски ва янги жайдари шакл) ===== */
function formQA(){const out=[];try{const R=document.getElementById('f')?'#f ':'';const lab=e=>{const l=e.closest('label');let x=l?l.textContent:'';if(!x&&e.id){const q=document.querySelector(`label[for="${e.id}"]`);x=q?q.textContent:''}if(!x){let p=e.previousElementSibling;while(p&&!p.textContent.trim())p=p.previousElementSibling;x=p?p.textContent:(e.parentElement&&e.parentElement.previousElementSibling?e.parentElement.previousElementSibling.textContent:'')}return x.replace(/\s+/g,' ').trim()};
  document.querySelectorAll('select').forEach(e=>{if(e.closest('#out,[id^="tz"]')||e.selectedIndex<1)return;const v=(e.options[e.selectedIndex]||{}).text||'';if(/^\s*[—–-]?\s*$/.test(v))return;out.push([lab(e).replace(v,'').trim(),v.trim()])});
  document.querySelectorAll('input[type=checkbox]').forEach(e=>{if(e.closest('#out,[id^="tz"]')||!e.checked)return;out.push([lab(e),'ҳа'])});
  document.querySelectorAll('input[type=text],input[type=number],input:not([type])').forEach(e=>{if(e.closest('#out,[id^="tz"]')||!e.value.trim())return;const L=lab(e);if(/IIEF|EHS|қаттиқлик|ПСА|ГСПГ|SHBG|ЛГ,|А\/К 2|кўз туби|Сон айланаси|Кунлик қадам|Энг кам вазн|Олдинги уриниш|Агар бор/i.test(L))out.push([L,e.value.trim()])})}catch(e){}return out}

/* ===== 5.9.8: «Диабет асоратлари» ва «Семизлик» мавзу модулларини ўқиш ===== */
const _N=x=>String(x||'').toLowerCase().replace(/[ўЎ]/g,'у').replace(/[қҚ]/g,'к').replace(/[ғҒ]/g,'г').replace(/[ҳҲ]/g,'х');
const _YES=v=>/^(ха|бор|да|yes|1\b|мусбат|бор,)/.test(_N(v))&&!/йук|нет/.test(_N(v)),_NO=v=>/^(йук|нет|no|манфий)/.test(_N(v));
const _BAD=v=>/(пасай|сезма|сусай|бузил|аномал|паст|йук$|йук\b|йуколган|сезилмайди|ха\b|бор\b)/.test(_N(v))&&!/норма|сезади|сакланган|яхши/.test(_N(v));
function dmForm(QA){const r={b:{},lab:{},w:[],tx:[],qolda:{}},g=re=>QA.find(([l])=>re.test(_N(l))),has=re=>QA.some(([l,v])=>re.test(_N(l))&&(v==='ҳа'||_YES(v)));
  const mono=g(/монофиламент/),vib=g(/вибрация/),pul=g(/оёк пульси/),def=g(/оёк деформацияси/),old=g(/олдин яра|ампутация/),now=g(/хозир яра/),inf=g(/ярада инфекция/),eye=g(/куз туби натижаси/),eyeD=g(/охирги куз туби/);
  if(mono&&_BAD(mono[1]))r.b.neyropatiya=true;if(vib&&_BAD(vib[1]))r.b.neyropatiya=true;
  if(pul&&_BAD(pul[1])){r.b.tovon=true;r.w.push('Оёқ пульси сусайган — периферик артерия касаллиги: ТБИ (тўпиқ-елка индекси), оёқ артериялари допплери')}
  const xavf=(r.b.neyropatiya?1:0)+(pul&&_BAD(pul[1])?1:0)+(def&&_YES(def[1])?1:0)+(old&&_YES(old[1])?2:0);
  if(old&&_YES(old[1]))r.b.tovon=true;
  if(now&&_YES(now[1])){r.b.tovon=true;r.w.push((inf&&_YES(inf[1]))?'🔴 Оёқда яра + инфекция белгилари — шошилинч: «Диабетик товон» маркази/жарроҳ бугун; рентген (остеомиелит), экма, антибиотик':'Оёқда яра бор — «Диабетик товон» кабинети, юкни олиш (махсус пойабзал), яра парвариши ҳар 1–2 ҳафтада')}
  if(xavf>0)r.w.push(`Оёқ хавфи (IWGDF): ${xavf>=3||(old&&_YES(old[1]))?'юқори — ҳар 1–3 ойда подиатр кўриги':xavf>=2?'ўрта — ҳар 3–6 ойда':'паст-ўрта — ҳар 6–12 ойда'}; махсус пойабзал, ҳар куни оёқни кўздан кечириш`);
  if(eye){const v=_N(eye[1]);if(/пролифератив|ппдр|лазер|макулопат|макуляр шиш/.test(v)){r.b.retinopatiya=true;r.b.proliferativ=/пролифератив|ппдр/.test(v)}else if(/ретинопатия|нпдр|препролиф/.test(v)&&!/йук/.test(v)){r.b.retinopatiya=true;r.qolda['Окулист: нопролифератив ретинопатия']=true}}
  /* 5.13.2: кўз туби — фақат диабет бўлса (модул ёки матн); олдин қалқонсимон без УЗИси тўлдирилганда ҳам чиқарди */
  const dmCtx=QA.some(([l])=>/монофиламент|куз туби|ретинопат|диабет|инсулин|кандли/.test(_N(l)))||/диабет|қандли|кандли/i.test(String(symText()));
  if(dmCtx&&(has(/куз туби хеч качон/)||(!eye&&!eyeD)))r.tx.push('кўз туби (окулист, кенгайтирилган қорачиқ билан)');
  if(has(/^инфаркт$|^инсульт$|периферик артерия/))r.b.yukqtk=true;if(has(/юрак етишмовчилиги/))r.b.yurak_yet=true;
  const dn4=['куйиш','совук огрик','электр токи','чумоли юриши','санчиш','увишиш','кичишиш','тегишга сезувчанлик','игна санчишга сезувчанлик','тегиш огрикни'].filter(k=>QA.some(([l,v])=>_N(l).startsWith(k)&&v==='ҳа')).length;
  if(dn4){r.lab.dn4=dn4;if(dn4>=4){r.b.ogriqli_neyropatiya=true;r.b.neyropatiya=true}}
  {const a2=g(/^а\/к 2/);if(a2){const v=+String(a2[1]).replace(',','.');if(isFinite(v))r.lab.acr2=v}}
  if(has(/кфт <60 камида 3 ой/))r.b.xbk=true;
  return r}
function obForm(QA){const r={b:{},lab:{},w:[],tx:[],sel:[],qolda:{}},g=re=>QA.find(([l])=>re.test(_N(l))),ck=re=>QA.some(([l,v])=>re.test(_N(l))&&(v==='ҳа'||_YES(v)));
  {const h=g(/^сон айланаси/);if(h){const v=+String(h[1]).replace(',','.');if(isFinite(v)&&v>40)r.lab.hip=v}}
  {const q=g(/кунлик кадам/);if(q){const v=+String(q[1]).replace(/\s/g,'').replace(',','.');if(isFinite(v))r.lab.qadam=v}}
  const eat=[['тунги еб куйиш','тунги еб қўйиш'],['хуруж','хуруж (binge)'],['эмоционал','эмоционал овқатланиш'],['кечки куп овкат','кечки кўп овқат'],['ширинлик куп','ширинлик кўп']].filter(([k])=>QA.some(([l,v])=>_N(l).startsWith(k)&&v==='ҳа')).map(x=>x[1]);
  if(eat.length)r.w.push('Овқатланиш: '+eat.join(', ')+(eat.some(x=>/хуруж|эмоционал/.test(x))?' — хуруж/эмоционал овқатланишда психолог (КПТ); ГПП-1 иштаҳа хуружини ҳам камайтиради':''));
  const sb=['хуррак','кундузи уйкучанлик','нафас тухташи','буйин >40'].filter(k=>QA.some(([l,v])=>_N(l).startsWith(k)&&v==='ҳа')).length;if(sb){r.lab.stopbang_q=sb;if(ck(/^хуррак|нафас тухташи/))r.b.xurrak=true}
  const Y=[[/^2-тур диабет$/,'diabetes_t2'],[/^ag$|^аг$/,'hypertension'],[/^дислипидемия$/,'lipid_liver'],[/^жигар ёгланиши$/,'masld'],[/^пкос$/,'pcos'],[/^бепуштлик$/,'infertility']];
  Y.forEach(([re,id])=>{if(QA.some(([l,v])=>re.test(_N(l))&&v==='ҳа'))r.sel.push(id)});if(ck(/^юрак касаллиги$/))r.b.yukqtk=true;if(ck(/^уйку апноэ$/))r.b.xurrak=true;if(ck(/^ag$|^аг$/))r.b.ag=true;
  if(ck(/^бугим касаллиги$/))r.w.push('Бўғим касаллиги + семизлик — 10% озиш тизза оғриғини камайтиради; семаглутид тизза артрозида оғриқни ҳам камайтиради (STEP 9)');
  const dr=['инсулин','сульфонилмочевина','глюкокортикоид','антидепрессант','нейролептик'].filter(k=>QA.some(([l,v])=>_N(l)===k&&v==='ҳа'));if(dr.length)r.w.push('Вазн оширувчи дорилар: '+dr.join(', ')+' — иложи бўлса вазнга нейтрал дорига алмаштириш (масалан, СМ → иНГЛТ2/ГПП-1)');
  {const c=g(/кушинг белгилари/);if(c&&_YES(c[1])){r.w.push('Кушинг белгилари — 1 мг дексаметазон синамаси (ёки кечки сўлак кортизоли) даводан олдин');r.tx.push('1 мг дексаметазон синамаси')}}
  {const m=g(/мтк|men2|панкреатит/);if(m&&_YES(m[1])){const q=_N((g(/агар бор/)||[0,''])[1]);r.b.glp1_mumkin_emas=true;if(/хомилад|режа/.test(q))r.b.homilador_reja=true;if(/эмиз/.test(q))r.b.emizish=true;
     r.w.push('⛔ '+(q?'Формада: '+(g(/агар бор/)||[0,''])[1]:'MEN2/МТК, панкреатит ёки ҳомиладорлик/эмизиш')+' — ГПП-1 ва тирзепатид ЁЗИЛМАЙДИ'+(q?'':' (қайсиси эканини «Агар бор — қайси» га ёзинг)'))}}
  {const d=g(/депрессия|овкатланиш бузилиши анамнези/);if(d&&_YES(d[1]))r.w.push('Депрессия/овқатланиш бузилиши анамнези — қаттиқ парҳез тавсия этилмайди; психиатр/психолог билан; бупропион ва топирамат эҳтиёткорлик билан')}
  {const ch=g(/кундалик хаётда чекланиш/);if(ch&&_YES(ch[1]))r.w.push('Кундалик ҳаётда чекланиш бор (EOSS 2) — дори даво кўрсатмаси кучли')}
  if(r.b.glp1_mumkin_emas)r.w=r.w.map(t=>t.replace('; ГПП-1 иштаҳа хуружини ҳам камайтиради','').replace('; семаглутид тизза артрозида оғриқни ҳам камайтиради (STEP 9)',''));
  return r}
function edForm(){const QA=formQA();if(!QA.length)return null;const N=x=>String(x).toLowerCase().replace(/[ўЎ]/g,'у').replace(/[қҚ]/g,'к').replace(/[ғҒ]/g,'г').replace(/[ҳҲ]/g,'х');
  const yes=v=>/^(ха|бор|ҳа|да|yes|бўлади|булади|доим|кўпинча|купинча|1\b)/.test(N(v))&&!/йук|йўқ|нет/.test(N(v)),no=v=>/^(йук|йўқ|нет|no|бўлмайди|булмайди)/.test(N(v));
  const r={b:{},o:{},lab:{}},get=re=>QA.find(([l])=>re.test(N(l)));let iief=0,n=0;
  QA.forEach(([l,v])=>{const m=N(l).match(/^(iief-5\s*·\s*)?([1-5])\.\s/);if(m&&/(ишонч|каттик|саклаб|кийин|коник)/.test(N(l))){const d=(String(v).match(/\d/)||[])[0];if(d){iief+=+d;n++}}});
  if(n===5)r.lab.iief=iief;
  {const x=get(/ehs|каттиклик даражаси|эрекция канча каттик/);if(x){const d=(x[1].match(/[1-4]/)||[])[0];if(d)r.lab.ehs=+d}}
  {const x=get(/эрталабки эрекция|эрталаб ёки кечаси эрекция/);if(x){if(yes(x[1])||/камдан|баъзан/.test(N(x[1])))r.b.ertalab_erek=true;if(no(x[1]))r.b.ertalab_erek=false}}
  {const x=get(/вазиятга богли|узи билан ёки бошка/);if(x&&yes(x[1]))r.b.vaziyatli=true}
  {const x=get(/бошланиши|кандай бошланди/);if(x){if(/бирдан|тусатдан|вокеа/.test(N(x[1])))r.b.birdan=true;if(/аста/.test(N(x[1])))r.b.asta=true}}
  {const x=get(/^либидо|жинсий истак/);if(x&&/паст|пасай|йук|кам/.test(N(x[1])))r.b.libido_past=true}
  {const x=get(/эякуляцияга|эрта тукилиш/);if(x&&/<\s*1|1 дакикадан кам|доим|30 сония|тез/.test(N(x[1])))r.b.tez_tugash=true}
  {const x=get(/нитрат|нитроглицерин/);if(x&&yes(x[1]))r.b.nitrat=true}
  {const x=get(/альфа-блокатор|тамсулозин/);if(x&&yes(x[1]))r.b.alfa_bloker=true}
  {const x=get(/зинапоя/);if(x&&no(x[1]))r.b.yurak_xavf=true}
  {const x=get(/инфаркт|инсульт|стенокардия/);if(x&&yes(x[1]))r.b.yaqin_infarkt=true}
  {const x=get(/фарзанд режаси/);if(x&&yes(x[1]))r.b.farzand_rejasi=true}
  {const x=get(/олдин (фдэ|ифдэ)|олдин .*ичганми/);if(x&&/самарасиз|фойда.*йук|ёрдам бермади/.test(N(x[1])))r.o.fail=true}
  if(QA.some(([l,v])=>/бозор|интернет дори|тестостерон уколи/.test(N(l))&&yes(v)))r.b.bozor_dori=true;if(QA.some(([l,v])=>/носвой|сигарет/.test(N(l))&&yes(v)))r.b.chekadi=true;if(QA.some(([l,v])=>/^алкоголь/.test(N(l))&&yes(v)))r.b.alkogol=true;
  {const a=get(/кизикиш йуколиши/),d=get(/тушкунлик/);const s=(a?+(a[1].match(/\d/)||[0])[0]:0)+(d?+(d[1].match(/\d/)||[0])[0]:0);if(a||d)r.lab.phq2=s;if(s>=3)r.b.depressiya=true}
  const BAD=[[/сиозс|антидепрессант/,'СИОЗС'],[/бета-блокатор/,'бета-блокатор'],[/тиазид/,'тиазид'],[/финастерид/,'финастерид'],[/опиоид/,'опиоид'],[/нейролептик/,'нейролептик'],[/спиронолактон/,'спиронолактон']];
  r.bad=BAD.filter(([re])=>QA.some(([l,v])=>re.test(N(l))&&yes(v))).map(x=>x[1]);
  {const x=get(/кам ухлай|уйку.*(6|олти)/);if(x&&yes(x[1]))r.b.kam_uyqu=true}
  return r}
function edRec(c){const l=c.lab,b=c.belgi,o=TZ.edo||{},cur=curFrom(EDRE),why=[],ids=[];const add=(id,w)=>{if(!ids.includes(id))ids.push(id);if(w)why.push(w)};
  const lowT=l.testosterone<12||!!c.qolda['Бошқа лабораторияда тестостерон паст (<12)'],fert=!!b.farzand_rejasi||TZ.sel.includes('infertility')/* 5.17.0 */;
  const func=(l.bmi||0)>=30||TZ.sel.includes('diabetes_t2')||TZ.sel.includes('obesity');
  /* 5.9.6: ЖАЙДАРИ МОСЛАШУВ — кўпчиликда ЭД вазиятли/психоген («бир марта бўлмади → қўрқув → яна бўлмади»); арзон, оддий, битта дори */
  const dmSel=TZ.sel.some(x=>/^diabetes_t[12]$/.test(x));const psy=!b.nitrat&&b.erektil&&(b.ertalab_erek||b.vaziyatli)&&!dmSel&&(c.yosh||0)<50&&!lowT&&!o.fail;TZ._edPsy=psy;
  if(b.bozor_dori)why.push('⚠ Бозор/интернетдаги «кучли» дори ёки уколлар: таркиби номаълум (кўпинча юқори дозали силденафил, стероид). Тестостерон уколи ўз гормонингизни ўчиради — тўхтатилсин');
  const EF=TZ._edF||{};(EF.bad||[]).forEach(x=>{if(!why.some(w=>w.includes(x)))why.push('Формада: '+x+' — ЭД ни кучайтириши мумкин, алмаштириш кўриб чиқилсин')});
  if(b.yaqin_infarkt||b.yurak_xavf)why.push('🔴 '+(b.yaqin_infarkt?'6 ой ичида инфаркт/инсульт/бекарор стенокардия':'2 қават зинапояга қийналиб чиқади (<4 МЕТ)')+' — ИФДЭ-5 ва жинсий фаоллик кардиолог рухсатидан кейин (Принстон консенсуси)');
  if(b.alfa_bloker)why.push('Альфа-блокатор ичади — тадалафил фақат 5 мг дан, кечқурун эмас эрталаб; бош айланиши ва босим тушишидан огоҳлантирилсин');
  if(psy){why.push('1-БОСҚИЧ — ДОРИСИЗ (2–4 ҳафта): тушунтириш «аъзо соғлом — бу қўрқув айланаси»; 2 ҳафта «алоқа мақсад эмас — фақат яқинлик»; Кегель машқи; уйқу 7 соат, носвой/алкоголь камайтириш, кунига 30 дақ юриш');
    if(!o.dorisiz)add('tadalafil','2-БОСҚИЧ (бемор тезроқ натижа истаса ёки 1-босқич 4 ҳафтада етмаса): тадалафил 5 мг ҳар куни — 6 ҳафталик КУРС, кейин тўхтатилади. Қарамлик бермайди; ҳар сафар «ичдимми» деган қўрқув йўқ — табиийлик қайтади');
    why.push('Тестостерон ва кўп таҳлил шарт эмас (тежаш). Силденафил тавсия этилмайди — кўп бемор кўтаролмайди (бош оғриғи, босим тушиши)')}
  else if(b.nitrat)why.push('Нитрат ичади — ИФДЭ-5 (тадалафил, силденафил) мумкин эмас: уролог — интракаверноз алпростадил ёки вакуум-мослама');
  else if(b.erektil&&o.arzon){add('tadalafil_20','💰 Арзон йўл: тадалафил 20 мг генериги — ярим таблетка (10 мг) керак бўлганда; бир қути узоқ етади')}
  else if(b.erektil){
    const daily=o.fail||o.freq==='kop'||((c.yosh||0)>=50&&o.freq!=='kam');
    add(daily?'tadalafil':'tadalafil_20',daily?'Тадалафил 5 мг ҳар куни — режасиз, табиий; 50+ ёшда сийдик чиқишини ҳам енгиллаштиради':o.freq==='kam'?'Жинсий алоқа кам — тадалафил 20 мг ярим таблетка (10 мг) керак бўлганда — таъсири 36 соат, арзон':'Тадалафил 20 мг керак бўлганда — таъсири 36 соат');
    if(o.fail)why.push('ИФДЭ-5 олдин тўғри синалган (6 марта, максимал доза), самара йўқ → тадалафил ҳар куни; тестостерон паст бўлса — қўшилади; кейин уролог: зарба-тўлқин терапияси (Li-ESWT), интракаверноз алпростадил');
    if(o.ertalab)why.push('Эрталабки эрекция сақланган — руҳий сабаб катта: тушунтириш + тадалафил қисқа курс ишончни тиклайди')}
  if(b.erektil&&!psy&&(c.yosh||0)>=40)why.push('ЭД 40+ ёшда — юрак-томир касаллигининг эрта белгиси (3–5 йил олдин): АҚБ, ЛПНП, HbA1c, ЭКГ; зўриқишда кўкрак оғриғи бўлса — кардиолог, ИФДЭ-5 дан олдин');
  if(lowT){
    if(fert&&(l.lh>9||l.fsh>12))why.push('Фарзанд режаси + ЛГ/ФСГ юқори (бирламчи тестикуляр етишмовчилик) — ХГЧ ва кломифен фойдасиз, тестостерон мумкин эмас: спермограмма, кариотип, Y-микроделеция, уролог-андролог (micro-TESE)');/* 5.17.0 */
    else if(fert)add(func&&!(l.lh>9)&&!c.qolda['Анаболик стероид / тестостерон ишлатган']?'clomiphene':'hcg','Фарзанд режаси — тестостерон берилмайди (сперматогенезни тўхтатади): '+(func?'кломифен ўз тестостеронини оширади':'ХГЧ (анаболикдан кейин ёки гипогонадотроп — ЛГ паст)'));
    else if(func&&!(l.testosterone<6)/* 5.17.5: Endocrine Society — семизликда 6–12 функционал */&&!(l.lh>9)&&l.lh==null&&!c.qolda['Тестостерон 2 марта эрталаб паст + белгилар бор (либидо, эрекция, ҳолсизлик)'])why.push(`Тестостерон ${l.testosterone!=null?F1x(l.testosterone):''} бир марта паст — гормон даво ҳозир эмас: эрталаб 08–10 да такрор + ЛГ, ФСГ. Семизлик/диабетда кўпинча вазн ташлаш ва қанд назорати билан ўзи тикланади`);
    else if(func&&!(l.testosterone<6)&&!(l.lh>9))add('clomiphene',`Функционал гипогонадизм (семизлик/диабет), тестостерон ${l.testosterone!=null?F1x(l.testosterone):'8–12'} — кломифен ўз тестостеронини оширади, мояк ва фертиллик сақланади (off-label, «Таваккал»); асосий даво — вазн ташлаш`);
    else add(o.arzon?'testosterone':'nebido',o.arzon?'💰 Арзон йўл: Омнадрен 250 ҳар 2–3 ҳафтада (Небидо ўрнига; гематокрит назорати)':'Тестостерон паст + белгилар — тестостерон ўрнини босиш; ИФДЭ-5 билан бирга самара кучлироқ')}
  else if(l.testosterone==null&&b.erektil&&!(psy&&(c.yosh||0)<40&&!b.libido_past))why.push('Эрталабки тестостерон (08–10:00) топширилсин — паст бўлса гормон даво қўшилади');
  if(o.erta||b.tez_tugash)add('dapoxetine','Эрта тўкилиш — дапоксетин керак бўлганда');
  let bad=[];try{const t=symText().toLowerCase().split(/[\n.;]+/).filter(s=>!NEGL.test(s)).join(' ');
    [[/гидрохлоротиазид|индапамид|нолипрел|арифон|гипотиазид/,'тиазид/индапамид'],[/метопролол|атенолол|эгилок|беталок|бисопролол|конкор|пропранолол|анаприлин/,'бета-блокатор (небиволол ЭД бермайди)'],
     [/спиронолактон|верошпирон/,'спиронолактон'],[/пароксетин|флуоксетин|сертралин|эсциталопрам|ципралекс|флувоксамин|феварин/,'антидепрессант (СИОЗС)'],[/финастерид|дутастерид|аводарт|пенестер|простерид/,'финастерид/дутастерид']].forEach(([re,n])=>{if(re.test(t))bad.push(n)})}catch(e){}
  if(bad.length)why.push('ЭД ни кучайтириши мумкин бўлган дорилар: '+bad.join(', ')+' — алмаштириш кўриб чиқилсин (масалан, лозартан, небиволол)');
  const t=b.nitrat?'Нитрат — ИФДЭ-5 мумкин эмас':lowT?'ЭД + паст тестостерон: ИФДЭ-5 + гормон':b.erektil?'ЭД: ИФДЭ-5':'Гипогонадизм';
  return {ids,t,why,cur}}
const EDSET=new Set(['tadalafil','tadalafil_20','sildenafil','nebido','testosterone','clomiphene','hcg','dapoxetine']);
const EDG=[['ИФДЭ-5 (эрекция)',['tadalafil','tadalafil_20']],['Гормон',['nebido','testosterone','clomiphene','hcg']],['Эрта тўкилиш',['dapoxetine']]];

function nodRec(c){const l=c.lab,o=TZ.nod||{},g=goiter(c),s=l.tugun,L=[],K=[];if(!s&&!l.usi_hajm)return null;
  if(l.tsh!=null&&l.tsh<0.4&&s&&!(l.trab>1.75)/* 5.17.3: Грейвсда ТТГ паст — тугун сабаб эмас */){L.push('ТТГ паст + тугун — «иссиқ» (автоном) тугун эҳтимоли: сцинтиграфия. Иссиқ бўлса ТАБ шарт эмас; даво — радиойод, радиочастотали абляция (РЧА) ёки жарроҳлик');K.push('Қалқонсимон без сцинтиграфияси (Tc-99m)')}
  if(s){
    if(!o.b){if(g)L.push(g.t+(g.tab?'. Натижа келгач — Bethesda тоифасини белгиланг':''))}
    else if(o.b==='2'){
      if(o.kist){L.push('Киста (>50% суюқлик), Bethesda II — этанол абляция (склеротерапия): 1–2 муолажада 70–90% кичраяди');K.push('Тугунни этанол абляция маслаҳати (интервенцион УЗИ)')}
      else if(o.sim||o.osish||s>=30){L.push(`Хавфсиз тугун (Bethesda II), ${s} мм${o.sim?', босиш/косметик шикоят':''}${o.osish?', ўсяпти':''} — термоабляция (РЧА, микротўлқин ёки лазер): операциясиз, наркозсиз, ҳажм 1 йилда 50–80% кичраяди, без функцияси сақланади (ETA 2020). Шарт: 2 марта Bethesda II ёки 1 марта Bethesda II + TI-RADS 2–3`);K.push('Тугунни радиочастотали абляция (РЧА) маслаҳати')}
      else L.push('Хавфсиз тугун (Bethesda II), шикоятсиз — кузатув: УЗИ 12–24 ойда; 2 марта Bethesda II бўлса такрорий ТАБ шарт эмас')}
    else if(o.b==='34'){L.push('Bethesda III–IV (ноаниқ) — ТАБ 3 ойдан кейин такрорланади ёки молекуляр тест; эндокрин жарроҳ маслаҳати (диагностик лобэктомия). Абляция қилинмайди');K.push('Такрорий ТАБ (3 ойдан кейин)','Эндокрин жарроҳ маслаҳати')}
    else if(o.b==='56'){L.push('Bethesda V–VI (саратон эҳтимоли/саратон) — онко-эндокрин жарроҳ: лобэктомия ёки тиреоидэктомия. Микрокарцинома <10 мм, паст хавф — фаол кузатув ҳам вариант (ATA 2015)');K.push('Онко-эндокрин жарроҳ маслаҳати','Бўйин лимфа тугунлари УЗИ')}
    if(s>=40&&o.b!=='56')L.push('Тугун ≥40 мм — ТАБ натижасидан қатъи назар жарроҳ маслаҳати (сохта манфий натижа кўпроқ)')}
  if(!(l.tsh<0.4))L.push('Тугунни Эутирокс билан кичрайтириш тавсия этилмайди (ТТГ нормал). Йодланган туз; кальцитонин бир марта');
  return {L,K}}
function nodPanel(n){const o=TZ.nod||{};const ch=(k,v,t)=>{const on=v===undefined?!!o[k]:o[k]===v;return `<button type="button" data-tzopt="nod|${k}${v!==undefined?'|'+v:''}" style="padding:2px 8px;font-size:12px;${on?'background:var(--brand);color:#fff;border-color:var(--brand)':''}">${on?'✓ ':''}${t}</button>`};
  return `<div style="margin-top:10px;padding:8px 10px;border:1px solid var(--line);border-radius:8px"><b>Тугун — кейинги қадам</b>
   <div style="margin-top:4px;font-size:13px">ТАБ натижаси: ${ch('b','2','Bethesda II (хавфсиз)')} ${ch('b','34','III–IV (ноаниқ)')} ${ch('b','56','V–VI (саратон)')}</div>
   <div style="margin-top:4px;font-size:13px">${ch('sim',undefined,'Бўйинда босиш, ютиш қийин ёки кўриниб турибди')} ${ch('osish',undefined,'Ўсяпти (олдинги УЗИга нисбатан)')} ${ch('kist',undefined,'Киста (>50% суюқлик)')}</div>
   ${n.L.map(x=>`<div style="font-size:13px;margin-top:4px">• ${esc(x)}</div>`).join('')}</div>`}

const T1F=[
 ['gipo','Тез-тез гипо (қанд <3,9), тунда терлаш, даҳшатли туш, эрталаб бош оғриғи',/гипо|қанд туш|канд туш|қанд паст|тунда терла|кечаси терла|даҳшатли туш/,'Тунги гипо/ортиқча инсулин: кечки базални 10–20% камайтиринг; 03:00 да қанд; НМГ','НМГ (Либре) 14 кун'],
 ['sezmaydi','Гипони сезмайди (қанд 3 да ҳам белги йўқ)',/(гипо|қанд|канд)[^.\n]{0,30}сезмай|сезмай[^.\n]{0,25}(гипо|қанд|канд)/,'Гипони сезмаслик: 2–3 ҳафта гипосиз ушланса сезги қайтади — мақсадни вақтинча 7,5–8 га кўтаринг; уйда глюкагон',''],
 ['sakrash','Қанд кун давомида сакрайди (3 дан 15 гача), HbA1c эса нормал',/сакра|ўйнай|тебран|ўзгарувчан/,'HbA1c — гипо ва юқори қанднинг «ўртачаси»: иккаласи бир-бирини ёпиб, нормал кўрсатади. Асосий кўрсаткич TIR (3,9–10 да вақт ≥70%, <3,9 да <4%). Инсулин техникаси, углевод санаш (ХЕ)','НМГ (Либре) 14 кун — TIR'],
 ['lipo','Укол жойида дўмбоқ, қаттиқлашган жой',/дўмбоқ|думбок|липо|қаттиқлаш/,'Липогипертрофия — инсулин нотекис сўрилади: укол жойини алмаштириш, ҳар гал янги игна (4 мм); соғ жойга ўтганда доза 10–20% камаяди',''],
 ['gastro','Овқатдан кейин тўқлик, кўнгил айниш, овқатдан кейин кутилмаган гипо',/тўқлик|тез тўй|кўнгил айн|кунгил айн/,'Гастропарез эҳтимоли: қисқа инсулинни овқатдан кейин юбориш, кичик порциялар; гастроэнтеролог',''],
 ['ortost','Тик турганда бош айланиш, тинч ҳолатда юрак тез уриши',/бош айлан|юрак тез|тахикард/,'Автоном нейропатия: ётиб/туриб босим (тушиш ≥20/10), ЭКГ, Холтер','Ётиб ва туриб босим (ортостатик синов)'],
 ['addison','Ҳолсизлик, озиш, тери қораяди, инсулин эҳтиёжи ўз-ўзидан камайди',/қорай|корай|озиб|озди|вазн туш|инсулин кам/,'Аддисон касаллиги (аутоиммун) эҳтимоли — эрталабки кортизол, АКТГ, натрий, калий','Эрталабки кортизол (08:00), АКТГ, натрий, калий'],
 ['seliak','Ич кетиши, қорин дам, темир танқислиги ёки тушунарсиз гипо',/ич кет|қорин дам|корин дам|диарея/,'Целиакия (1-турда 5–10%): tTG-IgA + умумий IgA; мусбат бўлса — гастроэнтеролог, глютенсиз парҳез','Целиакия: tTG-IgA + умумий IgA'],
 ['tiroid','Совуқ қотиш, қабзият, вазн ортиши ёки қалтираш, юрак уриши',/совуқ қот|совук кот|қабзият|кабзият|қалтира/,'АИТ (1-турда 20–30%): ТТГ, эркин Т4, анти-ТПО','ТТГ, эркин Т4, анти-ТПО'],
 ['b12','Қўл-оёқ увишиши, тил ачишиши, хотира пасайиши',/увиш|тил ачиш|хотира/,'B12 етишмовчилиги (пернициоз анемия): B12, умумий қон таҳлили','B12, умумий қон таҳлили'],
 ['distress','Кайфият тушкун, «диабетдан чарчадим», уколни қолдиради',/тушкун|чарчадим|безор|жонимга тег|укол.*қолдир/,'Диабет дистресси/депрессия: кайфият саволлари (PHQ-2), психолог; уколни қолдириш ҳолатни ёмонлаштиради','']];
function t1Auto(){const o={};try{const ls=symText().toLowerCase().split(/[\n.;]+/);T1F.forEach(([k,,re])=>{if(ls.some(s=>re.test(s)&&!(typeof SYM_NEG!=='undefined'&&SYM_NEG.test(s))))o[k]=true})}catch(e){}return o}
function t1On(k,au){const s=TZ.t1c||{};return s[k]!==undefined?s[k]:!!au[k]}
function t1Box(){const au=t1Auto(),on=T1F.filter(f=>t1On(f[0],au));
  return `<div class="sec"><h3>1-тур: шикоят бор, таҳлиллар нормал — сабаби</h3><div class="hint">HbA1c — 3 ойлик ўртача. Тез-тез гипо ва юқори қанд бир-бирини «ёпиб», HbA1c ни нормал кўрсатади. Беморда бор белгиларни белгиланг — сабаб ва текширув чиқади.</div>
   <div style="display:flex;flex-direction:column;gap:2px;margin-top:6px;font-size:13px">${T1F.map(([k,t])=>`<label style="flex-direction:row;align-items:center;gap:6px"><input type="checkbox" data-tzt1="${k}" ${t1On(k,au)?'checked':''} style="width:auto">${esc(t)}${au[k]&&(TZ.t1c||{})[k]===undefined?' <span class="pill">📝 матндан</span>':''}</label>`).join('')}</div>
   ${on.length?`<div style="margin-top:8px;padding:6px 10px;border-left:3px solid var(--brand);background:#F3FAF6">${on.map(f=>`<div style="font-size:13px">• <b>${esc(f[1].split(/[,(]/)[0])}</b> → ${esc(f[3])}</div>`).join('')}</div>`:''}</div>`}
function t1Tek(){const au=t1Auto();const out=['НМГ (Либре) 14 кун — TIR'];T1F.forEach(f=>{if(t1On(f[0],au)&&f[4]&&!out.includes(f[4]))out.push(f[4])});return out}

// умумий панель: тавсия ⭐, гуруҳлар, қўлда танлов
function rxPanel(key,title,h,groups,opts){const star=new Set(h.rec.ids);
  const chip=id=>{const on=h.ch.includes(id),b=DR[id].bemor||{};return `<button type="button" data-tzrx="${key}|${id}" style="padding:3px 9px;${on?'background:var(--brand);color:#fff;border-color:var(--brand)':''}">${on?'✓ ':''}${esc(b.savdo||DR[id].nomi)}<span style="opacity:.7;font-size:.85em"> ${esc(b.inn&&b.savdo&&b.inn!==b.savdo?b.inn:'')}</span>${star.has(id)?' ⭐':''}${h.rec.cur.includes(id)?' ↻':''}</button>`};
  return `<div style="margin-top:10px;padding:8px 10px;border:1.5px solid var(--brand);border-radius:8px"><b>${esc(title)}</b> <span class="hint">${esc(h.rec.t)}</span>${TZ.rx[key]?` <button type="button" data-tzrxreset="${key}" style="padding:0 8px">Тавсияга қайтариш</button>`:''}
   ${opts?`<div style="margin-top:4px;font-size:12px">${opts}</div>`:''}
   ${h.rec.cur.length?`<div class="hint" style="margin-top:4px">↻ Ҳозир ичяпти: ${esc(h.rec.cur.map(id=>(DR[id].bemor||{}).savdo||DR[id].nomi).join(', '))}</div>`:''}
   ${h.rec.why.length?`<div style="margin-top:4px">${h.rec.why.map(x=>`<div style="font-size:13px">• ${esc(x)}</div>`).join('')}</div>`:''}
   ${groups.map(([n,ids])=>`<div style="margin-top:6px"><div class="hint">${esc(n)}</div><div style="display:flex;flex-wrap:wrap;gap:5px;margin-top:3px">${ids.filter(id=>DR[id]).map(chip).join('')}</div></div>`).join('')}
   <div class="hint" style="margin-top:4px">⭐ — тавсия, ↻ — ҳозир ичяпти. Босиб қўшинг/олиб ташланг; бланкага танланганлари ўтади.</div></div>`}
/* ===== 4.8: КЛИМАКС — ЗГТ ЙЎЛИ ===== */
const MHRE=[['femoston_conti',/фемостон\s*(конти|мини)|1\s*\/\s*5/],['femoston_110',/фемостон/],['estradiol_mht',/лензетто|ланзетто|ланцетто|дивигель|эстрожель/],['estradiol_tab',/прогинова|эстрадиол валерат/],['tibolone',/ливиал|тиболон|ледибон/],['progesterone',/утрожестан|прогестерон/],['phyto_climax',/климадинон|ременс|ци-клим|эстровэл/]];
const MHSET=new Set(['estradiol_mht','estradiol_tab','femoston_110','femoston_conti','tibolone','progesterone','ssri_vasomotor','phyto_climax','dhea']);
const MHG=[['Фақат эстроген (бачадон олинган)',['estradiol_mht','estradiol_tab']],['Эстроген + прогестаген (бачадон сақланган)',['femoston_110','femoston_conti','progesterone']],['Тиболон',['tibolone']],['Гормонсиз',['ssri_vasomotor','phyto_climax']],['Қўшимча',['dhea']]];
function mhRec(c){const l=c.lab,b=c.belgi,o=TZ.mho||{},cur=curFrom(MHRE),why=[],ids=[];const add=(id,w)=>{if(!ids.includes(id))ids.push(id);if(w)why.push(w)};
  const y=c.yosh||0,noUt=b.bachadon===false,bmi=l.bmi||(l.weight&&l.height?l.weight/Math.pow(l.height/100,2):0);
  const kontra=b.tvt_anamnez||b.sut_bezi_saraton||b.yukqtk,trans=bmi>=30||b.chekadi||b.tvt_anamnez||b.ag;
  if(kontra){add('ssri_vasomotor',`ЗГТ мумкин эмас (${[b.tvt_anamnez&&'тромбоз',b.sut_bezi_saraton&&'саратон',b.yukqtk&&'инфаркт/инсульт'].filter(Boolean).join(', ')}) — гормонсиз: эсциталопрам кичик доза (қизишни 50–60% камайтиради)`);
    if(o.yengil)add('phyto_climax','Енгил шикоят — фитопрепарат (самараси кучсиз)');return {ids,t:'ЗГТ мумкин эмас — гормонсиз',why,cur}}
  if(o.gyoq){if(o.yengil)add('phyto_climax','ЗГТ хоҳламайди, шикоят енгил — Климадинон (самараси ЗГТ дан анча паст)');else add('ssri_vasomotor','ЗГТ хоҳламайди, шикоят кучли — эсциталопрам (гормонсиз, исботланган)');return {ids,t:'Гормонсиз йўл',why,cur}}
  if(y>=60||o.yil==='10')why.push('60 ёшдан кейин ёки менопаузадан 10 йилдан кўп ўтган — ЗГТ ни бошлаш хавфи фойдадан ортиши мумкин: фақат кучли шикоятда, паст доза, тери орқали (спрей)');
  if(noUt&&!o.endo){add(o.tab&&!trans?'estradiol_tab':'estradiol_mht',`Бачадон олинган — фақат эстроген, прогестерон керак эмас (сут бези учун ҳам хавфсизроқ)${trans?'; ТМИ ≥30/чекиш/босим — тери орқали (Лензетто спрей), таблетка тромб хавфини оширади':''}`);
    if(b.jarrohlik_menopauza&&y&&y<45)why.push('45 ёшгача тухумдонлар олинган — кўпинча юқорироқ доза керак (Лензетто 2 пуфлаш, 4 ҳафтадан кейин); ЗГТ камида 51 ёшгача')}
  else if(noUt&&o.endo)add('femoston_conti','Эндометриоз анамнези — бачадон олинган бўлса ҳам прогестаген қўшилади (эндометриоз ўчоғи қайталанмаслиги учун)');
  else if(trans||o.gel){add('estradiol_mht',trans?'ТМИ ≥30/чекиш/босим — эстроген тери орқали: Лензетто спрей (тромб хавфи ошмайди)':'Тери орқали (спрей) танланди');add('progesterone','Бачадон сақланган — эстроген билан прогестерон ШАРТ (эндометрий ҳимояси)')}
  else if(o.yil==='1'||o.yil==='10'||(!o.yil&&y>=52))add('femoston_conti','Охирги ҳайздан ≥1 йил — узлуксиз: Фемостон конти 1/5 (ҳайзсимон қон келмайди)');
  else add('femoston_110','Перименопауза (охирги ҳайздан <1 йил) — циклик: Фемостон 1/10 (ҳар ойда ҳайзсимон қон келади); 1 йилдан кейин конти 1/5');
  if(b.bachadon===undefined&&!noUt)why.push('Бачадон сақланганми? Олинган бўлса — «Шикоят»га ёзинг ёки белгиланг: фақат эстроген етарли');
  if(b.libido_past&&(o.yil==='1'||o.yil==='10'||noUt))why.push('Либидо паст — алтернатива: тиболон (Ливиал) — кайфият ва жинсий истакка ҳам таъсир қилади');
  if(b.libido_past)add('dhea','Либидо паст — DHEA 25 мг (далил чекланган, 3 ой синов)');
  const t=noUt?'Бачадон олинган: фақат эстроген':'Бачадон сақланган: эстроген + прогестаген';return {ids,t,why,cur}}
function mhPanel(h){return rxPanel('mh','Климакс — ЗГТ йўли',h,MHG,`Охирги ҳайз: ${optChip('mho','yil','0','<1 йил')} ${optChip('mho','yil','1','1–10 йил')} ${optChip('mho','yil','10','>10 йил')} · ${optChip('mho','gyoq',undefined,'Гормон хоҳламайди')} ${optChip('mho','yengil',undefined,'Шикоят енгил')} ${optChip('mho','tab',undefined,'Таблетка афзал')} ${optChip('mho','gel',undefined,'Спрей/гель афзал')} ${optChip('mho','endo',undefined,'Эндометриоз анамнези')}`)}
function optChip(o,k,v,t){const s=TZ[o]||{};const on=v===undefined?!!s[k]:s[k]===v;return `<button type="button" data-tzopt="${o}|${k}${v!==undefined?'|'+v:''}" style="padding:2px 8px;font-size:12px;${on?'background:var(--brand);color:#fff;border-color:var(--brand)':''}">${on?'✓ ':''}${t}</button>`}
function dmPanel(h){return rxPanel('dm','Қанд дорилари — даво зинапояси',h,DMG,`${optChip('dmo','ukol',undefined,'Укол хоҳламайди')} ${optChip('dmo','arzon',undefined,'Арзон йўл керак')}`)}
function edPanel(h){return rxPanel('ed','Эрекция ва тестостерон — даво йўли',h,EDG,`Жинсий алоқа: ${optChip('edo','freq','kop','ҳафтада 2+ марта')} ${optChip('edo','freq','kam','камроқ')} · ${optChip('edo','fail',undefined,'ИФДЭ-5 олдин самарасиз')} ${optChip('edo','ertalab',undefined,'Эрталабки эрекция бор')} ${optChip('edo','erta',undefined,'Эрта тўкилиш')} · ${optChip('edo','vaz',undefined,'Вазиятли: ўзи билан/бошқа пайт бўлади, бир марта бўлмагандан кейин бошланган')} ${optChip('edo','arzon',undefined,'💰 Арзон йўл')} ${optChip('edo','dorisiz',undefined,'Фақат дорисиз (1-босқич)')}`)}


/* ===== 4.5: МАТН ВА «БОШҚА ТАҲЛИЛЛАР» ДАН КЛИНИК ХУЛОСАЛАР (аллергия, табиб маҳсулотлари, липид, метаболик синдром) ===== */
function otherNum(re){const t=String(val('other')||'')+'\n'+symText();const m=t.match(re);return m?parseFloat(m[1].replace(',','.')):null}
function allergyText(){const lines=symText().toLowerCase().split(/[\n.;]+/);const nl=lines.map(NRM);const has=re=>{const r=new RegExp(NRM(re.source),re.flags);return nl.some(s=>r.test(s)&&!/(йук|эмас)\s*$/.test(s.trim()))};
  return {angio:(has(/ангионевр|квинке|(тил|томоқ|ҳиқилдоқ)[а-яўқғҳ]*\s[^.;]{0,20}(?<![а-яёўқғҳ])шиш/)||(has(/(лаб|юз|кўз|қовоқ)[а-яўқғҳ]*\s[^.;]{0,30}(?<![а-яёўқғҳ])шиш|(?<![а-яёўқғҳ])шиш[а-яўқғҳ]*\s[^.;]{0,15}(лаб|юз|тил)/)&&has(/эшакеми|тошма|қичи|аллерг|тўсатдан|дори(дан)? кейин/)&&!has(/кўз ост|эрталаб[^.;]{0,20}шиш|оёқ[^.;]{0,20}шиш|болдир|тўпиқ/))),urt:has(/эшакеми|крапивниц|(тошма|тошиб)[^.;]{0,40}(аллерг|дори|қичи|кичи|шиш)|аллерг[^.;]{0,40}(тошма|тошиб)/)}}


/* ===== 5.9.5: БИРЛИКЛАР — ҳар хил лаборатория бирлигини дастур бирлигига айлантириш =====
   window.BIRLIK.form(key,v,unit) — асосий майдонлар; .label(nom,v,unit) — «Бошқа натижалар» катаклари; .shubha(key,v) — бирлиги йўқ қийматни текшириш */
(function(){const U=s=>String(s||'').toLowerCase().replace(/\s/g,'').replace(/мк|µ|μ|u(?=[gm])/g,'мк').replace(/ед/g,'ме').replace(/iu|ui/g,'ме').replace(/pg/g,'пг').replace(/ng/g,'нг').replace(/pmol/g,'пмоль').replace(/nmol/g,'нмоль').replace(/mmol/g,'ммоль').replace(/mg/g,'мг').replace(/dl/g,'дл').replace(/ml/g,'мл').replace(/\/l$/,'/л').replace(/g\/л/,'г/л').replace(/^g\/дл$/,'г/дл');
 const R=(x,d=2)=>Math.round(x*10**d)/10**d;
 // key: [бирлик, [[манба бирлик regex, айлантириш], …], [бирликсиз шубҳа: шарт, тахминий манба, айлантириш]]
 const T={tsh:['мМЕ/л',[[/^мкме\/мл$|^мме\/л$|^мме\/мл$/,x=>x]]],
  ft4:['пмоль/л',[[/^пг\/мл$/,x=>R(x*1.287,1)],[/^нг\/дл$/,x=>R(x*12.87,1)]],[x=>x<4,'нг/дл',x=>R(x*12.87,1)]],
  prl:['мМЕ/л',[[/^нг\/мл$|^мкг\/л$/,x=>R(x*21.2,0)],[/^мкме\/мл$/,x=>x]],[x=>x<60,'нг/мл',x=>R(x*21.2,0)]],
  testo:['нмоль/л',[[/^нг\/мл$/,x=>R(x*3.467,1)],[/^нг\/дл$/,x=>R(x*0.0347,1)]],[x=>x>60,'нг/дл',x=>R(x*0.0347,1)]],
  vitd:['нг/мл',[[/^нмоль\/л$/,x=>R(x/2.496,1)]],[x=>x>150,'нмоль/л',x=>R(x/2.496,1)]],
  b12:['пг/мл',[[/^пмоль\/л$/,x=>R(x*1.355,0)]]],
  glu:['ммоль/л',[[/^мг\/дл$/,x=>R(x/18,1)]],[x=>x>40,'мг/дл',x=>R(x/18,1)]],
  hba1c:['%',[[/^ммоль\/моль$/,x=>R(x/10.929+2.15,1)]],[x=>x>20,'ммоль/моль',x=>R(x/10.929+2.15,1)]],
  ldl:['ммоль/л',[[/^мг\/дл$/,x=>R(x/38.67,2)]],[x=>x>20,'мг/дл',x=>R(x/38.67,2)]],
  cr:['мкмоль/л',[[/^мг\/дл$/,x=>R(x*88.4,0)],[/^ммоль\/л$/,x=>R(x*1000,0)]],[x=>x<15,'мг/дл',x=>R(x*88.4,0)]],
  ca:['ммоль/л',[[/^мг\/дл$/,x=>R(x/4.008,2)]],[x=>x>4,'мг/дл',x=>R(x/4.008,2)]],
  p:['ммоль/л',[[/^мг\/дл$/,x=>R(x/3.097,2)]],[x=>x>4,'мг/дл',x=>R(x/3.097,2)]],
  hb:['г/л',[[/^г\/дл$/,x=>R(x*10,0)]],[x=>x<25,'г/дл',x=>R(x*10,0)]],
  ferr:['нг/мл',[[/^мкг\/л$/,x=>x]]],ins:['мкМЕ/мл',[[/^пмоль\/л$/,x=>R(x/6,1)],[/^мме\/л$/,x=>x]]],
  acr:['мг/ммоль',[[/^мг\/г$/,x=>R(x/8.84,1)]],[x=>x>300,'мг/г',x=>R(x/8.84,1)]],
  k:['ммоль/л',[]],na:['ммоль/л',[]]};
 const L={'Кортизол':['нмоль/л',[[/^мкг\/дл$/,x=>R(x*27.59,0)],[/^нг\/мл$/,x=>R(x*2.759,0)]]],'Анти-ТГ':['МЕ/мл',[[/^ме\/мл$/,x=>x]]],'Эркин Т3':['пг/мл',[[/^пмоль\/л$/,x=>R(x/1.536,2)]]],'Паратгормон':['пг/мл',[[/^пмоль\/л$/,x=>R(x*9.43,1)]]],
  'АКТГ':['пг/мл',[[/^пмоль\/л$/,x=>R(x*4.54,1)]]],'Эстрадиол':['пг/мл',[[/^пмоль\/л$/,x=>R(x/3.671,1)]]],'DHEA-S':['мкг/дл',[[/^мкмоль\/л$/,x=>R(x*36.8,0)]]],
  'АМГ':['нг/мл',[[/^пмоль\/л$/,x=>R(x/7.14,2)]]],'17-OH прогестерон':['нг/мл',[[/^нмоль\/л$/,x=>R(x/3.03,2)]]],'Прогестерон':['нмоль/л',[[/^нг\/мл$/,x=>R(x*3.18,1)]]],
  'Магний':['ммоль/л',[[/^мг\/дл$/,x=>R(x/2.43,2)]]],'Сийдик кислотаси':['мг/дл',[[/^мкмоль\/л$/,x=>R(x/59.48,1)],[/^ммоль\/л$/,x=>R(x*16.81,1)]]],
  'Триглицеридлар':['ммоль/л',[[/^мг\/дл$/,x=>R(x/88.57,2)]]],'Умумий холестерин':['ммоль/л',[[/^мг\/дл$/,x=>R(x/38.67,2)]]],'ЛПВП':['ммоль/л',[[/^мг\/дл$/,x=>R(x/38.67,2)]]],
  'ИФР-1':['нг/мл',[[/^нмоль\/л$/,x=>R(x*7.649,0)]]],'Ионлашган кальций':['ммоль/л',[[/^мг\/дл$/,x=>R(x/4.008,2)]]],'Альбумин':['г/л',[[/^г\/дл$/,x=>R(x*10,0)]]],'Альбумин (қон)':['г/л',[[/^г\/дл$/,x=>R(x*10,0)]]],
  'Мочевина':['ммоль/л',[[/^мг\/дл$/,x=>R(x/6.006,1)]]],'Сийдик креатинини':['ммоль/л',[[/^мг\/дл$/,x=>R(x*0.0884,2)],[/^мкмоль\/л$/,x=>R(x/1000,2)]]]};
 const cv=(t,v,u)=>{if(!t||v==null||!u)return null;const uu=U(u);if(uu===U(t[0]))return null;const r=(t[1]||[]).find(([re])=>re.test(uu));return r?{v:r[1](v),from:u,to:t[0]}:null};
 window.BIRLIK={T,L,U,form:(k,v,u)=>cv(T[k],v,u),label:(n,v,u)=>cv(L[n],v,u),shubha:(k,v)=>{const t=T[k];if(!t||!t[2]||v==null)return null;const[ok,src,fn]=t[2];return ok(v)?{src,v:fn(v),to:t[0]}:null}}})();
/* ===== 5.9: АВВАЛДАН ТАСДИҚЛАНГАН ТАШХИСЛАР ВА ЯНГИ ШИКОЯТ ДИФФЕРЕНЦИАЛИ ===== */
const TASDIQ=[['Гипотиреоз','Гипотиреоз (Эутирокс … мкг)','thyroid_hypo'],['Тиреоидэктомия','Тиреоидэктомиядан кейин (… йил), Эутирокс … мкг','thyroid_hypo'],['Тиреотоксикоз','Тиреотоксикоз (Тирозол … мг)','thyrotox'],
 ['2-тур диабет','2-тур қандли диабет (… дан бери; дорилар: …)','diabetes_t2'],['1-тур диабет','1-тур қандли диабет (инсулин: …)','diabetes_t1'],['Гипертензия','Артериал гипертензия (… мг)','hypertension'],
 ['Дислипидемия','Дислипидемия (статин: … мг)','lipid_liver'],['Аддисон','Аддисон касаллиги (гидрокортизон … мг)','addison'],['СБК','Сурункали буйрак касаллиги G… (нефролог)','dm_nephropathy'],
 ['ПКОС','ПКОС (гинеколог тасдиқлаган)','pcos'],['Гиперпролактинемия','Гиперпролактинемия (Достинекс … мг ҳафтада)','hyperprolactinemia'],['Семизлик','Семизлик (дори: …)','obesity'],
 ['Остеопороз','Остеопороз (дори: …)','osteoporosis'],['Подагра','Подагра (аллопуринол … мг)','gout'],['Климакс','Климакс (ЗГТ: …)','menopause'],['АПС','Аутоиммун полигландуляр синдром (…)','addison']];
const TASDIQ_D={"Гипотиреоз": ["Эутирокс … мкг эрталаб", "L-тироксин … мкг"], "Тиреоидэктомия": ["Эутирокс … мкг эрталаб"], "Тиреотоксикоз": ["Тирозол … мг", "Пропицил … мг", "Конкор … мг"], "2-тур диабет": ["Глюкофаж … мг", "Галвус Мет 50/1000 … марта", "Янумет 50/1000", "Синджарди 12,5/1000", "Дапамет 5/1000", "Джардинс … мг", "Диампа … мг", "Форсига 10 мг", "Диабетон МВ … мг", "Амарил … мг", "Галвус 50 мг", "Оземпик … мг ҳафтада", "Орсема … мг ҳафтада", "Мунджаро … мг ҳафтада", "Туджео … бирлик эрталаб", "Лантус … бирлик кечқурун", "Тресиба … бирлик", "Новорапид … бирлик овқат олдидан", "НовоМикс 30 … бирлик"], "1-тур диабет": ["Тресиба … бирлик", "Туджео … бирлик", "Лантус … бирлик", "Новорапид … бирлик овқат олдидан", "Хумалог … бирлик овқат олдидан"], "Гипертензия": ["Престариум … мг", "Лозап … мг", "Норваск … мг", "Конкор … мг", "Индапамид 1,5 мг", "Физиотенз … мг"], "Дислипидемия": ["Роксера … мг", "Крестор … мг", "Аторис … мг", "Липримар … мг"], "Аддисон": ["Кортеф … мг (… + … + …)", "Кортинефф … мг"], "СБК": ["Форсига 10 мг", "Лозап … мг", "Керендиа … мг"], "ПКОС": ["Глюкофаж … мг", "Ярина / Джес", "Дюфастон … мг"], "Гиперпролактинемия": ["Достинекс … мг ҳафтада … марта"], "Семизлик": ["Оземпик … мг ҳафтада", "Мунджаро … мг ҳафтада", "Глюкофаж … мг"], "Остеопороз": ["Фосамакс 70 мг ҳафтада", "Акласта 5 мг йилда", "Кальций-D3 …"], "Подагра": ["Аллопуринол … мг", "Аденурик 80 мг"], "Климакс": ["Фемостон конти 1/5", "Лензетто … доза"], "АПС": ["Кортеф … мг", "Кортинефф … мг", "Эутирокс … мкг"]};
const TASDIQ_Q=[[/гипотиреоз|аит/,'Гипотиреоз аввал тасдиқланган, Эутирокс ичяпти'],[/тиреоидэктом/,'Тиреоидэктомиядан кейин'],[/тиреотоксикоз|грейвс|базедов/,'Тиреотоксикоз аввал тасдиқланган, Тирозол ичяпти'],
 [/2-тур кандли диабет|2-тур диабет/,'Диабет аввал тасдиқланган, даво фонида'],[/1-тур кандли диабет|1-тур диабет/,'1-тур диабет аввал тасдиқланган, инсулинда'],[/гипертензия|гипертония/,'Гипертензия аввал тасдиқланган, дори ичяпти'],
 [/дислипидемия|холестерин/,'Холестерин аввал юқори, статин ичяпти'],[/аддисон/,'Аддисон аввал тасдиқланган, гидрокортизон ичяпти'],[/буйрак касаллиги|сбк/,'СБК аввал тасдиқланган (нефролог)'],[/пкос/,'ПКОС аввал гинеколог томонидан тасдиқланган']];
window.TEZ_TASDIQ=TASDIQ;window.TEZ_TASDIQ_D=TASDIQ_D;function tasdiqSel(){const T=NRM(symText()).toLowerCase();const TT=(T.match(/тасдикланган ташхис[^\n]*/g)||[]).join(' ');if(!TT)return [];const r=TASDIQ.filter(([n,t])=>{const k=NRM(t.split(' (')[0]).toLowerCase();return TT.includes(k)}).map(x=>x[2]);/* 5.12: ҳамшира дастури матни */[[/ретинопат/,'dm_retinopathy'],[/буйрак касаллиги|сбк|нефропат|диализ/,'dm_nephropathy'],[/полинейропат/,'dm_neuropathy']].forEach(([re,id])=>{if(re.test(TT)&&!r.includes(id))r.push(id)});return r}
function tasdiqBor(c){return Object.keys(c.qolda||{}).some(k=>c.qolda[k]&&/аввал|Тиреоидэктомиядан кейин/.test(k))}
/* янги шикоят → сабаблар: ✅ таҳлил тасдиқлади · ✗ истисно · ❓ текшириш керак */
function ddxNew(c,has,W,TX){if(!tasdiqBor(c))return;const l=c.lab,ay=c.jins==='ayol',F=x=>String(x).replace('.',','),out=[];
  const hbLo=ay?120:130,iz=/(аит|1-тур|витилиго|аддисон|апс|целиак)/.test(NRM(symText()).toLowerCase())||(l.anti_tpo>=35);
  const S=(nom,re,items)=>{if(!has(re))return;const r=items.map(f=>f()).filter(Boolean);if(r.length)out.push({nom,r})};
  const C=(t,v,ok,no,test,show=true)=>()=>{if(!show)return null;if(v==null)return {s:'❓',t,test};return ok(v)?{s:'✅',t:`${t} (${F(v)})`}:no(v)?{s:'✗',t:`${t} (${F(v)})`}:{s:'≈',t:`${t} (${F(v)}, чегарада)`,test}};
  const TSH=C('гипотиреоз декомпенсацияси — ТТГ',l.tsh,v=>v>4.5,v=>v<=4.5,'ТТГ'),TSHlo=C('ортиқча L-тироксин — ТТГ',l.tsh,v=>v<0.1,v=>v>=0.4,'ТТГ'),
   HB=C('анемия — Hb',l.hb,v=>v<hbLo,v=>v>=hbLo,'умумий қон таҳлили'),FE=C('темир танқислиги — ферритин',l.ferritin,v=>v<30,v=>v>=50,'ферритин'),
   B12=C('B12 танқислиги',l.b12,v=>v<200,v=>v>300,'B12'),VD=C('D витамин танқислиги',l.vitd,v=>v<20,v=>v>=30,'25-OH-D'),
   DM=C('қанд бузилиши — HbA1c',l.hba1c,v=>v>=5.7,v=>v<5.7,'HbA1c ва оч қоринга қанд'),
   CO=C('буйрак усти етишмовчилиги — эрталабки кортизол',l.cortisol??otherNum(/кортизол[^0-9\n]{0,20}(\d+[.,]?\d*)/i),v=>v<140,v=>v>400,'эрталабки кортизол 08:00 (+АКТГ)',iz||l.na<135||l.sbp<100),
   EG=C('буйрак функцияси — eGFR',l.egfr,v=>v<60,v=>v>=60,'креатинин (eGFR)'),
   CA=C('гиперкальциемия — Ca',l.ca,v=>v>2.6,v=>v<=2.6,'кальций'),
   IR=C('инсулинорезистентлик — HOMA-IR',l.homa_ir,v=>v>2.7,v=>v<=2.7,'оч қоринга инсулин ва қанд'),
   AP=()=>((l.bmi||0)>=30||has(/хуррак|апноэ/))?{s:'❓',t:'уйқу апноэси',test:'STOP-BANG сўровномаси'}:null,
   DEP=()=>({s:'❓',t:'депрессия / хавотир',test:'PHQ-2 / GAD-2 сўровномаси'}),
   DR=re=>()=>{const m=NRM(symText()).toLowerCase().match(re);return m?{s:'⚠',t:`дори таъсири («${m[0]}»)`}:null};
  S('Ҳолсизлик, уйқучанлик',/холсиз|чарча|дармонсиз|уйкучан|кувватсиз/,[TSH,TSHlo,HB,FE,B12,VD,DM,EG,CO,AP,DEP]);
  S('Вазн ортиши',/вазн[^.;]{0,15}(орт|кушил|купай)|семир/,[TSH,IR,DM,AP,DR(/гидрокортизон|преднизолон|дексаметазон|пиоглитазон|гликлазид|глимепирид|инсулин|миртазапин|амитриптилин|кветиапин|оланзапин|ярина|джес|регулон|депо-?провера/),
    ()=>ay&&has(/хайз[^.;]{0,15}(кечик|бузил|тартибсиз)/)?{s:'❓',t:'ПКОС',test:'тестостерон, ЛГ/ФСГ, тухумдон УЗИ'}:null,()=>(c.yosh||0)>=45&&ay?{s:'❓',t:'перименопауза',test:'ФСГ, эстрадиол'}:null,
    ()=>has(/стрия|ой юз|бўйин орқа|проксимал/)?{s:'❓',t:'Кушинг синдроми',test:'1 мг дексаметазон синамаси'}:null]);
  S('Хотира ва диққат пасайиши',/хотира|дикка?т/,[TSH,B12,HB,VD,DM,AP,DEP]);
  S('Шиш',/(?<![а-яёўқғҳ])шиш/,[TSH,EG,()=>l.acr!=null?(albIshonchsiz()?{s:'≈',t:`альбуминурия (А/К ${F(l.acr)} — ишончсиз: лейкоцитурия ёки ҳисоб мос эмас)`,test:'сийдик А/К қайта'}:l.acr>=3?{s:'✅',t:`альбуминурия (А/К ${F(l.acr)})`}:{s:'✗',t:`альбуминурия (А/К ${F(l.acr)})`}):{s:'❓',t:'буйрак',test:'сийдик А/К'},DR(/амлодипин|норваск|нифедипин|пиоглитазон|ибупрофен|диклофенак|мелоксикам|нимесулид|прегабалин|габапентин/),()=>has(/оёк[^.;]{0,15}шиш|болдир/)?{s:'❓',t:'юрак етишмовчилиги / вена',test:'NT-proBNP, оёқ веналари УЗИ'}:null]);
  S('Қабзият',/кабзият|ич котиш|ич кела олмай/,[TSH,CA,()=>l.k!=null&&l.k<3.5?{s:'✅',t:`гипокалиемия (K ${F(l.k)})`}:null,DR(/семаглутид|оземпик|орсема|тирзепатид|мунжаро|лираглутид|саксенда|мальтофер|сорбифер|темир|кальций|верапамил|амитриптилин/)]);
  S('Юрак тез уриши',/юрак[^.;]{0,15}(тез ур|урад|дукилла)|тахикард/,[TSHlo,HB,FE,()=>({s:'❓',t:'гипогликемия',test:'тутилганда глюкометр'}),DEP,()=>has(/босим[^.;]{0,15}(сакраш|кутарил)|терлаш[^.;]{0,15}бош огри/)?{s:'❓',t:'феохромоцитома',test:'плазма метанефринлари'}:null]);
  S('Кўп ҳайз',/хайз[^.;]{0,20}(куп|узок|кучли)|меноррагия/,[TSH,FE,HB,()=>({s:'❓',t:'миома / полип / аденомиоз',test:'гинеколог + кичик чаноқ УЗИ'}),DR(/варфарин|ривароксабан|апиксабан|ксарелто|эликвис|аспирин|клопидогрел/)]);
  S('Соч тўкилиши',/соч[^.;]{0,10}тукил/,[TSH,FE,VD,()=>has(/оз(ди|иш)|вазн[^.;]{0,10}(камай|ташла)|тугру/)?{s:'⚠',t:'телоген (тез озиш, туғруқ, стрессдан 2–3 ой кейин)'}:null,()=>ay&&has(/хайз[^.;]{0,15}(кечик|бузил)|тук босиш|хуснбузар/)?{s:'❓',t:'гиперандрогения',test:'тестостерон, ДГЭА-С'}:null]);
  if(!out.length)return;const comp=l.tsh!=null&&l.tsh>=0.4&&l.tsh<=4.5&&c.qolda['Гипотиреоз аввал тасдиқланган, Эутирокс ичяпти'];
  /* 5.15.2: шишнинг сабаби топилган бўлса (масалан ТТГ юқори) ва хавфли белги бўлмаса — юрак/вена текшируви сўралмайди */
  /* 5.15.3: NT-proBNP — 40 ёшдан катта, ҳансираш ёки юрак касаллигида; оёқ вена УЗИ — бир томонлама шиш ёки болдир оғриғида */
  for(const o of out)if(o.nom==='Шиш'){const dysp=has(/ҳансира|хансира|ортопноэ|ётганда нафас|юрак етишмов|кўкрак оғри/),uni=has(/бир томон|битта оёқ|бир оёқ|болдир[^.;]{0,15}оғри/);
    o.r=o.r.map(x=>{if(!(x.test&&/NT-proBNP/.test(x.test)))return x;const t=[];if(dysp||(c.yosh||0)>=40)t.push('NT-proBNP');if(uni)t.push('оёқ веналари УЗИ');return t.length?{...x,test:t.join(', ')}:null}).filter(Boolean)}
  for(const o of out)if(o.nom==='Шиш'&&o.r.some(x=>x.s==='✅')&&!has(/ҳансира|хансира|бир томон|битта оёқ|бир оёқ|ортопноэ|ётганда нафас|кўкрак оғри|болдир[^.;]{0,15}оғри/))o.r=o.r.filter(x=>!(x.test&&/NT-proBNP/.test(x.test)));
  for(const o of out){const pos=o.r.filter(x=>x.s==='✅'),q=o.r.filter(x=>x.s==='❓'||x.s==='≈'),neg=o.r.filter(x=>x.s==='✗'),dr=o.r.filter(x=>x.s==='⚠');
    const txt=`${o.nom}: `+[pos.length?'✅ топилди: '+pos.map(x=>x.t).join('; '):'✅ таҳлилларда сабаб топилмади',dr.length?'⚠ '+dr.map(x=>x.t).join('; '):'',q.length?'❓ текширилсин: '+q.map(x=>x.t+(x.test?' → '+x.test:'')).join('; '):'',neg.length?'✗ истисно: '+neg.map(x=>x.t).join('; '):''].filter(Boolean).join(' | ');
    W.push({daraja:'ddx',matn:txt});q.forEach(x=>x.test&&TX.push(x.test))}
  if(comp)W.push({daraja:'amber',matn:`Гипотиреоз компенсацияланган (ТТГ ${F(l.tsh)}) — шикоятлар гипотиреоздан эмас: юқоридаги бошқа сабаблар текширилсин, L-тироксин дозасини шу шикоят учун оширманг`})}
function clinX(c,rows){const l=c.lab,W=[],TX=[],DX=[],F={};const tx=symText().toLowerCase();const lines=tx.split(/[\n.;]+/);
  const nl=lines.map(NRM);const has=re=>{const r=new RegExp(NRM(re.source),re.flags);return nl.some(s=>r.test(s)&&!/(йук|эмас)\s*$/.test(s.trim()))};
  const ay=c.jins==='ayol',all=rows.map(r=>r.dori),F1=x=>String(x).replace('.',',');
  /* 5.7: кўп ҳайз (меноррагия) */
  if(ay&&has(/ҳайз[^.;]{0,20}(кўп|узоқ|узун|кучли|7 кундан)|меноррагия|қон кўп кет/)&&!has(/ҳайз[^.;]{0,20}(кам|келмай|йўқ)/)){DX.push({t:`Кўп ва узоқ ҳайз (меноррагия)${l.ferritin!=null&&l.ferritin<30?', темир танқислиги билан':''}`,icd:'N92.0'});TX.push('гинеколог кўриги + кичик чаноқ УЗИ (кўп ҳайз)');W.push({daraja:'info',matn:'Кўп ҳайз — гипотиреоз, миома, полип, коагулопатия сабаб бўлиши мумкин: гинеколог + кичик чаноқ УЗИ; ферритин назорати'})}
  try{ddxNew(c,has,W,TX)}catch(e){}
  /* 5.9.8: мавзу модулларидан */
  try{const M=TZ._mod;if(M){M.w.forEach(t=>W.push({daraja:/^🔴/.test(t)?'red':'amber',matn:t}));M.tx.forEach(t=>TX.push(t));
    {const wv0=parseFloat(String(val('waist')||'').replace(',','.'));if(l.hip&&wv0){const r=Math.round(wv0/l.hip*100)/100,lim=c.jins==='ayol'?0.85:0.9;if(r>=lim)W.push({daraja:'info',matn:`Бел/сон нисбати ${String(r).replace('.',',')} (≥${String(lim).replace('.',',')}) — абдоминал семизлик`})}}
    if(l.acr!=null&&l.acr2!=null){if(l.acr>=3&&l.acr2>=3)W.push({daraja:'info',matn:`Альбуминурия 2 марта тасдиқланган (А/К ${String(l.acr).replace('.',',')} ва ${String(l.acr2).replace('.',',')}) — доимий`});else if(l.acr>=3&&l.acr2<3)W.push({daraja:'info',matn:'А/К 2-ўлчовда меъёр — альбуминурия тасдиқланмади, 3-намуна (3–6 ой ичида)'})}
    if(l.qadam!=null&&l.qadam<7000)W.push({daraja:'info',matn:`Кунлик қадам ~${l.qadam} — мақсад ҳар ҳафта +1000, 7–8 мингга`});
    if(l.dn4!=null)W.push({daraja:'info',matn:`DN4 = ${l.dn4}/10${l.dn4>=4?' — нейропатик оғриқ (≥4)':''}`})}}catch(e){}
  /* 5.9.5: бирлиги бошқа лабораторияники бўлиши мумкин бўлган қийматлар */
  try{const NM={tsh:'ТТГ',ft4:'Эркин Т4',prl:'Пролактин',testo:'Тестостерон',vitd:'25-OH-D',glu:'Глюкоза',hba1c:'HbA1c',ldl:'ЛПНП',cr:'Креатинин',ca:'Кальций',p:'Фосфор',hb:'Гемоглобин',acr:'А/К'};
    for(const k of Object.keys(NM)){const raw=val(k);if(raw==null||String(raw).trim()==='')continue;const v=+String(raw).replace(',','.');if(!isFinite(v))continue;const sh=window.BIRLIK.shubha(k,v);
      if(sh)W.push({daraja:'amber',matn:`${NM[k]} ${String(v).replace('.',',')} — дастур бирлиги ${sh.to}. Лабораторияда ${sh.src} бўлса: ${String(sh.v).replace('.',',')} ${sh.to}. Бирликни текширинг ва катакка тўғрисини ёзинг`})}}catch(e){}
  /* 5.9.1: D3 юқори доза, 25-OH-D меъёрда */
  {const d3=rows.find(r=>/^(d3|vitd|cholecalciferol|vitamin_d)/.test(r.dori));if(d3&&l.vitd!=null&&l.vitd>=30){const y=String(d3.y||'')+' '+String((typeof d3.savdo==='string'?d3.savdo:'')||'');if(/10\s?000|50\s?000|20\s?000/.test(y))W.push({daraja:'info',matn:`D3: 25-OH-D ${F1(l.vitd)} — меъёрда; юқори доза (10 000 МЕ+) 3 ой ичилса 100 нг/мл дан ошиши мумкин. Сақлаш дозаси — 1000–2000 МЕ/кун (танлов шифокорники)`})}}
  /* 5.7: сийдикда лейкоцит; эрталабки кортизол юқори */
  {const ul=otherNum(/сийдик[^\n]{0,40}?лейкоцит[^0-9\n]{0,12}(\d+)/i)??otherNum(/лейкоцит[^0-9\n]{0,12}(\d+)[^\n]{0,25}(сийдик|дона|\/мкл|кўриш)/i);
   if(ul!=null&&ul>=25){W.push({daraja:'amber',matn:`Сийдикда лейкоцит ${ul} — сийдик йўли инфекцияси ёки намуна нотўғри йиғилган: сийганда ачишиш, тез-тез сийиш сўралсин; ўрта порция қайта${ul>=50?' + сийдик экмаси':''}. Шу фонда А/К (альбуминурия) ишончсиз — 1–2 ойда қайта`});TX.push(ul>=50?'сийдик таҳлили қайта (ўрта порция, гигиенадан кейин) + сийдик экмаси':'сийдик таҳлили қайта (ўрта порция, гигиенадан кейин)')}}
  {const co=l.cortisol??otherNum(/(?<!сийдик[^\n]{0,30})кортизол[^0-9\n]{0,20}(\d+[.,]?\d*)/i);if(co!=null&&co>507&&co<2000&&!TZ.sel.includes('addison'))W.push({daraja:'info',matn:`Эрталабки кортизол ${F1(co)} нмоль/л (>507) — кўпинча стресс, КОК, уйқусизлик, семизлик; ташхис эмас. Кушингоид белгилар (қизил кенг стрия, ой юз, проксимал мушак кучсизлиги, гипертензия, гипергликемия) бўлса — 1 мг дексаметазон синамаси`})}
  // аллергия: эшакеми / ангионевротик шиш
  const A0=allergyText();F.angio=A0.angio;F.urt=A0.urt;
  F.herbal=has(/табиб|коктейл|кактейл|ўт-?дори|ут-?дори|травник|детокс|ичак[а-яўқғҳ]*\s[^.;]{0,15}тозала|озиш[^.;]{0,20}(чой|капсула|дори)|китай[^.;]{0,15}(дори|капсула)/);
  if(F.angio||(F.urt&&/аллерг/.test(tx))){
    W.push({daraja:'amber',matn:`⚠ ${F.angio?'Ангионевротик шиш (лаб/кўз шиши)':'Эшакеми'}${F.urt&&F.angio?' + тошма':''} — ҳозир ҳам такрорланяпти: антигистамин ҳар куни (левоцетиризин 5 мг, 2 ҳафтада самара бўлмаса 2–4 баравар), сабаб бўлган маҳсулотлар тўлиқ тўхтатилсин. Тил/томоқ шиши, овоз бўғилиши, нафас қийинлашса — 103. ИАПФ (Диротон, Престариум) берилмайди`});
    TX.push('умумий қон таҳлили (эозинофиллар)','СРБ','ТТГ ва анти-ТПО (сурункали эшакемида)');
    if(F.angio&&!F.urt)TX.push('С4 комплемент (тошмасиз шиш такрорланса)');
    DX.push({t:`${F.angio?'Сурункали эшакеми, ангионевротик шиш билан':'Сурункали эшакеми'} (дастлабки${F.herbal?'; ўсимлик маҳсулотларидан кейин бошланган':''})`,icd:F.angio?'T78.3':'L50.8'});
    if(!all.includes('levocetirizine'))F.addAH=true;
    const nw=rows.filter(r=>!r.davom&&!r.hozir&&!r.tomchi).length;
    if(nw>=3)W.push({daraja:'amber',matn:`Фаол аллергик реакция фонида ${nw} та янги дори бирданига — шиш кучайса, қайси дори сабаблигини билиб бўлмайди. Аввал антигистамин; бошқа дориларни 5–7 кун оралаб биттадан бошлаш тавсия этилади (эслатмада ёзилади)`});F.stagger=nw>=3}
  if(F.herbal){const bp=has(/босим[^.;]{0,25}(кўтарил|кутарил|ошди|ошяпти)|кон босими кут|қон босими кўт/);
    W.push({daraja:'amber',matn:`Табиб/озиш маҳсулотлари ичган — уларда кўпинча сибутрамин (тахикардия${l.pulse>=95?', пульс '+l.pulse:''}, босим кўтарилиши${bp?' — шикоятда бор':''}), сурги ёки гормон (дексаметазон: вазн ортади, тўхтатилгач буйрак усти суст ишлайди) аралашган бўлади. Номи/қутиси сўралсин. ⚠ Стероид гумони бўлса — БИРДАН ТЎХТАТИЛМАСИН (буйрак усти босилган бўлиши мумкин): аввал эрталаб 8:00 да кортизол + АКТГ; паст бўлса — гидрокортизон ёпиғида секин тўхтатилади. Стероид ичаётганда дексаметазон синамаси маъносиз${l.cortisol!=null?`; кортизол ${F1(l.cortisol)} нмоль/л — ${l.cortisol<138?'ПАСТ (эрталаб олинган бўлса; кечки норма пастроқ — олинган вақтини аниқланг): экзоген стероид фонида буйрак усти босилиши эҳтимоли — АКТГ':'норма, лекин тўхтатгандан кейин ҳолсизлик, босим тушиши бўлса — қайта'}`:''}`});
    F.herbalBp=bp}
  else if(l.cortisol!=null&&l.cortisol<138)W.push({daraja:'amber',matn:`Кортизол ${F1(l.cortisol)} нмоль/л паст (эрталаб олинган бўлса) — буйрак усти етишмовчилиги эҳтимоли: АКТГ, натрий, калий; стероид ичганини сўранг`});
  // липидлар ва метаболик синдром
  const hdl=otherNum(/лпвп[^:\d\n]{0,20}:?\s*(\d+[.,]?\d*)/i),tc=otherNum(/умумий холестерин[^:\d\n]{0,15}:?\s*(\d+[.,]?\d*)/i),tg=l.tg!=null?l.tg:otherNum(/триглицерид[^:\d\n]{0,15}:?\s*(\d+[.,]?\d*)/i);
  const wv=parseFloat(String(val('waist')||'').replace(',','.'))||null;F.hdl=hdl;F.tc=tc;
  const ms=[];if(wv&&wv>=(ay?80:94))ms.push(`бел ${wv} см`);if(hdl!=null&&hdl<(ay?1.29:1.03))ms.push(`ЛПВП ${F1(hdl)}`);if(tg!=null&&tg>=1.7)ms.push(`ТГ ${F1(tg)}`);
  if(l.sbp>=130||l.dbp>=85||c.belgi.ag)ms.push('АБ');if((l.glucose!=null&&l.glucose>=5.6)||l.hba1c>=5.7)ms.push('қанд');F.ms=ms;
  if(ms.length>=3)F.metsyn=`Метаболик синдром (IDF: ${ms.join(', ')})`;
  else if(ms.length===2&&tg==null&&TZ.sel.some(x=>/obesity|insulin_resistance/.test(x)))W.push({daraja:'info',matn:`Метаболик синдром мезонлари: ${ms.join(', ')} (2 та) — триглицерид топширилса аниқланади`});
  if(tg==null&&TZ.sel.some(x=>/obesity|insulin_resistance|lipid_liver|masld|diabetes/.test(x)))TX.push('триглицерид');
  if(l.hba1c==null&&TZ.sel.some(x=>/obesity|insulin_resistance|pcos|masld/.test(x)))TX.push('HbA1c');
  // жигар УЗИ
  if(c.qolda['УЗИда жигар ёғланиши'])DX.push({t:`Жигар ёғланиши (МАСЛД), УЗИ бўйича${l.fib4!=null?`, фиброз хавфи ${l.fib4<1.3?'паст':l.fib4<2.67?'ўрта':'юқори'} (FIB-4 ${F1(Math.round(l.fib4*100)/100)})`:''}`,icd:'K76.0'});
  // 4.5.6: киритиш хатолари, ХБК С4–5, ҚД2 эмаслиги эҳтимоли
  {const by=parseInt(val('byear'));if(c.yosh!=null&&(c.yosh>100||c.yosh<1))W.push({daraja:'red',matn:`Ёш ${c.yosh} (туғилган йил ${by||'?'}) — киритишда хато бўлса тузатинг: eGFR, дозалар ва мақсадлар ёшга боғлиқ`})}
  if(l.hba1c>15)W.push({daraja:'amber',matn:`HbA1c ${F1(l.hba1c)}% — жуда юқори (одатда ≤15): лаборатория/киритишни текширинг; ${l.hb!=null&&l.hb<110?'анемия ва ':''}${l.egfr<30?'буйрак етишмовчилигида HbA1c ишончсиз — қанд кундалиги/НМГ':''}`});
  {const bmi=l.bmi||(l.weight&&l.height?l.weight/Math.pow(l.height/100,2):0);
   if(TZ.sel.includes('diabetes_t2')&&l.cpeptid==null&&((bmi&&bmi<18.5)||(l.insulin!=null&&l.insulin<3&&l.glucose>=11))){
     W.push({daraja:'amber',matn:`2-тур учун хос эмас: ${bmi&&bmi<18.5?`ТМИ ${F1(Math.round(bmi*10)/10)} (кам вазн)`:''}${bmi<18.5&&l.insulin<3?', ':''}${l.insulin!=null&&l.insulin<3?`инсулин ${F1(l.insulin)} (паст) қанд ${F1(l.glucose)} да`:''} — инсулин етишмовчилиги: 1-тур/LADA ёки панкреатоген диабет. С-пептид ва анти-GAD; метформин/иНГЛТ2 эмас, инсулин`});TX.push('С-пептид','анти-GAD')}}
  if(l.egfr!=null&&l.egfr<30){const st=l.egfr<15?5:4;
    DX.push({t:`Сурункали буйрак касаллиги (СБК) G${st} (eGFR ${Math.round(l.egfr)} мл/дақ/1,73м²)${st===5?' — терминал босқич':''}`,icd:st===5?'N18.5':'N18.4'});
    W.push({daraja:'amber',matn:`⚠ eGFR ${Math.round(l.egfr)} — СБК G${st}${st===5?': уремия ва гиперкалиемия хавфи — калий, бикарбонат, мочевина бугун; диализ кўрсатмалари бўлмаса ўзимизда даволанади':': ўзимизда буйракни сақлаш режаси'}. Инсулин эҳтиёжи камаяди — бошлаш дозаси 0,1 ЕД/кг, гипо хавфи юқори; метформин, иНГЛТ2 (eGFR<20), сульфонилмочевина мумкин эмас`});
    TX.push('калий, натрий, бикарбонат, мочевина (бугун)','фосфор, кальций, ПТГ','сийдикда альбумин/креатинин','буйрак УЗИ');
    if(l.hb!=null&&l.hb<(ay?120:130))F.renalAn=true}
  // 4.5.3: тери қорайиши + ҳолсизлик/гипотония — буйрак усти етишмовчилиги истисно
  F.addX=has(/(тери|юз|қўл|кафт|милк|бўйин)[^.;]{0,15}(қорай|корай|пигмент)|гиперпигмент|тузга иштиёқ/)&&(has(/ҳолсиз|холсиз|дармонсиз|чарча/)||(l.sbp!=null&&l.sbp<100));
  F.lowBp=l.sbp!=null&&l.sbp<100;
  if(F.addX&&!(TZ.sel.includes('addison')&&l.acth!=null)){const co=l.cortisol;
    W.push({daraja:co!=null&&co<140?'red':'amber',matn:`Тери қорайиши + ҳолсизлик${F.lowBp?` + паст босим (${val('bp')})`:''} — бирламчи буйрак усти етишмовчилиги (Аддисон) истисно қилинсин: эрталабки кортизол (08:00) ва АКТГ бир вақтда, натрий/калий${co!=null?`; кортизол ${F1(co)} нмоль/л — ${co<140?'ПАСТ: Аддисон эҳтимоли юқори, «Аддисон касаллиги» протоколини белгиланг':co<400?'истисно қилмайди (эрталаб олинмаган бўлса ишончсиз): АКТГ ва синактен синамаси':'Аддисон эҳтимоли паст'}`:''}. Тасдиқлангунча вазн туширувчи ва қон босимини туширувчи дори бермаслик`});
    TX.push('эрталабки кортизол (08:00) ва АКТГ (бир вақтда)');if(l.cortisol!=null&&l.cortisol>=140&&l.cortisol<400)TX.push('синактен синамаси (250 мкг) — кортизол 30 ва 60 дақиқада');
    DX.push({t:`Дастлабки: гиперпигментация ва ҳолсизлик${F.lowBp?', гипотония':''} — буйрак усти етишмовчилигига шубҳа (текширувда)`,icd:'E27.4'})}
  else if(F.lowBp&&!TZ.sel.includes('addison')&&has(/ҳолсиз|холсиз|бош айлан/))W.push({daraja:'info',matn:`Босим ${val('bp')} — гипотония: ҳолсизлик сабаби бўлиши мумкин (анемия, суюқлик кам, буйрак усти); эрталабки кортизол`});
  // предиабет HbA1c бўйича, лекин темир танқислиги анемияси — HbA1c сохта юқори
  F.a1cIda=l.hba1c>=5.7&&l.hba1c<6.5&&!(l.glucose>=6.1)&&((l.ferritin!=null&&l.ferritin<30)||(l.hb!=null&&l.hb<(ay?120:130)));
  if(F.a1cIda){W.push({daraja:'amber',matn:`HbA1c ${F1(l.hba1c)}% (чегарада), оч қоринга қанд ${l.glucose!=null?F1(l.glucose):'—'} — нормал; ${l.ferritin<30?'темир танқислиги':'анемия'} HbA1c ни 0,2–0,5% сохта оширади. Предиабет ОГТТ билан тасдиқлансин; дори (метформин) ҳозир шарт эмас`});TX.push('ОГТТ (75 г глюкоза, 0 ва 2 соат)')}
  {const bmi=l.bmi||(l.weight&&l.height?l.weight/Math.pow(l.height/100,2):0);
   if(all.includes('metformin')&&!TZ.sel.some(x=>/diabetes|pcos|gdm/.test(x))&&bmi&&bmi<25)W.push({daraja:'amber',matn:`Метформин: диабет йўқ, ТМИ ${F1(Math.round(bmi*10)/10)} (<25)${F.lowBp?', босим паст':''} — предиабетда биринчи танлов эмас (ADA: ТМИ ≥35, <60 ёш ёки ГҚД анамнези); асосий даво — овқат ва ҳаракат. Вазн туширади ва B12 ни камайтиради`})}
  // ҳайз бузилиши
  if(ay&&has(/цикл[^.;]{0,20}(мунтазам эмас|бузил|кечик)|ҳайз[^.;]{0,20}(бузил|кечик|келмай)|аменорея/)){TX.push('пролактин','ҳомиладорлик тести (ХГЧ)');if((c.yosh||0)>=38)TX.push('ФСГ ва эстрадиол (ҳайзнинг 2–5-куни)')}
  // текширувлар: огоҳлантиришлардан бланкага
  const alp=otherNum(/(?:ишқорий|ишкорий) фосфатаза[^:\d\n]{0,10}:?\s*(\d+[.,]?\d*)/i);
  if(l.vitd!=null&&(l.vitd<10||(l.vitd<20&&alp>ALP_UL)))TX.push('паратгормон (ПТГ)','фосфор');if(alp>ALP_UL)TX.push('ГГТ');if(l.pulse>=100)TX.push('ЭКГ');
  if(c.belgi.ag&&!(l.sbp>=140||l.dbp>=90))TX.push('СМАД ёки уйда 7 кун босим кундалиги');
  if(TZ.sel.includes('nodular_goiter')&&has(/ютиш|бўғил|бугил|босиб тур/)&&!(l.tugun>=30)&&!(l.usi_hajm>=40)){W.push({daraja:'info',matn:!l.tugun?`Ютишда ноқулайлик бор, лекин тугун йўқ ва без ҳажми ${l.usi_hajm!=null?String(l.usi_hajm).replace('.',','):'?'} мл (40 мл дан кичик) — босиш белгиси эҳтимоли паст: қизилўнгач рефлюкси, хавотир («бўғиздаги бўлак» ҳисси); ЛОР/гастроэнтеролог`:`Ютишда ноқулайлик бор, лекин тугунлар кичик (${l.tugun||'?'} мм) — шикоят тугундан бўлиши эҳтимоли паст: без ҳажми (бўлак ўлчамлари), қизилўнгач рефлюкси, хавотир. УЗИ 1 йилда`});F.uzi12=true}
  // ===== 5.0: КЩС (қон газлари) =====
  if(l.ph!=null&&(l.pco2!=null||l.hco3!=null)){F.kshs=true;const ven=/(намуна тури[^:\n]*:\s*веноз|\bveno[zu]s?\b|веноз(?![\/ ]*(ёки|\/)))/i.test(String(val('other')||'')+' '+symText())||(l.po2!=null&&l.po2<50&&!(l.so2>85));
    const ph=ven?l.ph+0.03:l.ph,pc=l.pco2!=null?(ven?l.pco2-5:l.pco2):null,hc=l.hco3!=null?(ven?l.hco3-1.5:l.hco3):(l.be!=null?24+l.be:null);const r2=x=>F1(Math.round(x*10)/10);
    const L2=[],ART=[];let ag=null,agc=null;
    if(l.na!=null&&l.cl!=null&&l.hco3!=null){ag=l.na-l.cl-l.hco3;agc=l.alb!=null?ag+0.25*(40-l.alb):ag;if(ag<4)ART.push(`анион оралиғи ${r2(ag)} — физиологик эмас (меъёр 8–12)`)}
    if(l.po2!=null&&l.so2!=null&&l.po2>5){const S=100/(1+23400/(Math.pow(l.po2,3)+150*l.po2));if(Math.abs(S-l.so2)>25)ART.push(`pO2 ${r2(l.po2)} да сатурация ~${Math.round(S)}% бўлиши керак, ўлчанган ${r2(l.so2)}% — оксиметрия хатоси`)}
    if(l.cl!=null&&l.hco3!=null&&l.cl>106&&l.hco3>28)ART.push('хлор ва HCO3 иккаласи юқори — бир-бирига зид');
    const acid=ph<7.35,alk=ph>7.45,mAc=hc!=null&&hc<22,mAl=hc!=null&&hc>26,rAc=pc!=null&&pc>45,rAl=pc!=null&&pc<35;let X='';
    if(acid&&mAc){const ex=1.5*hc+8;X=`Метаболик ацидоз${agc!=null?(agc>12?`, анион оралиғи юқори (AG ${r2(agc)})`:`, анион оралиғи нормал (AG ${r2(agc)}) — гиперхлоремик`):''}`;
      if(pc!=null){if(pc>ex+2)X+=' + респиратор ацидоз (компенсация етарли эмас — нафас етишмовчилиги?)';else if(pc<ex-2)X+=' + респиратор алкалоз';else X+=', респиратор компенсация етарли'}
      if(agc>12&&hc<24){const dr=(agc-12)/(24-hc);if(dr<1)X+='; дельта <1 — қўшимча нормал AG ацидоз';else if(dr>2)X+='; дельта >2 — қўшимча метаболик алкалоз'}}
    else if(acid&&rAc){const d=pc-40,ac=24+0.1*d,ch=24+0.35*d;X=`Респиратор ацидоз — ${hc!=null&&Math.abs(hc-ch)<Math.abs(hc-ac)?'сурункали (буйрак компенсацияси бор)':'ўткир'}`;if(hc!=null&&hc>ch+3)X+=' + метаболик алкалоз'}
    else if(alk&&mAl){const ex=0.7*hc+21;X='Метаболик алкалоз';if(pc!=null){if(pc>ex+2)X+=' + респиратор ацидоз';else if(pc<ex-2)X+=' + респиратор алкалоз';else X+=', респиратор компенсация етарли'}}
    else if(alk&&rAl){X='Респиратор алкалоз (гипервентиляция: хавотир, оғриқ, гипоксия, ТЭЛА, сепсис)'}
    else if(!acid&&!alk){if(rAc&&mAl)X='pH нормал, pCO2 ва HCO3 иккаласи юқори — компенсацияланган сурункали респиратор ацидоз ёки метаболик алкалоз + гиповентиляция';else if(mAc&&rAl)X=l.be!=null&&l.be<=-3?`pH нормал, HCO3 паст ва BE ${r2(l.be)} — нафас билан компенсацияланган метаболик ацидоз${agc>12?` (AG ${r2(agc)} юқори — кетон, лактат, буйрак)`:' (AG нормал — ич кетиш, буйрак канальча ацидози, NaCl кўп қуйилган)'}`:'pH нормал, HCO3 ва pCO2 иккаласи паст — компенсацияланган (сурункали респиратор алкалоз ёки метаболик ацидоз)';else if(agc>12)X=`pH нормал, лекин анион оралиғи юқори (AG ${r2(agc)}) — яширин метаболик ацидоз эҳтимоли`;else X='Кислота-асос ҳолати нормал'}
    else X=acid?'Ацидемия':'Алкалемия';
    W.push({daraja:ART.length?'amber':(acid||alk)?'amber':'info',matn:`КЩС (${ven?'веноз — артериалга тахминий ўгирилди':'артериал'}): pH ${F1(l.ph)}${l.pco2!=null?`, pCO2 ${r2(l.pco2)}`:''}${l.hco3!=null?`, HCO3 ${r2(l.hco3)}`:''}${l.be!=null?`, BE ${r2(l.be)}`:''}${ag!=null?`, AG ${r2(ag)}`:''}${l.lac!=null?`, лактат ${r2(l.lac)}`:''}${ven?` (артериалга ўгирилса ≈ pH ${F1(Math.round(ph*100)/100)}${pc!=null?`, pCO2 ${r2(pc)}`:''}${hc!=null?`, HCO3 ${r2(hc)}`:''})`:''} → ${X}${ART.length?'. ⚠ ИШОНЧСИЗ: '+ART.join('; ')+' — намунани қайта олинг (жгутсиз, ҳавосиз, 15 дақиқада), артериал ёки капилляр':''}`});
    if(!ART.length&&(acid||alk))DX.push({t:X.replace(/\s*\(.*?\)/g,'').split(';')[0],icd:acid?'E87.2':'E87.3'});
    if(ven&&rAc)TX.push('SpO2 (пульсоксиметр)','артериал газ таҳлили');if(ART.length)TX.push('КЩС қайта (артериал, жгутсиз)','Na, K, Cl, умумий CO2, альбумин (биохимия)');
    const glu=l.glucose??l.glu_gaz,dmK=TZ.sel.some(x=>/^diabetes|gdm/.test(x))||(glu>=11.1),sg=all.some(x=>DMC.SGLT.includes(x))||curFrom(DMRE).some(x=>DMC.SGLT.includes(x));
    if(!ART.length&&dmK&&(ph<7.3||(hc!=null&&hc<18))&&(agc==null||agc>12||l.ket>=3)){const sv=ph<7.0||hc<10?'оғир':ph<7.25||hc<15?'ўрта':'енгил';
      W.push({daraja:'red',matn:`🔴 ${glu!=null&&glu<13.9&&sg?'ЭУГЛИКЕМИК КЕТОАЦИДОЗ (иНГЛТ2 фонида)':'ДИАБЕТИК КЕТОАЦИДОЗ'} эҳтимоли — ${sv} (pH ${F1(l.ph)}, HCO3 ${r2(l.hco3??hc)}${l.ket!=null?`, кетон ${r2(l.ket)}`:', қон кетони ҳозир'}). Шифохона: NaCl 0,9% 1 л 1-соатда, инсулин в/в 0,1 ЕД/кг/соат (K ≥3,5 бўлса), K назорати ҳар 2 соатда${sg?'; иНГЛТ2 дарҳол тўхтатилсин':''}`})}
    if(l.lac>=4||(l.lac>2&&acid&&mAc))W.push({daraja:l.lac>=4&&acid?'red':'amber',matn:`Лактат ${r2(l.lac)} ммоль/л юқори${all.some(x=>DMC.MET.includes(x))&&l.egfr<30?' + метформин ва eGFR <30 — лактат-ацидоз хавфи: метформин тўхтатилсин':''} — сабаби: гипоксия, шок/сепсис, жгут узоқ турган (веноз намунада кўп учрайди)`});
    else if(l.lac>2&&!acid)W.push({daraja:'info',matn:`Лактат ${r2(l.lac)} — енгил юқори, pH нормал: кўпинча жгут/намуна олиш техникаси`})}
  // ===== 5.0: НМГ (Либре) — халқаро консенсус 2019 =====
  if(l.tir!=null||l.tbr!=null||l.gmi!=null){F.cgm={tir:l.tir,tbr:l.tbr,gmi:l.gmi};const hr=(c.yosh||0)>=65||c.belgi.gipo_xavf,tT=hr?50:70,bT=hr?1:4,P=x=>x!=null?F1(x)+'%':'—';
    const sm=`НМГ: TIR ${P(l.tir)} (мақсад >${tT}%), <3,9: ${P(l.tbr)} (<${bT}%)${l.tbr2!=null?`, <3,0: ${P(l.tbr2)} (<1%)`:''}${l.tar!=null?`, >10: ${P(l.tar)}`:''}${l.tar2!=null?`, >13,9: ${P(l.tar2)} (<5%)`:''}${l.gmi!=null?`, GMI ${F1(l.gmi)}%`:''}${l.cv!=null?`, CV ${P(l.cv)} (≤36%)`:''}`;
    W.push({daraja:'info',matn:sm+(l.cgm_act!=null&&l.cgm_act<70?` — ⚠ сенсор фаол вақти ${F1(l.cgm_act)}% (<70%): маълумот ишончсиз, 14 кун тўлиқ`:'')});
    const su=all.filter(x=>DMC.SU&&DMC.SU.includes(x)),ins=all.some(x=>/^insulin/.test(x));
    if(l.tbr>bT||l.tbr2>1){W.push({daraja:su.length||ins?'red':'amber',matn:`НМГ: гипогликемия кўп (<3,9 — ${P(l.tbr)}${l.tbr2!=null?`, <3,0 — ${P(l.tbr2)}`:''}). ${su.length?'Сульфонилмочевина (гликлазид/глимепирид) тўхтатилсин ёки 50% камайтирилсин. ':''}${ins?'Инсулин 10–20% камайтирилсин; тунги гипо бўлса — базал инсулин. ':''}Гипо вақтини графикдан аниқланг`})}
    if(l.tir!=null&&l.tir<tT&&!(l.tbr>bT))W.push({daraja:'amber',matn:`TIR ${P(l.tir)} — мақсаддан паст: даво кучайтирилсин${l.tar2>5?` (>13,9 — ${P(l.tar2)}: овқатдан кейинги ёки тунги юқори қандни графикдан аниқланг)`:''}`});
    if(l.cv>36)W.push({daraja:'amber',matn:`CV ${P(l.cv)} (>36%) — қанд беқарор: овқат/инсулин вақти, укол техникаси (липогипертрофия), гастропарез; 2-турда ҳам инсулин етишмовчилиги (LADA) эҳтимоли`});
    if(l.gmi!=null&&l.hba1c!=null&&Math.abs(l.gmi-l.hba1c)>=0.7)W.push({daraja:'info',matn:`GMI ${F1(l.gmi)}% ва HbA1c ${F1(l.hba1c)}% фарқи ${F1(Math.round(Math.abs(l.gmi-l.hba1c)*10)/10)}% — анемия, СБК, гемоглобинопатия ёки қон қуйиш HbA1c ни бузади; қарорни НМГ бўйича қилинг`});
    if(l.tir==null&&l.gmi==null)TX.push('НМГ ҳисоботи (AGP): TIR, TBR, GMI, CV')}
  // ===== 5.0: паратиреоид — шошилинч ва қўшимча =====
  if(l.ca_misplaced!=null)W.push({daraja:'amber',matn:`Кальций ${F1(l.ca_misplaced)} «умумий кальций» майдонида — бу ионлашган кальций (КЩС) бўлса керак: ионлашган деб баҳоланди (норма 1,15–1,32). Умумий кальцийни алоҳида киритинг`});
  else if(l.ica!=null&&l.ica>=0.9&&l.ica<1.1)W.push({daraja:'amber',matn:`Ионлашган кальций ${F1(l.ica)} — енгил паст (норма 1,15–1,32): умумий Ca, альбумин, магний, ПТГ, D витамин; веноз КЩС да рН га боғлиқ — қайта текширинг`});
  if((l.ica!=null&&l.ica<0.9)||(l.ca_k!=null&&l.ca_k<1.9))W.push({daraja:'red',matn:`🔴 Оғир гипокальциемия (${l.ica!=null?'ион. Ca '+F1(l.ica):'Ca '+F1(l.ca_k)})${c.belgi.tirishish?' + тиришиш':''}: кальций глюконат 10% 10–20 мл в/в 10 дақиқада, кейин томчилаб; ЭКГ (QT), магний`});
  if(l.ca_k>3.0)W.push({daraja:'red',matn:`🔴 Гиперкальциемия ${F1(l.ca_k)} ммоль/л (>3,0): NaCl 0,9% в/в 2–3 л/кун, кальций ва D3 тўхтатилсин, тиазидлар тўхтатилсин; ЭКГ; ПТГ, 25-OH-D, креатинин бугун`});
  if(l.ca_k!=null&&l.ca_k<2.1&&l.ca_k>=1.9&&c.belgi.tirishish)W.push({daraja:'amber',matn:`Гипокальциемия Ca ${F1(l.ca_k)} + тиришиш/увишиш — белгили: кальций ичиш дарҳол; тиришиш давом этса — кальций глюконат 10% в/в, ЭКГ (QT), магний`});
  if(l.ca_k>2.6&&l.pth>=25){const I=[];if(l.ca_k>2.85)I.push('Ca меъёрдан 0,25 дан кўп юқори');if(l.egfr<60)I.push('eGFR <60');if(l.tscore<=-2.5)I.push(`остеопороз (T ${F1(l.tscore)})`);if((c.yosh||99)<50)I.push('50 ёшгача');if(c.belgi.tosh_urat||has(/буйрак(да)? тош|нефролитиаз/))I.push('буйрак тоши');W.push({daraja:I.length?'amber':'info',matn:I.length?`Бирламчи гиперпаратиреоз — операцияга кўрсатма бор (${I.join(', ')}): эндокрин жарроҳ; локализация учун паратиреоид УЗИ + сцинтиграфия (MIBI)`:'Бирламчи гиперпаратиреоз — операция кўрсатмалари (Ca >2,85, eGFR <60, остеопороз, тош, <50 ёш, суткалик Ca >10 ммоль) ҳозирча йўқ: кузатув, суюқлик 2 л'});if(all.includes('d3'))W.push({daraja:'info',matn:'Гиперпаратиреоз + D витамин паст: D3 эҳтиёткорлик билан 1000–2000 МЕ/кун (10 000 эмас), 1 ойда Ca'})}
  if(TZ.sel.includes('parathyroid')||l.pth!=null){if(l.pth!=null&&l.ca==null)W.push({daraja:'amber',matn:'ПТГ кальцийсиз баҳоланмайди — умумий кальций ва альбумин (ёки ионлашган Ca) бир кунда'});
    if(l.ca!=null&&l.alb==null&&(l.ca>2.55||l.ca<2.15))W.push({daraja:'info',matn:'Кальций альбуминсиз — тузатилган Ca ҳисобланмади (альбумин паст бўлса Ca сохта паст)'});
    if(l.ca_k>2.6&&l.pth>=25&&(c.yosh||99)<40)TX.push('суткалик сийдикда кальций ва Ca/Cr клиренс нисбати (<0,01 — оилавий гипокальциурик гиперкальциемия)');
    if(/литий|гидрохлоротиазид|гипотиазид|индапамид|арифон|нолипрел/i.test(symText()))W.push({daraja:'amber',matn:'Тиазид/литий кальций ва ПТГ ни оширади — 2–3 ой тўхтатиб қайта текширилсин (иложи бўлса)'})}
  // ===== 5.0: саркопения — дифференциал ташхис =====
  if(TZ.sel.includes('sarcopenia')||c.belgi.mushak_kam){const D2=[],dm=TZ.sel.some(x=>/^diabetes_t[12]$/.test(x)),uz=c.jins==='ayol'?5.7:7.0;
    if(dm&&(l.hba1c>10||l.glucose>15||has(/озиб|озяпти|вазн[^.;]{0,15}(тушди|камайди)/)))D2.push('қанд юқори + озиш — инсулин етишмовчилиги мушакни «эритади» (катаболизм): инсулин кечиктирилмасин; С-пептид, анти-GAD (LADA)');
    if(dm&&has(/сон[^.;]{0,20}(оғри|кучсиз|ингичка)|бир оёқ|ўтирган жойдан туролмай|зинадан чиқолмай|оёқнинг юқори/))D2.push('диабетик амиотрофия (сон мушаклари оғриқ ва кучсизлиги, кўпинча бир томонда, озиш билан) — невролог, ЭНМГ; асосий даво — қандни нормаллаш, оғриқ учун дулоксетин/прегабалин');
    if(all.includes('statin')||/розувастатин|аторвастатин|крестор|роксера|липримар/i.test(symText()))D2.push(`статин миопатияси${l.ck!=null?` (КФК ${l.ck})`:' — КФК текширилсин'}`);
    if(l.tsh>10)D2.push(`гипотиреоз миопатияси (ТТГ ${F1(l.tsh)})`);if(l.tsh!=null&&l.tsh<0.1)D2.push('тиреотоксик миопатия');
    if(l.k<3.5)D2.push(`гипокалиемия (K ${F1(l.k)})`);if(l.phos<0.8)D2.push(`гипофосфатемия (P ${F1(l.phos)})`);if(l.mg<0.7)D2.push(`гипомагниемия (Mg ${F1(l.mg)})`);
    if(l.vitd<20)D2.push(`D витамин танқислиги / остеомаляция (25-OH-D ${F1(l.vitd)}) — проксимал кучсизлик`);if(l.pth>65)D2.push('гиперпаратиреоз');
    if(c.belgi.uzoq_steroid)D2.push('стероид миопатияси');if(l.egfr<30)D2.push('уремик миопатия, кам оқсилли парҳез');if(l.cortisol!=null&&l.cortisol<140)D2.push('буйрак усти етишмовчилиги');
    if(l.ck>1000)D2.push(`КФК ${l.ck} — яллиғланишли миозит ёки рабдомиолиз: ревматолог/невролог, миозит антитаналари`);
    if(c.belgi.parhez_qattiq)D2.push('қаттиқ парҳез — оқсил камлиги');
    if(has(/макроглосс|тил[^.;]{0,10}катталаш|икки қўлда[^.;]{0,20}увиш|карпал|нефротик|оқсил кўп/))D2.push('амилоидоз белгилари бор — ЭКГ (паст вольтаж), ЭхоКГ (девор қалин), сийдик ва қонда эркин енгил занжирлар (иммунофиксация)');
    W.push({daraja:D2.length?'amber':'info',matn:`Мушак камайиши — сабабини излаш${D2.length?': '+D2.join('; '):': КФК, ТТГ, K, P, Mg, 25-OH-D, кортизол, альбумин, СРБ'}. Мушак амилоидози жуда кам учрайди — фақат макроглоссия, икки томонлама карпал канал, оқсил кўп, юрак девори қалинлиги бўлса изланади`});
    W.push({daraja:'info',matn:`Саркопения дастури: куч машқи ҳафтада 2–3 марта (ўтириб-туриш, эспандер, зинапоя), оқсил ${l.egfr<30?'0,6–0,8 г/кг (eGFR <30) + кетоаналоглар':'1,2–1,5 г/кг/кун, ҳар овқатда 25–30 г'}${l.weight?` (≈${Math.round(l.weight*(l.egfr<30?0.8:1.2))}–${Math.round(l.weight*(l.egfr<30?0.8:1.5))} г)`:''}; D витамин ≥30 нг/мл; 3 ойда InBody ва қўл кучи`});
    if(all.some(x=>/^(semaglutide|tirzepatide)$/.test(x)))W.push({daraja:'amber',matn:'Мушак кам + ГПП-1/тирзепатид: йўқотилган вазннинг 25–40% мушак бўлиши мумкин — оқсил 1,2–1,5 г/кг ва куч машқи шарт, 3 ойда InBody (мушак кг); мушак тушса — доза оширилмайди'});
    if(all.some(x=>DMC.SGLT.includes(x))&&((l.bmi||0)<22||(c.yosh||0)>=75))W.push({daraja:'amber',matn:'Мушак кам, ТМИ паст/кекса + иНГЛТ2: калория ва мушак йўқотиш, кетоз хавфи — эҳтиёт, вазн ва кетон назорати'});
    if(l.smi!=null&&l.smi<uz||c.belgi.mushak_kam)TX.push('цистатин C (мушак кам — креатинин eGFR ни ошириб кўрсатади)');
    if(l.grip==null)TX.push('қўл кучи (динамометр)');if(l.chair5==null)TX.push('5 марта стулдан туриш вақти');if(l.smi==null)TX.push('InBody (SMI)');if(l.ck==null)TX.push('КФК')}
  // 4.8: ЗГТ хавфсизлиги — якуний қаторлар бўйича
  {const E=['estradiol_mht','estradiol_tab','femoston_110','femoston_conti','tibolone'].filter(x=>all.includes(x)),PG=all.includes('progesterone')||all.some(x=>/^femoston/.test(x))||all.includes('tibolone');
   if(E.length>1)W.push({daraja:'red',matn:`Иккита ЗГТ препарати бирга (${E.map(x=>(DR[x].bemor||{}).savdo||DR[x].nomi).join(' + ')}) — биттаси қолдирилсин`});
   if(E.some(x=>/^estradiol/.test(x))&&!PG&&c.belgi.bachadon!==false)W.push({daraja:c.belgi.bachadon?'red':'amber',matn:'Эстроген прогестагенсиз — бачадон сақланган бўлса эндометрий гиперплазияси/саратон хавфи: Утрожестан қўшилсин ёки Фемостон. Бачадон олинган бўлса — шикоятга ёзинг'});
   if(c.belgi.bachadon===false&&!c.belgi.endometrioz&&(all.includes('progesterone')||all.some(x=>/^femoston/.test(x)))&&!(TZ.mho||{}).endo)W.push({daraja:'amber',matn:'Бачадон олинган — прогестаген керак эмас (эндометриоз бўлмаса): фақат эстроген сут бези учун хавфсизроқ'});
   if(all.includes('estradiol_tab')&&(((l.bmi||(l.weight&&l.height?l.weight/Math.pow(l.height/100,2):0)))>=30||c.belgi.chekadi||c.belgi.tvt_anamnez))W.push({daraja:'amber',matn:'Эстроген таблетка: ТМИ ≥30/чекиш/тромбоз хавфи — Лензетто спрей афзал, у тромб хавфини оширмайди'});
   if(all.includes('tibolone')&&(c.yosh||0)>=60)W.push({daraja:'amber',matn:'Тиболон 60 ёшдан кейин — инсульт хавфи ортади'});
   if(E.length&&(c.yosh||0)>0&&(c.yosh||0)<45&&!c.belgi.jarrohlik_menopauza&&!TZ.sel.includes('menopause'))W.push({daraja:'amber',matn:'45 ёшгача ЗГТ — эрта менопауза тасдиқланганми (ФСГ ×2)?'});
   if(E.length)TX.push('маммография ёки сут бези УЗИ');if(E.length&&c.belgi.bachadon!==false)TX.push('кичик чаноқ УЗИ (эндометрий)')}
  // 4.7: юракда оғриқ
  if(has(/(юра[кг]|кўкра[кг]|юрак соҳа)[^.;]{0,20}(оғри|санч|сиқил|ачиш|оғир)|стенокард|кардиалг/)){F.chest=true;const kj=c.belgi.jarrohlik_menopauza&&(c.yosh||99)<50;
    W.push({daraja:'amber',matn:`Юракда оғриқ — тавсифи аниқлансин: зўриқишда пайдо бўлиб, дам олганда 5–10 дақиқада ўтадими (стенокардия) ёки тинч ҳолатда санчиб, узоқ давом этадими (кардиалгия, хавотир, тиреотоксикоз, анемия). ЭКГ — бугун. Оғриқ 15 дақиқадан узоқ, совуқ тер, нафас қисиши билан бўлса — 103, тропонин${kj?'. Тухумдонлар эрта олинган — юрак-қон томир хавфи ортган: липидлар, босим, ЗГТ масаласи':''}`});
    TX.push('ЭКГ','липидлар','умумий қон таҳлили');if(l.tsh==null)TX.push('ТТГ')}
  // 4.7: жарроҳлик менопаузаси
  if(ay&&c.belgi.jarrohlik_menopauza){const y=c.yosh||0;
    if(y&&y<50)W.push({daraja:'info',matn:`${y} ёшда тухумдонлар олинган (жарроҳлик менопаузаси) — эстроген бирданига тушади: қизиш, асабийлик, уйқусизлик, вазн ортиши (қорин соҳасига), суяк ва юрак хавфи. Қарши кўрсатма бўлмаса ЗГТ тавсия этилади — камида 51 ёшгача${c.belgi.bachadon===false?'; бачадон йўқ — фақат эстроген, прогестерон керак эмас':''}`});
    TX.push('ФСГ ва эстрадиол','денситометрия (DXA)','маммография ёки сут бези УЗИ','липидлар');if(l.vitd==null)TX.push('25-OH-D');
    if(has(/кг[^.;]{0,25}(семир|ортди|кўпайди|қўшилди)|семир[^.;]{0,25}кг/))W.push({daraja:'info',matn:'Вазн операциядан кейин ортган — эстроген танқислиги ёғни қоринга йиғади ва иштаҳани оширади. ЗГТ вазнни ўзи туширмайди, лекин қизиш ва уйқусизлик йўқолса, парҳез ва ҳаракатга риоя қилиш осонлашади'})}
  // 4.7: қизиш + буқоқ/хавотир → аввал тиреотоксикоз истисно
  if(ay&&has(/қизиш|қизиб кет|қизийди|иссиқ (бос|кел)|прилив/)&&l.tsh==null){W.push({daraja:has(/буқоқ|зоб|асабий|юрак тез|қалтира|озиб|озяпти/)?'amber':'info',matn:`Қизиш${has(/асабий|юрак тез|хавотир/)?', асабийлик':''} тиреотоксикозда ҳам бўлади${has(/буқоқ|зоб/)?' (буқоқ анамнези бор)':''} — ЗГТ дан олдин ТТГ ва эркин Т4`});TX.push('ТТГ','эркин Т4')}
  if(has(/буқоқ|зоб|қалқонсимон/)&&l.tsh==null){TX.push('ТТГ','эркин Т4','анти-ТПО','қалқонсимон без УЗИ')}
  return {W,TX:[...new Set(TX)],DX,F}}

function compute(){
  Object.entries(EXCL).forEach(([k,v])=>{if(TZ.sel.includes(k))TZ.sel=TZ.sel.filter(x=>!v.includes(x))});
  if(TZ.belgi.homilador)TZ.sel=TZ.sel.filter(x=>!['obesity','insulin_resistance','menopause'].includes(x));
  const c=ctx();const p=T.buildPlan(TP,TD,c);/* 5.31 */TZ._ivIron=((p.dorilar||[]).some(d=>d.dori==='iron_iv')&&!TZ.off.iron_iv)||!!(TZ.on&&TZ.on.iron_iv);/* 5.28 */if((p.tashxislar||[]).some(t=>t.protokol==='thyroiditis_sat'))p.tashxislar=p.tashxislar.filter(t=>!(t.protokol==='thyrotox'&&/E06\.1/.test(t.mkb||'')));
  // 5.1: даво фонидаги гипотиреоз/тиреотоксикоз — компенсация даражаси ва АИТ
  /* 5.18.9: А/К ишончсиз (лейкоцитурия ёки ҳисоб мос эмас) ва eGFR ≥60 — нефропатия ташхиси қўйилмайди */
  try{const L=c.lab;if(L.acr!=null&&L.acr<30&&!(L.egfr<60)&&albIshonchsiz()&&!(c.qolda['СБК аввал тасдиқланган (нефролог)'])){const n=(p.tashxislar||[]).length;p.tashxislar=(p.tashxislar||[]).filter(t=>t.protokol!=='dm_nephropathy');if(p.tashxislar.length<n)TZ._acrNote=`Сийдик А/К ${String(L.acr).replace('.',',')} — ишончсиз (лейкоцитурия ёки микроальбумин/креатинин ҳисоби мос эмас): нефропатия ташхиси қўйилмади. Сийдик инфекцияси истисно қилингач, эрталабки сийдикда А/К қайта`;else TZ._acrNote=null}else TZ._acrNote=null}catch(e){TZ._acrNote=null}
  (p.tashxislar||[]).forEach(t=>{const L=c.lab,f=x=>String(x).replace('.',',');
    if(t.protokol==='dm_nephropathy'&&!/нефролог хулосаси/.test(t.matn)&&(L.egfr!=null||L.acr!=null||L.a_kat)){const e=L.egfr,a=L.acr;const G=e==null?null:e>=90?'1':e>=60?'2':e>=45?'3а':e>=30?'3б':e>=15?'4':'5';const A=a!=null?(a<3?'1':a<=30?'2':'3'):(L.a_kat?String(L.a_kat):null)/* 5.19.3 */;
      const ad=a==null?'':a<3?'нормал':a<=30?'ўртача ошган':'кескин ошган';const conf=(c.qolda['СБК аввал тасдиқланган (нефролог)']||c.qolda['ХБК аввал тасдиқланган (нефролог)'])||/такрор|2 марта|тасдиқланган/i.test(String(val('other')||''));
      t.matn=`Диабетик нефропатия — сурункали буйрак касаллиги (СБК) ${G?'G'+G:''}${A?' A'+A:''} (eGFR ${e!=null?e:'—'} мл/дақ — ${e==null?'':e>=90?'фильтрация нормал':e>=60?'енгил пасайган':'пасайган'}${a!=null?`; альбуминурия А/К ${f(a)} мг/ммоль — ${ad}`:L.a_src==='pcr'?`; протеинурия: оқсил/креатинин ${f(L.pcr)} мг/ммоль — ${L.a_kat===1?'нормал':L.a_kat===2?'ўртача ошган':'кескин ошган'}`:L.a_src==='p24'?`; суткалик оқсил ${f(L.p24)} мг — ${L.a_kat===1?'нормал':L.a_kat===2?'ўртача ошган':'кескин ошган'}`:''})${!conf&&((a!=null&&a>=3)||(a==null&&L.a_kat>=2))&&(e==null||e>=60)?' — дастлабки: 3–6 ойда А/К яна 2 марта, 3 тадан 2 тасида ошган бўлса тасдиқланади':''}`;
      t.mkb=String(t.mkb||'').replace(/N18\.\d/,'N18.'+(G?G.replace(/[аб]/,'')[0]:'9'));
      /* 5.24б: eGFR йўқ ва альбуминурия тасдиқланмаган — СБК ташхиси эмас (KDIGO: >3 ой) */if(e==null&&!conf&&!c.qolda['СБК аввал тасдиқланган (нефролог)']){t.matn=`Альбуминурия А${A||'?'}${a!=null?` (А/К ${f(a)} мг/ммоль)`:''} — бир марталик натижа${albIshonchsiz()?', ишончсиз':''}; диабетик нефропатияга шубҳа. Тасдиқлаш: 3–6 ойда А/К яна 2 марта ва қон креатинини (eGFR)`;t.mkb='R80'}}
    if(t.protokol==='thyroid_hypo'&&/ўрин босувчи даво фонида/.test(t.matn)){const ts=L.tsh;const k=ts==null?'':ts<0.1?', медикаментоз тиреотоксикоз (доза ортиқча)':ts<0.4?', ТТГ пасайган (доза бир оз ортиқча)':ts<=4?', компенсация':ts<=10?', субкомпенсация':', декомпенсация';
      t.matn=t.matn.replace(/\s*\(ТТГ\s*\)$/,'').replace(/ фонида/,' фонида'+k);if(L.anti_tpo>34&&!/^Операциядан/.test(t.matn))t.matn='Аутоиммун тиреоидит. '+t.matn}
    if(t.protokol==='thyrotox'&&/тиреостатик даво фонида/.test(t.matn)){const ts=L.tsh;const k=ts==null?'':ts<0.1?' — тиреотоксикоз сақланмоқда':ts<=4?` — эутиреоз (ТТГ ${f(ts)})`:` — медикаментоз гипотиреоз (ТТГ ${f(ts)})`;t.matn+=k}
    /* 5.12.2: тиреотоксикоз — Грейвс (рТТГ+), АИТ; гипотиреоз ва «эутиреоз» сўзлари ТТГ паст бўлса чиқмайди */
    const tlow=TZ.sel.includes('thyrotox')||(L.tsh!=null&&L.tsh<0.4),tr=L.trab!=null?L.trab:otherNum(/(?:рттг|trab|ттг\s*рецептор)[^:\d\n]{0,25}:?\s*(\d+[.,]?\d*)/i);
    if(t.protokol==='thyrotox'&&tr!=null&&tr>1.5&&!/Грейвс/.test(t.matn)){t.matn=t.matn.replace(/^Тиреотоксикоз/,`Грейвс касаллиги (диффуз токсик буқоқ, рТТГ га антитело ${f(tr)})`)/* 5.16.0: Грейвсда анти-ТПО юқори бўлиши табиий — «АИТ белгилари» алоҳида ёзилмайди */;t.mkb=String(t.mkb||'').replace(/E05\.\d/,'E05.0')}
    if(t.protokol==='thyroid_hypo'&&tlow&&!(L.tsh>4)&&!/ўрин босувчи даво/.test(t.matn)&&!(()=>{try{return textDrugs().some(x=>/^(levothyroxine|lt4_lt3)$/.test(x.id))}catch(e){return false}})()){t.matn=`Аутоиммун тиреоидит${L.anti_tpo>34?' (анти-ТПО '+f(L.anti_tpo)+')':''}`;t.mkb='E06.3'}
    if(t.protokol==='nodular_goiter'&&tlow)t.matn=t.matn.replace(/,\s*эутиреоз/,'');
    {const U=window.TIROID_USI;if(t.protokol==='nodular_goiter'&&U&&U.hajm!=null&&U.hajm>(c.jins==='erkak'?25:18)&&/^Тугунли буқоқ/.test(t.matn))t.matn=t.matn.replace(/^Тугунли буқоқ\s*\(/,`Диффуз-тугунли буқоқ (ҳажм ${String(U.hajm).replace('.',',')} мл, `).replace(/^Тугунли буқоқ(?!\s*\()/,`Диффуз-тугунли буқоқ (ҳажм ${String(U.hajm).replace('.',',')} мл)`)}/* 5.14: УЗИ хулосаси билан бир хил ном */
    /* 5.12.3: G93.3 — бошқа сабаблар истисно қилинмагунча «Дастлабки» */
    if(/^G93\.3/.test(t.mkb||'')&&!/^Дастлабки/.test(t.matn)){const m=[];if(L.tsh==null)m.push('ТТГ');if(L.hb==null)m.push('гемоглобин');if(L.ferritin==null&&L.ferr==null)m.push('ферритин');if(L.glucose==null&&L.glu==null&&L.hba1c==null)m.push('қанд/HbA1c');if(L.phq2>=3)m.push(`депрессия (PHQ-2 ${L.phq2})`);if(L.gad2>=3)m.push(`хавотир (GAD-2 ${L.gad2})`);
      if(m.length)t.matn='Дастлабки: '+t.matn.replace(/\s*\(FSS\s*(балл)?\s*\)/,'')+' — истисно қилинмаган: '+m.join(', ')}});
  /* 5.24.1в: 1-тур диабетда асорат кодлари E10.x */try{const T=p.tashxislar||[];if(T.some(t=>/^E10/.test(String(t.mkb||''))))T.forEach(t=>{if(/E11\.[2-9]/.test(String(t.mkb||'')))t.mkb=String(t.mkb).replace(/E11\.([2-9])/g,'E10.$1')});const m=T.find(t=>/^E10\.9/.test(String(t.mkb||'')));if(m){const cs=[...new Set(T.filter(t=>t!==m).map(t=>(String(t.mkb||'').match(/E10\.[2-6]/)||[])[0]).filter(Boolean))];if(cs.length)m.mkb=String(m.mkb).replace(/E10\.9/,cs.length===1?cs[0]:'E10.7')}}catch(e){}
  /* 5.24б: нефропатия тасдиқланмаган (R80) бўлса — диабет коди E11.2 эмас: асоратлар бўйича E11.9 / E11.x / E11.7 */try{const T=p.tashxislar||[];const m=T.find(t=>t.protokol==='diabetes_t2'&&/(^|\s)E11\.2(\b|$)/.test(String(t.mkb||'')));if(m&&!T.some(t=>t!==m&&/N18|E11\.2/.test(String(t.mkb||'')))){const cs=[...new Set(T.filter(t=>t!==m).map(t=>(String(t.mkb||'').match(/E11\.[3-6]/)||[])[0]).filter(Boolean))];m.mkb=String(m.mkb).replace(/E11\.2/,cs.length===0?'E11.9':cs.length===1?cs[0]:'E11.7')}}catch(e){}
  {const gr=p.tashxislar.find(t=>t.protokol==='thyrotox'&&/аутоиммун тиреоидит белгилари/.test(t.matn)),i=p.tashxislar.findIndex(t=>t.protokol==='thyroid_hypo'&&/^Аутоиммун тиреоидит( \(|$)/.test(t.matn));if(gr&&i>=0)p.tashxislar.splice(i,1)}
  /* 5.13: ЭНМГ натижаси полинейропатия ташхисига */
  {const EX=exFind(c);if(EX.enmg){const n=p.tashxislar.find(t=>/полинейропат|нейропатия/i.test(t.matn))||p.tashxislar.find(t=>/^(G63|G62)/.test(t.mkb||''));if(n&&!/ЭНМГ/.test(n.matn))n.matn+=`; ЭНМГ: ${EX.enmg.ax?'аксонал':''}${EX.enmg.ax&&EX.enmg.dm?' ва ':''}${EX.enmg.dm?'демиелинизацияли':''} зарарланиш${EX.enmg.sev?', оғир':''}${EX.enmg.bad?' (хулоса ишончсиз — қайта ЭНМГ)':''}`}}
  const dxs=[...p.tashxislar,...TZ.dx.map(x=>({matn:x.t,mkb:x.icd,qolda:true}))];
  const dxt=dxs.map(t=>t.matn+' '+(t.mkb||'')).join(' | ');
  let rows=p.dorilar.filter(d=>!TZ.off[d.dori]);
  // вазн камайтириш йўли
  let oz=null;if(TZ.sel.includes('obesity')){oz=ozRec(c);const pg=prevDrugs().map(d=>(d.inn+' '+(d.savdo||'')).toLowerCase()).join(' ');
    const prevCh=/тирзепат|седжаро|мунджаро|тирзетта/.test(pg)?'tirz':/семаглут|оземпик|орсема|семавик|велгия|квинсента/.test(pg)?'sema':null;
    if(prevCh&&!TZ.oz){oz.prev=prevCh;oz.t='олдинги даво давом эттирилмоқда'+(oz.id!==prevCh?'; бошқа вариант: '+OZ[oz.id].t.replace(/^\S+\s/,'').toLowerCase():'')}
    const ch=TZ.oz||prevCh||oz.id;oz.ch=ch;const dm=TZ.sel.includes('diabetes_t2');
    const glp=/^(semaglutide|tirzepatide)$/;
    if(ch==='turmush'||ch==='tabletka'){if(!dm)rows=rows.filter(r=>!glp.test(r.dori)&&r.dori!=='udca');else{/* 5.19.0: диабетда ҳам — шифокор вазн учун «уколсиз/турмуш» танласа, ГПП-1 фақат қанд зинапоясида танланган бўлса қолади */const RX=Array.isArray(TZ.rx&&TZ.rx.dm)?TZ.rx.dm:[];rows=rows.filter(r=>!(glp.test(r.dori)&&!r.hozir&&!RX.includes(r.dori)))}}
    if(ch==='tabletka'){const l=c.lab,ay=c.jins==='ayol',add=(id,a)=>{if(DR[id]&&!TZ.off[id]&&!rows.some(r=>r.dori===id))rows.push({dori:id,nomi:DR[id].nomi,asosiy:!!a,protokol:'obesity'})}/* 5.23: белгиси олинган дори қайтмайди */;
      const ir=(l.homa_ir>2.7)||(l.hba1c>=5.7)||(l.glucose>=5.6)||['insulin_resistance','pcos','diabetes_t2'].some(x=>TZ.sel.includes(x));
      if(ir&&!(l.egfr<30))add('metformin',true);                       // исботланган: −2–3 кг, диабет олдини олади
      add('psyllium',!ir);                                             // клетчатка: тўйиш, қанд ва холестерин
      if(!c.belgi.homilador&&!c.belgi.emizish&&(ir||l.ldl>=3||l.tg>=1.7||TZ.sel.includes('masld')||TZ.sel.includes('lipid_liver')))add('berberine');
      if(ay&&ir&&(TZ.sel.includes('pcos')||c.belgi.sikl_buzilgan))add('myo_inositol')}
    if(ch==='sema'||ch==='tirz'){const want=ch==='sema'?'semaglutide':'tirzepatide',other=ch==='sema'?'tirzepatide':'semaglutide';
      rows=rows.filter(r=>r.dori!==other);if(!TZ.off[want]&&!rows.some(r=>r.dori===want))rows.push({dori:want,nomi:DR[want].nomi,asosiy:true,protokol:'obesity'})}}
  // 4.4: қанд дорилари — даво зинапояси (протоколдаги қанд дорилари ўрнига танланганлари)
  const rx={};
  if(TZ.sel.includes('diabetes_t2')&&!TZ.sel.includes('diabetes_t1')){const rec=dmRec(c,dxt);let ch=TZ.rx.dm||rec.ids;/* 5.23: вазн учун тирзепатид/семаглутид танланса — қанд зинапоясидаги бошқа инкретин унга алмашади (иккаласи бирга эмас) */if(!TZ.rx.dm&&TZ.oz==='tirz'&&ch.includes('semaglutide'))ch=ch.map(x=>x==='semaglutide'?'tirzepatide':x);else if(!TZ.rx.dm&&TZ.oz==='sema'&&ch.includes('tirzepatide'))ch=ch.map(x=>x==='tirzepatide'?'semaglutide':x);rx.dm={rec,ch};
    const glpCh=ch.some(x=>DMC.GLP.includes(x));
    rows=rows.filter(r=>!DMSET.has(r.dori)||(r.protokol==='obesity'&&/^(semaglutide|tirzepatide)$/.test(r.dori)&&!glpCh));
    ch.forEach(id=>{if(DR[id]&&!rows.some(r=>r.dori===id))rows.push({dori:id,nomi:DR[id].nomi,asosiy:true,protokol:'diabetes_t2',dm:true})})}
  // 4.4: эрекция ва тестостерон
  if(TZ.sel.includes('male_hypogonadism')&&c.jins!=='ayol'){const rec=edRec(c);const ch=TZ.rx.ed||rec.ids;rx.ed={rec,ch};
    rows=rows.filter(r=>!EDSET.has(r.dori)||(r.protokol&&r.protokol!=='male_hypogonadism'));
    ch.forEach(id=>{if(DR[id]&&!rows.some(r=>r.dori===id))rows.push({dori:id,nomi:DR[id].nomi,asosiy:true,protokol:'male_hypogonadism',ed:true})})}
  // 4.8: климакс — ЗГТ йўли
  if(TZ.sel.includes('menopause')&&c.jins!=='erkak'){const rec=mhRec(c);const ch=TZ.rx.mh||rec.ids;rx.mh={rec,ch};
    rows=rows.filter(r=>!MHSET.has(r.dori)||(r.protokol&&r.protokol!=='menopause'));
    ch.forEach(id=>{if(DR[id]&&!rows.some(r=>r.dori===id))rows.push({dori:id,nomi:DR[id].nomi,asosiy:true,protokol:'menopause',mh:true})})}
  const nod=TZ.sel.includes('nodular_goiter')?nodRec(c):null;
  // алмаштириш (масалан: дапаглифлозин → эмпаглифлозин)
  rows=rows.map(r=>{const a=TZ.alt[r.dori];return a&&DR[a]&&!rows.some(x=>x.dori===a)?{...r,dori:a,nomi:DR[a].nomi,sxema:DR[a].odatiy_sxema,alt_from:r.dori}:r});
  p.ochiq.filter(d=>TZ.on[d.dori]).forEach(d=>rows.push({...d,qolda:true}));
  TZ.extra.forEach(id=>{if(!rows.some(r=>r.dori===id))rows.push({dori:id,nomi:DR[id].nomi,sxema:DR[id].odatiy_sxema,qolda:true,extra:true})});
  {TZ._planAdd=[];TZ._planFree=[];try{const PD=planDrugs();/* 5.15.9: шифокор ёзган (базада йўқ) дори шу синфдаги автомат дорининг ўрнини олади — иккаласи бирга чиқмайди */
    const CLS=[[/темир|желез|ферр|ferr|iron/i,/^iron_oral$/],[/амоксицил|азитромиц|кларитромиц|цефтриакс|цефиксим|цефурокс|левофлокс|ципрофлокс|доксицик|антибиот/i,/^(amoxiclav|levofloxacin|azithromycin|ciprofloxacin)$/],[/кальций|calci/i,/^calcium_d3$/],[/витамин d|витамин д|холекальц|аквадетрим|вигантол|девит/i,/^d3$/]];
    PD.free.forEach(nm=>CLS.forEach(([re,ids])=>{if(re.test(nm))rows=rows.filter(r=>!(ids.test(r.dori)&&!r.qolda))}));
    PD.ids.forEach(id=>{if(TZ.off[id]||rows.some(r=>r.dori===id))return;rows.push({dori:id,nomi:DR[id].nomi,sxema:DR[id].odatiy_sxema,qolda:true,extra:true,reja:true});TZ._planAdd.push(DR[id].nomi)});TZ._planFree=PD.free}catch(e){}}
  let htn=null;if(TZ.sel.includes('hypertension')){const rec=htnRec(c,dxt);const ph=prevHtnIds();const ch=TZ.htn||(ph.length?ph:rec.ids);if(ph.length&&!TZ.htn)rec.t='олдинги босим дориси давом эттирилди (мақсадда бўлмаса — тавсияга қайтаринг) · '+(rec.t||'');htn={rec,ch};
    if(ch.some(x=>HC.ACE.test(x)||HC.ARB.test(x)))rows=rows.filter(r=>r.dori!=='acei_arb');
    if(ch.some(x=>HC.CCB.test(x)))rows=rows.filter(r=>r.dori!=='amlodipine');
    ch.forEach(id=>{if(DR[id]&&!rows.some(r=>r.dori===id))rows.push({dori:id,nomi:DR[id].nomi,asosiy:true,protokol:'hypertension',htn:true})})}
  {const A=allergyText();if((A.angio||(A.urt&&/аллерг|эшакеми|крапивниц/i.test(symText())))&&DR.levocetirizine&&!TZ.off.levocetirizine&&!rows.some(r=>/^(levocetirizine|hydroxyzine)$/.test(r.dori)))rows.unshift({dori:'levocetirizine',nomi:DR.levocetirizine.nomi,asosiy:true,protokol:'',allergy:true})}
  /* 5.9.3: дулоксетин + тиоктик кислота бўлса Мильгамма фақат B12 паст (<300) бўлса — 3 та дори бирга бўлмасин */
  if(rows.some(r=>r.dori==='neuropathic_pain')&&rows.some(r=>r.dori==='thioctic_acid')&&!(c.lab.b12!=null&&c.lab.b12<300))rows=rows.filter(r=>r.dori!=='milgamma'&&!/^t_milgamma/.test(r.tid||''));
  if(c.belgi.glp1_mumkin_emas)rows=rows.filter(r=>!/^(semaglutide|tirzepatide|liraglutide|insulin_glp1|saxenda)$/.test(r.dori));
  /* 5.17.5: Кушинг гумонида ГПП-1 ўзи қўшилмайди (шифокор қўлда қўшса — қолади) */try{if(specFlags(c).cush)rows=rows.filter(r=>r.qolda||r.extra||!/^(semaglutide|tirzepatide|liraglutide|insulin_glp1|saxenda)$/.test(r.dori))}catch(e){}
  /* 5.9.2: анамнездаги қанд дорилари билан мослаштириш — синф такрорланмасин */
  try{const td=textDrugs().map(x=>x.id),SG1=['sglt2','empagliflozin'],SGC=['met_dapa','met_empa'],GLP=['semaglutide','tirzepatide','insulin_glp1'];
    /* 5.18.9: шифокор зинапояда ўзи танлаган бўлса (TZ.rx.dm) — унинг танлови устун: Дапамет метформинга айланмайди, олиб ташланган ҳозирги дори қайта қўшилмайди */
    const RXD=Array.isArray(TZ.rx&&TZ.rx.dm)?TZ.rx.dm:null;TZ._dmStop=[];
    if(td.some(x=>SG1.includes(x)||SGC.includes(x)))rows=rows.map(r=>SGC.includes(r.dori)&&!td.includes(r.dori)&&!(RXD&&RXD.includes(r.dori))?{...r,dori:'metformin'}:r).filter(r=>!(SG1.includes(r.dori)&&!td.includes(r.dori)));
    if(RXD){rows=rows.filter(r=>!(DMSET.has(r.dori)&&td.includes(r.dori)&&!RXD.includes(r.dori)&&!r.qolda&&!r.extra));td.forEach(x=>{if(DMSET.has(x)&&!RXD.includes(x)){const b=(DR[x]&&DR[x].bemor)||{};TZ._dmStop.push({n:b.savdo||b.inn||(DR[x]||{}).nomi||x,i:String(b.inn||(DR[x]||{}).nomi||'').split(/[\s+(]/)[0].toLowerCase()})}})}
    if(rows.some(r=>GLP.includes(r.dori))&&td.some(x=>/^met_(vilda|sita)$/.test(x))&&!rows.some(r=>DMC.MET.includes(r.dori)))rows.push({dori:'metformin'});
    /* 5.9.4: аввалдан ичаётган қанд дорилари режада бўлмаса — ўзи давом эттирилади (синфи режада бўлмаса); инсулин бор бўлса пиоглитазон йўқ */
    {const cls=id=>Object.entries(DMC).filter(([k,a])=>a.includes(id)).map(([k])=>k);const glp=rows.some(r=>DMC.GLP.includes(r.dori));
     td.forEach(x=>{if(!DMSET.has(x)||rows.some(r=>r.dori===x))return;if(TZ.off[x]||(RXD&&!RXD.includes(x)))return;/* 5.19.2: қоида бўйича тўхтатилган */if(!RXD&&(TZ._dmDrop||[]).some(d=>d.id===x))return;if(glp&&DMC.DPP.includes(x)&&!DMC.MET.includes(x))return;if(/^met_(vilda|sita)$/.test(x)&&glp)return;
       const ck=cls(x).filter(k=>k!=='BOL'||!DMC.BAS.includes(x));if(ck.some(k=>rows.some(r=>DMC[k].includes(r.dori))))return;rows.push({dori:x,davom:true})});
     if(rows.some(r=>DMC.BAS.includes(r.dori)||DMC.BOL.includes(r.dori))&&td.some(x=>DMC.BAS.includes(x)))rows=rows.filter(r=>!(r.dori==='pioglitazone'&&!td.includes('pioglitazone')))}
    const seen=new Set();rows=rows.filter(r=>r.tomchi||!seen.has(r.dori)&&seen.add(r.dori))}catch(e){}
  /* 5.32: пиёда сайр — ҳар бир беморга, дори қаторида биринчи (белгиси олинса — чиқмайди) */if(DR.sayr&&!TZ.off.sayr&&!rows.some(r=>r.dori==='sayr'))rows.unshift({dori:'sayr',nomi:DR.sayr.nomi,asosiy:true,protokol:'sayr'});
  const ids=new Set(rows.map(r=>r.dori));
  rows=rows.map(r=>{const key=r.dori;let k=card(r.dori,c,dxt,ids);const d=DR[r.dori]||{};
    if(!k)k={inn:(d.nomi||r.nomi).replace(/\s*\(.*\)$/,''),savdo:((d.savdo_nomlari||[])[0]||''),nega:'',y:r.sxema||d.odatiy_sxema||'',m:'',nocard:true};
    k=special(r.dori,c,k);if(d.dozalar&&String(k.savdo||'').startsWith(d.savdo_asos)){const dd=TZ.doza[r.dori]||(()=>{/* 5.18.1: олдин 3 та дори билан мақсадга етмаган — кичик доза эмас */const q=c.qolda||{};if(r.dori==='co_amlessa'){if(q['Олдинги даво: 3 та дори билан мақсадга етмаган (резистент)'])return '8/2,5/10';if(q['Олдинги даво: 2 та дори билан мақсадга етмаган'])return '4/1,25/5'}return null})()||d.doza_def||d.dozalar[0];k={...k,savdo:`${d.savdo_asos} ${dd} мг`,dz:dd}}if(TZ.brand[r.dori]&&BRAND_OK.includes(r.dori)){const sf=(String(k.savdo||'').match(/\s+\d.*$/)||[''])[0];const bn=TZ.brand[r.dori];const full=(d.savdo_nomlari||[]).find(x=>String(x).replace(/\s+\d.*$/,'').trim()===bn);/* 5.18.8: савдо номи алмашса доза ўзгармайди (Жарди 25 → Диампа 25, 10 эмас) */k={...k,savdo:sf?bn+sf:(full&&/\d/.test(full)?full:bn)};if(BRINN[bn])k.inn=BRINN[bn];/* 5.19.0: ситаглиптин — кунига 1 марта; доза 100 мг (ҳозир ичаётган бўлса — ўз дозаси) */if(BRINN[bn]==='Ситаглиптин'&&r.dori==='dpp4'){const hd=String(symText()).match(/(новусита|янувия|ситадиаб|ситаглиптин)[^\d\n]{0,6}(25|50|100)/i);const dz=hd?hd[2]:'100';k={...k,savdo:`${bn} ${dz} мг`,y:`1 таблетка (${dz} мг) эрталаб, овқатдан олдин ёки кейин — фарқи йўқ${hd?' — ичаётганини давом эттиради':''}`}}}const e=TZ.edit[key]||{};return {...r,key,...k,y:e.y??k.y,m:e.m??k.m,edited:!!(e.y||e.m)}});
  /* 5.11: СБК стационар курси — креатинин (eGFR), фосфор, альбумин, калий, бикарбонат, Hb/ферритинга қараб томчилар ўзи танланади */
  TZ._ckdKurs=null;try{const g=c.lab.egfr,L=c.lab,ckd=g!=null&&g<45&&(TZ.sel.includes('dm_nephropathy')||c.belgi.xbk||c.belgi.nefropatiya||g<30);
   if(ckd){const off=TZ.tomOff||[],want=[],why={},T0=NRM(fixT(symText())).toLowerCase();
    const shish=/(оёк|оёг|болдир|тупик|юз|кабок|кузлари?)[^.;,\n]{0,20}(?<![а-яё])шиш|(?<![а-яё])шиш(ади|ган|иб|лар|и бор|ли)|отёк/.test(T0)||c.belgi.yurak_yet;
    const add=(id,w)=>{if(TP.tomchi_shablonlari.some(t=>t.id===id)){want.push(id);why[id]=w}};
    if(L.hb!=null&&L.hb<110&&L.ferritin!=null&&L.ferritin<500&&!(L.tsat!=null&&L.tsat>=30)&&!TZ.tomchi.includes('t_iron'))add('t_ckd_venofer',`Hb ${L.hb}, ферритин ${L.ferritin}`);
    if(L.hb!=null&&L.hb<100&&L.ferritin!=null&&L.ferritin>=100)add('t_epo',`Hb ${L.hb}, темир етарли`);
    if(c.belgi.neyropatiya||c.belgi.ogriqli_neyropatiya)add('t_ckd_thioctic','нейропатия');
    if(L.acr!=null&&L.acr>=3&&g>=15&&!c.belgi.proliferativ&&!c.belgi.homilador)add('t_ckd_trental',`альбуминурия А/К ${String(L.acr).replace('.',',')}`);
    const nefrotik=L.alb!=null&&L.alb<25&&(L.acr||0)>=220&&shish&&!c.belgi.yurak_yet;
    if(nefrotik)add('t_ckd_albumin',`альбумин ${L.alb} г/л, А/К ${L.acr}, шиш`);else if(shish)add('t_ckd_furosemide','шиш');
    if(L.bicarb!=null&&L.bicarb<18&&!shish)add('t_ckd_soda',`бикарбонат ${String(L.bicarb).replace('.',',')}`);
    want.forEach(id=>{if(!off.includes(id)&&!TZ.tomchi.includes(id))TZ.tomchi.push(id)});
    TZ._ckdKurs={want,why,shish,nefrotik}}}catch(e){}
  TZ.tomchi.forEach(tid=>{const t=TP.tomchi_shablonlari.find(x=>x.id===tid);if(!t)return;const r=T.evalCond(t.shart,{...c,rejadagi:ids});
    const L=tomchiLines(t);const key='t:'+tid;const e=TZ.edit[key]||{};const k=card(t.dorilar[0],c,dxt,ids)||{};
    rows.push({dori:t.dorilar[0],key,tid,nomi:t.nomi||t.tugma,inn:t.nomi||t.tugma,savdo:'',nega:k.nega||'',y:e.y??L.y,m:e.m??L.m,tomchi:t.tur!=='таблетка',tab:t.tur==='таблетка',shart_ok:r})});
  // 4.8.2: томчи дориси «Базадан» қўшилса ҳам юбориш тартиби бўш қолмасин — шаблондан олинади
  rows.forEach(r=>{if(r.tomchi||String(r.y||'').trim())return;const d=DR[r.dori];if(!d||!d.tomchi_shabloni)return;const t=(TP.tomchi_shablonlari||[]).find(x=>(x.dorilar||[])[0]===r.dori);if(!t)return;const L=tomchiLines(t);const e=TZ.edit[r.key||r.dori]||{};r.y=e.y??L.y;r.m=e.m??L.m;r.nocard=false});
  /* 5.10: СБК G3б–G5 (диализгача) — ўзимизда бошқариш: фосфор, ПТГ, анемия, ацидоз, калий, диализ кўрсатмалари */
  TZ._ckdW=[];{const g=c.lab.egfr,L=c.lab,F1=x=>String(Math.round(x*100)/100).replace('.',','),CW=x=>TZ._ckdW.push(x),has=id=>rows.some(r=>r.dori===id),
     add=(id,renY)=>{if(DR[id]&&!has(id))rows.push({dori:id,nomi:DR[id].nomi,asosiy:true,protokol:'dm_nephropathy',ckd:true,...(renY?{renY}:{})})};
   if(g!=null&&g<45){const st=g>=30?'3б':g>=15?'4':'5',Ca=L.ca_k!=null?L.ca_k:L.ca,P=L.phos,PTH=L.pth;
    // фосфор
    if(P!=null&&P>1.45){const hiCa=Ca!=null&&Ca>=2.4;const id=hiCa||P>2.4&&Ca!=null&&Ca>=2.3?'sevelamer':'calcium_binder';
      add(id,id==='sevelamer'&&P>2.4?'2 таблетка (1600 мг) кунига 3 марта — ҳар асосий овқат ПАЙТИДА. Бошқа дорилардан 2 соат оралаб':null);
      CW({daraja:'amber',matn:`Фосфор ${F1(P)} (>1,45) — СБК-МСБ: ${id==='sevelamer'?'севеламер (кальций '+(Ca!=null?F1(Ca):'—')+' — кальцийли боғловчи мумкин эмас)':'кальций карбонат овқат пайтида (арзон; кальций '+(Ca!=null?F1(Ca):'киритилмаган — 2 ҳафтада текширинг')+'), кальций ≥2,4 бўлса — севеламерга ўтилади'}. Парҳез: колбаса, сосиска, эритилган пишлоқ, газли ичимлик (кола), тайёр маҳсулотлар (E338–E452 фосфатлар) — кескин камайтирилсин. 1–2 ойда фосфор ва кальций`})}
    else if(P==null)CW({daraja:'info',matn:`СБК G${st}: фосфор, кальций, ПТГ, 25-OH-D киритилмаган — суяк-минерал бузилиши (СБК-МСБ) шу билан баҳоланади`});
    if(Ca!=null&&Ca<2.1&&(P==null||P<=1.45))CW({daraja:'amber',matn:`Кальций ${F1(Ca)} паст — аввал 25-OH-D; D3 етарли бўлса альфакальцидол 0,25 мкг (кальций ва фосфор 2 ҳафтада)`});
    // ПТГ
    if(PTH!=null){const lim=st==='3б'?150:st==='4'?250:400;
      if(PTH>lim&&(L.vitd==null||L.vitd<30))CW({daraja:'amber',matn:`ПТГ ${Math.round(PTH)} — иккиламчи гиперпаратиреоз: аввал 25-OH-D ≥30 га (холекальциферол), фосфорни меъёрга тушириш; 3 ойда ПТГ қайта. Фаол D витамин ҳозир эмас`});
      else if(PTH>lim*1.5&&(P==null||P<=1.45)&&(Ca==null||Ca<2.4)&&g<30){add('alfacalcidol','0,25 мкг кунига 1 марта кечқурун (кальций ва фосфор 2 ҳафтада, кейин ҳар ойда; Ca >2,5 ёки P >1,5 бўлса тўхтатилади)');CW({daraja:'amber',matn:`ПТГ ${Math.round(PTH)} — оғир ва ўсиб бораётган иккиламчи ГПТ (D витамин етарли, фосфор ва кальций меъёрда): альфакальцидол 0,25 мкг кичик дозада. Мақсад ПТГ ни нормага эмас, ўсишини тўхтатиш`})}
      else if(PTH>lim)CW({daraja:'info',matn:`ПТГ ${Math.round(PTH)} — юқори: фосфор ва кальций меъёрга келгач фаол D витамин масаласи (3 ойда ПТГ)`})}
    // ацидоз
    if(L.bicarb!=null&&L.bicarb<18&&!has('sodium_bicarbonate'))add('sodium_bicarbonate','2 таблетка (2 г) кунига 2 марта, овқатдан кейин; 1 ойда бикарбонат (мақсад 22–26), шиш ва босимни кузатинг');
    else if(L.bicarb==null&&g<30)CW({daraja:'info',matn:'Бикарбонат йўқ — КЩС шарт эмас: оддий веноз қондан биохимик анализаторда «CO2 умумий (бикарбонат)» (реагенти арзон). Натижани «Бошқа натижалар»га «Бикарбонат: 19» деб ёзинг. Таҳлилсиз сода берилмайди (натрий юки, шиш)'});
    // анемия
    if(L.hb!=null&&L.hb<110){const fe=L.ferritin;
      if(fe==null)CW({daraja:'amber',matn:`Hb ${L.hb} — СБК анемияси: ферритин ва трансферрин тўйиниши (TSAT) шарт. Ферритин <100 (ёки TSAT <20%) — темир в/в; темир тўлгач Hb <100 бўлса — эпоэтин`});
      else if(fe<100||(fe<500&&L.tsat!=null&&L.tsat<20))CW({daraja:'amber',matn:`Hb ${L.hb}, ферритин ${fe} — темир етишмайди: ${TZ.tomchi.includes('t_ckd_venofer')?'темир сахарат (Венофер) №5 курсга қўшилди':'темир в/в (Венофер №5 ёки Феркари 500 мг, «Томчи/укол» шаблонидан)'}. Эпоэтин ҳозир эмас — темир тўлгач (4–6 ҳафта) Hb қайта`});
      else if(L.hb<100)CW({daraja:'amber',matn:`Hb ${L.hb}, ферритин ${fe} (темир етарли) — эпоэтин: 50 МЕ/кг (~${c.lab.weight?Math.round(c.lab.weight*50/1000)*1000:4000} МЕ) тери остига ҳафтада 1 марта («Томчи/укол» шаблонидан). Мақсад Hb 100–115 (130 дан ошмасин — инсульт хавфи); Hb ҳар 2–4 ҳафтада, босим назорати`})}
    // калий
    if(L.k!=null&&L.k>=5.5&&L.k<6.5&&g<30&&!has('torasemide')&&!(c.belgi&&c.belgi.homilador))add('torasemide','5 мг эрталаб (калий ва шишни чиқаради; 1–2 ҳафтада калий, креатинин)');
    // ҳимоя асоси
    CW({daraja:'info',matn:`СБК G${st} — буйракни сақлаш режаси (ўзимизда): босим <130/80, иАПФ/БРА максимал чидаган дозада (калий <5,5 да), иНГЛТ2 (бошланган бўлса диализгача давом), семаглутид, статин, оқсил ${L.alb!=null&&L.alb<35?'0,8 г/кг (альбумин паст)':g<30?'0,6 г/кг + кетоаналоглар':'0,8 г/кг'}, туз <5 г, фосфор ва ацидоз назорати, НЯҚВ/контраст йўқ. Кўрик: ${g<15?'ҳар ойда':g<30?'ҳар 1–3 ойда':'ҳар 3 ойда'} — креатинин, калий, Hb${g<30?', бикарбонат, фосфор, кальций':''}; ПТГ ${g<15?'3 ойда':'6–12 ойда'}`});
    {const K=TZ._ckdKurs;if(K&&K.want.length){const nm={t_ckd_venofer:'темир сахарат №5',t_epo:'эпоэтин',t_ckd_thioctic:'тиоктик кислота №10',t_ckd_trental:'пентоксифиллин №7 (Таваккал)',t_ckd_furosemide:'фуросемид в/в',t_ckd_soda:'сода-буфер №3–5',t_ckd_albumin:'альбумин 20% + фуросемид'};
      CW({daraja:'info',matn:`🏥 СБК стационар курси (ўзи танланди): ${K.want.map(id=>nm[id]+' — '+K.why[id]).join('; ')}. Амбулатор бўлса — томчиларни олиб ташланг. Курс давомида: ҳар куни вазн ва босим; 3-кун ва чиқишда креатинин, калий, натрий. Тўхтатилади: калий >6, креатинин +30%, вазн/шиш ошса, ётганда ҳансираш`})}
     if(rows.some(r=>r.tomchi&&r.dori==='thioctic_acid'))rows=rows.filter(r=>!(r.dori==='thioctic_acid'&&!r.tomchi));
     const TR=rows.filter(r=>r.tomchi);
     const BAD={tivortin:'калийни оширади, ацидозни кучайтиради',fdp:'фосфор юки',ascorbic_iv:'оксалат — буйракни шикастлайди',xylat:'суюқлик ва натрий юки'};
     TR.forEach(r=>{if(BAD[r.dori]&&(g<30||(r.dori==='fdp'&&P!=null&&P>1.45)))CW({daraja:r.dori==='xylat'?'amber':'red',matn:`${r.inn||r.nomi}: СБК G${st} да мумкин эмас — ${BAD[r.dori]}. Олиб ташланг`});
       if(/^(sulodexide|actovegin|mexidol|immuno_metabolic_iv|hepatoprotector_iv)$/.test(r.dori))CW({daraja:'info',matn:`${r.inn||r.nomi} — буйрак учун самараси исботланмаган`})});
     const ml=TR.reduce((a,r)=>{const m=String(r.y||'').match(/Таркиби:[^\n]*?(\d{2,3})\s*мл/);return a+(m?+m[1]:0)},0),lim=(g<15||(TZ._ckdKurs&&TZ._ckdKurs.shish))?300:500;
     if(ml>lim)CW({daraja:'amber',matn:`Бир кунлик томчи ҳажми ~${ml} мл — СБК G${st}${TZ._ckdKurs&&TZ._ckdKurs.shish?' + шиш':''} да ${lim} мл дан ошмасин: томчиларни кун ора қилинг ёки 100 мл ли шаблонни танланг`});
     if(L.alb!=null&&L.alb<35)CW({daraja:'amber',matn:`Альбумин ${L.alb} г/л — ${L.alb<30&&(L.acr||0)>=220?'нефротик синдром (оқсил сийдик билан йўқоляпти)':'оқсил-энергия танқислиги'}: оқсил 0,8 г/кг (камайтирманг), энергия 30–35 ккал/кг; кетоаналоглар фақат етарли овқатда. Альбумин қуйиш буйракни ҳимоя қилмайди${TZ._ckdKurs&&TZ._ckdKurs.nefrotik?'; диуретикка чидамли шишда альбумин 20% + фуросемид қисқа курс (шаблон қўшилди)':''}`})}
    if(g<20)CW({daraja:'info',matn:`Диализ — фақат кўрсатма бўлса (eGFR рақами ўзи кўрсатма эмас). Кўрсатма: калий ≥6,5 даводан кейин ҳам; бикарбонат <12 / pH <7,2; ўпкада сув (ётганда ҳансираш), диуретикка жавоб йўқ; уремия: перикардит, ҳуш хиралашиши, тиришиш, тўхтамас қусиш, қон кетиш; озиб кетиш. eGFR <15 ва йилига >5 пасайса — бемор билан фистула ҳақида олдиндан гаплашинг (шошилинч катетер хавфлироқ)`})}}
  // 5.4: буйрак етишмовчилигида дозалар (eGFR)
  TZ._renW=[];{const e=c.lab.egfr;if(e!=null){const RW=x=>TZ._renW.push(x),rm=id=>{rows=rows.filter(r=>r.dori!==id)};
    if(e<30&&rows.some(r=>r.dori==='moxonidine')){rm('moxonidine');RW({daraja:'amber',matn:`Моксонидин eGFR ${e} (<30) да мумкин эмас — олиб ташланди; босим учун амлодипин дозасини ошириш ёки торасемид`})}
    const FIX=['amlessa','noliprel','co_amlessa','ekvator','ekvapress','co_vamloset','co_valodip'];const fx=rows.find(r=>FIX.includes(r.dori)&&!r.extra);
    if(fx&&e<30){const nm=(DR[fx.dori].bemor||{}).savdo||fx.inn;rm(fx.dori);if(!rows.some(r=>r.dori==='amlodipine'))rows.push({dori:'amlodipine',nomi:DR.amlodipine.nomi,asosiy:true,protokol:fx.protokol});
      if(!rows.some(r=>r.dori==='perindopril'))rows.push({dori:'perindopril',nomi:DR.perindopril.nomi,asosiy:true,protokol:fx.protokol,renY:'2,5 мг (Престариум А 2,5) кун ора, эрталаб; калий ва креатинин 1–2 ҳафтада'});
      RW({daraja:'amber',matn:`${nm} — тайёр комбинация eGFR ${e} (<30) да тавсия этилмайди (дозани алоҳида ўзгартириб бўлмайди): амлодипин 5 мг + периндоприл кичик дозада алоҳида${/индапамид|гидрохлоротиазид/i.test(DR[fx.dori].nomi)?'; тиазид/индапамид eGFR <30 да самарасиз':''}`})}
    rows.forEach(r=>{const sv=(DR[r.dori]||{}).bemor||{};
      if(r.dori==='finerenone'&&e>=60&&!r.renY){r.renSavdo='Керендиа 20 мг';r.renY='1 таблетка (20 мг) кунига 1 марта, эрталаб'}
      if(r.dori==='dpp4'&&e<50&&!r.renY){r.renY=/янувия|новусита|ситаглип/i.test(r.savdo||sv.savdo||'')?(e<30?'25 мг кунига 1 марта (буйрак учун доза камайтирилган)':'50 мг кунига 1 марта (буйрак учун доза камайтирилган)'):'1 таблетка (50 мг) кунига 1 марта, эрталаб — буйрак учун доза камайтирилган'}
      if(r.dori==='neuropathic_pain'&&e<30&&!r.renY){r.renSavdo='Габанерв 300';r.renInn='Габапентин';r.renY='300 мг кечқурун: 1-ҳафта кун ора, кейин ҳар куни (дулоксетин eGFR <30 да мумкин эмас; габапентин буйрак учун камайтирилган дозада, максимал 600 мг/кун)';RW({daraja:'amber',matn:`Дулоксетин eGFR ${e} (<30) да мумкин эмас — габапентин камайтирилган дозада алмаштирилди`})}
      if(r.dori==='levocetirizine'&&e<30){r.renY=e<10?null:'1 таблетка 3 кунда 1 марта (буйрак учун доза камайтирилган)';if(e<10)r.__del=1}
      if(r.dori==='statin'&&e<30&&!r.renY){r.renSavdo='Аторвастатин 20 мг';r.renInn='Аторвастатин';r.renY='20 мг: 1 таблетка кечқурун (буйрак етишмовчилигида доза ўзгартирилмайди)'}});
    rows=rows.filter(r=>!r.__del);
    if(e<30&&TZ.sel.includes('dm_neuropathy')&&(c.belgi.ogriqli_neyropatiya||/(оёк|товон|панжа)[^.;]{0,25}(огри|ачиш|куйиш)/i.test(NRM(symText())))&&!rows.some(r=>r.dori==='neuropathic_pain')&&DR.neuropathic_pain)rows.push({dori:'neuropathic_pain',nomi:DR.neuropathic_pain.nomi,asosiy:true,protokol:'dm_neuropathy',renSavdo:'Габанерв 300',renInn:'Габапентин',renY:'300 мг кечқурун: 1-ҳафта кун ора, кейин ҳар куни (буйрак учун камайтирилган доза, максимал 600 мг/кун)'});
    rows=rows.map(r=>{if(r.y==null&&!r.tomchi){const k=card(r.dori,c,dxt,ids)||{};r={...r,...k,key:r.key||r.dori}}const ed=TZ.edit[r.key||r.dori]||{};if(r.renY&&ed.y==null)r.y=r.renY;if(r.renSavdo)r.savdo=r.renSavdo;if(r.renInn)r.inn=r.renInn;return r});
    if(e<30)RW({daraja:'amber',matn:`eGFR ${e} — ${e<20?'гепатит B вакцинаси (олдиндан); ':''}ҳамма дори дозаси eGFR бўйича текширилсин; НЯҚВ, контраст, магнийли/фосфатли сурги ва калийли туз мумкин эмас`})}}
  if(rows.some(r=>r.dori==='finerenone')&&rows.some(r=>/spironolact|eplerenon/.test(r.dori))){rows=rows.filter(r=>!/spironolact|eplerenon/.test(r.dori));(TZ._renW=TZ._renW||[]).push({daraja:'amber',matn:'Финеренон + спиронолактон бирга мумкин эмас — спиронолактон олиб ташланди'})}
  // 5.2: 1-турда иНГЛТ2 ёзилмайди (кетоацидоз хавфи)
  {const t1=TZ.sel.includes('diabetes_t1')||c.lab.cpeptid<0.3;if(t1){const bad=rows.filter(r=>(DMC.SGLT.includes(r.dori)||r.dori==='finerenone')&&!r.extra);if(bad.length){rows=rows.filter(r=>!bad.includes(r));TZ._t1sglt=bad.map(r=>(DR[r.dori].bemor||{}).savdo||r.inn)}else TZ._t1sglt=null}else TZ._t1sglt=null}
  // 4.9: асосий муаммо учун даво борми
  {const U=ustList();TZ._ustW=[];
   U.forEach((id,k)=>{const pr=TP.protokollar.find(q=>q.id===id);if(!pr)return;const ds=new Set(pr.dorilar.map(x=>x.dori));
     const has=rows.some(r=>r.protokol===id||ds.has(r.dori));const noDrug=/^(fatigue|infertility|osteoporosis|male_health|dm_retinopathy)$/.test(id);
     if(!has&&!noDrug)TZ._ustW.push({daraja:'amber',matn:`⭐ Асосий муаммо «${pr.nomi}» учун дори танланмаган — протокол саволларини (шарт) тўлдиринг ёки дорини қўшинг`})});
   if(U.length)TZ._ustW.unshift({daraja:'info',matn:`⭐ Беморни энг безовта қилаётган муаммо: ${U.map(id=>(TP.protokollar.find(q=>q.id===id)||{}).nomi).join(', ')} — ташхис дунё стандарти бўйича (асосий касаллик биринчи), даво: асосий касаллик дориси ва шу заҳоти шу муаммонинг ечими`});
   if(U.includes('dm_neuropathy')&&!rows.some(r=>r.dori==='neuropathic_pain')&&/огри|ачиш|куйиш/.test(NRM(ustHint()+' '+symText()).toLowerCase()))TZ._ustW.push({daraja:'amber',matn:'⭐ Оёқда оғриқ асосий муаммо — нейропатик оғриқ дориси (дулоксетин ёки прегабалин/габапентин) қўшилсин; тиоктик кислота оғриқни етарли камайтирмайди'})}
  // огоҳлантиришлар
  const DORIW={};TP.protokollar.forEach(q=>(q.majburiy_ogohlantirish||[]).forEach(m=>{if(m.shart&&m.shart.dori_bor)DORIW[m.matn]=m.shart.dori_bor}));
  (TZ._renW||[]).forEach(w=>(TZ._ustW=TZ._ustW||[]).push(w));(TZ._ckdW||[]).forEach(w=>(TZ._ustW=TZ._ustW||[]).push(w));
  if(TZ._t1sglt)(TZ._ustW=TZ._ustW||[]).push({daraja:'info',matn:`1-тур диабет: иНГЛТ2 (${TZ._t1sglt.join(', ')}) ёзилмади — эугликемик кетоацидоз хавфи; буйрак ҳимояси — иАПФ/АРБ ва қанд/босим назорати`});
  const _abx=rows.some(r=>/^(amoxiclav|levofloxacin|azithromycin|ciprofloxacin)$/.test(r.dori))||(TZ._planFree||[]).some(n=>/амоксицил|азитромиц|кларитромиц|цеф|флоксац|доксицик|антибиот/i.test(n));
  const _tsr=rows.some(r=>/^(thiamazole|ptu|propylthiouracil|methimazole)$/.test(r.dori))||/тиамазол|тирозол|мерказолил|пропилтиоурацил/i.test(symText());
  const W=[...(_abx&&_tsr?[{daraja:'amber',matn:'Тиреостатик (тиамазол) + антибиотик: иситма ёки томоқ оғриғи сабабли бўлса — антибиотикдан ОЛДИН шу куни умумий қон таҳлили (нейтрофил): <1,0×10⁹/л — агранулоцитоз, тиамазол дарҳол тўхтатилади'}]:[]),...((TZ._planAdd||[]).length||(TZ._planFree||[]).length?[{daraja:'info',matn:`«Даво этаплари»дан: ${(TZ._planAdd||[]).length?'режага қўшилди — '+TZ._planAdd.join(', ')+' (дозаси базадан)':''}${(TZ._planAdd||[]).length&&(TZ._planFree||[]).length?'; ':''}${(TZ._planFree||[]).length?'дозаси базада йўқ — '+TZ._planFree.join(', ')+': бланкага сиз ёзган ном билан ёзилди (стандарт дозаси бор бўлса қўйилди, бўлмаса «____» га ўзингиз ёзинг)':''}`}]:[]),...(TZ._ustW||[]),...p.ogohlantirish.filter(w=>w.kod!=='R7'&&w.kod!=='R8'&&!/ташхис қўйилмади/.test(w.matn)&&!(DORIW[w.matn]&&!rows.some(r=>r.dori===DORIW[w.matn]))&&!(/^Контрацепция/.test(w.matn)&&(c.belgi.bachadon===false||c.belgi.jarrohlik_menopauza||(c.yosh||0)>=55)))];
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
   if(htn&&(c.lab.pulse>80)&&!all.some(x=>/^(bisoprolol|propranolol|metoprolol|nebivolol|carvedilol)$/.test(x))){let bb=false;try{bb=textDrugs().some(x=>/bisoprolol|metoprolol|nebivolol|propranolol|carvedilol/.test(x.id))||/конкор|бисопрол|коронал|небивол|небилет|метопрол|эгилок|беталок|анаприлин|пропранол|карведил/i.test(symText())}catch(e){}/* 5.15.7: анамнезда бета-блокатор бўлса «қўшиш» эмас — «давом эттириш» */W.push({daraja:'info',matn:bb?'Пульс >80 — анамнезда бета-блокатор (Конкор/бисопролол) бор, режада йўқ: давом эттирилсин — «+ Базадан дори» билан режага қўшинг':'Пульс >80 — бисопролол қўшиш мумкин (астма бўлмаса)'})}}
  /* 5.12.1: бир хил синф икки марта бўлмасин — комбинация ичида бор дорининг алоҳида шакли олиб ташланади */
  try{const COMBO={met_empa:['SGLT','MET'],met_dapa:['SGLT','MET'],met_sita:['DPP','MET'],met_vilda:['DPP','MET']},CLN={SGLT:'иНГЛТ2',DPP:'иДПП-4',MET:'метформин'};
   const td=(()=>{try{return textDrugs().map(x=>x.id)}catch(e){return []}})(),nm=r=>(DR[r.dori]&&DR[r.dori].bemor&&DR[r.dori].bemor.inn)||r.inn||(DR[r.dori]||{}).nomi||r.dori,sv=r=>r.savdo||((DR[r.dori]||{}).savdo_nomlari||[])[0]||nm(r),hoz=r=>r.hozir||td.includes(r.dori);
   let cb=rows.filter(r=>COMBO[r.dori]);
   if(cb.length>1){const keep=cb.find(hoz)||cb[0];cb.filter(r=>r!==keep&&COMBO[r.dori].some(c=>COMBO[keep.dori].includes(c)&&c!=='MET')).forEach(r=>{rows=rows.filter(x=>x!==r);if(hoz(r))W.push({daraja:'amber',matn:`Анамнездаги ${nm(r)} («${sv(r)}») ТЎХТАТИЛАДИ — ${nm(keep)} билан бир хил дори (иккаласи бирга ичилмайди)`})});cb=rows.filter(r=>COMBO[r.dori])}
   cb.forEach(k=>COMBO[k.dori].forEach(cl=>rows.filter(r=>!COMBO[r.dori]&&(DMC[cl]||[]).includes(r.dori)).forEach(r=>{rows=rows.filter(x=>x!==r);if(hoz(r))W.push({daraja:'amber',matn:`Анамнездаги ${nm(r)} («${sv(r)}») ТЎХТАТИЛАДИ — ${nm(k)} таркибида ${CLN[cl]} бор (иккита бир хил дори бўлмасин)`})})))}catch(e){}
  {const all=rows.map(r=>r.dori),n=a=>all.filter(x=>a.includes(x)).length,R=m=>W.push({daraja:'red',matn:m}),Am=m=>W.push({daraja:'amber',matn:m});
   const GLP2=['semaglutide','tirzepatide','insulin_glp1'],PDE=['tadalafil','tadalafil_20','sildenafil'],BAS2=['insulin_basal','insulin_nph','insulin_premix','insulin_glp1'];
   if(n(DMC.DPP)&&n(GLP2))R('иДПП-4 ва ГПП-1 бирга — қўшимча фойдаси йўқ: биттасини қолдиринг (Янумет/Галвус Мет ўрнига Глюкофаж)');
   if(n(DMC.DPP)>1)R('Иккита иДПП-4 (комбинация таркибида бор)');if(n(DMC.MET)>1)R('Метформин икки марта (Дапамет/Янумет/Галвус Мет ичида метформин бор)');
   if(n(DMC.SGLT)>1)R('Иккита иНГЛТ2 (комбинация таркибида бор)');if(n(DMC.SU)>1)R('Иккита сульфонилмочевина бирга');if(n(GLP2)>1)R('Иккита ГПП-1 препарати бирга');
   if(n(BAS2)>1)R('Иккита базал инсулин (ёки базал + аралаш) — биттасини қолдиринг');
   if(n(['insulin_bolus','insulin_regular'])&&n(['insulin_premix']))R('Аралаш инсулин + қисқа инсулин — биттасини қолдиринг');
   if(all.includes('pioglitazone')&&c.belgi.yurak_yet)R('Пиоглитазон: юрак етишмовчилигида мумкин эмас');
   if(all.includes('pioglitazone')&&c.belgi.sinish)Am('Пиоглитазон: паст травмали синиш бор — суякни мўртлаштиради');
   if(n(['met_dapa','met_empa','met_sita','met_vilda'])&&c.lab.egfr<45)R('eGFR <45 — метформинли комбинация эмас (метформин 1000 мг дан ошмайди): алоҳида дорилар');
   if(all.includes('glimepiride')&&c.lab.egfr<30)R('Глимепирид: eGFR <30 — мумкин эмас');
   if(n(DMC.SU)&&(c.belgi.gipo_xavf||(c.yosh||0)>=75))Am('Сульфонилмочевина: кекса ёки гипо хавфи — иДПП-4/иНГЛТ2 хавфсизроқ');
   if(n(DMC.SU)&&n(['insulin_bolus','insulin_regular','insulin_premix']))Am('Сульфонилмочевина + овқат инсулини — гипо хавфи: сульфонилмочевинани тўхтатиш тавсия этилади');
   if(n(PDE)>1)R('Иккита ИФДЭ-5 бирга (тадалафил/силденафил) — биттасини қолдиринг');if(n(PDE)&&c.belgi.nitrat)R('Нитрат + тадалафил/силденафил — оғир гипотензия: мумкин эмас')}
  {const l=c.lab,all=rows.map(r=>r.dori),nm=String(val('name')||'').toLowerCase();
   const male=/(ов|ев|ёв)(?=\s|$)|ович|евич|ўғли|(^|\s)(али|муҳаммад|мухаммад|аҳмад|ахмад)(?=\s|$)/.test(nm),fem=/(ова|ева|ёва)(?=\s|$)|овна|евна|қизи/.test(nm);
   if(c.jins==='ayol'&&male&&!fem)W.push({daraja:'red',matn:`Жинс «аёл», лекин исм-фамилия эркакники («${val('name')}») — текширинг: жинс eGFR, дорилар ва эслатмани ўзгартиради`});
   if(c.jins==='erkak'&&fem&&!male)W.push({daraja:'red',matn:`Жинс «эркак», лекин исм-фамилия аёлники («${val('name')}») — текширинг`});
   if(l.glucose>=13.9&&l.ket==null)W.push({daraja:'amber',matn:`Қанд ${String(l.glucose).replace('.',',')} — бугун сийдик ёки қонда кетон текширилсин (кетоацидоз истисно)`});
   if(/кўриш хира|кўз хира|кўриш пасай/i.test(symText())&&(l.hba1c>=9||l.glucose>=13.9))W.push({daraja:'info',matn:'Кўриш хиралашиши — юқори қандда кўпинча ўтиб кетади, лекин кўз туби (окулист) ҳозир кўрилсин: ретинопатия бўлса қандни аста туширилади'});
   if(c.lab.egfr==null&&all.some(x=>/^(metformin|met_|sglt2|empagliflozin|neuropathic_pain|finerenone)/.test(x)))W.push({daraja:'amber',matn:'Креатинин (eGFR) йўқ — метформин 2000 мг, иНГЛТ2 ва дулоксетин дозаси eGFR га боғлиқ: креатинин шу ҳафта топширилсин (eGFR <45 — метформин 1000 мг; <30 — метформин ва дулоксетин тўхтатилади)'});
   const neu=all.filter(x=>/^(thioctic_acid|milgamma|neuropathic_pain|actovegin)$/.test(x)||/^t_(milgamma|berlition|actovegin)/.test(x));
   if(neu.length>=3)W.push({daraja:'amber',matn:`Нейропатияга ${neu.length} та дори бирга — асосий даво қандни тушириш; биттадан бошланг (оғриқ бўлса — дулоксетин), 1 ойда баҳоланг`});
   if((c.belgi.neyropatiya||c.belgi.ogriqli_neyropatiya)&&(l.hba1c>=10||l.glucose>=16.7))W.push({daraja:'info',matn:'Оёқда увишиш/ачишиш қанд жуда юқори бўлганда ҳам бўлади — нейропатия монофиламент ёки DN4 билан тасдиқлансин; қанд тушгач қайта баҳоланг'});
   if(TZ.sel.includes('fatigue')&&(l.hba1c>=9||l.glucose>=13.9))W.push({daraja:'amber',matn:'Ҳолсизлик юқори қанднинг белгиси — астения алоҳида ташхис ва дориси (Q10, мелатонин) қанд тушгандан кейин, шикоят сақланса'});
   if(all.some(x=>/^(acei_arb|perindopril|losartan)$/.test(x))&&!c.belgi.ag&&!(l.sbp>=130)&&l.acr==null)W.push({daraja:'amber',matn:'ИАПФ/АРБ: босим нормал ва А/К киритилмаган — аввал сийдикда альбумин/креатинин; альбуминурия бўлмаса бу дори керак эмас'});
     /* 5.17.1: ЛГ/ФСГ нисбати ва цикл кунига қараб талқин; 17-ОН прогестерон (НКАГ); прогестерон (овуляция) */
     if(c.jins==='ayol'&&c.lab.lh!=null&&c.lab.fsh!=null&&c.lab.fsh>0&&!c.belgi.homilador){const L=c.lab.lh,Fs=c.lab.fsh,E2=c.lab.e2,r=Math.round(L/Fs*10)/10,F1=x=>String(x).replace('.',','),d25=c.qolda['Гормонлар ҳайзнинг 2–5-кунида олинган']===true,men=(c.yosh||0)>=45||TZ.sel.includes('menopause');
       const P=[`ЛГ/ФСГ = ${F1(r)} (ЛГ ${F1(L)}, ФСГ ${F1(Fs)}${E2!=null?`, эстрадиол ${F1(Math.round(E2))}`:''})`];let dr='info';
       if(!d25)P.push('цикл куни номаълум — ЛГ, ФСГ, эстрадиол ҳайзнинг 2–5-кунида баҳоланади (шикоят ёки анамнезга «ҳайзнинг 3-кунида топширди» деб ёзинг)');
       if(Fs>25&&!men){P.push(`ФСГ >25 — тухумдонларнинг эрта етишмовчилиги эҳтимоли: 4 ҳафтадан кейин такрор ФСГ + эстрадиол, АМГ, кариотип (40 ёшгача)`);dr='amber'}
       else if(L<3&&Fs<4){P.push('ЛГ ва ФСГ паст — гипогонадотроп (гипоталамик аменорея: кам вазн, стресс, кўп спорт; пролактин, гипофиз МРТ)');dr='amber'}
       else{if(r>=2&&(d25||L>12.5))P.push('ЛГ/ФСГ ≥2 — ПКОСни қўллаб-қувватлайди (лекин ташхис мезони эмас — Роттердам/ESHRE 2023: цикл + гиперандрогения + УЗИ/АМГ)');
         else if(r>=2)P.push('ЛГ/ФСГ ≥2 — ПКОС ёки овуляция олдидаги ЛГ чўққиси: цикл кунини аниқланг');
         if(d25&&L>12.5)P.push('фолликуляр фазада ЛГ >12,5 — ПКОСга хос белги (УЗИ ва андрогенлар билан баҳоланади)');
         if(d25&&Fs>10){P.push('ҳайзнинг 2–5-кунида ФСГ >10 — тухумдон захираси камайган: АМГ, антрал фолликуллар сони (УЗИ)');dr='amber'}
         if(d25&&E2!=null&&E2>80)P.push('2–5-кунда эстрадиол >80 пг/мл — ФСГ сохта нормал кўриниши мумкин (захира баҳоси учун АМГ)');
         if(!d25&&L>12.5&&E2!=null&&E2>150)P.push('ЛГ >12,5 ва эстрадиол >150 — овуляция олди чўққиси бўлиши мумкин');}
       W.push({daraja:dr,matn:P.join('; ')})}
     if(c.jins==='ayol'&&c.lab.ohp!=null){const o=c.lab.ohp,F1=x=>String(Math.round(x*100)/100).replace('.',',');
       if(o>=10)W.push({daraja:'red',matn:`17-ОН прогестерон ${F1(o)} нг/мл (≥10) — туғма буйрак усти гиперплазияси (21-гидроксилаза): эндокринолог, АКТГ синамаси/CYP21A2 генетикаси`});
       else if(o>=2)W.push({daraja:'amber',matn:`17-ОН прогестерон ${F1(o)} нг/мл (≥2) — классик бўлмаган туғма буйрак усти гиперплазияси (НКАГ) истисно: ҳайзнинг 2–5-кунида эрталаб 8:00 гача такрор; яна ≥2 бўлса — АКТГ (синактен) синамаси (≥10 — тасдиқ)`})}
     if(c.jins==='ayol'&&c.lab.prog!=null&&(TZ.sel.includes('infertility')||TZ.sel.includes('pcos'))){const pr=c.lab.prog;W.push({daraja:pr<10?'amber':'info',matn:pr<10?`Прогестерон ${String(Math.round(pr*10)/10).replace('.',',')} нмоль/л (<10) — овуляция тасдиқланмади (кутилган ҳайздан 7 кун олдин олинганини текширинг; 2 циклда такрор)`:`Прогестерон ${String(Math.round(pr*10)/10).replace('.',',')} нмоль/л (≥10) — овуляция бўлган`})}
   if(TZ.sel.includes('obesity')){const tx=symText().toLowerCase();let g=null;
     for(const ln of tx.split(/[\n.;]+/)){const m=ln.match(/(\d+[.,]?\d*)\s*йил(?:да)?\s*(\d+)\s*кг|(\d+)\s*кг[^;]{0,25}?(\d+(?:[.,]\d+)?)?\s*(йил|ой)/);if(!m)continue;
       if(m[1]&&m[2]){const y=+m[1].replace(',','.'),k=+m[2];if(y>0)g=k/y}else if(m[3]){const k=+m[3],n=+String(m[4]||1).replace(',','.')||1;g=m[5]==='ой'?k*12/n:k/n}}
     if(g!=null&&g>=10)W.push({daraja:'amber',matn:`Вазн тез ортган (~${Math.round(g)} кг/йил)${c.belgi.jarrohlik_menopauza?' — тухумдонлар олингандан кейин; асосий сабаб эстроген танқислиги бўлиши мумкин, лекин':' —'} иккиламчи сабаб истисно: Кушинг (1 мг дексаметазон синамаси ёки кечки сўлак кортизоли — табиб чойи/стероид истисно қилингач), ТТГ, дорилар (стероид, антидепрессант, инсулин)`});
     if(c.belgi.xurrak)W.push({daraja:'amber',matn:'Семизлик + хуррак — уйқу апноэси: STOP-BANG сўровномаси; ≥3 балл бўлса полисомнография. Даволанмаган апноэ вазн ташлашни секинлаштиради'});
     if(c.jins==='ayol'&&c.belgi.sikl_buzilgan&&!TZ.sel.includes('pcos'))W.push({daraja:'amber',matn:'Цикл >35 кун + семизлик/инсулинорезистентлик — ПКОС эҳтимоли: «ПКОС» протоколини белгиланг (тестостерон, ЛГ/ФСГ, АМГ, кичик тос УЗИ)'});
     const wv=parseFloat(String(val('waist')||'').replace(',','.'));if(!wv&&!((l.bmi||0)>=30))W.push({daraja:'info',matn:'Бел айланаси киритилмаган — абдоминал семизлик ва метаболик хавф шу билан баҳоланади (ТМИ ≥30 бўлса шарт эмас)'})}
   {const tx=symText()+' '+String(val('other')||''),num=re=>{const m=tx.match(re);return m?parseFloat(m[1].replace(',','.')):null};
    const alp=num(/фосфатаза[^:\d]{0,20}:?\s*(\d+[.,]?\d*)/i),atg=num(/анти-?тг[^:\d]{0,10}:?\s*(\d+[.,]?\d*)/i);
    if(l.vitd!=null&&l.vitd<20&&alp>ALP_UL&&!(l.vitd<10))W.push({daraja:'amber',matn:`D витамин ${F1x(l.vitd)} нг/мл паст + ишқорий фосфатаза ${F1x(alp)} юқори${l.ggt!=null&&l.ggt<40?' (ГГТ нормал — манба суяк)':''} — иккиламчи гиперпаратиреоз/остеомаляция эҳтимоли: ПТГ, фосфор; D3 + етарли кальций`});
    if(l.vitd!=null&&l.vitd<10)W.push({daraja:'amber',matn:`D витамин ${String(l.vitd).replace('.',',')} нг/мл (<10) — оғир танқислик${alp>ALP_UL?`, ишқорий фосфатаза ${String(alp).replace('.',',')} юқори — остеомаляция/иккиламчи гиперпаратиреоз эҳтимоли`:''}: ПТГ, фосфор, кальций; D3 билан кальций (овқатдан) етарли бўлсин; 3 ойда қайта`});
    else if(alp>ALP_UL&&!(c.yosh<18))W.push({daraja:'info',matn:`Ишқорий фосфатаза ${String(alp).replace('.',',')} юқори — ГГТ (жигар) ёки ПТГ/D витамин (суяк)`});
    if(atg>115&&!(l.anti_tpo>34))W.push({daraja:'info',matn:`Анти-ТГ ${String(atg).replace('.',',')} юқори (анти-ТПО нормал) — аутоиммун тиреоидит белгиси бўлиши мумкин: ТТГ йилда 1 марта; йодли БАД эмас`});
    if(l.pulse>=100)W.push({daraja:'amber',matn:`Пульс ${l.pulse} (≥100) — тахикардия: ЭКГ; сабаби — анемия, хавотир, кофе, тиреотоксикоз (ТТГ ${l.tsh!=null?String(l.tsh).replace('.',','):'йўқ'}), апноэ`})}
   if(c.belgi.ag&&!(l.sbp>=140||l.dbp>=90)){const onRx=all.some(x=>HC.ACE.test(x)||HC.ARB.test(x)||HC.CCB.test(x)||HC.TZD.test(x)||/^(bisoprolol|torasemide|moxonidine|spironolactone|methyldopa)$/.test(x));
     W.push({daraja:'amber',matn:`АГ белгиланган, қабулда босим ${val('bp')||'нормал'}: ${onRx?'дори фонида назоратда — ташхис «Артериал гипертензия, даво фонида»':'босим дориси ичяптими? Ичмаса — уйда 7 кун эрталаб/кечқурун ўлчаш ёки СМАД (яширин гипертензия, «оқ халат»). Тасдиқланса «Артериал гипертензия» протоколини белгиланг'}`})}
   {const X=clinX(c,rows);X.W.forEach(w=>W.push(w));TZ._cx=X}
   if((TZ.sel.includes('diabetes_t2')||TZ.sel.includes('diabetes_t1'))&&(c.belgi.neyropatiya||c.belgi.ogriqli_neyropatiya||/монофиламент[^.;]{0,20}пасай|сезги[^.;]{0,15}(пасай|камай)|(оёқ|оёк)[^.;]{0,25}(увиш|ачиш|куйиш)/i.test(symText()))&&/ёриқ|ёрик|мозол|яра|қадоқ|кадок|деформ|ампутац/i.test(symText())&&!TZ.sel.includes('dm_neuropathy'))
     W.push({daraja:'amber',matn:'Нейропатия + товонда ёриқ/мозол — диабетик товон хавфи юқори (IWGDF 2–3 гуруҳ): «Диабет асорати: нейропатия / товон» протоколини белгиланг; подолог, махсус пойабзал, ҳар 1–3 ойда оёқ кўриги. Яра бўлса — шошилинч'});
   if(c.lab.tsh!=null&&c.lab.tsh<0.5&&c.lab.tsh>=0.1&&c.lab.ft4==null&&TZ.sel.includes('nodular_goiter'))W.push({daraja:'info',matn:`ТТГ ${String(c.lab.tsh).replace('.',',')} — норманинг пастки чегараси + тугунлар: эркин Т4 ва Т3 (автоном тугун/субклиник тиреотоксикоз истисно)`});
   {const _td=textDrugs().map(x=>x.id);const nw=rows.filter(r=>DMSET.has(r.dori)&&!r.davom&&!r.hozir&&!_td.includes(r.dori)&&!(r.dori==='metformin'&&_td.some(x=>/^met_/.test(x))));const inj=nw.filter(r=>/^(insulin|semaglutide|tirzepatide)/.test(r.dori));
    if(nw.length>=3&&inj.length>=2)W.push({daraja:'amber',matn:`Бир кунда ${nw.length} та янги қанд дориси, шулардан ${inj.length} таси укол (${inj.map(r=>r.savdo||r.inn).join(' + ')}) — гипо ва ошқозон ноқулайлиги хавфи; ${(c.yosh||0)>=65?'кекса беморда ':''}кетма-кет бошлаш тавсия этилади: аввал таблетка + ГПП-1, базал инсулин 2–4 ҳафтада оч қоринга қанд >10 бўлса (катаболизм бўлмаса)`})}
   if(c.jins==='erkak'){const psa=l.psa,thr=(c.yosh||60)<50?2.5:(c.yosh||60)<60?3.5:(c.yosh||60)<70?4.5:6.5;
     if(psa!=null&&psa>thr)W.push({daraja:psa>10?'red':'amber',matn:`ПСА ${F1x(psa)} нг/мл (${c.yosh||'?'} ёш учун чегара ${F1x(thr)}) — ${psa>10?'простата саратони эҳтимоли юқори: уролог-онколог, мпМРТ (PI-RADS), биопсия масаласи':'такрорий ПСА 6 ҳафтадан кейин (48 соат жинсий алоқа, велосипед ва ректал кўриксиз), эркин/умумий ПСА нисбати (<0,15 — шубҳали), уролог, простата мпМРТ'}`});
     if(psa!=null&&psa>4&&all.some(x=>/^(nebido|testosterone)$/.test(x)))W.push({daraja:'red',matn:`ПСА ${F1x(psa)} >4 — уролог хулосасисиз тестостерон бериш мумкин эмас`});
     if(all.some(x=>/^(nebido|testosterone)$/.test(x))&&psa==null&&(c.yosh||0)>=40)W.push({daraja:'amber',matn:'Тестостерон даводан олдин ПСА (40+ ёш) ва гематокрит шарт'});
     if(all.includes('dutasteride'))W.push({daraja:'info',matn:'Дутастерид ПСА ни 6 ойда ~2 баравар туширади — кейинги ПСА ни 2 га кўпайтириб баҳоланг'});
     if(l.testosterone!=null&&l.testosterone<5.2&&!(l.lh>9))W.push({daraja:'amber',matn:`Тестостерон ${F1x(l.testosterone)} (<5,2) ва ЛГ паст/нормал — гипофиз ўсмасини истисно қилиш: пролактин, гипофиз МРТ, кортизол ва ТТГ (бошқа гипофиз гормонлари)`});
     if(l.testosterone!=null&&l.testosterone<12&&l.lh!=null&&l.lh<=9&&(l.prl_ng>20||l.prolactin>400))W.push({daraja:'amber',matn:'Иккиламчи гипогонадизм + пролактин юқори — гиперпролактинемия сабаб бўлиши мумкин: «Гиперпролактинемия» протоколи, гипофиз МРТ'});
     if(l.testosterone!=null&&l.testosterone>=8&&l.testosterone<12&&l.shbg==null)W.push({daraja:'info',matn:`Тестостерон ${F1x(l.testosterone)} — чегара зонаси (8–12): ГСПГ билан эркин тестостерон ҳисобланиши керак`})}
   if(all.length>=8)W.push({daraja:'amber',matn:`Бланкада ${all.length} та дори — бемор ҳаммасини ичмайди. Энг муҳимини қолдиринг, қолганини кейинги кўрикка`})}
  if(c.jins==='erkak'&&c.lab.e2>60)W.push({daraja:'amber',matn:`Эстрадиол ${c.lab.e2} пг/мл — эркакда жуда юқори: бирлигини текширинг (пмоль/л ÷3,67 = пг/мл). Ҳақиқатан >100 пг/мл бўлса — мояк УЗИ, буйрак усти КТ, ХГЧ (эстроген ишлаб чиқарувчи ўсма); семизликдаги ароматизация одатда 40–60 дан ошмайди`});
  if(c.lab.alt>120)W.push({daraja:'amber',matn:`АЛТ ${c.lab.alt} (>3 баравар) — HBsAg, анти-HCV, ГГТ натижасигача статин дозасини оширманг`});
  if(c.lab.tg>=10)W.push({daraja:'red',matn:`Триглицерид ${c.lab.tg} ≥10 — ўткир панкреатит хавфи юқори: зудлик билан пасайтириш`});
  {const st=NRM(String(symText())).toLowerCase();if(rows.some(r=>r.dori==='melatonin')&&/уйкучан|кундузи уйку|уйкуга мойил/.test(st)&&!/уйкусиз|ухлай олмай|ухлаб колиш кийин|уйгониб кет/.test(st))W.push({daraja:'amber',matn:'Мелатонин: бемор уйқусизлик эмас, уйқучанликдан шикоят қилади — мелатонин кундузги уйқучанликни кучайтиради. Уйқучанлик сабаби — гипотиреоз, апноэ, анемия'})}
  if(c.lab.acr>3&&!TZ.sel.includes('dm_nephropathy')){if(albIshonchsiz()){const ah=acrHisob(),ac=c.lab.acr,F=x=>String(x).replace('.',',');W.push({daraja:'amber',matn:ah!=null&&ah<3&&Math.abs(ah-ac)/ac>0.3?`А/К бланкада ${F(ac)}, лекин микроальбумин ÷ сийдик креатинини = ${F(ah)} мг/ммоль (меъёр <3) — мос эмас: альбуминурия ташхисга киритилмади. Лабораториядан сўранг ёки қайта топширинг`:`А/К ${F(ac)} — сийдикда лейкоцит кўп, натижа ишончсиз: ташхисга киритилмади. Инфекция бартараф этилгач 1–2 ойда қайта`})}else if(!albFon()&&c.lab.acr<30)W.push({daraja:'amber',matn:`А/К ${String(c.lab.acr).replace('.',',')} — бир марталик, диабет/гипертензия йўқ: «Альбуминурия, дастлабки». Тасдиқлаш — 3–6 ойда 3 намунадан 2 тасида ≥3 (иситма, оғир иш, ҳайз кунлари эмас). ИАПФ/АРБ ва буйрак парҳези — тасдиқлангач`});else if(!rows.some(r=>HC.ACE.test(r.dori)||HC.ARB.test(r.dori)))W.push({daraja:'amber',matn:`Альбуминурия (А/К ${String(c.lab.acr).replace('.',',')}) — ИАПФ ёки АРБ буюрилиши керак`})}
  if(TZ.sel.includes('nodular_goiter')){const g=goiter(c);if(g)W.push({daraja:g.tab?'amber':'info',matn:'Тугун: '+g.t})}
  T.checkGlobal({tashxislar:dxs,dorilar:rows.filter(r=>!r.tomchi)},c,DR).filter(w=>['R7','R8'].includes(w.kod)).forEach(w=>W.push(w));
  emergency(c).forEach(w=>W.unshift(w));
  const seen=new Set();let W2=W.filter(w=>!seen.has(w.matn)&&seen.add(w.matn));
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
  if(TZ.sel.includes('diabetes_t2')&&c.lab.cpeptid!=null&&c.lab.cpeptid<0.6)W2.push({daraja:'red',matn:`С-пептид ${String(c.lab.cpeptid).replace('.',',')} нг/мл (<0,6) — инсулин деярли ишлаб чиқарилмаяпти: 1-тур / LADA эҳтимоли. 2-тур протоколи (метформин, ГПП-1, иНГЛТ2) бу ҳолатда хавфли — «1-тур қандли диабет» протоколи, анти-GAD, инсулин. Таҳлил оч қоринга бир вақтда қанд билан олинганини текширинг`});
  else if(TZ.sel.includes('diabetes_t2')&&c.lab.cpeptid!=null&&c.lab.cpeptid<1.1)W2.push({daraja:'amber',matn:'С-пептид паст-чегарада (0,6–1,1 нг/мл) — LADA эҳтимоли: анти-GAD; сульфонилмочевина ва иНГЛТ2 эҳтиёт'});
  {const al=String(val('allergy')||'').toLowerCase();if(al.trim()&&!/^(йўқ|йук|нет|-|—)$/.test(al.trim()))rows.forEach(r=>{const w=[r.inn,r.savdo,(DR[r.dori]||{}).nomi].filter(Boolean).join(' ').toLowerCase().split(/[^а-яёўқғҳa-z]+/).filter(x=>x.length>=5);const hit=w.find(x=>al.includes(x.slice(0,6)));if(hit)W2.push({daraja:'red',matn:`АЛЛЕРГИЯ: «${val('allergy')}» — режадаги ${r.inn||r.nomi}${r.savdo?' ('+r.savdo+')':''} билан мос келади. Дорини олиб ташланг ёки алмаштиринг`})})}
  {const td=textDrugs();td.forEach(x=>{const r=rows.find(r=>r.dori===x.id);if(r)r.hozir=true;else if(!(DR[x.id]||{}).tomchi_shabloni){const cls=[['иНГЛТ2',DMC.SGLT],['иДПП-4',DMC.DPP.concat(['semaglutide','tirzepatide','insulin_glp1'])],['метформин',DMC.MET],['базал инсулин',['insulin_basal','insulin_nph','insulin_premix','insulin_glp1']],['овқат инсулини',['insulin_bolus','insulin_regular']]].find(([n,a])=>a.includes(x.id)&&rows.some(r=>a.includes(r.dori)));
      const nm=/новусита|янувия|ситаглип|ситадиаб/.test(x.nom||'')?'Ситаглиптин':(DR[x.id].bemor&&DR[x.id].bemor.inn)||DR[x.id].nomi;if(cls){const keep=rows.find(r=>cls[1].includes(r.dori));W2.push({daraja:'amber',matn:`Анамнездаги ${nm} («${x.nom}») ТЎХТАТИЛАДИ — режада шу вазифани ${keep.inn||(DR[keep.dori]||{}).nomi} бажаради${cls[0]==='иДПП-4'&&/glut|tirz|glp1/.test(keep.dori)?' (иДПП-4 ва ГПП-1 бирга берилмайди)':cls[0]==='иНГЛТ2'?' (иккита иНГЛТ2 бирга мумкин эмас)':''}. Беморга айтинг`});return}
      W2.push({daraja:'amber',matn:`Анамнезда ҳозир ичаётган дори: ${(DR[x.id].bemor&&DR[x.id].bemor.inn)||DR[x.id].nomi} (матнда «${x.nom}») — режада йўқ. Давом этадими? Керак бўлса «+ Базадан дори» билан қўшинг`})}})}
  /* 5.9.9: СБК G4–5 ва гиперкалиемия — хавфсизлик (охирги текширув) */
  {const g=c.lab.egfr,K=c.lab.k,F1=x=>String(x).replace('.',','),nmR=r=>r.inn||(DR[r.dori]||{}).nomi||r.dori,T=NRM(fixT(symText())).toLowerCase();
   if(g!=null&&g<30){const out=[];rows=rows.filter(r=>{const bad=DMC.MET.includes(r.dori)||/^(gliclazide|glimepiride)$/.test(r.dori)||(g<20&&DMC.SGLT.includes(r.dori)&&!r.hozir);if(bad)out.push(nmR(r));return !bad});
     if(out.length)W2=W2.filter(w=>!(w.daraja==='red'&&/^(Метформин|Глимепирид|Гликлазид)[^—]*: eGFR <30 — мумкин эмас/.test(w.matn)));
     if(out.length)W2.push({daraja:'amber',matn:`eGFR ${g} (<30) — режадан олиб ташланди: ${out.join(', ')}. Беморга «ичманг» деб айтинг`});
     const su=(T.match(/глибенкламид|манинил|гликлазид|диабетон|глимепирид|амарил|глидиаб|глюренорм|гликвидон/g)||[]);
     if(su.length)W2.push({daraja:'amber',matn:`Анамнездаги ${[...new Set(su)].join(', ')} ТЎХТАТИЛАДИ — eGFR <30 да оғир ва узоқ гипогликемия хавфи (сульфонилмочевина)`});
     rows.forEach(r=>{if(/^insulin_(basal|nph|premix)$/.test(r.dori)&&r.y&&/Ҳар 3 кунда эрталаб/.test(r.y)){r.y=r.y.replace(/Ҳар 3 кунда эрталаб[^]*$/,`СБК G${g<15?5:4}: инсулин буйракда парчаланмайди — гипо хавфи юқори. Ҳар 3 кунда эрталаб оч қоринга: 8 дан юқори — 2 бирлик қўшинг; 6–8 — шу доза; 5 дан паст ёки гипо бўлса — дозанинг 20% ини камайтиринг (мақсад HbA1c <8%)`)}});
     if(!rows.some(r=>r.dori==='ketoanalogues')&&g<30)W2.push({daraja:'info',matn:'СБК G4–5: оқсил 0,6–0,8 г/кг; диализгача кам оқсилли овқатда кетоаналоглар (Кетостерил) мумкин'})}
   if(g!=null&&g<15){const RA=['perindopril','losartan','amlessa','noliprel','vamloset','lortenza','ekvator','co_amlessa','co_vamloset','ekvapress','finerenone','acei_arb'],o2=[];rows=rows.filter(r=>{const bad=RA.includes(r.dori)&&!r.hozir;if(bad)o2.push(nmR(r));return !bad});if(o2.length)W2.push({daraja:'amber',matn:`eGFR ${g} (<15) — иАПФ/БРА янги бошланмайди (${o2.join(', ')}): гиперкалиемия ва eGFR тушиш хавфи. Ичаётган бўлса — калий ва креатинин назоратида давом`})}
   if(K!=null&&K>=5.5&&K<6.5){const RAAS=['perindopril','losartan','amlessa','noliprel','vamloset','lortenza','ekvator','co_amlessa','co_vamloset','ekvapress','spironolactone','finerenone'],out=[];
     rows=rows.filter(r=>{const bad=RAAS.includes(r.dori)&&!r.hozir;if(bad)out.push(nmR(r));return !bad});
     W2.push({daraja:'amber',matn:`Калий ${F1(K)} (≥5,5)${out.length?' — янги бошланмади: '+out.join(', '):''}. Калийли маҳсулот (ўрик-туршак, банан, картошка, помидор, калийли туз) камайтирилсин; 3–5 кунда калий қайта; калий <5,5 бўлгач иАПФ/БРА кичик дозадан. Ичаётган иАПФ/БРА/спиронолактон бўлса — калий >6 да тўхтатилади${g!=null&&g<30?'; босим учун амлодипин + торасемид':''}`})}}
  /* 5.12.1: бир синфдан иккита дори — охирги ҳимоя (қайси йўл билан қўшилганидан қатъи назар: матн, тугма, база) */
  {const nm=r=>(r.savdo&&String(r.savdo).trim())||r.inn||(DR[r.dori]||{}).nomi||r.dori,combo=id=>/^met_/.test(id);
   const KL=[['иНГЛТ2',DMC.SGLT],['метформин',DMC.MET],['иДПП-4 / ГПП-1',DMC.DPP.concat(['semaglutide','tirzepatide','insulin_glp1'])],['базал инсулин',['insulin_basal','insulin_nph','insulin_premix','insulin_glp1']],['статин',['statin']]];
   KL.forEach(([kl,ids])=>{const g=rows.filter(r=>ids.includes(r.dori)&&!r.tomchi);if(g.length<2)return;
     // қолдириладиган: комбинация (метформин ҳам керак бўлса) > ҳозир ичаётгани > биринчиси
     const keep=g.find(r=>combo(r.dori)&&(kl==='иНГЛТ2'||kl==='метформин'||kl==='иДПП-4 / ГПП-1'))||g.find(r=>r.hozir)||g[0];
     const out=g.filter(r=>r!==keep&&!(kl==='иДПП-4 / ГПП-1'&&combo(r.dori)&&!DMC.DPP.includes(r.dori)));
     if(!out.length)return;rows=rows.filter(r=>!out.includes(r));
     out.forEach(r=>{let td0=[];try{td0=textDrugs().map(x=>x.id)}catch(e){}W2.push({daraja:'amber',matn:r.hozir||td0.includes(r.dori)?`Анамнездаги ${nm(r)} ТЎХТАТИЛАДИ — ${nm(keep)} билан бир синф (${kl}): иккаласи бирга ичилмайди`:`${nm(r)} ёзилмади — ${nm(keep)} билан бир синф (${kl})`})})})}
  /* 5.17.6: (а) анамнезда «самара кам / ёрдам бермади» деган дорилар қайта ёзилмайди; (б) ичаётган сульфонилмочевина — ҳозирги дозасида */
  {const T0=String(symText());const bad=new Set();T0.split(/[\n.;]+/).forEach(sn=>{if(/самара(си)? кам|самарасиз|ёрдам бермади|ёрдам бермаяпти|фойда(си)? (бермади|йўқ)|таъсир қилмади|наф бермади|кор қилмади/i.test(sn)){try{textDrugs(sn).forEach(x=>bad.add(x.id))}catch(e){}}});
   if(bad.size){const gone=rows.filter(r=>bad.has(r.dori)&&!r.qolda&&!r.extra);if(gone.length){rows=rows.filter(r=>!gone.includes(r));if(gone.some(r=>r.dori==='neuropathic_pain')&&DR.pregabalin&&!rows.some(r=>r.dori==='pregabalin')&&c.belgi.ogriqli_neyropatiya){{const bm=DR.pregabalin.bemor||{};rows.push({dori:'pregabalin',nomi:DR.pregabalin.nomi,sxema:DR.pregabalin.odatiy_sxema,protokol:'dm_neuropathy',asosiy:true,inn:bm.inn||'Прегабалин',savdo:bm.savdo||'',y:bm.y||'',m:bm.m||'',nega:((bm.nega||[])[0]||{}).t||''})}W2.push({daraja:'info',matn:'Дулоксетин самарасиз — прегабалинга алмаштирилди (ADA 2025: 1-қатордаги бошқа синф); у ҳам ёрдам бермаса — иккаласини кичик дозада бирга ёки амитриптилин (65 ёшгача)'})}W2.push({daraja:'info',matn:`Анамнезда самарасиз дейилган дори қайта ёзилмади: ${gone.map(r=>(DR[r.dori]||{}).nomi||r.dori).join(', ')} (керак бўлса «+ Базадан дори» билан қўшинг)`})}}
   const SUM=[['glimepiride',/(амарил|глимепирид|глемаз|диамерид|глимакс)[^\d\n]{0,10}(\d+(?:[.,]\d+)?)\s*(?:мг|mg)?/i,'Амарил'],['gliclazide',/(диабетон|гликлазид|диаглизид|глидиаб)(?:\s*(?:мв|mr|mв))?[^\d\n]{0,8}(\d+)\s*(?:мг|mg)?/i,'Диабетон МВ']];
   for(const[id,re,br]of SUM){const m=T0.match(re);const i=rows.findIndex(r=>r.dori===id);if(m&&i>=0&&!rows[i].qolda){const d=m[2].replace('.',',');const ins=rows.some(r=>/^(insulin_basal|insulin_nph|insulin_glargine)$/.test(r.dori)&&!r.hozir&&!r.davom);
     const glpN=rows.some(r=>/^(semaglutide|tirzepatide|liraglutide|dulaglutide)$/.test(r.dori)&&!r.hozir),a1=c.lab.hba1c,dn=+d.replace(',','.'),half=glpN&&a1!=null&&a1<7.5&&!ins&&dn>(id==='gliclazide'?30:1);
     if(half){const h=id==='gliclazide'?Math.max(30,Math.round(dn/2/30)*30):Math.max(1,Math.floor(dn/2));rows[i]={...rows[i],savdo:`${(TZ.brand&&TZ.brand[id])||br} ${h} мг`,y:`${h} мг кунига 1 марта, эрталаб нонушта билан — олдин ${d} мг ичган: ГПП-1 бошлангани ва HbA1c ${String(a1).replace('.',',')}% бўлгани учун доза камайтирилди (гипогликемиянинг олдини олиш). Нонуштани қолдирманг. Қанд 4 дан тушса — 2–3 бўлак қанд ёки ширин чой ичинг ва шифокорга айтинг`,m:'доимий',hozir:true};continue}
     rows[i]={...rows[i],savdo:`${(TZ.brand&&TZ.brand[id])||br} ${d} мг`,y:`${d} мг кунига 1 марта, эрталаб нонушта билан — ичаётганини давом эттиради${ins?' (инсулин бошлангани учун гипо бўлса — ярим дозага туширинг)':rows.some(r=>/^(semaglutide|tirzepatide|liraglutide|dulaglutide)$/.test(r.dori)&&!r.hozir)?' (ГПП-1 қўшилгани учун қанд тез-тез 5 дан паст бўлса — ярим дозага туширинг)':''}. Нонуштани қолдирманг. Қанд 4 дан тушса — 2–3 бўлак қанд ёки ширин чой ичинг ва шифокорга айтинг`,m:'доимий',hozir:true}}}}
  if(rows.some(r=>r.dori==='b12_oral')){const mg=rows.filter(r=>/^(milgamma|b12)$/.test(r.dori)&&!r.qolda&&!r.extra&&!r.hozir);if(mg.length){rows=rows.filter(r=>!mg.includes(r));W2.push({daraja:'info',matn:'B12 танқислиги — Цианокобаламин 1 мг таблетка ёзилди; Мильгамма/B12 укол такрорланмади (оғиз орқали 1 мг укол каби самарали)'})}}
  /* 5.12.2: қалқонсимон без ва бета-блокатор ҳимояси */
  {const L=c.lab||{},F=x=>String(x).replace('.',','),nm=r=>(r.savdo&&String(r.savdo).trim())||r.inn||(DR[r.dori]||{}).nomi||r.dori;
   // (а) бета-блокатор: биттаси қолади — ҳозир ичаётгани
   const BB=['bisoprolol','propranolol','metoprolol','carvedilol','nebivolol'],gb=rows.filter(r=>BB.includes(r.dori)&&!r.tomchi);
   {const td=(()=>{try{return textDrugs().map(x=>x.id)}catch(e){return []}})().filter(id=>BB.includes(id));if(td.length&&!gb.some(r=>r.hozir||td.includes(r.dori))){const out=gb.filter(r=>!r.hozir);if(out.length){
     /* 5.13.2: бемор ичаётган бета-блокатор (масалан Конкор) режага ўзи қўйилади — дозаси матндан */
     const bid=td[0],T0=String(symText()),bm=T0.match(/(конкор|бисопролол|бисогамма|коронал|нипертен|метопролол|беталок|эгилок|небиволол|небилет|карведилол|дилатренд|пропранолол|анаприлин)[^\d\n]{0,10}(\d+(?:[.,]\d+)?)\s*(?:мг|mg)?([^\n;]{0,22})/i);
     if(DR[bid]&&bm){const d=bm[2].replace('.',','),mx=(bm[3].match(/[*×xх]\s*(\d)|(\d)\s*(?:марта|маҳал|раз)/i)||[]),t=+(mx[1]||mx[2]||1);const br=bm[1][0].toUpperCase()+bm[1].slice(1).toLowerCase();
       const nr={...out[0],dori:bid,inn:DR[bid].nomi,savdo:`${br} ${d} мг`,y:`${d} мг ${t>1?'кунига '+t+' марта (эрталаб ва кечқурун)':'кунига 1 марта, эрталаб'} — ичаётганини давом эттиради. Пульс 55 дан паст ёки бош айланса — дозани камайтириш учун шифокорга`,m:'доимий; пульсга қараб',hozir:true};
       rows=rows.map(r=>r===out[0]?nr:r).filter(r=>!out.slice(1).includes(r));gb.length=0;for(let i=W2.length-1;i>=0;i--)if(/^Анамнезда ҳозир ичаётган дори/.test(W2[i].matn)&&W2[i].matn.includes(DR[bid].nomi))W2.splice(i,1);W2.push({daraja:'info',matn:`${out.map(nm).join(', ')} ўрнига бемор ичаётган ${br} ${d} мг${t>1?' × '+t:''} режага қўйилди (бир синф — бета-блокатор)`})}
     else{rows=rows.filter(r=>!out.includes(r));gb.length=0;W2.push({daraja:'amber',matn:`Бемор ${td.map(id=>(DR[id]||{}).nomi||id).join(', ')} ичяпти — ${out.map(nm).join(', ')} қўшилмади (бир синф, бета-блокатор). Ичаётганини давом эттириш учун «+ Базадан дори» билан режага қўшинг`})}}}}
   if(gb.length>1){const keep=gb.find(r=>r.hozir)||gb[0],out=gb.filter(r=>r!==keep);rows=rows.filter(r=>!out.includes(r));
     W2.push({daraja:'amber',matn:`${out.map(nm).join(', ')} режадан олиб ташланди — ${nm(keep)} билан бир синф (бета-блокатор): иккаласи бирга ичилмайди${keep.hozir?'; бемор ичаётгани қолди':''}`})}
   // (б) тиреотоксикоз фонида левотироксин йўқ
   const tiro=rows.some(r=>/^(thiamazole|ptu|propylthiouracil)$/.test(r.dori))||(L.tsh!=null&&L.tsh<0.1)||(L.ft4!=null&&L.ft4>NORM('ft4',1));
   if(tiro){const lt=rows.filter(r=>/^(levothyroxine|lt4_lt3)$/.test(r.dori));
     lt.forEach(r=>{if(r.hozir&&rows.some(x=>/^(thiamazole|ptu|propylthiouracil)$/.test(x.dori))){W2.push({daraja:'red',matn:`${nm(r)} ва тиамазол бирга — ТТГ ${L.tsh!=null?F(L.tsh):'?'}${L.ft4!=null?', эркин Т4 '+F(L.ft4)+' пмоль/л':''}: «блоклаб-ўрнини босиш» схемаси атайлаб бўлмаса, биттаси тўхтатилсин`})}});
     const out=lt.filter(r=>!r.hozir);if(out.length){rows=rows.filter(r=>!out.includes(r));W2.push({daraja:'amber',matn:`${out.map(nm).join(', ')} режадан олиб ташланди — ТТГ ${L.tsh!=null?F(L.tsh):'паст'}${rows.some(r=>r.dori==='thiamazole')?', тиамазол фонида':''}: тиреотоксикозда тироксин берилмайди. АИТ (анти-ТПО юқори) бўлса ҳам — левотироксин фақат ТТГ кўтарилгач`})}}
   // (г) 5.12.2: микроцитоз + эритроцит кўп (Ментцер <13) — талассемия ташувчилиги эҳтимоли, темир бекорга берилмасин
   {const rbc=otherNum(/Эритроцитлар\s*\(RBC\)[^:\d\n]{0,5}:?\s*(\d+[.,]?\d*)/i),mcv=L.mcv;if(rbc!=null&&mcv!=null&&mcv<80&&rbc>=5){const mz=Math.round(mcv/rbc*10)/10;if(mz<13.5)W2.push({daraja:'amber',matn:`MCV ${F(mcv)} паст, эритроцит ${F(rbc)} кўп (Ментцер индекси ${F(mz)}${mz<13?' — <13':' — чегарада'}) — талассемия ташувчилиги эҳтимоли: ферритин${L.ferr!=null?' ('+F(L.ferr)+')':''} ва Hb электрофорези; ферритин нормал бўлса темир берилмайди`})}}
   if((TZ.sel.includes('thyrotox')||(L.tsh!=null&&L.tsh<0.1))&&/нотекис ур|аритми|ҳилпилла|хилпилла|мерцат|фибрилляц|узилиб ур/i.test(symText()))W2.unshift({daraja:'red',matn:'Тиреотоксикоз + юрак нотекис уриши — бўлмачалар фибрилляцияси эҳтимоли: шу куни ЭКГ. Тасдиқланса: бета-блокатор (пульс <90), CHA₂DS₂-VA бўйича антикоагулянт (≥2 балл — апиксабан/ривароксабан), кардиолог; эутиреоздан кейин синус ритм кўпинча тикланади'});
   {const SF=specFlags(c);if(SF.cush)W2.unshift({daraja:'red',matn:`Эндоген гиперкортицизм (Кушинг синдроми) гумони: ${SF.F.join(', ')} — семизлик ва қанд «оддий» эмас бўлиши мумкин. Истисно: 1 мг дексаметазон синамаси (23:00 да 1 мг, эрталаб 8:00 кортизол; >50 нмоль/л — мусбат) ёки кечки сўлак кортизоли ×2, ёки суткалик сийдик кортизоли. Стероид (укол, малҳам, «табиб» дорилари) сўралсин. Калий тузатилсин. Тасдиқлангунча вазн дориси бошланмайди`});
    if(SF.sarc)W2.push({daraja:'amber',matn:'65+ ёш, мушак заифлиги/юриш қийинлиги — саркопеник семизлик эҳтимоли: қўл кучи (динамометр: аёл <16 кг, эркак <27 кг) ва 5 марта ўтириб-туриш синамаси (>15 сония); оқсил 1,0–1,2 г/кг/кун, ҳафтада 2–3 марта куч машқлари, D витамин; вазн ҳафтада ≤0,5 кг; ГПП-1 фақат куч машқлари билан'})}
   /* 5.17.3: Грейвс — тиреостатик 12–18 ойдан кўп ва ремиссия йўқ → радикал даво (ATA 2016, ETA 2018) */
   if(TZ.sel.includes('thyrotox')){const T0=NRM(symText()).toLowerCase();let mo=null;
     const rx=/(\d+[.,]?\d*)(?:\s*[-–]\s*(\d+[.,]?\d*))?\s*(йил|ой)(?:дан)?\s*(?:бери|буён|буен)?[^.;\n]{0,45}?(тирозол|тиамазол|мерказолил|пропил|тиреостатик|(?:букок|тиреотоксикоз|грейвс|базедов)[^.;\n]{0,12}даволан)|(тирозол|тиамазол|мерказолил|пропил|тиреостатик|даволан[^.;\n]{0,12}(?:букок|тиреотоксикоз|грейвс))[^.;\n]{0,45}?(\d+[.,]?\d*)(?:\s*[-–]\s*(\d+[.,]?\d*))?\s*(йил|ой)/g;
     let m;while((m=rx.exec(T0))){const a=m[1]!=null?m:null;const n1=+(a?(m[2]||m[1]):(m[7]||m[6])).replace(',','.'),u=a?m[3]:m[8];const mm=u==='йил'?n1*12:n1;if(mm>=1&&(mo==null||mm>mo))mo=mm}
     const onATD=c.qolda['Тиреотоксикоз аввал тасдиқланган, Тирозол ичяпти']===true||/тирозол|тиамазол|мерказолил|пропилтиоурацил|тиреостатик|(букок|тиреотоксикоз|грейвс)[^.;\n]{0,12}даволан/.test(T0);
     const still=(L.tsh!=null&&L.tsh<0.1)||(L.ft4!=null&&L.ft4>22);const vol=L.usi_hajm||(TZ.usi&&TZ.usi.hajm)||null;
     if(onATD&&mo!=null&&mo>=18&&still){const why=[`тиреостатик ~${mo>=24?Math.round(mo/12)+' йил':Math.round(mo)+' ой'}, ремиссия йўқ`];
       if(L.trab>1.75)why.push('АТ-рТТГ мусбат');if(vol&&vol>=40)why.push(`буқоқ ${F(vol)} мл`);if(L.tugun||(TZ.nod&&TZ.nod.T&&TZ.nod.T.length))why.push('тугун');
       W2.unshift({daraja:'amber',matn:`Радикал даво кўрсатмаси (ATA 2016 / ETA 2018): ${why.join(', ')} — тиреостатикни узоқ давом эттириш ўрнига тиреоидэктомия ёки радиоактив йод. Жарроҳлик афзал: буқоқ катта (≥40 мл), тугун, 6 ой ичида ҳомиладорлик режаси, фаол эндокрин офтальмопатия (радиойод уни кучайтиради). Эндокрин жарроҳ маслаҳати; операциядан олдин эутиреоз (тиамазол), 7–10 кун калий йодид (Люгол) — жарроҳ кўрсатмаси билан`})}
     else if(onATD&&mo!=null&&mo>=12&&mo<18&&still)W2.push({daraja:'info',matn:`Тиреостатик ~${Math.round(mo)} ой, ремиссия йўқ — 18 ойда ҳам ремиссия бўлмаса радикал даво (жарроҳлик ёки радиойод) режалаштирилади`})}
   // (в) кальцитонин юқори + ГПП-1
   const kt=otherNum(/кальцитонин[^:\d\n]{0,15}:?\s*(\d+[.,]?\d*)/i),ul=c.jins==='erkak'?NORM('calc_m',1):NORM('calc_f',1),glp=rows.filter(r=>/^(semaglutide|tirzepatide|insulin_glp1|liraglutide|dulaglutide)$/.test(r.dori));
   const tgn=!!(L.tugun||(TZ.nod&&TZ.nod.T&&TZ.nod.T.length));/* 5.17.3: ГПП-1 + кальцитонин юқори — қизил, тепада; тугун ҳам эслатилади */
   if(kt!=null&&kt>ul&&glp.length)W2.unshift({daraja:'red',matn:`${glp.map(nm).join(', ')}: кальцитонин ${F(kt)} пг/мл (норма <${F(ul)})${tgn?' + қалқонсимон безда тугун':''} — ГПП-1 ни ҳозир БОШЛАМАНГ: кальцитонин қайта (эутиреозда; ИПП тўхтатилиб); <10 — бошлаш мумкин; ≥10 — кальций стимуляция синамаси${tgn?', тугундан ТАБ + кальцитонин ювиндиси':''}; медулляр саратон истисно қилинмагунча ГПП-1 берилмайди`});
   else if(kt==null&&tgn&&glp.length)W2.push({daraja:'amber',matn:`${glp.map(nm).join(', ')} + қалқонсимон безда тугун — ГПП-1 дан олдин кальцитонин топширилсин (медулляр саратон истисно)`});
   else if(kt!=null&&kt>ul)W2.push({daraja:'amber',matn:`Кальцитонин ${F(kt)} пг/мл (норма <${F(ul)}) — 3 ойда қайта; тугун бўлса ТАБ да кальцитонин ювиндиси`})}
  /* 5.13: текширув хулосалари огоҳлантиришлари ва бошқа шифокор дорилари билан хавфли бирикмалар */
  if(TZ.sel.some(x=>/^diabetes_t[12]$/.test(x))&&!TZ.sel.includes('dm_neuropathy')&&(c.belgi.neyropatiya||c.belgi.ogriqli_neyropatiya))W2.push({daraja:'amber',matn:`Шикоятда оёқ сезгиси бузилган${/(оёқ|оёғ|оёк|оёг)[^.\n]{0,20}(ҳеч|хеч)[^.\n]{0,15}сезмай/i.test(String(symText()))?' (оёғи ҳеч нимани сезмайди — яра хавфи юқори)':''} — «Диабет асорати: нейропатия / товон» тугмасини танланг: монофиламент, вибрация, оёқ кўриги, IWGDF хавф даражаси`});
  rows.forEach(r=>{if(r.insNote)W2.push({daraja:'info',matn:r.insNote+' — дозани текширинг'})});
  /* 5.18.1: асоратлар ва махсус ҳолатлар — хавфсизлик */
  {const b=c.belgi||{},l=c.lab,F1=x=>String(x).replace('.',','),nmR=r=>r.inn||(DR[r.dori]||{}).nomi||r.dori,dmS=TZ.sel.some(x=>/^diabetes_t[12]$/.test(x));
   if(dmS&&b.tovon)W2.unshift({daraja:'red',matn:'🔴 Диабетик товон / яра: бугун — яра чуқурлиги ва инфекция белгилари (қизариш >2 см, шиш, йиринг, иситма); оёқ рентгени (остеомиелит), оёқ томирлари допплери (ТБИ); оёққа оғирлик туширмаслик (махсус пойабзал/ҳасса); жарроҳ (подиатр) кўриги 1–2 кунда. Инфекция, ишемия ёки гангрена белгиси бўлса — шошилинч стационар'});
   if(dmS&&b.proliferativ){const g=rows.filter(r=>/^(semaglutide|tirzepatide|dulaglutide|liraglutide|insulin_glp1)$/.test(r.dori)&&!r.hozir);W2.push({daraja:'amber',matn:`Пролифератив ретинопатия / макуляр шиш: окулист (лазер ёки анти-VEGF) — ҳар 3 ойда. HbA1c ни аста пасайтиринг (ойига ~0,5–1%): тез пасайиш ретинопатияни вақтинча кучайтиради${g.length?'; '+g.map(nmR).join(', ')+' — окулист рухсатидан кейин ва паст дозадан, секин титрлаш (SUSTAIN-6)':''}`})}
   if(dmS&&b.gipo_xavf){const T=NRM(String(symText())).toLowerCase(),su=rows.filter(r=>/^(gliclazide|glimepiride)$/.test(r.dori)),suT=(T.match(/глибенкламид|манинил|гликлазид|диабетон|глимепирид|амарил|глидиаб/g)||[]);if(su.length||suT.length){rows=rows.filter(r=>!su.includes(r));W2.unshift({daraja:'red',matn:`🔴 Такрорий гипогликемия + сульфонилмочевина (${[...new Set(suT.length?suT:su.map(nmR))].join(', ')}) — ТЎХТАТИЛАДИ (ёки энг кичик дозагача камайтирилади). ${(c.yosh||0)>=65?'Кексада HbA1c мақсади 7,5–8%. ':''}Гипода: 15 г тез углевод (3–4 бўлак қанд), 15 дақиқада қайта ўлчаш. Глюкометр кундалиги 2 ҳафта`})}}
   if(l.ca_k>2.6){const hi=rows.filter(r=>r.dori==='d3'&&/10\s?000|50\s?000/.test(String(r.savdo||'')+String(r.y||'')));if(hi.length){rows=rows.filter(r=>!hi.includes(r));W2.push({daraja:'amber',matn:`Ca ${F1(l.ca_k)} — гиперкальциемияда юқори дозали D (10 000 МЕ) ёзилмади. 25-OH-D <20–30 бўлса: 1000–2000 МЕ/кун, Ca ва сийдик кальцийи назоратида`})}}
   if(b.dori_prl&&TZ.sel.includes('hyperprolactinemia'))W2.push({daraja:'amber',matn:'Пролактинни оширувчи дори ичади (антипсихотик/метоклопрамид/домперидон) — каберголин бошланмайди (психозни кучайтириши мумкин). Дорини ўзича тўхтатмасин: психиатр билан арипипразолга ўтказиш ёки қўшиш кўриб чиқилсин. Пролактин >100 нг/мл, бош оғриғи ёки кўриш бузилса — гипофиз МРТ'});
   if(b.homilador&&l.tsh!=null&&l.tsh<0.4&&!(l.trab>1.75)&&TZ.sel.includes('thyrotox')&&!c.qolda['Тиреотоксикоз аввал тасдиқланган, Тирозол ичяпти'])W2.push({daraja:'info',matn:'Ҳомиладорликнинг 1-триместрида ТТГ пасайиши кўп учрайди (ХГЧ таъсири), айниқса кўп қусишда. АТ-рТТГ манфий, буқоқ ва орбитопатия йўқ бўлса — тиреостатик берилмайди; эркин Т4 ва ТТГ 3–4 ҳафтадан кейин. АТ-рТТГ текширилмаган бўлса — текширилсин (Грейвсни истисно қилиш). Кучли қусишда — суюқлик, электролитлар (гинеколог билан)'});
   if(b.thyroid_ca&&TZ.sel.includes('thyroid_hypo'))W2.push({daraja:'info',matn:`Қалқонсимон без саратонидан кейин ТТГ мақсади хавф гуруҳига боғлиқ (ATA): паст хавф ва тўлиқ жавобда — 0,5–2; оралиқ — 0,1–0,5; юқори хавф ёки қолдиқ касалликда — <0,1. Ҳар 6–12 ойда тиреоглобулин + АТ-ТГ (бир лабораторияда) ва бўйин УЗИ — онколог билан${l.tsh!=null?`. Ҳозир ТТГ ${F1(l.tsh)}`:''}`});
   if(l.k!=null&&l.k<3.5&&TZ.sel.includes('hypertension'))W2.unshift({daraja:'red',matn:`Гипокалиемия (K ${F1(l.k)}) + артериал гипертензия — бирламчи гиперальдостеронизм скрининги: альдостерон ва ренин (АРН) қони спиронолактон бошлашдан ОЛДИН олинсин (калий ≥4 гача тикланганда). Калий хлорид / Аспаркам; тиазид дозаси оширилмасин${l.k<3.0?'. K <3,0 — бугун ЭКГ, оғир бўлса в/в калий (стационар)':''}. АРН мусбат бўлса — буйрак усти КТ`});
   if(TZ.sel.some(x=>x==='diabetes_t1')){const su=rows.filter(r=>/^(gliclazide|glimepiride)$/.test(r.dori));if(su.length){rows=rows.filter(r=>!su.includes(r));W2.push({daraja:'amber',matn:`1-тур / LADA: ${su.map(nmR).join(', ')} ТЎХТАТИЛАДИ — сульфонилмочевина бета-ҳужайралар тугашини тезлаштиради; инсулин асосий даво`})}}
   if(dmS&&b.proliferativ){const g=rows.filter(r=>/^(semaglutide|tirzepatide)$/.test(r.dori)&&!r.hozir);if(g.length)rows=rows.filter(r=>!g.includes(r))}
   {const nw=rows.filter(r=>!r.hozir&&!r.extra&&(HC.ACE.test(r.dori)||HC.ARB.test(r.dori)||HC.CCB.test(r.dori)||HC.TZD.test(r.dori)));if(nw.length){const has=re=>nw.some(r=>re.test(r.dori)),RAS=has(HC.ACE)||has(HC.ARB),T0=String(symText()).split(/[\n.;]+/).filter(x=>!/(тўхтат|тухтат|ташла|ичмай|ичмаган)/i.test(x)).join(' '),out=[];
     const G=[[RAS,/(лозартан|лориста|валсартан|диован|телмисартан|микардис|кандесартан|ирбесартан|периндоприл|престариум|эналаприл|энап|лизиноприл|диротон|рамиприл|каптоприл)/ig],[has(HC.CCB),/(амлодипин|норваск|нифедипин|коринфар|фелодипин|леркамен|леркамин|лерканидипин|занидип)/ig],[has(HC.TZD),/(гипотиазид|гидрохлортиазид|индапамид|арифон)/ig]];
     G.forEach(([on,re])=>{if(!on)return;(T0.match(re)||[]).forEach(w=>{const x=w[0].toUpperCase()+w.slice(1).toLowerCase();if(!out.includes(x))out.push(x)})});
     const own=nw.map(r=>String(r.savdo||'')).join(' ').toLowerCase();const o2=out.filter(x=>!own.includes(x.toLowerCase()));
     if(o2.length)W2.push({daraja:'amber',matn:`Анамнездаги ${o2.join(', ')} ТЎХТАТИЛАДИ — ўрнига ${nw.map(nmR).join(' + ')} (бир синфдаги дорини икки марта ичмасин; иАПФ + БРА бирга мумкин эмас)`})}}
   /* 5.18.3: финеренон — иАПФ/БРА максимал дозада бўлиб, А/К такрор ≥3 сақланса (KDIGO); иАПФ/БРА ҳозир бошланаётган бўлса — кейинги босқич */
   if(TZ._acrNote)rows=rows.filter(r=>!(r.dori==='finerenone'&&!r.hozir));
   {const fi=rows.find(r=>r.dori==='finerenone'&&!r.hozir);const RA=/^(perindopril|losartan|amlessa|noliprel|vamloset|lortenza|ekvator|co_amlessa|co_vamloset|ekvapress|acei_arb|lisinopril|valsartan)$/;if(fi&&rows.some(r=>RA.test(r.dori)&&!r.hozir)){rows=rows.filter(r=>r!==fi);W2.push({daraja:'info',matn:`Финеренон ҳозир ёзилмади: аввал иАПФ/БРА максимал чидалган дозагача (4–8 ҳафта). Шундан кейин сийдик А/К такрор ≥3 мг/ммоль${l.acr!=null?` (ҳозир ${F1(l.acr)})`:''} ва калий <4,8 бўлса — финеренон 10–20 мг`})}}
   {const ST=W2.filter(w=>/ТЎХТАТИЛАДИ/.test(w.matn||'')).map(w=>w.matn.toLowerCase()).join(' '),L=(TZ._dmStop||[]).filter(o=>!(o.i&&ST.includes(o.i))).map(o=>o.n);if(L.length)W2.push({daraja:'amber',matn:`Анамнездаги ${L.join(', ')} ТЎХТАТИЛАДИ — шифокор режадан олиб ташлади`})}
   if(TZ._acrNote)W2.push({daraja:'amber',matn:TZ._acrNote});
   /* 5.18.9: иккита дигидропиридин КК блокатори бирга бўлмасин; шиш — КК блокатор сабаб бўлиши мумкин */
   {const T=String(symText()).toLowerCase(),dhp=T.match(/леркам[еи]н|лерканидипин|занидип|амлодипин|норваск|нифедипин|коринфар|фелодипин/);const newC=rows.filter(r=>!r.hozir&&HC.CCB.test(r.dori));
    if(dhp&&newC.length&&!/амлодипин|норваск/.test(dhp[0])){const w=dhp[0][0].toUpperCase()+dhp[0].slice(1);if(!W2.some(x=>(x.matn||'').toLowerCase().includes(dhp[0])&&/ТЎХТАТИЛАДИ/.test(x.matn)))W2.push({daraja:'amber',matn:`Анамнездаги ${w} ТЎХТАТИЛАДИ — ${newC.map(nmR).join(' + ')} ичида амлодипин бор (иккита КК блокатори бирга мумкин эмас)`})}
    if(dhp&&/шиш/.test(T+String(val('objective')||'').toLowerCase()))W2.push({daraja:'info',matn:'Шиш: КК блокатори (амлодипин, леркамен, нифедипин) тўпиқ/оёқ шишини беради — дозага боғлиқ. Шиш кучли бўлса: КК блокатор дозасини камайтириш ёки иАПФ/БРА + диуретик'})}
   /* 5.19.1: ГПП-1 — ошқозон-ичак ножўя таъсирлари ва наркоз/эндоскопия (шифокор учун, манбалари билан) */
   if(rows.some(r=>/^(semaglutide|tirzepatide|liraglutide|dulaglutide|insulin_glp1)$/.test(r.dori)))W2.push({daraja:'info',matn:'ГПП-1 ошқозон-ичак ножўя таъсирлари (10–30%, асосан доза оширилганда, ўтиб кетади): 1-қадам — титрлашни секинлаштириш ёки олдинги дозага қайтиш (ADA Standards 2025; секин титрлаш ножўя таъсирни камайтиради — Diabetes Care 2025;48:1607). Симптоматик, қисқа муддат ва фақат симптомда: кўнгил айниш — ондансетрон 4 мг ёки итоприд 50 мг × 3 (5–7 кун); метоклопрамид ≤5 кун (EMA). Прокинетикни ГПП-1 билан мунтазам бериш бўйича РКТ йўқ. Даволаш фонида гастропарез белгилари — ГПП-1 дозасини камайтириш/тўхтатиш (прокинетик билан яшириш эмас). Қабзият — макрогол/псиллиум; ич кетиш — лоперамид; изжога — ИПП/алгинат. Наркоз ва эндоскопия: кўпчиликда давом эттирилади, 24 соат олдин суюқ парҳез; юқори хавфда (титрлаш даври, симптомлар) — индивидуал қарор (ASA/AGA/ASMBS/ISPOR/SAGES, 2024)'});
   if(TZ._t2ket&&TZ.sel.includes('diabetes_t2'))W2.unshift({daraja:'amber',matn:'2-тур диабет + кетоз: сабаби кўпинча декомпенсация (глюкотоксиклик) ёки иНГЛТ2. 1-тур деб ўзгартирилмади. Инсулин кечиктирилмайди; LADA истисно — анти-GAD ҳозир, С-пептид қанд 2–4 ҳафта барқарор бўлгач (ҳозир паст чиқиши мумкин)'});
   if(TZ._t1gumon&&TZ.sel.includes('diabetes_t1'))W2.unshift({daraja:'red',matn:'Ёш, тез озиш ва/ёки кетоз — 1-тур (ёки LADA) эҳтимоли юқори: метформин/таблетка билан бошланмайди, инсулин. Бугун: С-пептид, анти-GAD, сийдик/қон кетони, КЩС. Қусиш, қорин оғриғи, ҳансираш, ацетон ҳиди бўлса — шошилинч стационар (ДКА)'})}
  {const ST=String(symText());if(TZ.sel.some(x=>/^diabetes_t[12]$/.test(x))&&/(кечаси|тунда|тунги)[^.\n]{0,25}(гипо|тер бос|қалтир|калтир)/i.test(ST)&&/бош[^.\n]{0,15}(оғри|огри)/i.test(ST))W2.push({daraja:'amber',matn:'Бош оғриғи + тунги гипогликемия: эрталабки бош оғриғи тунги гипо белгиси бўлиши мумкин — 03:00 да қанд ўлчансин, кечки базал/овқат инсулини камайтирилсин; АҚБ ўлчансин. Кучли, янги ёки «ҳаётимдаги энг кучли» бош оғриғи, неврологик белги — шошилинч текширув'})}
  {const EX=exFind(c);EX.w.forEach(w=>W2.push(w));
   if(EX.karotid&&!rows.some(r=>r.dori==='statin'))W2.push({daraja:'amber',matn:'⛔ Каротид атеросклерози бор, лекин режада СТАТИН ЙЎҚ — «+ Базадан дори» → Статин (розувастатин 20 мг ёки аторвастатин 40 мг)'});
   if(EX.enmg&&EX.enmg.ax&&EX.enmg.sev&&rows.some(r=>r.dori==='thioctic_acid'&&!r.tomchi))W2.push({daraja:'info',matn:'ЭНМГ да оғир аксонал зарарланиш — стационарда тиоктик кислота 600 мг томчи орқали 10 кун («+ Томчи / укол»), кейин таблетка'});
   const tx=(()=>{try{return (symText()+'\n'+String(val('other')||'')).toLowerCase()}catch(e){return ''}})(),ids=rows.map(r=>r.dori),has=a=>a.some(x=>ids.includes(x));
   const NSAID=ids.includes('diclofenac')||/(диклофенак|клодифен|вольтарен|ортофен|наклофен|диклак|ибупрофен|нурофен|напроксен|налгезин|мелоксикам|мовалис|амелотекс|нимесулид|найз|нимесил|кеторолак|кеторол|кетонал|кетопрофен|дексалгин|декскетопрофен|целекоксиб|целебрекс|эторикоксиб|аркоксиа|лорноксикам|ксефокам|ацеклофенак|аэртал)/.test(tx);
   const RAAS=has(['acei_arb','perindopril','losartan','amlessa','noliprel','vamloset','lortenza','co_amlessa','co_vamloset','ekvapress','valodip','co_valodip'])||/(периндоприл|эналаприл|лизиноприл|рамиприл|каптоприл|лозартан|валсартан|телмисартан|ирбесартан|кандесартан|престариум|нолипрел|амлесса|лортенза|вамлосет|экватор|диротон|эднит|берлиприл)/.test(tx);
   const DIU=has(['noliprel','co_amlessa','co_vamloset','ekvapress','co_valodip','torasemide','furosemide_iv','spironolactone'])||/(индапамид|гидрохлоротиазид|торасемид|фуросемид|диувер|арифон|верошпирон|спиронолактон|гипотиазид)/.test(tx);
   const SG=has(['sglt2','empagliflozin','met_dapa','met_empa'])||/(дапаглифлозин|эмпаглифлозин|форсига|джардинс|дапамет|синджарди)/.test(tx);
   const ACZ=/(диакарб|ацетазоламид)/.test(tx),DUL=/(дулоксетин|дулоксента|друлаликс|драликс|симбалта)/.test(tx)||rows.some(r=>r.dori==='neuropathic_pain'&&/дулоксетин/i.test((r.y||'')+(r.savdo||'')+(r.inn||''))),ASA=ids.includes('aspirin')||ids.includes('clopidogrel')||/(кардиомагнил|аспирин|ацетилсалицил|тромбо асс|клопидогрел|плавикс)/.test(tx);
   if(NSAID&&RAAS&&(DIU||SG))W2.push({daraja:'amber',matn:`⛔ «Учлик зарба»: яллиғланишга қарши дори (НЯҚД) + иАПФ/сартан + ${DIU?'диуретик':''}${DIU&&SG?' ва ':''}${SG?'иНГЛТ2':''} — ўткир буйрак шикастланиши хавфи. НЯҚД берилмасин (оғриққа парацетамол); зарур бўлса 3 кундан ошмасин, сув етарли, креатинин назорати`});
   else if(NSAID&&RAAS)W2.push({daraja:'amber',matn:'НЯҚД + иАПФ/сартан — буйрак функцияси ва АҚБ ёмонлашиши мумкин: қисқа курс, креатинин назорати'});
   if(ACZ&&SG)W2.push({daraja:'amber',matn:'⛔ Ацетазоламид (Диакарб) + иНГЛТ2 — метаболик ацидоз ва кетоацидоз хавфи; бирга берилмасин'});
   if(ACZ&&DIU)W2.push({daraja:'amber',matn:'Ацетазоламид + тиазид/петля диуретиги — калий тушиши ва сувсизланиш хавфи'});
   if(DUL&&(NSAID||ASA))W2.push({daraja:'amber',matn:`Дулоксетин + ${NSAID?'НЯҚД':'антиагрегант'} — ошқозон-ичакдан қон кетиш хавфи ошади${NSAID?'; НЯҚД зарур бўлса — ошқозонни ҳимоя қилувчи (омепразол 20 мг)':''}`});
   if(ids.includes('milgamma')&&(ids.includes('b12')||/(нутрицит|цианокобаламин|комбилипен|нейробион|нейромультивит|энтровит|витаксон|компливит б)/.test(tx)))W2.push({daraja:'amber',matn:'B витаминлари такрорланяпти (Мильгамма + бошқа B1/B6/B12 препарати) — биттаси қолсин'})}
  {const S=new Set();W2.forEach(w=>{const m=w.matn.match(/^Анамнездаги (.+?) (\(«[^»]*»\) )?ТЎХТАТИЛАДИ/)||w.matn.match(/^Анамнездаги (.+?) \(«/);if(m&&/ТЎХТАТИЛАДИ/.test(w.matn))m[1].split(/,\s*/).forEach(x=>S.add(x.replace(/\s*\(«.*$/,'')));const o=w.matn.match(/режадан олиб ташланди: ([^.]+)\./);if(o&&TZ._anamStop!==false){const td=(()=>{try{return textDrugs().map(x=>x.id)}catch(e){return []}})();o[1].split(/,\s*/).forEach(x=>{const r=Object.entries(DR).find(([id,d])=>((d.bemor&&d.bemor.inn)||d.nomi)===x);if(r&&td.includes(r[0]))S.add(x)})}});TZ._stopL=[...S].map(x=>x[0].toUpperCase()+x.slice(1))}
  /* 5.18.2: семаглутид/тирзепатид охирги рўйхатда йўқ бўлса — унинг контрацепция огоҳлантириши ҳам чиқмайди */if(!rows.some(r=>/^(semaglutide|tirzepatide|liraglutide|dulaglutide)$/.test(r.dori)))W2=W2.filter(w=>!/(ҳомиладорликдан|режаси бўлса) 2 ой олдин тўхтатилади/.test(w.matn||''));
  /* ===== 5.19.2: ХАВФСИЗЛИК ҚОИДАЛАРИ — олиб ташланган дори «ёзилмайди» рўйхатига ўтади, шифокор белгиласа қайтади ===== */
  try{const L=c.lab,B=c.belgi||{},Fz=x=>String(Math.round(x*100)/100).replace('.',',');p.ochiq=p.ochiq||[];const RXD=Array.isArray(TZ.rx&&TZ.rx.dm)?TZ.rx.dm:[];
   const mv=(pred,holat)=>{const out=[];rows=rows.filter(r=>{if(pred(r)&&!r.hozir&&!r.qolda&&!TZ.on[r.dori]&&!RXD.includes(r.dori)){out.push(r);if(!p.ochiq.some(o=>o.dori===r.dori))p.ochiq.push({dori:r.dori,nomi:r.inn||r.nomi||(DR[r.dori]||{}).nomi,holat});return false}return true});return out};
   const nm=g=>g.map(r=>r.inn||r.nomi||(DR[r.dori]||{}).nomi).join(', ');
   /* 5.19.3 */{const kt=num('ket')!=null?num('ket'):otherNum(/кетон[^:\d\n]{0,20}:?\s*(\d+[.,]?\d*)/i);if(kt!=null&&kt>=2){const g=mv(r=>/^metformin/.test(r.dori),'Сийдикда кетон '+Fz(kt)+' — кетон йўқолгунча');if(g.length)W2.push({daraja:'amber',matn:`Метформин ҳозир ёзилмади: сийдикда кетон ${Fz(kt)} (ацидоз хавфи). Кетон 2 марта манфий бўлгач, 500 мг кечқурундан бошланади`})}}
   // 1) климакс ташхиси қўйилмаган — ГЗТ йўқ
   if(!dxs.some(d=>d.protokol==='menopause')){const g=mv(r=>/^(estradiol_mht|estradiol_tab|progesterone|femoston_110|femoston_conti|tibolone)$/.test(r.dori),'Климакс ташхиси қўйилмаган — ГЗТ ёзилмайди');if(g.length)W2.push({daraja:'amber',matn:`ГЗТ (${nm(g)}) ёзилмади: климакс ташхиси қўйилмаган (қизиб кетиш/терлаш белгиланмаган). Шикоят бўлса — белгиланг`})}
   // 2) паст босим ёки босим пастроқ + тахикардия — янги босим дориси бошланмайди
   {const sb=L.sbp,db=L.dbp,pu=L.pulse;if(sb!=null&&(sb<110||(sb<120&&pu>100))){const g=mv(r=>HC.ACE.test(r.dori)||HC.ARB.test(r.dori)||/^(amlodipine|bisoprolol|carvedilol|moxonidine|torasemide)$/.test(r.dori),`Босим ${sb}/${db||'?'} — ҳозир бошланмайди`);if(g.length)W2.unshift({daraja:'amber',matn:`Босим ${sb}/${db||'?'}${pu>100?', пульс '+pu:''} — ${nm(g)} ҳозир бошланмайди (сувсизланиш эҳтимоли). Қанд ва суюқлик тузалгач, босим ≥130/80 бўлса — қайта кўриб чиқилади`})}}
   /* 5.40: бошқа мутахассис дорилари билан хавфсизлик */{const BQ=window.TZ_BOSHQA(symText()),has=g=>BQ.some(x=>x.g===g),ids=rows.map(r=>r.dori);
     if(has('anti')){if(ids.some(d=>/^(aspirin|diclofenac|ibuprofen_sat)$/.test(d)))W2.unshift({daraja:'red',matn:`Антикоагулянт/антиагрегант ичяпти (${BQ.filter(x=>x.g==='anti').map(x=>x.n).join(', ')}) — аспирин ва ЯҚНВ қўшилса катта қон кетиш хавфи; кўрсатмасиз ёзилмасин`});
       if(ids.some(d=>/^(neuropathic_pain|escitalopram|paroxetine|ssri_vasomotor|depress20)$/.test(d)))W2.push({daraja:'amber',matn:'Антикоагулянт + дулоксетин/СИОЗС — қон кетиш хавфи ошади (вақтни ажратиш ёрдам бермайди): ошқозон ҳимояси (пантопразол 20 мг), милк қонаши ва қора ахлатни кузатиш; хавф юқори бўлса — прегабалин'})}
     if(has('immuno')||has('cyclo')){W2.push({daraja:'amber',matn:`Иммуносупрессант ичяпти (${BQ.filter(x=>x.g==='immuno'||x.g==='cyclo').map(x=>x.n).join(', ')}) — дозасига тегилмайди, нефролог/трансплантолог тавсияси асосида давом этади. Омепразол такролимусни оширади — керак бўлса пантопразол. Янги дори бошланса — нефрологга хабар`});
       if(BQ.some(x=>x.n==='Микофенолат')&&c.jins==='ayol'&&(c.yosh||0)<50)W2.push({daraja:'red',matn:'Микофенолат — тератоген: ишончли контрацепция шарт; ҳомиладорлик режаси бўлса — олдиндан нефролог билан'})}
     if(has('cyclo')&&ids.includes('statin'))W2.unshift({daraja:'red',matn:'Циклоспорин + розувастатин: доза 5 мг дан ошмасин (миопатия хавфи)'});}
   // 3) фарзанд режаси / ҳомиладорлик — тератоген дорилар контрацепциясиз йўқ
   if(c.jins==='ayol'&&(B.farzand_rejasi||B.homilador)&&!B.kontratseptsiya){const g=mv(r=>/^(spironolactone|statin|perindopril|losartan|semaglutide|tirzepatide|acei_arb)$/.test(r.dori)||HC.ACE.test(r.dori)||HC.ARB.test(r.dori),'Фарзанд режаси — контрацепциясиз ёзилмайди');if(g.length)W2.unshift({daraja:'red',matn:`Фарзанд режаси бор: ${nm(g)} — ҳомиладорликда хавфли, ишончли контрацепциясиз ёзилмади`})}
   // 4) ГПП-1 энди бошланаётган бўлса — базал инсулин 20% камаяди (HbA1c <8)
   {const newGlp=rows.some(r=>/^(semaglutide|tirzepatide)$/.test(r.dori)&&!r.hozir),ins=rows.find(r=>/^(insulin_basal|insulin_nph)$/.test(r.dori)&&r.hozir);if(newGlp&&ins&&L.hba1c!=null&&L.hba1c<8){const m=String(ins.y||'').match(/^(\d{1,3}) бирлик/);if(m){const d0=+m[1],d1=Math.max(4,Math.round(d0*0.8));ins.y=`${d1} бирлик (аввал ${d0}) — ГПП-1 бошланган кундан 20% камроқ, ҳар куни бир вақтда, қорин терисига. Ҳар 3 кунда эрталаб оч қоринга қанд: 6 дан паст — яна 2 бирлик камайтиринг; 4 дан паст — 4 бирлик камайтиринг ва қўнғироқ қилинг; 10 дан юқори — 2 бирлик қўшинг. ГПП-1 дозаси ошган сари инсулин тўхтатилишгача камаяди`;W2.push({daraja:'amber',matn:`HbA1c ${Fz(L.hba1c)}% — ГПП-1 қўшилгани учун базал инсулин ${d0} → ${d1} бирлик (−20%, гипогликемия олди олинади)`})}}}
   // 5) исботи чекланган ёрдамчи дорилар — бошида белгиланмайди
   {const WK=/^(udca|milgamma|psyllium|berberine|omega3|magnesium_b6|zinc|myo_inositol|selenium)$/;mv(r=>WK.test(r.dori)&&!r.asosiy&&!(TZ.oz==='tabletka'&&/^(psyllium|berberine)$/.test(r.dori))&&!(r.dori==='milgamma'&&L.b12!=null&&L.b12<200),'ёрдамчи — исботи чекланган; керак бўлса белгиланг')}
   // 6) Гилберт синдроми
   {const bil=otherNum(/(?:умумий\s*)?билирубин[^:\d\n]{0,20}:?\s*(\d+[.,]?\d*)/i);if(bil!=null&&bil>21&&!(L.alt>40)&&!(L.ast>40))W2.push({daraja:'amber',matn:`Умумий билирубин ${Fz(bil)} (>21), АЛТ/АСТ нормал — Гилберт синдроми эҳтимоли: тўғри ва билвосита билирубин, ретикулоцит, ЛДГ (гемолиз истисно). Тасдиқланса даво шарт эмас`})}
   /* 5.19.3 */if(TZ._acrDrop!=null)W2.push({daraja:'amber',matn:`Сийдик суюлган (креатинин ${Fz(TZ._ucrLow)} ммоль/л, <3) — А/К ҳисобланмади (${Fz(TZ._acrDrop)} ишончсиз). Эрталабки биринчи сийдикда қайта`});
   if(TZ._protOnly!=null)W2.push({daraja:'amber',matn:`Сийдикда оқсил ${Fz(TZ._protOnly)} г/л — бу концентрация (сийдик қанча суюқлигига боғлиқ), A даражаси қўйилмайди. Шу сийдикда креатинин ёки микроальбумин керак: оқсил/креатинин ёки А/К`});
   if(L.acr==null&&(L.a_src==='pcr'||L.a_src==='p24')&&L.a_kat>=2&&TZ.sel.includes('dm_nephropathy')&&!dxs.some(d=>d.protokol==='dm_nephropathy')){const e=L.egfr,G=e==null?null:e>=90?'1':e>=60?'2':e>=45?'3а':e>=30?'3б':e>=15?'4':'5',k=L.a_kat;const q=L.a_src==='pcr'?`оқсил/креатинин ${Fz(L.pcr)} мг/ммоль`:`суткалик оқсил ${Fz(L.p24)} мг`;const t={protokol:'dm_nephropathy',matn:`Диабетик нефропатия — сурункали буйрак касаллиги (СБК) ${G?'G'+G+' ':''}A${k} (протеинурия: ${q} — ${k===2?'ўртача ошган':'кескин ошган'}${e!=null?`; eGFR ${e} мл/дақ`:''})${(e==null||e>=60)?' — дастлабки: 3–6 ойда яна 2 марта, 3 тадан 2 тасида ошган бўлса тасдиқланади':''}`,mkb:'E11.2, N18.'+(G?G.replace(/[аб]/,'')[0]:'9')};dxs.push(t);if(Array.isArray(p.tashxislar)&&p.tashxislar!==dxs)p.tashxislar.push(t)}
   if(L.a_kat&&TZ.sel.includes('dm_nephropathy')&&dxs.some(d=>d.protokol==='dm_nephropathy')){p.tashxis_yoq=(p.tashxis_yoq||[]).filter(q=>q.protokol!=='dm_nephropathy');p.ogohlantirish=(p.ogohlantirish||[]).filter(w=>!/нефропатия[^:]*: ташхис қўйилмади/.test(w.matn))}
   {const kt=num('ket')!=null?num('ket'):otherNum(/кетон[^:\d\n]{0,20}:?\s*(\d+[.,]?\d*)/i);if(kt!=null&&kt>=1&&(L.a_kat>=2||TZ._protOnly!=null)){W2.push({daraja:'amber',matn:`Сийдикда кетон ${Fz(kt)} — декомпенсация фонида сийдик оқсили/альбумини вақтинча ошади: A даражаси ишончсиз. Кетон йўқолиб, қанд 2–4 ҳафта барқарор бўлгач, эрталабки сийдикда қайта`});const d=dxs.find(d=>d.protokol==='dm_nephropathy');if(d&&!/кетонурия фонида/.test(d.matn))d.matn=d.matn.replace(/ — дастлабки:[^]*$/,'')+' — дастлабки (кетонурия фонида ишончсиз): компенсациядан кейин 3–6 ойда яна 2 марта'}}
   /* ===== 5.20: БУЙРАК — сийдик ташхислари, ишончлилик, нефролог, eGFR бўйича доза, даво босқичлари ===== */
   try{const SBR=TZ._sb,eg=L.egfr,ON=id=>rows.some(r=>r.dori===id),OFF=id=>(p.ochiq||[]).find(o=>o.dori===id),add=(r,t)=>{if(r.y&&!String(r.y).includes(t))r.y=String(r.y)+' — '+t;else if(!r.y)r.y=t};
    const dd=n=>{const d=new Date();d.setDate(d.getDate()+n);return d.toLocaleDateString('ru-RU')};
    // а) ишончлилик ва тест-полоска — нефропатия ташхисида
    const ishJ=SBR?(SBR.ish||[]).filter(x=>!/^(Тест-полоска|Аскорбин)/.test(x)):[];const dN=dxs.find(d=>d.protokol==='dm_nephropathy');if(dN)dN.matn=dN.matn.replace('(СБК)  A','(СБК) A');
    if(dN&&ishJ.length&&!/ишончсиз/.test(dN.matn))dN.matn=dN.matn.replace(/ — дастлабки:[^]*$/,'')+' — дастлабки (натижа ишончсиз: '+ishJ[0].split(' — ')[0].toLowerCase()+'): сабаби бартараф этилгач А/К қайта';
    if(dN&&SBR&&SBR.Ataxmin&&!/тахминий/.test(dN.matn))dN.matn+=' (тест-полоска — тахминий)';
    // б) сийдикдан қўшимча (ёндош) ташхислар → бланкада «ёндош»
    p.sbDx=[];if(SBR){const ADD=/^(N10|N30\.0|R82\.7|R82\.8|N05\.9|R31|N04\.9|N28\.9)$/;const ex=dxs.map(x=>x.mkb||'').join(' ');
      (SBR.dx||[]).forEach(x=>{if((ADD.test(x.mkb)||(x.mkb==='R80'&&SBR.nefrotik))&&!ex.includes(x.mkb)&&!p.sbDx.some(y=>y.icd===x.mkb))p.sbDx.push({t:x.t,icd:x.mkb,d:x.d})});
      if((SBR.nefro||[]).length)W2.push({daraja:'amber',matn:'Нефролог маслаҳати керак (KDIGO 2024): '+SBR.nefro.join('; ')});
      if(TZ._acrBnd!=null&&SBR.acr==null)W2.push({daraja:'amber',matn:`Бланкадаги А/К ${Fz(TZ._acrBnd)} — анализатор категорияси чегараси, ҳақиқий қиймат эмас; ҳисобга олинмади. Микроальбумин ва сийдик креатинини керак`})}
    // в) eGFR бўйича доза (KDIGO 2022, ADA 2025, йўриқномалар)
    if(eg!=null){const NOTE=[];const hz=id=>rows.find(r=>r.dori===id&&(r.hozir||r.qolda||TZ.on[id]));
     const EG=[
      ['metformin',30,'eGFR <30 — метформин мумкин эмас (лактатацидоз)'],
      ['met_dapa',45,'eGFR <45 — метформинли комбинация мумкин эмас (алоҳида: дапаглифлозин + метформин ≤1000 мг)'],['met_empa',45,'eGFR <45 — метформинли комбинация мумкин эмас (алоҳида компонентлар)'],
      ['met_sita',45,'eGFR <45 — метформинли комбинация мумкин эмас (алоҳида компонентлар)'],['met_vilda',45,'eGFR <45 — метформинли комбинация мумкин эмас (алоҳида компонентлар)'],
      ['glimepiride',30,'eGFR <30 — глимепирид мумкин эмас (узоқ гипогликемия)'],['nitrofurantoin',30,'eGFR <30 — нитрофурантоин самарасиз ва токсик (фосфомицин)'],
      ['alendronate',35,'eGFR <35 — алендронат мумкин эмас'],['zoledronic',35,'eGFR <35 — золедронат мумкин эмас'],['spironolactone',30,'eGFR <30 — спиронолактон: гиперкалиемия хавфи'],
      ['ibuprofen_sat',30,'eGFR <30 — НЯҚВ мумкин эмас'],['diclofenac',30,'eGFR <30 — НЯҚВ мумкин эмас']];
     EG.forEach(([id,lim,t])=>{if(eg<lim){const g=mv(r=>r.dori===id,t);const h=hz(id);if(h)NOTE.push('⛔ '+t+' — бемор ҳозир ичяпти, тўхтатинг')}});
     const AD=[['metformin',30,45,'eGFR 30–44: кунига 1000 мг дан ошмасин'],['dpp4',0,50,'eGFR <50: вилдаглиптин 50 мг кунига 1 марта (ситаглиптин: 30–44 → 50 мг, <30 → 25 мг)'],
      ['glimepiride',30,60,'eGFR <60: 1 мг дан, гипогликемия хавфи'],['gliclazide',0,30,'eGFR <30: 30 мг дан, гипогликемия хавфи'],['pregabalin',30,60,'eGFR 30–60: доза 2 баравар кам'],['pregabalin',0,30,'eGFR <30: 75 мг кунига 1 марта'],
      ['allopurinol',0,60,'eGFR <60: 50 мг дан бошланади'],['colchicine',30,60,'eGFR 30–60: 0,5 мг кунига 1 марта'],['colchicine',0,30,'eGFR <30: 0,5 мг ҳафтада 2 марта'],
      ['levofloxacin',0,50,'eGFR <50: 1-кун 500 мг, кейин 250 мг кунига'],['amoxiclav',0,30,'eGFR <30: 500/125 мг кунига 2 марта'],['fluconazole',0,50,'eGFR <50: биринчи дозадан кейин доза 2 баравар кам'],
      ['ibuprofen_sat',30,60,'eGFR <60: энг қисқа муддат, креатинин назорати'],['diclofenac',30,60,'eGFR <60: энг қисқа муддат, креатинин назорати'],
      ['sglt2',20,45,'eGFR <45: қанд туширувчи таъсири суст — буйрак ва юрак ҳимояси учун давом'],['empagliflozin',20,45,'eGFR <45: қанд туширувчи таъсири суст — буйрак ва юрак ҳимояси учун давом'],
      ['insulin_basal',0,30,'eGFR <30: инсулинга эҳтиёж камаяди — дозани 10–25% камайтириш, гипогликемия назорати']];
     AD.forEach(([id,lo,hi,t])=>{if(eg>=lo&&eg<hi)rows.filter(r=>r.dori===id).forEach(r=>add(r,t))});
     if(NOTE.length)NOTE.forEach(t=>W2.unshift({daraja:'red',matn:t}))}
    /* 5.21: финеренон, спиронолактон, дапаглифлозин, ЮЕ, SELECT — йўриқнома + KDIGO */
    const RASID=['acei_arb','perindopril','losartan','amlessa','noliprel','vamloset','lortenza','ekvator','co_amlessa','co_vamloset','ekvapress','valodip','co_valodip','lazart'];
    const rasOld=rows.some(r=>RASID.includes(r.dori)&&r.hozir)||/лизиноприл|эналаприл|периндоприл|рамиприл|лозартан|валсартан|телмисартан|ирбесартан|кандесартан|диротон|престариум|амлесса|нолипрел|лориста|ко-?диротон|эдарби|микардис/i.test(String(val('complaint')||'')+' '+String(val('goal')||''));
    TZ._rasOld=rasOld;
    if(rows.some(r=>r.dori==='finerenone'&&!r.hozir&&!r.qolda&&!TZ.on.finerenone)&&!rasOld){mv(r=>r.dori==='finerenone','иАПФ/сартан ҳозир бошланяпти — финеренон 4–8 ҳафтадан кейин, максимал дозада (йўриқнома)')}
    {const sp=rows.find(r=>r.dori==='spironolactone'),fi=rows.find(r=>r.dori==='finerenone');if(sp&&fi){if(fi.hozir&&!sp.hozir)mv(r=>r.dori==='spironolactone','Финеренон билан бирга мумкин эмас (KDIGO 2027 1.2.2)');else mv(r=>r.dori==='finerenone','Спиронолактон билан бирга мумкин эмас (KDIGO 2027 1.2.2)');W2.push({daraja:'red',matn:'Спиронолактон ва финеренон бирга берилмайди — гиперкалиемия (KDIGO 2027 1.2.2, йўриқнома)'})}}
    if(eg!=null&&eg>=20&&eg<25)rows.filter(r=>r.dori==='sglt2'&&!r.hozir).forEach(r=>add(r,'eGFR 20–24: дапаглифлозин бошланмайди (йўриқнома ≥25) — эмпаглифлозин 10 мг'));
    if(c.belgi&&c.belgi.yurak_yet&&!rows.some(r=>['sglt2','empagliflozin','met_dapa','met_empa'].includes(r.dori))&&(eg==null||eg>=20)&&!(c.belgi.homilador))W2.push({daraja:'amber',matn:'Юрак етишмовчилиги: иНГЛТ2 (дапаглифлозин/эмпаглифлозин 10 мг) — ФВ ва альбуминуриядан қатъи назар (ESC 2023, KDIGO 2024/2027)'});
    // г) БУЙРАК ДАВО БОСҚИЧЛАРИ (KDIGO 2022/2024) — шифокор панели учун
    const dm=TZ.sel.some(x=>/^diabetes_t2$/.test(x)),t1=TZ.sel.includes('diabetes_t1');const ak=L.a_kat;
    const kid=TZ.sel.includes('dm_nephropathy')||(eg!=null&&eg<60)||(ak>=2&&!(SBR&&SBR.Ataxmin&&ak<3&&!dm));
    p.bq=null;if(kid){const RAS=['acei_arb','perindopril','losartan','amlessa','noliprel','vamloset','lortenza','ekvator','co_amlessa','co_vamloset','ekvapress','valodip','co_valodip','lazart'],SG=['sglt2','empagliflozin','met_dapa','met_empa'],GL=['semaglutide','tirzepatide','insulin_glp1'];
     const st=(ids,nm)=>{const r=rows.find(x=>ids.includes(x.dori));if(r)return '✓ '+nm+' — '+(r.hozir?'давом этади':'ёзилди');const o=(p.ochiq||[]).find(x=>ids.includes(x.dori));if(o)return '⏸ '+nm+' — ҳозир йўқ: '+(o.holat||'шифокор қарори');return '➕ '+nm+' — кўрсатма бор, ёзилмаган (кўриб чиқинг)'};
     const kt=SBR&&SBR.D?SBR.D.ket||0:(otherNum(/кетон[^:\d\n]{0,20}:?\s*(\d+[.,]?\d*)/i)||0);const sbp=(()=>{const m=String(val('bp')||'').match(/(\d{2,3})\s*\/\s*(\d{2,3})/);return m?+m[1]:null})();
     const s0=[];if(kt>=1.5)s0.push('Кетоз: инсулин ва суюқлик; кетон 2 марта манфий бўлгунча иНГЛТ2 ва метформин йўқ');
     if(p.sbDx.some(x=>/^(N10|N30)/.test(x.icd)))s0.push('Сийдик йўли инфекцияси: экма бўйича даволангач А/К қайта');
     if(L.k!=null&&L.k>5.5)s0.push(`Калий ${Fz(L.k)} — аввал калийни тушириш (парҳез, дорилар таҳлили); иАПФ/финеренон кейин`);
     if(ishJ.length)s0.push('Натижа ишончсиз ('+ishJ.map(x=>x.split(' — ')[0].toLowerCase()).join('; ')+') — А/К қайта: '+dd(kt>=1.5?28:14));
     if(sbp!=null&&sbp<100)s0.push(`Босим ${sbp} — иАПФ/сартан энг кичик дозадан, кечқурун`);
     const s1=[];const rasK=(ak>=2&&(dm||t1||TZ.sel.includes('hypertension')||ak>=3))||(eg!=null&&eg<60&&TZ.sel.includes('hypertension'));
     if(rasK)s1.push(st(RAS,'иАПФ ёки сартан'));if((dm&&!t1)&&(eg==null||eg>=20))s1.push(st(SG,'иНГЛТ2'));else if(!dm&&!t1&&eg!=null&&eg>=20&&((L.acr!=null&&L.acr>=22.6)||(L.pcr!=null&&L.pcr>=50)||eg<45))s1.push(st(SG,'иНГЛТ2 (диабетсиз СБК, KDIGO 2024)'));
     s1.push(st(['statin'],'статин'));s1.push(`Назорат ${dd(21)}: калий ва креатинин (креатинин ≤30% ошиши кутилган)`);
     const s2=rasK?['иАПФ/сартан дозасини максимал бардош берадиган дозагача ошириш: лизиноприл 20–40 мг, периндоприл 8–10 мг, лозартан 100 мг, валсартан 320 мг','Босим мақсади: систолик <120–130; туз <5 г/кун'+(eg!=null&&eg<60?'; оқсил 0,8 г/кг':'')]:['Босим ва вазн назорати; туз <5 г/кун'];
     const s3=[`${dd(90)}: А/К ва eGFR қайта`];const kOk=L.k==null||L.k<=4.8;
     if(dm&&!t1&&ak>=2){if(eg!=null&&eg<25)s3.push('Финеренон — eGFR <25, бошланмайди');else if(ON('finerenone'))s1.splice(s1.length-1,0,'✓ финеренон — ёзилди (иРАС аллақачон бор; иНГЛТ2 билан бир вақтда — CONFIDENCE). 2–4 ҳафтада калий; K ≤4,8 бўлса 10→20 мг');else s3.push(!kOk?`Финеренон — калий ${Fz(L.k)} (>4,8), ҳозир бошланмайди`:(rasOld?'Финеренон 10 мг (eGFR 25–59) / 20 мг (≥60) — калий ≤4,8; ёзилмаган бўлса кўриб чиқинг':'А/К ≥3 қолса: финеренон 10 мг (eGFR 25–59) / 20 мг (≥60) — иАПФ/сартан максимал дозага етгач, калий ≤4,8')+' — Ўзбекистонда топилса');
      s3.push(GL.some(ON)?'✓ ГПП-1 (семаглутид) — ёзилган':'Семаглутид (FLOW) — финеренон топилмаса ёки ТМИ ≥25 / HbA1c мақсадда эмас бўлса')}
     else if(ak>=2){s3.push('А/К ≥3 қолса: иАПФ/сартан максимал дозада + иНГЛТ2; нефролог билан');if(t1||(!dm&&L.acr!=null&&L.acr>=22.6))s3.push('Финеренон '+(t1?'1-тур диабетда':'диабетсиз СБК да (А/К ≥22,6)')+' — KDIGO 2027 лойиҳасида таклиф, йўриқномада йўқ (off-label): фақат нефролог билан, автоматик ёзилмайди')}
     {const bmi=num('weight')&&num('height')?num('weight')/Math.pow(num('height')/100,2):null;if(!dm&&!t1&&c.belgi&&c.belgi.yukqtk&&bmi&&bmi>=27&&!GL.some(ON))s3.push(`АССЗ + ТМИ ${Fz(bmi)}: семаглутид 2,4 мг ҳафтада — юрак-қон томир ҳимояси (SELECT; KDIGO 2027 1.3.2)`)}
     const stop=['Креатинин >30% ошса — иАПФ/сартан дозасини камайтириш; сувсизланиш, НЯҚВ, буйрак артерияси стенозини излаш','Калий 5,6–6,0 — иАПФ/сартан дозасини камайтириш, финеренон тўхтатилади; >6,0 — ҳаммаси тўхтатилади, шошилинч','eGFR <20 — иНГЛТ2 янгидан бошланмайди (ичаётган бўлса диализгача давом)','Кетон ёки қусиш/ич кетиш — иНГЛТ2, метформин, иАПФ/сартан, диуретик вақтинча тўхтатилади («касал кун»)'];
     p.bq={G:eg!=null?(eg>=90?'G1':eg>=60?'G2':eg>=45?'G3a':eg>=30?'G3b':eg>=15?'G4':'G5'):null,A:ak?'A'+ak:null,risk:SBR?SBR.risk:null,s0,s1,s2,s3,stop}}
   }catch(e){p.sbDx=p.sbDx||[];p.bq=null}
   // 7) А/К — лаборатория ҳисоблаш хатоси
   if(TZ._acrLab)W2.unshift({daraja:'red',matn:`Лабораторияда А/К ${Fz(TZ._acrLab.lab)} деб ёзилган, лекин микроальбумин ÷ сийдик креатинини = ${Fz(TZ._acrLab.calc)} мг/ммоль — лаборатория ҳисоблаш хатоси. Ҳисобланган қиймат олинди. Лабораторияга хабар беринг (бошқа беморларда ҳам такрорланган бўлиши мумкин)`});
   // 8а) қоида бўйича тўхтатилган қанд дорилари — бемор билиши учун
   {const td=(()=>{try{return textDrugs().map(x=>x.id)}catch(e){return []}})();(TZ._dmDrop||[]).forEach(d=>{if(!RXD.length&&(td.includes(d.id)||(d.id==='sglt2'&&td.includes('met_dapa'))||(d.id==='empagliflozin'&&td.includes('met_empa')))&&!rows.some(r=>r.dori===d.id)){const b=(DR[d.id]&&DR[d.id].bemor)||{};W2.push({daraja:'amber',matn:`Анамнездаги ${b.savdo||b.inn||(DR[d.id]||{}).nomi||d.id} ТЎХТАТИЛАДИ — ${d.w}`});const ni=String(b.inn||(DR[d.id]||{}).nomi||d.id);TZ._stopL=TZ._stopL||[];if(!TZ._stopL.includes(ni))TZ._stopL.push(ni.charAt(0).toUpperCase()+ni.slice(1))}})}
   // 8) кетонурия + иНГЛТ2
   if(TZ._sgltKet)W2.unshift({daraja:'red',matn:`${TZ._sgltKet} — иНГЛТ2 (дапаглифлозин/эмпаглифлозин) берилмайди: эугликемик кетоацидоз хавфи. Бугун қонда кетон (β-гидроксибутират); >3 ммоль/л, қусиш ёки қорин оғриғи бўлса — стационар`});
   if(TZ._katWhy&&rows.some(r=>/^(insulin_basal|insulin_nph)$/.test(r.dori)&&!r.hozir))W2.unshift({daraja:'red',matn:`Катаболизм (${TZ._katWhy}) — базал инсулин кечиктирилмайди. С-пептид ва анти-GAD (LADA)`});
   // 9) ПКОС — истисно текширувлари
   if(c.jins==='ayol'&&(TZ.sel.includes('pcos')||B.sikl_buzilgan)){const need=[];if(L.tsh==null)need.push('ТТГ');if(otherNum(/17[-\s]?(?:ОН|OH|ГП)[^:\d\n]{0,25}:?\s*(\d+[.,]?\d*)/i)==null)need.push('17-ОН-прогестерон (ҳайзнинг 3–5-куни, эрталаб)');if(L.prl_ng!=null&&L.prl_ng>25)need.push('пролактин қайта + макропролактин');if(need.length)W2.push({daraja:'amber',matn:'ПКОС ташхисидан олдин истисно қилинсин: '+need.join(', ')})}
   // 10) аёлда анаболик / тестостерон / ўсиш гормони
   if(c.jins==='ayol'&&B.bozor_dori)W2.push({daraja:'amber',matn:'Аёлда анаболик стероид / тестостерон / ўсиш гормони анамнези — цикл бузилиши, ҳуснбузар ва вазн ортишининг сабаби бўлиши мумкин: қачон тўхтатилганини аниқланг; тестостерон, ГСПГ, ДГЭА-С, 17-ОН-прогестерон, ЛГ/ФСГ, ИФР-1'});
   // 11) шиш — сабаби
   {const ob=NRM(String(tv('objective')||'')+' ; '+String(tv('complaint')||'')).toLowerCase();if(/(юз|кул|оёк|куз ост)[^.;,]{0,12}(?<![а-яё])шиш|(?<![а-яё])шиш[^.;,]{0,12}(юз|кул|оёк)/.test(ob)&&!/шиш йук/.test(ob))/* «увишиш» эмас */{const need=[];if(L.tsh==null)need.push('ТТГ');if(L.egfr==null)need.push('креатинин');if(L.acr==null)need.push('сийдикда альбумин/креатинин');need.push('қонда альбумин');W2.push({daraja:'amber',matn:'Шиш белгиланган — сабаби текширилсин: '+need.join(', ')+(c.jins==='ayol'?'; ҳайз олдидан кучайса — циклга боғлиқ (идиопатик) шиш':'')})}}
   dxs.forEach(t=>{if(t.protokol==='dm_nephropathy')t.matn=t.matn.replace(/\s*\(eGFR — мл\/дақ —\s*;?\s*/,' (').replace(/\s*\(\s*\)/,'')});
   {const need=[];if(L.tsh==null)need.push('ТТГ');if(otherNum(/17[-\s]?(?:ОН|OH|ГП)[^:\d\n]{0,25}:?\s*(\d+[.,]?\d*)/i)==null)need.push('17-ОН-прогестерон');if(L.prl_ng!=null&&L.prl_ng>25)need.push('пролактин');dxs.forEach(t=>{if(t.protokol==='pcos'&&need.length&&!/дастлабки/i.test(t.matn))t.matn='Дастлабки: '+t.matn.charAt(0).toLowerCase()+t.matn.slice(1)+' — '+need.join(', ')+' истисно қилингунча'})}
   // 12) пролактин — бир марталик ва <100 нг/мл: «Дастлабки»
   dxs.forEach(t=>{if(t.protokol==='hyperprolactinemia'&&!/дастлабки/i.test(t.matn)&&(L.prl_ng||0)<100&&!/такрор|қайта|2 марта/i.test(String(val('other')||'')))t.matn='Дастлабки: '+t.matn.charAt(0).toLowerCase()+t.matn.slice(1)+' — тинч ҳолатда қайта таҳлил ва макропролактин'});
   // 13) фиброскан
   if(L.fib_f!=null||L.cap_s!=null){const fs=[L.fib_f!=null?`фиброз F${L.fib_f}${L.fib_kpa?' ('+Fz(L.fib_kpa)+' кПа)':''}`:'',L.cap_s!=null?`стеатоз S${L.cap_s}${L.cap_db?' ('+L.cap_db+' дБ/м)':''}`:''].filter(Boolean).join(', ');const t=dxs.find(d=>d.protokol==='masld');if(t&&!/фиброскан/.test(t.matn))t.matn=t.matn.replace(/\s*\(FIB-4[^)]*\)/,'')+' — фиброскан: '+fs;if(L.fib_f>=2)W2.push({daraja:'amber',matn:`Фиброскан: ${fs} — аҳамиятли фиброз (F≥2): гепатолог; HBsAg, анти-HCV, АЛТ, АСТ, тромбоцит (FIB-4), алкоголь анамнези. Семаглутид ёки пиоглитазон жигар учун ҳам фойдали; Урсосан ва «гепатопротекторлар»нинг фиброзга исботи йўқ`})}
   // 14) «гипотиреоз, даво фонида» — L-тироксин ва анамнезсиз қўйилмайди
   {const lt=(()=>{try{return textDrugs().some(x=>/^(levothyroxine|lt4_lt3)$/.test(x.id))}catch(e){return false}})()||/тасдикланган ташхис[^\n]*(тиреоидэктом|гипотиреоз|аит|тиреоидит)/.test(NRM(symText()).toLowerCase());for(let i=dxs.length-1;i>=0;i--){const t=dxs[i];if(t.protokol==='thyroid_hypo'&&/даво фонида/.test(t.matn)&&!lt&&!(L.tsh>4.5)){dxs.splice(i,1);p.tashxislar=(p.tashxislar||[]).filter(x=>x!==t);mv(r=>/^(levothyroxine|lt4_lt3)$/.test(r.dori),'Гипотиреоз тасдиқланмаган (L-тироксин ичмайди, ТТГ нормал)');W2.unshift({daraja:'amber',matn:'«Гипотиреоз, даво фонида» олиб ташланди: анамнезда L-тироксин ҳам, гипотиреоз ҳам ёзилмаган, ТТГ '+(L.tsh!=null?Fz(L.tsh):'—')+'. Аввал ичган бўлса — анамнезга дори ва дозасини ёзинг'})}}}
  }catch(e){try{console.warn('Тезкор 5.19.2 хавфсизлик:',e)}catch(x){}}
  TZ._smp=!!(c.belgi&&c.belgi.jarrohlik_menopauza);TZ.plan={...p,dxs,dxt,rows,W:W2,c,htn,oz,resp,rx,nod,cx:TZ._cx};return TZ.plan}

function draw(){
  /* 5.19.2: бошқа бемор — эски танловлар қолмайди */{const sg=tzSig();if(sg&&TZ._sig&&sg!==TZ._sig&&!TZ._reopen){TZ._reopen=1;try{window.tezkorOpen()}finally{TZ._reopen=0}TZ._yangiBemor=1;return}if(sg)TZ._sig=sg}
  let PT={};try{PT=parseText()}catch(e){}
  if(!init()){$('#out').innerHTML='<div class="al amber">Тезкор маълумотлари юкланмади</div>';return}
  Object.entries(EXCL).forEach(([k,v])=>{if(TZ.sel.includes(k))TZ.sel=TZ.sel.filter(x=>!v.includes(x))});   // тугмалар ҳам якуний танловни кўрсатсин
  AUTOB=textBelgi();const c=ctx();const soft=softSuggest(c);const sug=new Set([...suggest(c),...soft,...tasdiqSel()]);/* 5.19.2 */if(!(c.belgi&&c.belgi.homilador)){sug.delete('gdm');sug.delete('preg_thyroid')}if(c.jins==='ayol'&&BB('sikl_buzilgan')&&(c.lab.homa_ir>2.7||(c.lab.bmi||0)>=30))sug.add('pcos');if(BB('ag'))sug.add('hypertension');const o=[];
  TZ.open=true;{const am=emergency(c).filter(w=>w.daraja==='amber');if(am.length&&!TZ.sel.length)o.push(`<div class="al amber">${am.map(w=>esc(w.matn)).join('<br>')}</div>`)}
  const em=emergency(c).filter(w=>w.daraja==='red');if(em.length)o.push(`<div class="al red" style="font-size:15px;font-weight:700">${em.map(w=>esc(w.matn)).join('<br>')}<div style="font-weight:400;font-size:13px;margin-top:4px">Тезкор — амбулатор протокол; бу ҳолатда амбулатор бланка тузилмайди.</div></div>`);
  /* 5.19.2 */{const cm=String(tv('complaint')||'').trim();if(!cm&&TZ._txtSrc!=='api')o.push(`<div class="al red" style="font-weight:600">⚠ Шикоят ўқилмади — «Шикоятлар» майдони бўш ёки саҳифада йўқ (бошқа таб ёпиқ). Тезкор фақат таҳлиллар бўйича ишлаяпти: шикоятни ёзинг ёки шикоятлар табини очиб, «Тезкор»ни қайта босинг.</div>`);else if(TZ._txtCache&&TZ._txtCache.length)o.push(`<div class="al amber">Шикоят/анамнез ёпиқ табдан олинди (шу бемор учун охирги киритилган матн): ${esc(TZ._txtCache.join(', '))}</div>`);if(TZ._yangiBemor)o.push(`<div class="al amber">Янги бемор аниқланди — Тезкор шу бемор учун янгидан тузилди (олдинги танловлар тозаланди).</div>`)}
  o.push(`<span class="mode">⚡ Тезкор — Гормоник протокол</span> <span class="hint">версия ${esc(window.TEZ_PAKET||window.TEZKOR_VERSIYA||'')/* garmonik: пакет версияси (versiya.json), файлники эмас */} · база ${esc(TP.versiya||'')}</span> <button type="button" id="tzSelf" style="padding:1px 8px;font-size:12px">🔎 Ўрнатилганини текшириш</button> <button type="button" id="tzNorm" style="padding:1px 8px;font-size:12px">⚙ Лаборатория нормалари</button><div id="tzSelfOut"></div><div id="tzNormOut"></div>`);
  {const ks=Object.keys(AUTOB).filter(k=>!k.startsWith('__')),td=textDrugs(),sp=[...soft].filter(id=>!TZ.sel.includes(id)).map(id=>(TP.protokollar.find(x=>x.id===id)||{}).nomi).filter(Boolean);
   if(ks.length||td.length||sp.length)o.push(`<div class="sec" style="background:#F7FAFF;border:1px solid #C9D8F2;border-radius:10px;padding:8px 10px"><h3 style="margin-top:0">📝 Шикоят ва анамнездан топилди</h3>
     ${ks.length?`<div style="display:flex;flex-wrap:wrap;gap:4px 14px;font-size:13px">${ks.map(k=>`<label style="flex-direction:row;align-items:center;gap:5px" title="${A(AUTOB[k])}"><input type="checkbox" data-tzb="${k}" ${BB(k)?'checked':''} style="width:auto">${esc(TP.belgilar[k]||k)}</label>`).join('')}</div><div class="hint">Белги матндан олинди (сичқонча билан устига боринг — қайси жумладан). Нотўғри бўлса — белгини олиб ташланг.</div>`:''}
     ${(()=>{const kn=[...td.map(x=>x.nom),...Object.keys(DALIAS),...Object.values(DR).flatMap(d=>[...(d.savdo_nomlari||[]),(d.bemor&&d.bemor.inn)||'',d.nomi||'']).map(x=>String(x).toLowerCase().split(/[\s\/(]/)[0]).filter(x=>x.length>=5),'програф','адваграф','такролимус','майфортик','микофенол','реварокс','ксарелто','ривароксабан','телмисартан','телмасартан','эликвис','варфарин'];const un=window.TZ_TANILMAGAN(symText(),kn);return un.length?`<div style="margin-top:4px;font-size:13px;color:#93370d"><b>Танилмаган дори номлари</b> (имлони текширинг ёки базада йўқ — керак бўлса «+ Базадан дори»): ${esc(un.join(', '))}</div>`:''})()}
     ${(()=>{const B=window.TZ_BOSHQA(symText());return B.length?`<div style="margin-top:4px;font-size:13px"><b>Бошқа мутахассис дорилари (дозасига тегилмайди — бланкада «мутахассис тавсияси асосида» деб қайд этилсин):</b> ${esc(B.map(x=>x.n).join(', '))}</div>`:''})()}
     ${td.length?`<div style="margin-top:4px;font-size:13px"><b>Ҳозир ичаётган дорилари (матндан):</b> ${esc(td.filter(x=>!x.taxmin).map(x=>(DR[x.id].bemor&&DR[x.id].bemor.inn)||DR[x.id].nomi).join(', '))}${td.some(x=>x.taxmin)?`<div style="margin-top:3px;color:#93370d">≈ Ўхшаш ном бўйича танилди (имлони текширинг): ${esc(td.filter(x=>x.taxmin).map(x=>'«'+x.nom+'» → '+((DR[x.id].bemor&&DR[x.id].bemor.inn)||DR[x.id].nomi)).join('; '))}</div>`:''}</div>`:''}
     ${sp.length?`<div style="margin-top:4px;font-size:13px"><b>Шикоятга қараб текшириш керак:</b> ${esc(sp.join(', '))} <span class="hint">— тугмада • белгиси бор; босилса, қайси таҳлил кераклиги чиқади</span></div>`:''}</div>`)}
  {const dn=dinamika(c),pd=prevDrugs(),pv=prevVisit();if(pv){const dt=new Date(pv.at);
    o.push(`<div class="sec"><h3>Динамика — олдинги ташриф ${isNaN(dt)?'':esc(dt.toLocaleDateString('ru-RU'))}</h3>${dn.length?`<div class="tw"><table class="t"><tr><th>Кўрсаткич</th><th>Олдин</th><th>Ҳозир</th><th>Баҳо</th></tr>${dn.map(m=>`<tr><td>${esc(m.k)}</td><td>${esc(m.oldin)}</td><td><b>${esc(m.hozir)}</b></td><td style="color:${/ёмонлаш/.test(m.baho)?'#b42318':/✓|яхшилан/.test(m.baho)?'#0B6B4A':'inherit'}">${esc(m.baho)}</td></tr>`).join('')}</table></div>`:'<div class="hint">Солиштириладиган кўрсаткич йўқ — олдинги ва ҳозирги таҳлилларда бир хил кўрсаткич киритилмаган.</div>'}
    ${pd.length?`<div style="margin-top:6px"><b>Олдинги даво:</b> ${esc(pd.map(d=>`${d.inn}${d.savdo?' ('+d.savdo+')':''}${d.doza?' '+d.doza:''}`).join('; '))}</div><div class="hint">Давом эттириладиган дориларни қуйида белгиланг; дозани динамикага қараб ўзгартиринг.</div>`:''}</div>`)}}
  o.push(`<div class="sec"><h3>1. Ташхисни танланг</h3><div style="display:flex;flex-wrap:wrap;gap:6px">${TP.protokollar.filter(p=>protoOk(p,c)).map(p=>{const on=TZ.sel.includes(p.id);
    return `<button type="button" data-tzp="${p.id}" style="${on?'background:var(--brand);color:#fff;border-color:var(--brand)':sug.has(p.id)?'border-color:var(--brand);color:var(--brand)':''}">${on?'✓ ':sug.has(p.id)?'● ':''}${esc(p.nomi)}</button>`}).join('')}</div>
    <div class="hint" style="margin-top:6px">● — таҳлилларга қараб мос келиши мумкин. ${!c.jins?'Жинс киритилмаган — аёл/эркак протоколлари иккаласи кўрсатилди. ':c.jins_matndan?`<b style="color:#9A5B00">Жинс киритилмаган — шикоятдан ${c.jins==='ayol'?'аёл':'эркак'} деб олинди; формада «Жинс»ни белгиланг.</b> `:''}Протокол бўлмаса: «Ташхис ва давони тузиш» (сунъий интеллект).</div>
    ${(()=>{/* 5.19.2: нима учун танланди */const W=TZ._why||{},N=id=>((TP.protokollar.find(q=>q.id===id)||{}).nomi||id);const ls=TZ.sel.filter(id=>W[id]&&W[id]!=='протокол шарти').map(id=>`<b>${esc(N(id).split(' / ')[0])}</b> — ${esc(W[id])}`);const no=(TZ._noAsos||[]).filter(id=>!TZ.sel.includes(id)).map(id=>esc(N(id)));return (ls.length?`<div class="hint" style="margin-top:4px">🔎 Асос: ${ls.join(' · ')}</div>`:'')+(no.length?`<div class="al amber" style="margin-top:4px">Асоси топилмади — автоматик танланмади: ${no.join(', ')}${(TZ._ustBad||[]).length?'. «Мақсад» майдонидаги «Асосий муаммо» ёзуви шу беморга тегишлими — олдинги бемордан қолмаганини текширинг':''}. Керак бўлса — ўзингиз босинг.</div>`:'')})()}
    ${TZ.sel.length>1?(()=>{const U=TZ.ust||TZ._ustAuto||[];return `<div style="margin-top:8px;padding:6px 8px;border:1px dashed var(--brand);border-radius:8px"><b>⭐ Беморни энг безовта қилаётган муаммо</b> <span class="hint">— ташхис тартиби ўзгармайди (асосий касаллик биринчи); даво: асосий касаллик + шу заҳоти шу муаммо ечими, эслатмада беморга тушунтирилади${!TZ.ust&&TZ._ustAuto&&TZ._ustAuto.length?' («Мақсад» майдонидан олинди)':''}</span><div style="display:flex;flex-wrap:wrap;gap:5px;margin-top:4px">${TZ.sel.map(id=>{const pr=TP.protokollar.find(p=>p.id===id);const k=U.indexOf(id);return pr?`<button type="button" data-tzust="${id}" style="padding:2px 8px;font-size:12px;${k>=0?'background:#FFF3C4;border-color:#E0A800;font-weight:700':''}">${k>=0?'⭐'+(k+1)+' ':''}${esc(pr.nomi)}</button>`:''}).join('')}${TZ.ust?` <button type="button" data-tzustreset="1" style="padding:2px 8px;font-size:12px">↺</button>`:''}</div></div>`})():''}</div>`);
  if(!TZ.sel.length){try{const X=clinX(c,[]);if(X.W.length)o.push(`<div class="sec"><h3>Таҳлиллар хулосаси (протокол танланмаган)</h3>${X.W.map(w=>`<div class="alert ${w.daraja==='red'?'red':w.daraja==='amber'?'amber':'info'}" style="margin:4px 0;padding:6px 8px;border-radius:6px;background:${w.daraja==='red'?'#FDECEC':w.daraja==='amber'?'#FFF7E6':'#EEF6F2'}">${esc(w.matn)}</div>`).join('')}${X.TX.length?`<div class="hint">Текширувлар: ${esc(X.TX.join('; '))}</div>`:''}</div>`)}catch(e){}$('#out').innerHTML=o.join('');bind();return}
  const qs=questions();qs.b=[...OMIL.filter(k=>TP.belgilar[k]),...qs.b.filter(k=>!OMIL.includes(k))];
  if(qs.b.length||qs.q.length)o.push(`<div class="sec"><h3>2. Хавф омиллари ва даво учун саволлар</h3><div style="display:flex;flex-wrap:wrap;gap:6px 14px">${qs.b.map(k=>`<label style="flex-direction:row;align-items:center;gap:6px;min-width:0"><input type="checkbox" data-tzb="${k}" ${BB(k)?'checked':''} style="width:auto">${esc(TP.belgilar[k]||k)}${BA(k)}</label>`).join('')}</div>
    ${qs.q.map(k=>yn(k)).join('')}</div>`);
  if(TZ.sel.includes('fatigue'))o.push(fatigueBox());
  if(TZ.sel.includes('diabetes_t1'))o.push(t1Box());
  const p=compute();
  // 3. Ташхис
  const sel=TP.protokollar.filter(q=>TZ.sel.includes(q.id));
  o.push(`<div class="sec main-dx"><h3>3. Ташхис</h3>${[...p.tashxislar].sort((a,b)=>ordIx(a.protokol)-ordIx(b.protokol)).map(t=>`<div class="item"><span class="t">${esc(t.matn)}${isAsos(t)?' <span class="pill">шифокор асоси</span>':''}</span><span class="icd">${esc(t.mkb)}</span></div>`).join('')}${(()=>{try{return exFind(p.c).dx.map(x=>`<div class="item"><span class="t">${esc(x.t)} <span class="pill">текширувдан</span></span><span class="icd">${esc(x.icd)}</span></div>`).join('')}catch(e){return ''}})()}
    ${TZ.dx.map((x,i)=>`<div class="item"><span class="t">${esc(x.t)} <span class="pill">қўлда</span> <button type="button" data-tzdxdel="${i}" style="padding:0 6px">✕</button></span><span class="icd">${esc(x.icd)}</span></div>`).join('')}
    ${sel.map(q=>{const no=(p.tashxis_yoq||[]).find(x=>x.protokol===q.id);const dq=dxQuestions(q);
      const allLab=new Set();const wl=x=>{if(!x||typeof x!=='object')return;if(Array.isArray(x))return x.forEach(wl);if(x.lab&&!DERIVED.includes(x.lab)&&!onForm(x.lab)&&c.lab[x.lab]==null)allLab.add(x.lab);if(x.lab_yoq&&!DERIVED.includes(x.lab_yoq)&&!onForm(x.lab_yoq)&&c.lab[x.lab_yoq]==null)allLab.add(x.lab_yoq);/* 5.8.2: қиймат бор бўлса (масалан, пролактин мМЕ/л дан нг/мл га ҳисобланган) сўралмайди */Object.values(x).forEach(v=>typeof v==='object'&&wl(v))};wl(q.tashxislar.map(t=>t.shart));wl(q.dorilar.map(t=>t.shart));q.tashxislar.forEach(t=>(String(t.matn).match(/\{(\w+)\}/g)||[]).forEach(x=>{const k=x.slice(1,-1);if(TP.laboratoriya[k]&&!DERIVED.includes(k)&&!onForm(k)&&c.lab[k]==null)allLab.add(k)}));
      const labs=[...new Set([...(no?T.missingLabs(q.tashxislar.map(t=>t.shart),c):[]),...allLab])].filter(k=>k!=='fss');/* 5.12.3: FSS — сўровнома, таҳлил эмас; «Чарчоқ — қисқа сўровнома» етарли */
      if(!no&&!dq.q.length&&!dq.b.length&&!labs.length)return '';
      const tag=no?'div':'details';
      return `<${tag} style="margin-top:8px;padding:8px 10px;border-radius:8px;${no?'background:#FFF7E6;border:1px solid #F5C26B':'border:1px dashed var(--line)'}">
        ${no?`<b>${esc(q.nomi)}</b> — <span style="color:#9A5B00">ташхис қўйилмади</span>${q.mezon?`<div class="hint">Мезон: ${esc(q.mezon)}${labs.length?'':' — киритилган таҳлиллар мезонга тўғри келмади'}</div>`:''}`:`<summary><b>${esc(q.nomi)}</b> — аниқлаштириш</summary>`}
        ${labs.length?`<div style="margin-top:4px">${no?'Етишмайди — шу ерга киритинг:':'Формада йўқ таҳлиллар:'}</div><div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:4px">${labs.map(k=>`<label style="min-width:150px;flex:1">${esc(TP.laboratoriya[k]||k)}<input type="number" step="any" data-tzlab="${k}" value="${A(TZ.lab[k]??(PT[k]!=null?String(PT[k]):''))}"></label>`).join('')}</div>`:''}
        ${dq.b.filter(k=>!/^ch_/.test(k)).map(k=>`<label style="flex-direction:row;align-items:center;gap:6px;margin-top:4px"><input type="checkbox" data-tzb="${k}" ${BB(k)?'checked':''} style="width:auto">${esc(TP.belgilar[k]||k)}${BA(k)}</label>`).join('')}
        ${dq.q.length?`<div style="margin-top:6px;font-weight:600">${no?'Ёки ташхис асоси (шифокор хулосаси):':'Ташхис асоси:'}</div>${dq.q.map(k=>yn(k)).join('')}`:''}
      </${tag}>`}).join('')}
    <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:10px;align-items:flex-end">
      <label style="flex:3;min-width:200px">+ Бошқа ташхис (қўлда)<input id="tzDxT" placeholder="масалан: Диабетик дистал полинейропатия"></label>
      <label style="flex:1;min-width:90px">МКБ<input id="tzDxI" placeholder="E11.4"></label>
      <button type="button" id="tzDxAdd">Қўшиш</button></div></div>`);
  // 4. Даволаш
  o.push(`<div class="sec"><h3>4. Даволаш</h3>${respBox(p)}${p.oz?ozPanel(p.oz):''}<div class="hint">Ҳар бир қатор бланкага шундай чиқади. Ўзгартириш мумкин: биринчи майдон — қандай ичилади, иккинчиси — муддат.</div>${p.rows.map(r=>{const d=DR[r.dori]||{};const tag=(r.davom?'↻ олдин ҳам · ':'')+(r.hozir&&!r.davom?'📝 ҳозир ичяпти · ':'')+(r.tomchi?'томчи/укол':r.asosiy?'асосий':r.qolda?'шифокор':'протокол');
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
    ${p.htn?htnPanel(p.htn):''}${p.rx&&p.rx.dm?dmPanel(p.rx.dm):''}${p.rx&&p.rx.ed?edPanel(p.rx.ed):''}${p.rx&&p.rx.mh?mhPanel(p.rx.mh):''}${p.nod?nodPanel(p.nod):''}
    <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:10px">
      <select id="tzTom" style="width:auto"><option value="">+ Томчи / укол</option>${TP.tomchi_shablonlari.map(t=>`<option value="${t.id}">${esc(t.nomi||t.tugma)}</option>`).join('')}</select>
      <select id="tzBad" style="width:auto"><option value="">+ БАД</option>${TP.bad_bloki.filter(id=>sexOk(id,c)).map(id=>`<option value="${id}">${esc(DR[id]?.nomi||id)}</option>`).join('')}</select>
      <select id="tzAny" style="width:auto;max-width:260px"><option value="">+ Базадан дори</option>${TD.dorilar.filter(d=>!d.bad&&d.holat!=='ishlatilmaydi'&&sexOk(d.id,c)).map(d=>`<option value="${d.id}">${esc(d.nomi)}</option>`).join('')}</select>
    </div></div>`);
  const red=p.W.filter(w=>w.daraja==='red'),amb=p.W.filter(w=>w.daraja!=='red'&&w.daraja!=='info'&&w.daraja!=='ddx'),inf=p.W.filter(w=>w.daraja==='info'),ddx=p.W.filter(w=>w.daraja==='ddx');
  /* 5.20: буйрак даво босқичлари */if(TZ.plan&&TZ.plan.bq){const B=TZ.plan.bq,RC={g:'#CDEBC8',y:'#FFF0A8',o:'#FFC57A',r:'#F29C9C'},RN={g:'паст',y:'ўртача',o:'юқори',r:'жуда юқори'};const li=a=>a.map(x=>`<li>${esc(x)}</li>`).join('');
    o.push(`<div class="sec"><h3>🩺 Буйрак даво босқичлари <span class="hint">(KDIGO 2022/2024, KDIGO 2027 лойиҳаси — йўриқномага мос қисми)</span></h3><div class="hint">${B.G||'G?'} ${B.A||'A?'}${B.risk?` · хавф: <b style="background:${RC[B.risk]};padding:0 5px;border-radius:4px">${RN[B.risk]}</b>`:''}${(TZ.plan.sbDx||[]).length?' · сийдикдан ёндош: '+esc(TZ.plan.sbDx.map(x=>x.icd).join(', ')):''}</div>
    ${B.s0.length?`<div class="al amber" style="margin-top:6px"><b>0. Аввал хавфсизлик</b><ul style="margin:4px 0 0 18px;padding:0">${li(B.s0)}</ul></div>`:''}
    <div style="margin-top:6px"><b>1. Ҳозир — буйрак ҳимояси асоси</b><ul style="margin:2px 0 0 18px;padding:0">${li(B.s1)}</ul></div>
    <div style="margin-top:6px"><b>2. 4–8 ҳафта</b><ul style="margin:2px 0 0 18px;padding:0">${li(B.s2)}</ul></div>
    <div style="margin-top:6px"><b>3. 3 ойда</b><ul style="margin:2px 0 0 18px;padding:0">${li(B.s3)}</ul></div>
    <details style="margin-top:6px"><summary><b>Тўхтатиш / камайтириш мезонлари</b></summary><ul style="margin:4px 0 0 18px;padding:0">${li(B.stop)}</ul></details></div>`)}
  o.push(`<div class="sec"><h3>5. Текширув</h3>${!p.W.length?'<div class="al" style="background:var(--brand-soft);color:var(--brand)">✓ Хато топилмади</div>':''}
    ${red.map(w=>`<div class="al red">⚠ <span>${esc(w.matn)}</span></div>`).join('')}
    ${amb.map(w=>`<div class="al amber"><span>${esc(w.matn)}</span> ${TZ.ack[w.matn]?'<b>✓ кўрилди</b>':`<button type="button" data-tzack="${A(w.matn)}" style="margin-left:6px">Кўрдим</button>`}</div>`).join('')}
    ${ddx.length?`<details open style="margin:6px 0;border:1px solid #b6d4c4;border-radius:8px;background:#f4faf7;padding:6px 10px"><summary style="cursor:pointer;font-weight:700;color:var(--brand,#0B6B4A)">🔎 Янги шикоятлар — дифференциал (${ddx.length}) <span style="font-weight:400;color:#667;font-size:12px">✅ топилди · ⚠ дори · ❓ текширилсин (таҳлил рўйхатга қўшилди) · ✗ истисно</span></summary>${ddx.map(w=>`<div style="padding:4px 0;border-top:1px dashed #cfe3d8;font-size:13.5px">${esc(w.matn)}</div>`).join('')}</details>`:''}
    ${inf.map(w=>`<div class="al" style="background:#eef4fb;color:#1d3f63">ℹ <span>${esc(w.matn)}</span></div>`).join('')}</div>`);
  const block=!p.tashxislar.length&&!TZ.dx.length&&!(TZ._cx&&TZ._cx.DX&&TZ._cx.DX.length)?'камида битта ташхис керак':'';/* 5.15.6: огоҳлантиришлар бланкани тўсмайди — фақат кўрсатилади */
  o.push(`<div class="actions"><button type="button" class="primary" id="tzGo" ${block?'disabled':''}>Бланкага ўтказиш</button><button type="button" id="tzAi">Сунъий интеллект билан излаш</button><button type="button" id="tzAiV" title="Сунъий интеллект Тезкор режасини тайёр бланка вариантига тузатади: ташхис, дори (базадан ташқари ҳам), текширув. Шифокор солиштириб, бир босишда қўллайди ёки қайтаради" style="border-color:var(--brand);color:var(--brand);font-weight:700">✨ СИ варианти</button><button type="button" id="tzChk" title="Тезкор режасини сунъий интеллект текширади: асоссиз ташхис, қарши кўрсатма, доза, МКБ коди, етишмаган текширув">🤖 СИ билан текшириш</button><span class="hint">${block?'Бланка учун: '+block:''}</span></div><div id="tzAivOut">${aivHtml()}</div><div id="tzChkOut">${chkHtml()}</div>`);
  $('#out').innerHTML=o.join('');bind();
}
function htnPanel(h){const q=TP.protokollar.find(x=>x.id==='hypertension');
  return `<div style="margin-top:10px;padding:8px 10px;border:1px solid var(--line);border-radius:8px"><b>Босим дорилари</b> <span class="hint">Тавсия: ${esc(h.rec.ids.map(id=>DR[id].savdo_asos||(DR[id]||{}).bemor?.savdo||DR[id].nomi).join(' + '))} — ${esc(h.rec.t)}</span>
   ${TZ.htn?' <button type="button" data-tzhtnreset style="padding:0 8px">Тавсияга қайтариш</button>':''}
   ${(q.guruhlar||[]).map(g=>`<div style="margin-top:6px"><div class="hint">${esc(g.nomi)}</div><div style="display:flex;flex-wrap:wrap;gap:5px;margin-top:3px">${g.dorilar.filter(id=>DR[id]).map(id=>{const on=h.ch.includes(id),b=DR[id].bemor||{};
     return `<button type="button" data-tzhtn="${id}" style="padding:3px 9px;${on?'background:var(--brand);color:#fff;border-color:var(--brand)':''}">${on?'✓ ':''}${esc(DR[id].savdo_asos||b.savdo||DR[id].nomi)}<span style="opacity:.7;font-size:.85em"> ${esc(b.inn&&b.savdo?b.inn:'')}</span></button>`}).join('')}</div></div>`).join('')}</div>`}
const isAsos=t=>TP.protokollar.some(q=>q.id===t.protokol&&q.tashxislar.some(x=>x.shifokor_asosi&&x.matn===t.matn&&TZ.qolda[x.shart.qolda]));
const sexOk=(id,c)=>!(c.jins==='erkak'&&ONLY_F.includes(id))&&!(c.jins==='ayol'&&ONLY_M.includes(id))&&!(c.jins==='erkak'&&/Аёллар/.test((DR[id]||{}).guruh||'')&&id!=='spironolactone'&&id!=='dhea'&&id!=='myo_inositol')&&!(c.jins==='ayol'&&/Эркаклар/.test((DR[id]||{}).guruh||'')&&id!=='l_arginine');
let AUTOB={};function BB(k){return TZ.belgi[k]!==undefined?!!TZ.belgi[k]:!!AUTOB[k]}
function BA(k){return TZ.belgi[k]===undefined&&AUTOB[k]?` <span class="hint" title="${A(AUTOB[k])}">📝 матндан</span>`:''}
function yn(k){return `<div style="display:flex;align-items:center;gap:6px;margin-top:6px"><span style="flex:1">${esc(k)}</span><button type="button" data-tzq="${A(k)}" data-v="1" style="${TZ.qolda[k]===true?'background:var(--brand);color:#fff':''}">Ҳа</button><button type="button" data-tzq="${A(k)}" data-v="0" style="${TZ.qolda[k]===false?'background:var(--line)':''}">Йўқ</button></div>`}
function bind(){
  const q=s=>document.querySelectorAll(s);
  q('[data-tzust]').forEach(b=>b.onclick=()=>{const id=b.dataset.tzust;const U=[...(TZ.ust||TZ._ustAuto||[])];TZ.ust=U.includes(id)?U.filter(x=>x!==id):[...U,id];draw()});
  q('[data-tzustreset]').forEach(b=>b.onclick=()=>{TZ.ust=null;draw()});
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
    /* 5.18.9: қанд дориси белгиси олинса — зинапоядан ҳам олинади */if(TZ.plan&&TZ.plan.rx&&TZ.plan.rx.dm&&TZ.plan.rx.dm.ch.includes(k)){TZ.rx.dm=TZ.plan.rx.dm.ch.filter(x=>x!==k);TZ.off[k]=true;draw();return}
    /* 5.23: эрекция/климакс зинапоясидан ҳам */for(const key of ['ed','mh'])if(TZ.plan&&TZ.plan.rx&&TZ.plan.rx[key]&&TZ.plan.rx[key].ch.includes(k)){TZ.rx[key]=TZ.plan.rx[key].ch.filter(x=>x!==k);draw();return}
    if(k.startsWith('t:')){TZ.tomchi=TZ.tomchi.filter(x=>x!==k.slice(2));(TZ.tomOff=TZ.tomOff||[]).push(k.slice(2))}
    else{if(TZ.extra.includes(k))TZ.extra=TZ.extra.filter(x=>x!==k);if(TZ.on[k])delete TZ.on[k];TZ.off[k]=true/* 5.23: ҳар доим олиб ташланади */}draw()});
  q('[data-tzon]').forEach(b=>b.onchange=()=>{TZ.on[b.dataset.tzon]=true;delete TZ.off[b.dataset.tzon];draw()});
  q('[data-tzhtn]').forEach(b=>b.onclick=()=>{const id=b.dataset.tzhtn;const ch=[...(TZ.plan&&TZ.plan.htn?TZ.plan.htn.ch:[])];TZ.htn=ch.includes(id)?ch.filter(x=>x!==id):[...ch,id];draw()});
  q('[data-tzdoza]').forEach(b=>b.onclick=()=>{const [id,x]=b.dataset.tzdoza.split('|');TZ.doza[id]=x;draw()});
  q('[data-tzhtnreset]').forEach(b=>b.onclick=()=>{TZ.htn=null;draw()});
  q('[data-tzoz]').forEach(b=>b.onclick=()=>{TZ.oz=b.dataset.tzoz;draw()});
    q('[data-tzphq]').forEach(b=>b.onclick=()=>{const [i,v]=b.dataset.tzphq.split('|').map(Number);TZ.phqA[i]=TZ.phqA[i]===v?null:v;fatSync();draw()});
  q('[data-tzglp]').forEach(b=>b.onclick=()=>{TZ.glpYomon=+b.dataset.tzglp;draw()});
  q('[data-tzozreset]').forEach(b=>b.onclick=()=>{TZ.oz=null;draw()});
  q('[data-tzrx]').forEach(b=>b.onclick=()=>{const [k,id]=b.dataset.tzrx.split('|');const cur=[...(TZ.plan&&TZ.plan.rx&&TZ.plan.rx[k]?TZ.plan.rx[k].ch:[])];TZ.rx[k]=cur.includes(id)?cur.filter(x=>x!==id):[...cur,id];draw()});
  q('[data-tzrxreset]').forEach(b=>b.onclick=()=>{delete TZ.rx[b.dataset.tzrxreset];draw()});
  q('[data-tzopt]').forEach(b=>b.onclick=()=>{const [o,k,v]=b.dataset.tzopt.split('|');TZ[o]=TZ[o]||{};if(v===undefined)TZ[o][k]=!TZ[o][k];else TZ[o][k]=TZ[o][k]===v?null:v;if(o==='dmo')delete TZ.rx.dm;if(o==='edo')delete TZ.rx.ed;if(o==='mho')delete TZ.rx.mh;draw()});
  q('[data-tzt1]').forEach(b=>b.onchange=()=>{TZ.t1c[b.dataset.tzt1]=b.checked;draw()});
  q('[data-tzyb]').forEach(b=>b.onclick=()=>{const [k,v]=b.dataset.tzyb.split('|');const x=v==='1';if(TZ.belgi[k]===x)delete TZ.belgi[k];else TZ.belgi[k]=x;draw()});
  q('[data-tzalt]').forEach(b=>b.onclick=()=>{const[from,to]=b.dataset.tzalt.split('>');const orig=Object.keys(TZ.alt).find(k=>TZ.alt[k]===from)||from;if(to===orig)delete TZ.alt[orig];else TZ.alt[orig]=to;draw()});
  q('[data-tzbrand]').forEach(b=>b.onclick=()=>{const[id,nm]=b.dataset.tzbrand.split('|');TZ.brand[id]=nm;draw()});
  q('[data-tzack]').forEach(b=>b.onclick=()=>{TZ.ack[b.dataset.tzack]=true;draw()});
  const s=(id,fn)=>{const e=$('#'+id);if(e)e.onchange=()=>{if(e.value)fn(e.value);draw()}};
  s('tzTom',v=>{delete TZ.off[v];if(!TZ.tomchi.includes(v))TZ.tomchi.push(v)});s('tzBad',v=>{delete TZ.off[v];if(!TZ.extra.includes(v))TZ.extra.push(v)});s('tzAny',v=>{delete TZ.off[v];if(!TZ.extra.includes(v))TZ.extra.push(v)});
  const da=$('#tzDxAdd');if(da)da.onclick=()=>{const t=$('#tzDxT').value.trim(),i=$('#tzDxI').value.trim();if(t){TZ.dx.push({t,icd:i});draw()}};
  const g=$('#tzGo');if(g)g.onclick=toBlank;const a=$('#tzAi');if(a)a.onclick=()=>generate();const ck=$('#tzChk');if(ck)ck.onclick=()=>tzAiCheck();/* 5.24 */const av=$('#tzAiV');if(av)av.onclick=()=>tzAiVariant();aivBind();
}

/* ===== 5.19.2: ТЕЗКОР РЕЖАСИНИ СУНЪИЙ ИНТЕЛЛЕКТ ТЕКШИРАДИ =====
   Қисқа сўров (фақат бемор маълумоти + Тезкор режаси), тез модель, жавоб — 8 тагача хато рўйхати. Бланкани тўсмайди.
   Транспорт: сервер window.TEZ_AI = async (prompt, {json, maxTokens, tier}) => матн ёки массив. Бўлмаса — саҳифадаги sample.json. */
function planHash(P){try{return JSON.stringify([(P.dxs||[]).map(t=>t.matn),(P.rows||[]).map(r=>r.dori+':'+(r.y||''))]).length+':'+(P.rows||[]).map(r=>r.dori).join(',')}catch(e){return ''}}
function chkHtml(){const k=TZ._chk;if(!k)return '';
  if(k.busy)return `<div class="al" style="margin-top:8px">🤖 Сунъий интеллект режани текширмоқда… (10–30 сония). Бу вақтда бланкага ўтса бўлади.</div>`;
  if(k.err)return `<div class="al amber" style="margin-top:8px">🤖 ${esc(k.err)}</div>`;
  const st=TZ.plan&&k.h&&planHash(TZ.plan)!==k.h?'<div class="hint">⚠ Режа текширувдан кейин ўзгарди — қайта текширинг.</div>':'';
  const L=k.list||[];if(!L.length)return `<div class="al" style="margin-top:8px;border-color:#2e7d32">🤖 Сунъий интеллект: жиддий хато топилмади.${st}</div>`;
  return `<div class="sec" style="margin-top:8px"><h3>🤖 Сунъий интеллект текшируви</h3>${st}${L.map(x=>`<div class="al ${x.daraja==='red'?'red':x.daraja==='amber'?'amber':''}">${x.daraja==='red'?'⛔ ':''}${x.tur?`<b>${esc(x.tur)}:</b> `:''}${esc(x.matn||'')}${x.tavsiya?`<div style="margin-top:2px">→ ${esc(x.tavsiya)}</div>`:''}</div>`).join('')}<div class="hint">Бу — маслаҳат, қарор шифокорники. Тўғри бўлса — режада ўзгартиринг ва «Бланкага ўтказиш».</div></div>`}
function chkPrompt(P){const c=P.c||ctx(),l=c.lab||{};const LB={};
  ['hba1c','glucose','cpeptid','insulin','ket','tsh','ft4','anti_tpo','prl_ng','testosterone','lh','fsh','e2','dheas','cortisol','vitd','b12','ferritin','hb','egfr','acr','alt','ast','ldl','tg','k','na','ca','uric','fib_f','cap_s','sbp','dbp','pulse','bmi'].forEach(k=>{if(l[k]!=null&&!isNaN(l[k]))LB[k]=Math.round(l[k]*100)/100});
  const dx=(P.dxs||[]).map(t=>`${t.matn}${t.mkb?' ['+t.mkb+']':''}`),rx=(P.rows||[]).map(r=>`${r.inn||r.nomi}${r.savdo?' ('+r.savdo+')':''}: ${String(r.y||'').slice(0,160)}${r.m?' — '+r.m:''}${r.hozir?' [аввалдан ичади]':''}`),W=(P.W||[]).filter(w=>w.daraja!=='info').map(w=>w.matn).slice(0,12);
  const sex=c.jins==='ayol'?'аёл':c.jins==='erkak'?'эркак':'?';
  return `Сен эндокринология бўйича тажрибали клиник текширувчисан. Шифокор дастури (Тезкор) тузган режани текшир. Фақат ҲАҚИҚИЙ хатоларни топ — назария, умумий маслаҳат ва мақтов ёзма.
Текшир: 1) маълумотда асоси йўқ ташхис; 2) маълумотда аниқ бор, лекин тушиб қолган муҳим ташхис; 3) қарши кўрсатма ёки хавфли комбинация (ҳомиладорлик/фарзанд режаси, кетон, eGFR, паст босим, гипогликемия, ёш); 4) нотўғри МКБ-10 коди; 5) доза хатоси; 6) исботи йўқ ёки ортиқча дори; 7) етишмаётган муҳим текширув. Рақамни ўзинг ўйлаб топма — фақат берилганидан фойдалан. Орлистат тавсия қилма.
ЖАВОБ — фақат JSON массив (энг кўпи 8 та, муҳими биринчи), бошқа ҳеч нарса ёзма: [{"daraja":"red|amber|info","tur":"ташхис|дори|доза|текширув|код","matn":"нима хато (1 жумла)","tavsiya":"нима қилиш (1 жумла)"}]. Хато бўлмаса: []. Ўзбек кириллицасида.

БЕМОР: ${sex}, ${c.yosh||'?'} ёш.
ШИКОЯТ: ${String(tv('complaint')||'—').slice(0,800)}
АНАМНЕЗ/ДОРИЛАР: ${String(tv('goal')||'—').slice(0,800)}
ОБЪЕКТИВ: ${String(tv('objective')||'—').slice(0,300)}
ТАҲЛИЛЛАР: ${JSON.stringify(LB)}
БОШҚА НАТИЖАЛАР: ${String(val('other')||'').replace(/\n/g,'; ').slice(0,900)}
ТЕЗКОР ТАШХИСИ: ${dx.join(' | ')||'—'}
ТЕЗКОР ДАВОСИ: ${rx.join(' | ')||'—'}
ТЕЗКОР ОГОҲЛАНТИРИШЛАРИ: ${W.join(' | ')||'—'}`}
async function tzAiCheck(){if(TZ._chk&&TZ._chk.busy)return;const P=TZ.plan;if(!P)return;const prompt=chkPrompt(P),h=planHash(P);window.__tzChkPrompt=prompt;
  TZ._chk={busy:1};draw();
  try{let out;if(typeof window.TEZ_AI==='function')out=await window.TEZ_AI(prompt,{json:true,maxTokens:900,tier:'fast'});
    else if(typeof sample!=='undefined'&&sample&&typeof sample.json==='function')out=await sample.json(prompt,{modelTier:'fast',cache:false});
    else throw new Error('Сунъий интеллект уланмаган: сервер window.TEZ_AI(prompt) функциясини бериши керак (дастурчига 13-файл, 5.19.2 бўлими)');
    let L=out;if(typeof L==='string'){const m=L.match(/\[[\s\S]*\]/);L=m?JSON.parse(m[0]):[]}if(L&&!Array.isArray(L))L=L.list||L.xatolar||L.items||L.errors||[];
    TZ._chk={list:(L||[]).filter(x=>x&&x.matn).slice(0,8),h}}
  catch(e){TZ._chk={err:(e&&e.message)||'Жавоб олинмади — қайта босинг'}}
  if(TZ.open!==false)draw()}
window.tezkorAiCheck=()=>tzAiCheck();window.__tzChkPromptOf=()=>TZ.plan?chkPrompt(TZ.plan):'';

/* ===== 5.24: «✨ СИ ВАРИАНТИ» — сунъий интеллект Тезкор режасини тайёр бланкага тузатади =====
   Транспорт: window.TEZ_AI(prompt,{json,maxTokens,tier}) (сервер) ёки sample.json. Тезлик: tier = window.TEZ_AI_VARIANT_TIER || 'fast'.
   Тезкор режаси ўзгармайди. TZ.aiOn=true бўлса — toBlank() да R устига қўйилади (aivOverlay). Режа ўзгарса — қўлланмайди (қайта тузиш керак). */
function aivPrompt(P){const base=chkPrompt(P),data=base.slice(base.indexOf('БЕМОР:'));
  const man=[...(TZ.dx||[]).map(x=>'ташхис: '+x.t+(x.icd?' ['+x.icd+']':'')),...(P.rows||[]).filter(r=>r.qolda||r.extra||r.reja).map(r=>'дори: '+(r.inn||r.nomi)+(r.savdo?' ('+r.savdo+')':'')),...(TZ._planFree||[]).map(n=>'дори: '+n)];
  return `Сен — тажрибали эндокринолог (Gormonik Plus клиникаси, Ўзбекистон). Тезкор дастури бемор учун режа тузди — у тахминан 80% тўғри. Вазифанг: уни ТАЙЁР, мукаммал бланка вариантига тузатиш. Шифокор сенинг вариантингни солиштириб, бир тугма билан қабул қилади.
ҚОИДАЛАР:
1) Тўғри бандларни ЎЗГАРТИРМА (матнини ҳам) — фақат хатони тузат, етишмаганини қўш, ортиқчасини олиб ташла.
2) Ташхис: асосий (тури/босқич, оғирлик, компенсация) → асоратлар → ёндош. МКБ-10 коди аниқ. Клиник ташхисни шикоят ва объектив белгилардан ҳам қўй (масалан: таҳлиллар норма, лекин гирсутизм/акне бор — «Клиник гиперандрогения»). Асоси йўқ ташхисни олиб ташла. Бир марталик таҳлилга қатъий ташхис қўйма — «дастлабки» де.
3) Дори: исботли тиббиёт ва гайдлайнлар (ADA, ESC, ETA/ATA, Endocrine Society, KDIGO, NICE, ESHRE/ПКОС 2023) + дори йўриқномаси. Базада бўлмаса ҳам керакли дорини ёз (масалан Диане-35). Халқаро номи + Ўзбекистонда бор савдо номи. «qanday»: доза, қандай, кунига неча марта, овқатга нисбатан. «muddat»: муддат. «nima»: беморга 1 қисқа жумла — нимага керак. Орлистат ЁЗМА. Семаглутид савдо номи: Оземпик (бўлмаса Орсема). Ҳомиладорлик/фарзанд режаси, eGFR, калий, аллергия, ёш, дори бирикмаларини текшир. Туғиш ёшидаги аёлга ГПП-1/тирзепатид, статин, иАПФ/сартан, спиронолактон бўлса — контрацепция қоидасини «qanday» га қўш.
4) ШИФОКОР ҚЎЛДА ҚЎШГАН бандларни олиб ташлама.
5) Текширув: фақат ҳақиқатан керак ва ҳали топширилмаганлари. Бор таҳлилни қайта сўрама. Майда, стандарт гапларни (масалан «метформиндан олдин eGFR») ёзма, агар eGFR аллақачон маълум ёки хавф йўқ бўлса.
6) МКБ-10 — фақат ЖССТ (ВОЗ) версияси: нуқтадан кейин 1 рақам (E11.2, E11.4, E11.6, E11.7). ICD-10-CM кодлари (E11.21, E11.42, E11.65) ишлатилмайди. СБК (N18) — фақат eGFR <60 ёки альбуминурия 3 ойдан ортиқ тасдиқланганда; eGFR йўқ ва альбуминурия бир марта бўлса — «Альбуминурия А2 — тасдиқлаш керак» (R80).
7) Нечипоренко натижаси (лейкоцит ≤2000, эритроцит ≤1000 /мл) — меъёр; уни лейкоцитурия деб ўқима.
8) Рақамни ўйлаб топма — фақат берилганидан фойдалан. Ўзбек кириллицасида.
ЖАВОБ — фақат JSON (бошқа ҳеч нарса ёзма):
{"tashxis":{"asosiy":{"t":"","icd":""},"asorat":[{"t":"","icd":""}],"yondosh":[{"t":"","icd":""}]},
 "dori":[{"inn":"","savdo":"","qanday":"","muddat":"","nima":"","holat":"bor|yangi|ozgardi","sabab":"ўзгарган/янги бўлса — 1 жумла"}],
 "olib_tashlandi":[{"inn":"","sabab":""}],
 "tekshiruv":[""],
 "izoh":[{"daraja":"red|amber|info","matn":"энг муҳим ўзгаришлар — 1 жумла"}]}

${data}
ШИФОКОР ҚЎЛДА ҚЎШГАН: ${man.join(' | ')||'—'}`}
function aivNorm(o){if(typeof o==='string'){const m=o.match(/\{[\s\S]*\}/);o=m?JSON.parse(m[0]):null}if(!o||typeof o!=='object')throw new Error('СИ жавоби тушунарсиз — қайта босинг');
  /* 5.24б: МКБ-10 ЖССТ (ВОЗ) — нуқтадан кейин 1 рақам (E11.21 → E11.2, E11.65 → E11.6) */const who=c=>String(c||'').split(/\s*,\s*/).map(x=>x.trim().replace(/^([A-Z]\d{2}\.\d)\d+$/,'$1')).filter((x,i,a)=>x&&a.indexOf(x)===i).join(', ');
  const T=o.tashxis||{},dx=x=>x&&x.t?{t:String(x.t).trim(),icd:who(x.icd)}:null;
  return {asosiy:dx(T.asosiy),asorat:(T.asorat||[]).map(dx).filter(Boolean),yondosh:(T.yondosh||[]).map(dx).filter(Boolean),
    _icd:1,dori:(o.dori||[]).filter(d=>d&&d.inn).map(d=>({inn:String(d.inn).trim(),savdo:String(d.savdo||'').trim(),qanday:String(d.qanday||'').trim(),muddat:String(d.muddat||'').trim(),nima:String(d.nima||'').trim(),holat:/yangi|ozgardi/.test(d.holat||'')?d.holat:'bor',sabab:String(d.sabab||'').trim()})),
    olib:(o.olib_tashlandi||[]).filter(x=>x&&x.inn),tek:(o.tekshiruv||[]).map(String).filter(Boolean),izoh:(o.izoh||[]).filter(x=>x&&x.matn).slice(0,8)}}
/* дастурнинг хавфсизлик текшируви — СИ дориларига ҳам */
function aivSafety(V,c){const W=[],L=c.lab||{},al=String(val('allergy')||'').toLowerCase().trim(),txt=String(symText()||'').toLowerCase();
  const preg=!!(c.belgi&&(c.belgi.homilador||c.belgi.farzand_rejasi)),dn=d=>(d.inn+' '+d.savdo).toLowerCase();
  (V.dori||[]).forEach((d,i)=>{const n=dn(d),k='r'+i;
    if(/орлистат|ксеникал|orlistat/.test(n))W.push({k,matn:`${d.inn}: орлистат клиникада ишлатилмайди`});
    if(al&&!/^(йўқ|йук|нет|-|—)$/.test(al)){const w=n.split(/[^а-яёўқғҳa-z]+/).filter(x=>x.length>=5).find(x=>al.includes(x.slice(0,6)));if(w)W.push({k,matn:`АЛЛЕРГИЯ «${val('allergy')}» — ${d.inn} билан мос келади`})}
    if(preg&&/статин|аторвастатин|розувастатин|спиронолактон|верошпирон|периндоприл|эналаприл|лизиноприл|рамиприл|лозартан|валсартан|телмисартан|ирбесартан|семаглутид|оземпик|тирзепатид|лираглутид|финастерид|ципротерон|диане|изотретиноин|метотрексат|варфарин/.test(n))W.push({k,matn:`${d.inn}: ҳомиладорлик/фарзанд режасида мумкин эмас`});
    if(L.egfr!=null&&L.egfr<30&&/метформин|глюкофаж|сиофор/.test(n))W.push({k,matn:`${d.inn}: eGFR ${Math.round(L.egfr)} (<30) — метформин мумкин эмас`});
    if(L.egfr!=null&&L.egfr<20&&/дапаглифлозин|эмпаглифлозин|форсига|джардинс/.test(n))W.push({k,matn:`${d.inn}: eGFR <20 — иНГЛТ2 бошланмайди`});
    if(L.k!=null&&L.k>5.0&&/спиронолактон|верошпирон|финеренон|эплеренон/.test(n))W.push({k,matn:`${d.inn}: калий ${L.k} — мумкин эмас`});
    if(/диане|ципротерон|этинилэстрадиол|регулон|ярина|джес|новинет|линдинет|контрацептив|кок\b/.test(n)){const sb=L.sbp||0;if(sb>=160||/тромбоз|тромбоэмбол|инсульт|аура билан мигрен/.test(txt))W.push({k,matn:`${d.inn}: КОК — қарши кўрсатма (босим ≥160 ёки тромбоз/инсульт/аурали мигрен анамнези)`});else if((c.yosh||0)>=35&&/чекади|сигарет|курит/.test(txt))W.push({k,matn:`${d.inn}: 35+ ёш ва чекиш — КОК мумкин эмас`})}});
  return W}
function aivItems(V){const D=[];if(V.asosiy)D.push({k:'d0',g:'Асосий',x:V.asosiy});V.asorat.forEach((x,i)=>D.push({k:'da'+i,g:'Асорат',x}));V.yondosh.forEach((x,i)=>D.push({k:'dy'+i,g:'Ёндош',x}));return D}
async function tzAiVariant(){if(TZ._aiv&&TZ._aiv.busy)return;const P=TZ.plan;if(!P)return;const prompt=aivPrompt(P),h=planHash(P);window.__tzAivPrompt=prompt;
  const prevOn=TZ.aiOn;TZ._aiv={busy:1,t0:Date.now()};TZ.aiOn=false;draw();
  try{let out;const tier=window.TEZ_AI_VARIANT_TIER||'fast';
    if(typeof window.TEZ_AI==='function')out=await window.TEZ_AI(prompt,{json:true,maxTokens:2200,tier});
    else if(typeof sample!=='undefined'&&sample&&typeof sample.json==='function')out=await sample.json(prompt,{modelTier:tier,cache:false});
    else throw new Error('Сунъий интеллект уланмаган: сервер window.TEZ_AI(prompt) функциясини бериши керак (дастурчига 18-файл)');
    const V=aivNorm(out);V.W=aivSafety(V,P.c||ctx());TZ._aiv={V,h,off:{},sec:Math.round((Date.now()-TZ._aiv.t0)/1000)};
    V.W.forEach(w=>{TZ._aiv.off[w.k]=true})/* хавфли дори олдиндан белгисиз */}
  catch(e){TZ._aiv={err:(e&&e.message)||'Жавоб олинмади — қайта босинг'};TZ.aiOn=prevOn&&false}
  if(TZ.open!==false)draw()}
function aivHtml(){const A=TZ._aiv;if(!A)return '';
  if(A.busy)return `<div class="al" style="margin-top:8px">✨ Сунъий интеллект тайёр вариант тузмоқда… (10–30 сония). Бу вақтда Тезкор варианти билан бланкага ўтса бўлади.</div>`;
  if(A.err)return `<div class="al amber" style="margin-top:8px">✨ ${esc(A.err)}</div>`;
  const V=A.V,P=TZ.plan,stale=P&&A.h!==planHash(P),on=TZ.aiOn&&!stale,nm=s=>String(s||'').toLowerCase().replace(/[^а-яёўқғҳa-z]/g,'').slice(0,7);
  const cur=(P&&P.rows||[]).map(r=>r.inn||r.nomi||''),curDx=(P&&P.dxs||[]).map(t=>t.matn||'');
  const cb=(k)=>`<input type="checkbox" data-aivx="${k}" ${A.off[k]?'':'checked'} style="width:auto;margin-right:6px">`;
  const wf=k=>(V.W||[]).filter(w=>w.k===k).map(w=>`<div style="color:#b42318;font-weight:700">⛔ ${esc(w.matn)}</div>`).join('');
  const dxH=aivItems(V).map(({k,g,x})=>{const nw=!curDx.some(t=>nm(t)===nm(x.t));return `<div style="padding:3px 0;border-bottom:1px solid #eee">${cb(k)}<span class="hint">${g}:</span> <span style="${nw?'background:#E8F5E9':''}">${esc(x.t)}</span>${x.icd?` <b>(${esc(x.icd)})</b>`:''}${nw?' <span class="hint">· янги</span>':''}</div>`}).join('');
  const goneDx=curDx.filter(t=>!aivItems(V).some(({x})=>nm(x.t)===nm(t))).map(t=>`<div style="padding:2px 0;color:#888"><s>${esc(t)}</s></div>`).join('');
  const drH=V.dori.map((d,i)=>{const k='r'+i,col=d.holat==='yangi'?'#E8F5E9':d.holat==='ozgardi'?'#FFF8E1':'';return `<div style="padding:4px 0;border-bottom:1px solid #eee">${cb(k)}<b style="${col?'background:'+col:''}">${esc(d.inn)}</b>${d.savdo?` (${esc(d.savdo)})`:''}${d.holat!=='bor'?` <span class="hint">· ${d.holat==='yangi'?'янги':'ўзгарди'}</span>`:''}<div style="margin-left:24px;font-size:13px">${esc(d.qanday)}${d.muddat?' — '+esc(d.muddat):''}${d.sabab&&d.holat!=='bor'?`<div class="hint">→ ${esc(d.sabab)}</div>`:''}${wf(k)}</div></div>`}).join('');
  const olH=V.olib.map(x=>`<div style="padding:2px 0;color:#888"><s>${esc(x.inn)}</s>${x.sabab?` <span class="hint">— ${esc(x.sabab)}</span>`:''}</div>`).join('');
  const tkH=V.tek.length?`<div style="margin-top:6px"><b>Текширувлар:</b> ${V.tek.map(esc).join('; ')}</div>`:'';
  const izH=V.izoh.map(x=>`<div class="al ${x.daraja==='red'?'red':x.daraja==='amber'?'amber':''}" style="margin:3px 0">${esc(x.matn)}</div>`).join('');
  return `<div class="sec" style="margin-top:8px;border:2px solid var(--brand);border-radius:10px;padding:8px 10px"><h3>✨ СИ варианти ${on?'<span style="background:var(--brand);color:#fff;border-radius:10px;padding:1px 8px;font-size:12px">бланкага шу ўтади</span>':''} <span class="hint">${A.sec?A.sec+' сония':''}</span></h3>
   ${stale?'<div class="al amber">⚠ Тезкор режаси ўзгарди — СИ варианти эскирди, қўлланмайди. «✨ СИ варианти» ни қайта босинг.</div>':''}${izH}
   <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:6px"><div><b>Ташхис</b>${dxH}${goneDx?'<div class="hint" style="margin-top:3px">Олиб ташланди:</div>'+goneDx:''}</div><div><b>Дорилар</b>${drH}${olH?'<div class="hint" style="margin-top:3px">Олиб ташланди:</div>'+olH:''}</div></div>${tkH}
   <div class="hint" style="margin-top:4px">Яшил — янги, сариқ — ўзгарган, чизилган — олиб ташланган. Белгиси олинган банд бланкага кирмайди. ⛔ — дастур хавфсизлик текшируви (белгиси олдиндан олинган).</div>
   <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px">${on?'<button type="button" data-aiv="undo">↩ Тезкор вариантига қайтиш</button>':`<button type="button" class="primary" data-aiv="apply" ${stale?'disabled':''}>✓ СИ вариантини қўллаш</button>`}<button type="button" data-aiv="regen">↻ Қайта тузиш</button><button type="button" data-aiv="close">✕ Ёпиш</button></div>
   <div class="hint" style="margin-top:4px">Бу — маслаҳат, қарор шифокорники. «Қўллаш»дан кейин «Бланкага ўтказиш» ни босинг. Тезкор режаси ўзгармайди.</div></div>`}
function aivBind(){document.querySelectorAll('[data-aivx]').forEach(b=>b.onchange=()=>{const A=TZ._aiv;if(!A||!A.off)return;if(b.checked)delete A.off[b.dataset.aivx];else A.off[b.dataset.aivx]=true});
  document.querySelectorAll('[data-aiv]').forEach(b=>b.onclick=()=>{const a=b.dataset.aiv;if(a==='apply')TZ.aiOn=true;else if(a==='undo')TZ.aiOn=false;else if(a==='close'){TZ.aiOn=false;TZ._aiv=null}else if(a==='regen'){tzAiVariant();return}draw()})}
/* toBlank() да: СИ варианти қўлланган бўлса — R устига */
function aivOverlay(R0,p){const A=TZ._aiv;if(!TZ.aiOn||!A||!A.V||A.h!==planHash(p))return false;const V=A.V,on=k=>!A.off[k];
  const D=aivItems(V).filter(d=>on(d.k));const as=D.find(d=>d.g==='Асосий');
  R0.asosiy=as?{t:as.x.t,icd:as.x.icd}:(D[0]?{t:D[0].x.t,icd:D[0].x.icd}:R0.asosiy);
  R0.asorat=D.filter(d=>d.g==='Асорат').map(d=>({t:d.x.t,icd:d.x.icd}));R0.yondosh=D.filter(d=>d.g==='Ёндош'&&d!==as).map(d=>({t:d.x.t,icd:d.x.icd}));if(!as&&D[0])R0.yondosh=R0.yondosh.filter(x=>x.t!==D[0].x.t);
  const stop=(R0.dori||[]).filter(d=>/^ИЧМАНГ/.test(d.inn||''));
  R0.dori=V.dori.map((d,i)=>({d,i})).filter(({i})=>on('r'+i)).map(({d})=>({tur:/укол|тери остига|мушак орасига|венага|томчи/i.test(d.qanday)?(/томчи|венага/i.test(d.qanday)?'томчи':'укол'):'',inn:d.inn,savdo:d.savdo,doza:'',qanday:d.qanday,muddat:d.muddat,nima:d.nima,bad:/БАД|биологик фаол/i.test(d.inn+' '+d.savdo)})).concat(stop);
  if(V.tek.length){const k=R0.kerak||[];V.tek.forEach(t=>{if(!k.some(x=>String(x).toLowerCase()===t.toLowerCase()))k.push(t)});R0.kerak=k}
  R0.si_varianti=true;return true}
window.tezkorAiVariant=()=>tzAiVariant();window.__tzAivPromptOf=()=>TZ.plan?aivPrompt(TZ.plan):'';

// ACR TI-RADS бўйича ТАБ / кузатув
function goiter(c){const t=c.lab.tirads,s=c.lab.tugun;if(!t||!s)return null;
  const R={3:[25,15],4:[15,10],5:[10,5]}[Math.min(5,Math.round(t))];if(!R)return {t:`TI-RADS ${t} — ТАБ керак эмас, кузатув шарт эмас (УЗИ 2 йилда)`,uzi:24};
  if(s>=R[0])return {t:`TI-RADS ${t}, ${s} мм — ТАБ (ингичка игнали биопсия) керак`,tab:true,uzi:12};
  if(s>=R[1])return {t:`TI-RADS ${t}, ${s} мм — ТАБ ҳозир шарт эмас; УЗИ ${t>=5?'1 йилдан кейин (5 йил ҳар йили)':t==4?'1 йилдан кейин':'1 йилдан кейин, кейин 3 ва 5 йилда'}`,uzi:12};
  return {t:`TI-RADS ${t}, ${s} мм — кузатув чегарасидан кичик; УЗИ 1–2 йилда`,uzi:t>=4?12:24}}
function missingForDrugs(p,c){const out=new Set();
  TP.protokollar.filter(q=>TZ.sel.includes(q.id)).forEach(q=>q.dorilar.forEach(d=>{if(p.ochiq.some(o=>o.dori===d.dori&&o.holat==='маълумот етишмайди'))T.missingLabs([d.shart],c).forEach(k=>out.add(TP.laboratoriya[k]||k))}));
  return [...out].filter(x=>!/ҳисобланади/.test(x)).filter(x=>!(TZ._edPsy&&(c.yosh||0)<40&&!c.belgi.libido_past&&/тестостерон|гематокрит|эстрадиол|ЛГ|ФСГ|пролактин/i.test(x)))}
// Шошилинч ҳолатлар (ABCDE даражаси): амбулатор протокол ўрнига стационар
function emergency(c){const l=c.lab,W=[];let txt='';
  // Фақат шу бемор формасининг кўринадиган майдонлари (созламалар, AI натижаси, Тезкор панели, яширин майдонлар — ўқилмайди)
  try{const sel=window.TEZ_TEXT_FIELDS||(document.getElementById('f')?'#f textarea, #f input[type=text], #f input:not([type])':'textarea, input[type=text], input:not([type])');
    const own=e=>[...e.attributes].some(a=>/^data-(tz|us|anam)/.test(a.name))||/^(tz|usi|anam)/.test(e.id||'')||!!e.closest('#out,[id^="tz"],#usiBox,#sbBox,#anamBox,#extractOut');
    txt=[...document.querySelectorAll(sel)].filter(e=>!own(e)&&!e.readOnly&&!e.disabled&&e.offsetParent!==null&&e.value).map(e=>e.value).join(' \n ')}catch(e){}
  // «йўқ / бўлмаган / нет» билан инкор қилинган сўз ҳисобланмайди
  const NEG=/(йўқ|йук|бўлмаган|булмаган|кузатилмаган|аниқланмаган|инкор|манфий|нет|не было|не выявлен|отриц|отсутств)/i;
  const find=re=>{const m=[...txt.matchAll(new RegExp(re.source,'gi'))].find(m=>{const a=txt.slice(Math.max(0,m.index-25),m.index),b=txt.slice(m.index,m.index+m[0].length+30);return !NEG.test(a.split(/[.;\n]/).pop())&&!NEG.test(b.split(/[.;\n]/)[0])});
    return m?txt.slice(Math.max(0,m.index-30),m.index+m[0].length+30).replace(/\s+/g,' ').trim():null};
  const ketoS=find(/кетоацидоз|кетоцидоз|кетоз\b|ацетон|кетонури|кетон[^.;\n]{0,15}\+\+/),keto=!!ketoS,g=l.glucose,F=x=>String(x).replace('.',','),Q=s=>` (матнда: «…${s}…»)`;
  if(g!=null&&g>=13.9&&keto)W.push({daraja:'red',matn:`🔴 ШОШИЛИНЧ ҲОЛАТ: қанд ${F(g)} + кетоацидоз белгиси${Q(ketoS)} — амбулатор бланка эмас. Шошилинч госпитализация: вена ичига инсулин, суюқлик, калий, рН ва кетонлар назорати`});
  else if(g!=null&&g>=25)W.push({daraja:'red',matn:`🔴 Қанд ${F(g)} — гипергликемик криз хавфи: кетонлар, рН, калий, осмолярлик текширилмагунча амбулатор даво бошланмайди`});
  else if(keto&&g==null)W.push({daraja:'amber',matn:`⚠ Матнда кетоацидоз/кетоз ҳақида ёзув бор${Q(ketoS)} — бугунги қанд ва сийдикда кетонни текширинг. Ҳозир белги бўлса (кусиш, ацетон ҳиди, ҳолсизлик) — шошилинч.`});
  if(g!=null&&g<3.0)W.push({daraja:'red',matn:`🔴 Қанд ${F(g)} — оғир гипогликемия: дарҳол глюкоза`});
  if(l.k>=6.5)W.push({daraja:'red',matn:`🔴 Калий ${F(l.k)} — ЭКГ ва шошилинч ёрдам`});
  if(l.na!=null&&l.na<125)W.push({daraja:'red',matn:`🔴 Натрий ${F(l.na)} — оғир гипонатриемия`});
  if(l.sbp>=180&&l.dbp>=120)W.push({daraja:'amber',matn:'🔴 Босим ≥180/120 — бош оғриғи, кўкрак оғриғи, неврологик белги бўлса шошилинч ёрдам'});
  if(l.sbp!=null&&l.sbp<90&&find(/аддисон|буйрак усти/))W.push({daraja:'red',matn:'🔴 Паст босим + буйрак усти етишмовчилиги — криз: вена ичига гидрокортизон'});
  const U=usiData();if(U&&U.otkir)W.push({daraja:'amber',matn:'⚠ УЗИда ярим ўткир тиреоидит шубҳаси: СОЭ, СРБ, ТТГ, эркин Т4 топширинг. Тиамазол бермаслик — тиреотоксикоз вақтинча (без яллиғланиши); оғриқ учун НЯҚВ, кучли бўлса преднизолон.'});
  return W}
document.addEventListener('tiroid-usi',()=>{try{if(TZ.open&&TZ.sel)draw()}catch(e){}});

/* ===== ДИНАМИКА (3.9): қайта ташрифда олдинги ташриф билан солиштириш — AI сиз ===== */

/* ===== 4.3: ШИКОЯТ ВА АНАМНЕЗ МАТНИДАН БЕЛГИЛАР (инкор ва оила аъзолари ҳисобга олинади) ===== */
const SYMB={kichik_moyak:[/мояк(лар)?[^.;]{0,10}кичик|кичик мояк/],spermogramma_yomon:[/спермограмма[^.;]{0,20}(ёмон|бузил|паст|олиго|астено)|олигозооспер|астенозооспер/],luts:[/кечаси[^.;]{0,6}(2|3|4|икки|уч|тўрт|бир неча|кўп)[^.;]{0,8}(марта|маротаба|мартадан)?[^.;]{0,8}(сий|туради)|кечаси[^.;]{0,12}сий[^.;]{0,12}(2|3|4|икки|уч|бир неча|кўп) (марта|маротаба)|оқим[^.;]{0,10}(суст|кучсиз|ингичка)|сийиш[^.;]{0,10}(қийин|қийналиб|тўлиқ эмас|тез-тез)|тез-тез сий/],
 tos_ogriq:[/(оралиқ|чот|тос|мояк|простата)[^.;]{0,20}оғри|сийганда[^.;]{0,10}(ачиш|оғри)|простатит/],ginekomastiya:[/гинекомаст|кўкрак[^.;]{0,15}(катта|шиш|бўртиб)/],
 tez_tugash:[/эрта тўкил|тез тугай|тез тугаш|эякуляция[^.;]{0,10}(тез|эрта)|эрта эякул/],ertalab_erek:[/эрталаб(ки)?[^.;]{0,10}эрекция[^.;]{0,10}(бор|сақлан)/],
 neyropatiya:[/(оёқ|оёғ|оёк|оёг|панжа|товон)[^.;\n]{0,30}(увиш|сезги|сезмай)|сезги пасай|монофиламент[^.;]{0,15}(пасай|сезмай)|тебраниш сезги/],ogriqli_neyropatiya:[/(оёқ|панжа|товон)[^.;\n]{0,30}(ачиш|куйиш|игна|санч)|(ачиш|куйиш)[^.;]{0,30}кечаси/], vaziyatli:[/(мастурбац|онанизм|ўзи билан|ўзича)[^.;]{0,30}(бўлади|ишлайди|яхши|бор)|бир (марта|сафар)[^.;]{0,25}(бўлмади|уддалай|чиқмади|уялди)|қўрқ(иб|ади|ув)[^.;]{0,20}(эрекция|бўлмай|уддалай)|ҳаяжон|уялиш|бошқа аёл[^.;]{0,15}(билан )?(бўлади|яхши)/],bozor_dori:[/бозор(дан)?[^.;]{0,20}(дори|таблетка|укол)|хитой[^.;]{0,15}(дори|таблетка)|интернет(дан)?[^.;]{0,15}(дори|таблетка)|тестостерон укол[^.;]{0,15}(олган|қилдир)|кучли (дори|укол)|сом[ао]тотропин|ўсиш гормони[^.;]{0,10}укол|анабол|мушак учун дори/], varikotsele:[/варикоцел/],prostata_katta:[/простата[^.;]{0,25}(катталаш|гиперплаз|ДГПЖ|аденома)|аденома простат/i],chekadi:[/сигарет|носвой|кальян|чекади|чекаман|папирос|кашанда|чекиш\s*:\s*(ҳа|х?а\b|кунига|\d|ташла)/],alkogol:[/алкогол|(?<![а-яёўқғҳa-z])ар[оа][қк](?![с])|(?<![а-яёўқғҳa-z])пиво|спиртли ичимлик|виски|коньяк/],xurrak:[/хуррак|уйқуда нафас (тўхта|қийн)|апноэ/],
 glp1_mumkin_emas:[/(?<!сўралсин:?\s{0,3})(?<!анамнези\s{0,2})(ўткир |сурункали |)панкреатит(?![^.;\n]{0,15}(анамнези|сўрал|истисно))|медулляр (рак|саратон|карцинома)(?![^.;\n]{0,10}\/MEN)|MEN ?2(?![^.;\n]{0,3}сўрал)|МЭН ?2|МЕН ?2/],homilador:[/ҳомиладор(?![^.;\n]{0,20}(бўлолма|булолма|бўла олма|була олма|бўлмаяп|булмаяп|бўлмаган|булмаган|бўлмади|булмади|бўлмайап|бўлиш|булиш|бўлмоқчи|булмокчи|режа|йўқ|йук))(?!лик\s*(бўлма|булма|йўқ|йук|0))|homilador(?!\s*bo.?lolma)|беременн(?![^.;\n]{0,20}(не наступ|нет|не было))/]/* 5.17.1: «ҳомиладор бўлолмаяпман» — ҳомиладор ЭМАС */,emizish:[/эмизяпти|эмизади|эмизаман|эмизикли|кўкрак сути билан бо|лактац/],farzand_rejasi:[/фарзанд режа|ҳомиладорлик режа|фарзанд кўрмоқчи|фарзанд бўлмаяпти|бепушт|турмушга чиқ(моқчи|ади|япти|иш)|турмуш қур(моқчи|ади)|уйлан(моқчи|ади|япти)|тўйи (бор|бўлади|яқин)|kelin|turmushga chiq/],
 sikl_buzilgan:[/ҳайз.{0,12}(кечик|бузил|нотўғри|йўқ|келмай|тартибсиз)|аменорея|олигоменорея|ҳайз[^.;]{0,8}(3[6-9]|[4-9]\d)\s*([-–]\s*\d+\s*)?кун(да|дан)|ҳайз[^.;]{0,15}(\d|икки|уч)\s*ойда (бир|1)|(?<!\d)(3[6-9]|[4-9]\d)\s*[-–]\s*(3[6-9]|[4-9]\d)\s*кун(да|дан)?|цикл[^.;]{0,6}(3[6-9]|[4-9]\d)\s*кун/],girsutizm:[/ортиқча тук|юзда тук|танада тук|гирсут|ҳуснбузар|ҳусунбузар|хусунбузар|хуснбузар|ҳуснбузур|акне|угр[иеё]|прыщ|husnbuzar/],galaktoreya:[/сут (келади|ажрал|чиқ)|галакторея/],
 libido_past:[/либидо|жинсий (истак|майл|ҳоҳиш)/],erektil:[/эрекция|потенция|эректил/],xavotir:[/хавотир|асабий|ваҳима|паник|қўрқув/],taxikardiya:[/юрак тез ур|тахикард|қўл қалтира|титраш/],
 gipergidroz:[/кафт.{0,12}терла|товон.{0,12}терла|гипергидроз/],tirishish:[/тиришиш|тортишиш|судорог/],yukqtk:[/инфаркт|инсульт|стент|шунтлаш|юрак ишемия|стенокард/],
 ag:[/гипертония|гипертензия|қон босими.{0,10}(баланд|юқори|кўтарил)|босим.{0,6}(баланд|кўтарил)|давлени[яеи][^.;]{0,12}(баланд|юқори|кўтарил|1[4-9]\d|2\d\d|чиқ)|давлени[яеи]си бор|bosim[^.;]{0,6}(baland|ko)/],nitrat:[/нитроглицерин|нитросорбид|изокет|нитрат/],gipo_xavf:[/гипогликемия|гипо хуруж|қанд[^.;]{0,10}(тушиб|пасайиб) кет|қанд[^.;]{0,15}[23][.,]\d[^.;]{0,10}(гача|тушади|тушиб)|тер бос[^.;]{0,20}қалтира/],
 tvt_anamnez:[/тромбоз|тромбоэмбол|ТЭЛА/],sut_bezi_saraton:[/сут бези саратон|кўкрак саратон|эндометрий саратон|рак молочной/],tosh_urat:[/буйрак(да)? тош|нефролитиаз|уролитиаз/],
 ut_loyqasi:[/ўт (пуфагида )?(тош|лойқа)|холелитиаз|желчнокамен/],sinish:[/паст травма|ўз бўйидан йиқилиб|остеопоротик синиш|компрессион синиш/],uzoq_steroid:[/преднизолон|дексаметазон|метипред|кортикостероид/],
 tiroidektomiya:[/тиреоидэктом|қалқонсимон без[^.;]{0,25}(олиб ташлан|олинган|операц)|буқоқ операцияси|без операцияси/],mushak_kam:[/мушак[^.;]{0,25}(кам|кучсиз|эри|озиб|ингичка|йўқол)|юролмай|зинадан чиқолмай|ўтирган жойдан туролмай|оёқда куч (йўқ|қолмади)/],parhez_qattiq:[/қаттиқ парҳез|оч юр|кам ейди|овқатни камайтир|гўшт емайди|оқсил кам/],operatsiya_rad:[/операция(дан)?[^.;]{0,15}(рад|хоҳламайди|қилиб бўлмайди)/],
 vazomotor:[/қизиб кет|қизиш|қизийди|иссиқ (бос|кел|чиқ)|прилив|кечаси[^.;]{0,10}терла/],
 jarrohlik_menopauza:[/(тухумдон|ортиқлар|ортиғи|придат)[^.;]{0,60}(олинган|олиб ташлан|удален)|(бачадон|матка)[^.;]{0,12}(ва|билан|и|\+)\s*(унинг\s*)?(ортиқ|придат|тухумдон)|овариэктом|аднексэктом|экстирпаци/],xbk:[/СБК|ХБК|ХБП|буйрак етишмовчил|нефропатия/],retinopatiya:[/ретинопатия/],proliferativ:[/(?<!но)(?<!пре)пролифератив[^.;]{0,25}ретинопат|макуляр шиш/],tovon:[/(товон|оёқ|оёғ|панжа|бармоқ)[^.;]{0,15}яра|трофик яра|диабетик товон|гангрен|бармоқ[^.;]{0,15}қорай/],ketoz:[/кетон[^.;\n]{0,15}\+\+|ацетон[^.;]{0,12}(бор|\+\+|ҳиди)|кетоацидоз/],thyroid_ca:[/папилляр[^.;]{0,6}(рак|саратон|карцином)|фолликуляр[^.;]{0,6}(рак|карцином)|медулляр[^.;]{0,6}(рак|карцином)|қалқонсимон без[^.;]{0,12}(рак|саратон|карцином)|радиойод|радиоактив йод/],dori_prl:[/рисперидон|рисполепт|галоперидол|сульпирид|эглонил|амисульприд|солиан|метоклопрамид|церукал|домперидон|мотилиум|оланзапин|зипрекса/],ozish_tez:[/(\d+)\s*(ой|ҳафта)[^.;]{0,15}\d+\s*кг[^.;]{0,8}оз|озиб кет|озяпман|вазн[^.;]{0,10}(тушиб|камайиб) кет/],orbitopatiya:[/офтальмопатия|орбитопатия|экзофтальм|кўз чиқ|кўз(лар)? чақчай|кўз(лар)? чакчай|кўз(лар)? бақрай|кўз(лар)? туртиб|кўз ости шиш[^.;]{0,20}(кўз|ёшланиш)|кўзда қум/],
 ch_uyqu:[/уйқу.{0,25}(дам бермай|дам олмай|тетик эмас)|уйғонганда ҳам (чарча|ҳолсиз)/],ch_kogn:[/хотира.{0,15}(пасай|ёмон|сусай)|диққат.{0,15}(пасай|жамлай олмай)|мия туман/],
 ch_6oy:[/(\d+\s*йил|([6-9]|1\d)\s*ой)дан бери.{0,40}(ҳолсиз|чарча)|(ҳолсиз|чарча).{0,40}(\d+\s*йил|([6-9]|1\d)\s*ой)дан бери/]};
/* 5.19.0: қўлда ёзилган матн — лотин (oʻzbekcha) → кирилл; русча шикоятлар → ўзбекча синоним */
function tzLat2Cyr(w){const V='aeiouoʻ';let x=w.replace(/[ʻʼ’‘`´']/g,'ʻ');
  const M=[['shʻ','ш'],['chʻ','ч'],['oʻ','ў'],['gʻ','ғ'],['sh','ш'],['ch','ч'],['ng','нг'],['yo','ё'],['yu','ю'],['ya','я'],['ye','е'],['ts','ц'],['a','а'],['b','б'],['d','д'],['f','ф'],['g','г'],['h','ҳ'],['i','и'],['j','ж'],['k','к'],['l','л'],['m','м'],['n','н'],['o','о'],['p','п'],['q','қ'],['r','р'],['s','с'],['t','т'],['u','у'],['v','в'],['x','х'],['y','й'],['z','з'],['c','к'],['w','в'],['ʻ','ъ']];
  let out='',i=0;const lw=x.toLowerCase();
  while(i<lw.length){if(lw[i]==='e'){out+=(i===0||'aeiouʻ'.includes(lw[i-1]))?'э':'е';i++;continue}
    let hit=false;for(const[a,b]of M){if(lw.startsWith(a,i)){out+=b;i+=a.length;hit=true;break}}if(!hit){out+=lw[i];i++}}
  return out}
const TZ_RU=[[/жажд|сухост[ьи] во рту|пить хочет/i,'чанқаш оғиз қуриши'],[/част(ое|о) мочеиспуск|полиури/i,'кўп сийиш'],[/ночью[^.;]{0,15}(2|два|тр[иё]|3|неск)[^.;]{0,10}раз[^.;]{0,10}(мочи|встает)|никтури/i,'кечаси 2 марта сийишга туради'],
 [/онемени|немеют|онемен/i,'оёқда увишиш'],[/жжени[ея][^.;]{0,20}(ног|стоп)|(ног|стоп)[^.;]{0,20}жжени/i,'оёқда ачишиш кечаси'],[/отек[иа]?|отёк/i,'шиш'],[/одышк/i,'ҳансираш'],[/слабост|утомля|устал/i,'ҳолсизлик чарчаш'],
 [/головн[а-я]* бол|голова болит/i,'бош оғриғи'],[/сердцебиен|тахикард/i,'юрак тез уради'],[/потлив/i,'терлаш'],[/дрож[ья]|тремор/i,'қўл қалтираш'],[/выпаден[а-я]* волос|волосы выпад/i,'соч тўкилиши'],
 [/(давлени[ея]|АД)[^.;]{0,12}(повыш|высок|подним)|гипертони/i,'қон босими баланд'],[/запор/i,'қабзият'],[/зяб|мерзн/i,'совуқ қотиш'],[/прибав[а-я]* (в )?вес|набра[а-я]* вес|набор веса/i,'вазн ортди'],[/похуд|снижени[ея] веса|теря[а-я]* вес/i,'озиб кетди'],
 [/бессонниц/i,'уйқусизлик'],[/тревог|тревожн/i,'хавотир'],[/приливы?/i,'қизиб кетиш'],[/нерегулярн[а-я]* (менстр|цикл)|задержк[а-я]* (менстр|месяч)|нарушени[ея] (цикла|менстр)/i,'ҳайз тартибсиз'],
 [/бесплод|не может забеременеть|нет беременност/i,'фарзанд бўлмаяпти'],[/снижени[ея] (либидо|потенц)|эректил/i,'эрекция суст'],[/боль[а-я]* (в )?колен|колени болят/i,'тиззада оғриқ'],[/жжени[ея] при мочеисп|режет при мочеисп/i,'сийганда ачишиш'],
 [/недержани/i,'сийдик ушлай олмаслик'],[/судорог/i,'тортишиш'],[/зуд/i,'қичишиш'],[/ухудшени[ея] зрения|зрение (упало|ухудш)/i,'кўриш пасайди'],[/язв[а-я]* (на )?(стоп|ног|пятк)/i,'оёқда яра'],[/гипогликеми|сахар (пада|снижа)[а-я]* (до )?[23]/i,'гипогликемия']];
function tzExpandText(t){const add=[];
  const L=t.match(/[A-Za-z][A-Za-zʻʼ’‘`´']*/g)||[];const isUzLat=L.filter(w=>w.length>3&&/[aeiou]/i.test(w)&&!/^(HbA1c|TSH|LDL|HDL|ALT|AST|eGFR|mg|ml|IU|PTH|BMI|ACR|CRP|ESR|TI-?RADS|FT[34]|TPO|GAD|LH|FSH)$/i.test(w));
  if(isUzLat.length>=2)add.push(t.replace(/[A-Za-z][A-Za-zʻʼ’‘`´']*/g,w=>tzLat2Cyr(w)));
  TZ_RU.forEach(([re,uz])=>{if(re.test(t))add.push(uz)});
  return add.length?t+' \n '+add.join(' \n '):t}


/* ===== 5.19.2: КИРИШ ХАВФСИЗЛИГИ =====
   1) Бемор алмашса (Ф.И.Ш./туғилган йил/жинс) — Тезкор ҳолати ўзи тозаланади (олдинги беморнинг танловлари қолмайди).
   2) Ёпиқ табдаги майдон саҳифада бўлмаса — шу бемор учун охирги киритилган матн ишлатилади; сервер window.TEZ_GET_TEXT() берса — шундан олинади.
   3) Тезкор/СИ чиқарган матн (бланка, огоҳлантириш) бемор шикояти сифатида қайта ўқилмайди. */
const TXT_KEYS=['complaint','goal','objective','other','allergy','hair'];
function tzSig(){try{const g=n=>{const e=document.querySelector(`#f [name="${n}"],[name="${n}"]`);return e?String(e.value||'').trim().toLowerCase().replace(/\s+/g,' '):null};const a=g('name'),b=g('byear');if(a==null&&b==null)return window.__tzLastSig||'';const s=[a||'',b||'',g('sex')||''].join('|');if(s.replace(/\|/g,''))window.__tzLastSig=s;return s.replace(/\|/g,'')?s:''}catch(e){return ''}}
function tzOutTxt(v){v=String(v||'');return /Асосий ташхис|ЭСЛАТМА — бемор|Назорат ва қайта кўрик|Тезкор — Гормоник|Сўралсин:|беморга чиқмайди|Шифокорга огоҳлантириш/.test(v)}
function tzCache(n,v){try{const s=tzSig();let C=window.__tzTxt;if(!C||(s&&C.sig&&C.sig!==s))C=window.__tzTxt={sig:s,v:{}};if(s)C.sig=s;C.v[n]=v}catch(e){}}
try{['input','change'].forEach(ev=>document.addEventListener(ev,e=>{const t=e.target;if(t&&t.name&&TXT_KEYS.includes(t.name)&&!(t.closest&&t.closest('#out,[id^="tz"]'))&&!tzOutTxt(t.value))tzCache(t.name,t.value)},true))}catch(e){}
function tv(n){const v=val(n);if(v)return v;try{if(document.querySelector(`#f [name="${n}"],[name="${n}"]`))return '';const C=window.__tzTxt;return C&&C.v&&(!C.sig||C.sig===tzSig())?(C.v[n]||''):''}catch(e){return ''}}
function ozishKg(t){t=String(t||'').replace(/[ўЎ]/g,'у').replace(/[қҚ]/g,'к').replace(/[ғҒ]/g,'г').replace(/[ҳҲ]/g,'х').toLowerCase();let mx=0;
  for(const re of [/(озиш|озди|озган|озяпти|озиб|вазн[^.;\n]{0,15}(камай|туш|йукот))[^.;\n]{0,30}?(\d+(?:[.,]\d+)?)\s*кг/g,/(\d+(?:[.,]\d+)?)\s*кг[^.;\n]{0,15}(озди|озган|озиб|камайди|тушди|йукотди)/g]){let m;while((m=re.exec(t))){const v=+String(m[3]||m[1]).replace(',','.');if(v>mx&&v<150)mx=v}}return mx}
/* ҳар бир автоматик танланган ташхиснинг асоси (шикоят жумласи ёки таҳлил). Асос топилмаса — '' (танланмайди) */
function asosOf(id,c,AB){const l=c.lab||{},b=c.belgi||{},q=c.qolda||{},ay=c.jins==='ayol',T=NRM(symText()).toLowerCase(),F=x=>String(Math.round(x*100)/100).replace('.',',');
  const A=(...ks)=>{for(const k of ks){if(AB&&AB[k])return '«'+AB[k]+'»';if(TZ.belgi[k])return 'белги танланган';if(TZ._mod&&TZ._mod.b&&TZ._mod.b[k])return 'мавзу формаси';if(b[k]===true&&!(TZ._ustB&&TZ._ustB[k]))return 'белги'}return ''};
  const bmi=l.bmi||(l.weight&&l.height?l.weight/Math.pow(l.height/100,2):null);
  switch(id){
   case 'diabetes_t2':case 'diabetes_t1':return l.hba1c>=6.5?'HbA1c '+F(l.hba1c)+'%':l.glucose>=7?'қанд '+F(l.glucose):q['Диабет аввал тасдиқланган, даво фонида']||/диабет|кандли|сахарн/.test(T)?'анамнез: диабет':'';
   case 'insulin_resistance':return l.homa_ir>2.7?'HOMA-IR '+F(l.homa_ir):l.hba1c>=5.7?'HbA1c '+F(l.hba1c)+'%':l.glucose>=5.6?'қанд '+F(l.glucose):/акантоз/.test(T)?'акантоз':'';
   case 'thyroid_hypo':return l.tsh>4.5?'ТТГ '+F(l.tsh):l.anti_tpo>34?'анти-ТПО '+F(l.anti_tpo):/(l-?тироксин|левотирокс|эутирокс|эндонорм|баготирокс|тироксин)/.test(T)?'L-тироксин ичади':/тасдикланган ташхис[^\n]*(гипотиреоз|тиреоидэктом|аит|тиреоидит)/.test(T)?'анамнез: тасдиқланган':'';
   case 'thyrotox':return l.tsh!=null&&l.tsh<0.4?'ТТГ '+F(l.tsh):/(тиреотокс|грейвс|тирозол|мерказолил|тиамазол|пропицил)/.test(T)?'анамнез':'';
   case 'obesity':return bmi>=25?'ТМИ '+F(bmi):'';
   case 'vitd':return l.vitd!=null&&l.vitd<30?'25(OH)D '+F(l.vitd):'';
   case 'anemia':return l.hb!=null&&l.hb<(ay?120:130)?'Hb '+l.hb:l.ferritin!=null&&l.ferritin<30?'ферритин '+F(l.ferritin):'';
   case 'lipid_liver':return l.ldl>3?'ЛПНП '+F(l.ldl):l.tg>=1.7?'ТГ '+F(l.tg):l.alt>40?'АЛТ '+F(l.alt):q['УЗИда жигар ёғланиши']?'УЗИ: жигар ёғланиши':'';
   case 'masld':return l.cap_s!=null?'фиброскан S'+l.cap_s:l.fib_f!=null?'фиброскан F'+l.fib_f:q['УЗИда жигар ёғланиши']||l.__steatoz?'УЗИ: жигар ёғланиши':l.alt>40?'АЛТ '+F(l.alt):'';
   case 'hyperprolactinemia':return l.prl_ng!=null&&l.prl_ng>(ay?25:20)?'пролактин '+F(l.prl_ng)+' нг/мл':'';
   case 'hypertension':return l.sbp>=140||l.dbp>=90?'босим '+l.sbp+'/'+l.dbp:A('ag')||(/гипертон|гипертенз|босим[^.;]{0,15}(баланд|кутар|ош)/.test(T)?'анамнез: гипертензия':'');
   case 'dm_nephropathy':return l.acr>=3?'А/К '+F(l.acr):l.a_src==='pcr'&&l.a_kat>=2?'оқсил/креатинин '+F(l.pcr):l.a_src==='p24'&&l.a_kat>=2?'суткалик оқсил '+F(l.p24)+' мг':l.egfr<60?'eGFR '+l.egfr:A('xbk','nefropatiya')||(/(нефропат|буйрак касаллиги|сбк|диализ)/.test(T)?'анамнез':'');
   case 'dm_neuropathy':return A('neyropatiya','ogriqli_neyropatiya','tovon')||(/полинейропат/.test(T)?'анамнез: полинейропатия':'');
   case 'dm_retinopathy':return A('retinopatiya','proliferativ')||(/ретинопат/.test(T)?'анамнез':'');
   case 'male_hypogonadism':return A('erektil','libido_past','tez_tugash','kichik_moyak')||(l.testosterone!=null&&l.testosterone<12?'тестостерон '+F(l.testosterone):'');
   case 'male_health':return A('luts','prostata_katta','ginekomastiya','varikotsele','tos_ogriq','spermogramma_yomon')||(l.psa>2.5?'ПСА '+F(l.psa):'');
   case 'urinary':{const k=['Сийганда ачишиш / оғриқ (дизурия)','Тўсатдан кучли сийгиси келади, ушлаб қололмайди (ургент)','Йўталганда / кулганда / кўтарганда сийдик томади (стресс)','Сийдик ушлай олмаслик (тури аниқланмаган)','Жинсий аъзода қичишиш / оқ ажралма','Сийдик оқими суст, тўлиқ бўшамаслик ҳисси','Кечаси ≥2 марта сийиш'].find(x=>q[x]===true);return k?'«'+k+'»':''}
   case 'menopause':return A('vazomotor','jarrohlik_menopauza')||(/(климакс|менопауз|хайз[^.;]{0,15}(тухта|келмай|йук))/.test(T)?'шикоят/анамнез':'');
   case 'pcos':return ay?(A('sikl_buzilgan','girsutizm')):'';
   case 'gdm':case 'preg_thyroid':return b.homilador?'ҳомиладор':'';
   case 'fatigue':return /чарча|холсиз|charcha|holsiz|слабост|усталост/.test(T)||l.fss>=36?'шикоят: ҳолсизлик':'';
   case 'vegetative':return A('xavotir','taxikardiya','gipergidroz');
   case 'hair_loss':return /соч[^.;]{0,15}(тукил|сийрак|кам)|алопец/.test(T)||val('hair')?'шикоят: соч':'';
   case 'infertility':return A('farzand_rejasi','spermogramma_yomon')||(Object.keys(q).some(k=>/ҳомиладорлик бўлмаган|Бирламчи|Иккиламчи|Спермограмма/.test(k)&&q[k]===true)?'анамнез':'');
   default:return 'протокол шарти'}}

function NRM(x){return String(x||'').replace(/[ўЎ]/g,'у').replace(/[қҚ]/g,'к').replace(/[ғҒ]/g,'г').replace(/[ҳҲ]/g,'х')}
const SYM_NEG=/(йўқ|йук|бўлмаган|булмаган|эмас|чекмай|ичмай|чекмаган|ичмаган|ташлаган|инкор|кузатилмаган|отрицает|нет|не кур|не пь)/i;
const SYM_OILA=/(онаси|отаси|опаси|акаси|укаси|синглиси|бобоси|бувиси|оилада|қариндош|ирсият|онамда|отамда|ота-она)/i;
function tzSetVal2(el,v){if(window.tzSetVal)return window.tzSetVal(el,v);el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}))}
function symText(){let t=formText();try{t+=' \n '+[...document.querySelectorAll((document.getElementById('f')?'#f ':'')+'input[type=text],'+(document.getElementById('f')?'#f ':'')+'input:not([type])')].filter(e=>!/^(name|doctor|bp)$/.test(e.name||'')&&!e.closest('#out,[id^="tz"],#usiBox,#sbBox')&&!tzOutTxt(e.value))/* 5.15: type сиз input (Объектив) ҳам ўқилади */.map(e=>e.value).join(' \n ')}catch(e){}/* 5.8.3: анамнездаги танлов (select) ва объектив белгилар (checkbox) ҳам ўқилади — фақат ижобий жавоблар */
  try{const R=document.getElementById('f')?'#f ':'';const own=e=>!!e.closest('#out,[id^="tz"],#usiBox,#sbBox,#anamBox,#extractOut,#lpWrap')||/^(sex|lang|script|yozuv)$/i.test(e.name||'');
    const lab=e=>{const l=e.closest('label');let x=l?l.textContent:'';if(!x&&e.id){const q=document.querySelector(`label[for="${e.id}"]`);x=q?q.textContent:''}if(!x){const p=e.previousElementSibling;x=p?p.textContent:''}return x.replace(/\s+/g,' ').trim()};
    const NEG=/^\s*(—|-|–|йўқ|йук|йок|нет|no|0|танланг|— танланг —|билмайди|аниқ эмас)?\s*$/i;
    const sel=[...document.querySelectorAll(R+'select')].filter(e=>!own(e)&&e.selectedIndex>0).map(e=>{const v=(e.options[e.selectedIndex]||{}).text||'';if(NEG.test(v)||/^(йўқ|йук|нет)\b/i.test(v))return '';const L=lab(e).replace(v,'').trim();return (L?L+': ':'')+v}).filter(Boolean);
    const chk=[...document.querySelectorAll(R+'input[type=checkbox]')].filter(e=>!own(e)&&e.checked).map(lab).filter(x=>x&&x.length<60);
    if(sel.length||chk.length)t+=' \n '+[...sel,...chk].join(' \n ')}catch(e){}
  /* 5.19.0: лотин ёзуви ва русча шикоятлар ҳам танилади (асл матн ўзгармайди, кириллча нусха қўшилади) */try{t=tzExpandText(t)}catch(e){}
  return t}
function textBelgi(){const t=NRM(symText()),out={};const NEG=new RegExp(NRM(SYM_NEG.source),'i'),OILA=new RegExp(NRM(SYM_OILA.source),'i');if(!t.trim())return out;
  const cl=t.split(/[.;\n!?]+/).map(x=>x.trim()).filter(Boolean);
  for(const[k,[re]]of Object.entries(SYMB)){const r=new RegExp(NRM(re.source),'i');for(const c of cl){if(!r.test(c)||OILA.test(c))continue;const m=c.match(r);const after=c.slice(m.index,m.index+m[0].length+25),before=c.slice(Math.max(0,m.index-20),m.index);
    /* 5.19.0: инкор фақат шу вергулгача; «истак йўқ», «эрекция йўқ» — бу шикоят */const aft=after.slice(m[0].length).split(',')[0];if(!(/^(libido_past|erektil)$/.test(k)&&/^\s*(йук|кам|паст|сусай)/i.test(aft))&&(NEG.test(aft)||(/(йук|эмас)\s*$/i.test(before)&&!/вакти(да|нда)?\s+эмас\s*$/i.test(before))/* 5.19.2: «цикл вақти эмас» — бу шикоят */||NEG.test(m[0])))continue;out[k]=c.length>70?c.slice(0,70)+'…':c;break}}
  if(/(бачадон|матка)[^.;]{0,60}(олинган|олиб ташлан|удален|экстирпац)|гистерэктом|экстирпаци/i.test(t))out.__bachadon_yoq='бачадон олинган';
  {const m=t.split(/[.;\n]+/).find(x=>/(олинган|олиб ташлан|удален|операци|гистерэктом|экстирпац|аднексэктом|овариэктом)/i.test(x)&&/(бачадон|матка|тухумдон|ортик|придат)/i.test(x));const y=m&&m.match(/\b(19[5-9]\d|20[0-4]\d)\b/);if(y)out.__op_yil=y[1]}
  return out}
const SYMP=[['diabetes_t1',/1[- ]?тур(ли)? (қандли )?диабет|қандли диабет,? 1[- ]?тур|инсулинга боғлиқ диабет/],['diabetes_t2',/чанқа|кўп сий|оғиз қуриш|2[- ]?тур(ли)? (қандли )?диабет|қандли диабет,? 2[- ]?тур/],['dm_neuropathy',/(оёқ|оёк|товон|панжа)[^.;]{0,25}(увиш|ачиш|куйиш|санч|сезги)|монофиламент[^.;]{0,20}пасай/],['thyroid_hypo',/совуққа чидамсиз|қабзият|юз.{0,8}шиш|уйқучан/],['thyrotox',/юрак тез ур|қўл қалтира|иссиққа чидамсиз|кўз чиқ/],
 ['male_hypogonadism',/эрекци|потенц|жинсий (заиф|ожиз)|эрта тўкил|тез тугай|кичик мояк|мояклар кичик/,'erkak'],
 ['male_health',/оралиқ[^.;]{0,15}оғри|тос[^.;]{0,10}оғри|сийганда[^.;]{0,10}ачиш|простат|сийиш[^.;]{0,10}(қийин|тез-тез)|кечаси[^.;]{0,12}сий|оқим[^.;]{0,10}суст|гинекомаст|варикоцел|мояк[^.;]{0,15}(оғри|шиш|кичик)|спермограмм|ПСА/i,'erkak'],
 ['pcos',/ҳайз.{0,12}(кечик|бузил|йўқ|келмай)|ортиқча тук|юзда тук|гирсут/,'ayol'],['hyperprolactinemia',/сут (келади|ажрал|чиқ)|галакторея/],['male_hypogonadism',/либидо|жинсий (истак|майл)|эрекция|потенция/,'erkak'],
 ['hair_loss',/соч.{0,10}тўкил/],['menopause',/қизиб кет|қизиш|қизийди|иссиқ (бос|кел|чиқ)|прилив|менопауза|климакс|гистерэктом|(бачадон|тухумдон|матка|придат)[^.;]{0,60}(олинган|олиб ташлан|удален)/,'ayol'],['gout',/бош бармоқ.{0,25}(шиш|оғри)|подагра/],['infertility',/фарзанд бў?лмаяпти|бепушт|ҳомиладор бўлмаяпти|бесплод|азооспермия|олигозооспермия/],
 ['nodular_goiter',/бўйин.{0,15}(ҳосила|шиш|катталаш)|буқоқ|ютишда/],['thyroiditis_sat',/де ?кервен|подостр[а-я]*\s*т[иы]р|ярим ўткир тиреоидит|(бўйин|томоқ)[^.;]{0,25}оғри[^.;]{0,60}(энса|қулоқ|жағ|тиш)|бўйин олдида оғри/],['vegetative',/хавотир|ваҳима|паник|асабий/],['parathyroid',/паратгормон|(?<![А-Яа-яЁё])ПТГ(?![А-Яа-яЁё])|гиперкальциеми|гипокальциеми|паратиреоид|лаб атрофида увиш/],['sarcopenia',/мушак[^.;]{0,25}(кам|кучсиз|эри|озиб|ингичка|йўқол)|юролмай|зинадан чиқолмай|ўтирган жойдан туролмай|оёқда куч (йўқ|қолмади)|саркопени/],['dm_nephropathy',/сийдикда оқсил|альбуминур|нефропат|протеинур/],['dm_retinopathy',/ретинопат|лазер коагуляц|кўз туби/],['lipid_liver',/холестерин|ЛПНП|статин|дислипид/],['masld',/жигар ёғлан|ўнг қовурға остида (оғир|оғри)/],['anemia',/камқон|анемия|бўр[^.;]{0,10}(ейиш|иштиёқ)|муз ейиш|ферритин|гемоглобин паст|тирноқ[^.;]{0,10}мўрт/],['vitd',/D витамин|Д витамин|25-OH-D|суякларда оғриқ/],['gdm',/ГТТ|гестацион|ҳомиладорликда қанд/,'ayol'],['preg_thyroid',/ҳомиладор[^.;]{0,40}(ТТГ|эутирокс)|(ТТГ|эутирокс)[^.;]{0,40}ҳомиладор/,'ayol'],['obesity',/семизлик|семирган|семирди|семириб|кг[^.;]{0,15}(ортди|кўпайди|қўшилди|семир)|вазн[^.;]{0,10}(ортди|ортган|кўпайди)/],['osteoporosis',/бўйи.{0,10}камай|остеопороз/],['addison',/тери.{0,8}қорай|тузга иштиёқ/]];
function softSuggest(c){const t=NRM(symText()),s=new Set();const NEG=new RegExp(NRM(SYM_NEG.source),'i'),OILA=new RegExp(NRM(SYM_OILA.source),'i');for(const[id,re,j]of SYMP){if(j&&c.jins!==j)continue;const r=new RegExp(NRM(re.source),'i');const cl=t.split(/[.;\n]+/).find(x=>{const m=x.match(r);if(!m||OILA.test(x))return false;const af=x.slice(m.index+m[0].length,m.index+m[0].length+25),bf=x.slice(Math.max(0,m.index-20),m.index);return !(NEG.test(af)||/(йук|эмас)\s*$/i.test(bf)||NEG.test(m[0]))});if(cl)s.add(id)}return s}
// анамнезда ҳозир ичаётган дорилари
const LABLINE=/^(?!\s*(тасдиқланган|тасдикланган|дорилар|дорилари|касаллик|ташхис|мавжуд|ичаётган|қабул))\s*[^:\n]{2,45}:\s*[<>≤≥]?\s*\d/i;/* 5.9.2: «Тасдиқланган ташхис: 2-тур …» — таҳлил эмас */   // «Магний: 0,74» — таҳлил натижаси, дори эмас
const DALIAS={'диампа':'empagliflozin','эмпаглифлозин':'empagliflozin','форксига':'sglt2','дапаглифлозин':'sglt2','галвусмет':'met_vilda','галвус мет':'met_vilda','синджарди':'met_empa','синжарди':'met_empa','янумет':'met_sita','глюкофаж':'metformin','сиофор':'metformin','метформин':'metformin','диабетон':'gliclazide','гликлазид':'gliclazide','амарил':'glimepiride','глимепирид':'glimepiride','туджео':'insulin_basal','лантус':'insulin_basal','тресиба':'insulin_basal','базаглар':'insulin_basal','левемир':'insulin_basal','новорапид':'insulin_bolus','хумалог':'insulin_bolus','апидра':'insulin_bolus','актрапид':'insulin_regular','протафан':'insulin_nph','хумулин м3':'insulin_premix','новомикс':'insulin_premix','эутирокс':'levothyroxine','тирозол':'thiamazole','оземпик':'semaglutide','орсема':'semaglutide','мунджаро':'tirzepatide','роксера':'statin','крестор':'statin','мертенил':'statin','розукард':'statin','розулип':'statin','розувастатин':'statin','аторис':'statin','липримар':'statin','торвакард':'statin','аторвастатин':'statin','престариум':'perindopril','перинева':'perindopril','периндоприл':'perindopril','лозап':'losartan','лориста':'losartan','козаар':'losartan','лозартан':'losartan','норваск':'amlodipine','нормодипин':'amlodipine','амлотоп':'amlodipine','амлодипин':'amlodipine','конкор':'bisoprolol','коронал':'bisoprolol','бисопролол':'bisoprolol','физиотенз':'moxonidine','моксонидин':'moxonidine','кортеф':'hydrocortisone','гидрокортизон':'hydrocortisone','кортинефф':'fludrocortisone','флудрокортизон':'fludrocortisone','достинекс':'cabergoline','каберголин':'cabergoline','агалатес':'cabergoline','аллопуринол':'allopurinol','милурит':'allopurinol','аденурик':'febuxostat','аквадетрим':'d3','вигантол':'d3','детрисин':'d3','мальтофер':'iron_oral','сорбифер':'iron_oral','тотема':'iron_oral','ферлатум':'iron_oral','янувия':'dpp4','новусита':'dpp4','галвус':'dpp4','амарил':'glimepiride','диамерид':'glimepiride','гликламин':'gliclazide','ксигдуо':'met_dapa','дапамет':'met_dapa','ситамет':'met_sita','новомикс':'insulin_premix','хумулин':'insulin_premix','фемостон':'femoston_conti','лензетто':'estradiol_mht','фосамакс':'alendronate','акласта':'zoledronic','мунжаро':'tirzepatide','седжаро':'tirzepatide',/* 5.42 */'ферсинол':'iron_oral','феррум':'iron_oral','тардиферон':'iron_oral','гемофер':'iron_oral','ферроплекс':'iron_oral','ферретаб':'iron_oral','актиферрин':'iron_oral','феррофол':'iron_oral','фенюльс':'iron_oral','магнелис':'magnesium_b6','магне в6':'magnesium_b6','магне b6':'magnesium_b6','магний цитрат':'magnesium_b6','магние цитрат':'magnesium_b6','магний':'magnesium_b6','омез':'omeprazole_gk','омепразол':'omeprazole_gk','ультоп':'omeprazole_gk','нольпаза':'pantoprazole','контролок':'pantoprazole','пантопразол':'pantoprazole','кардиомагнил':'aspirin','тромбопол':'aspirin','тромбо асс':'aspirin','аспирин':'aspirin','плавикс':'clopidogrel','клопидогрел':'clopidogrel','зилт':'clopidogrel','диувер':'torasemide','торасемид':'torasemide','тригрим':'torasemide','кетостерил':'ketoanalogues','кетобест':'ketoanalogues','венофер':'iron_sucrose','феркари':'iron_iv','фермед':'iron_iv','кальций д3':'calcium_d3','кальцемин':'calcium_d3','амлесса':'amlessa','ко-амлесса':'co_amlessa','нолипрел':'noliprel','вамлосет':'vamloset','лортенза':'lortenza','экватор':'ekvator','валодип':'valodip','тиогамма':'thioctic_acid','берлитион':'thioctic_acid','тиоктацид':'thioctic_acid','октолипен':'thioctic_acid','эспа-липон':'thioctic_acid'};
let FIXN=[];const fixT=x=>{let y=String(x).toLowerCase();for(const[w,n]of FIXN)y=y.split(w).join(n);return y};
/* ===== 5.13: ИНСТРУМЕНТАЛ ХУЛОСАЛАР (МРТ, КТ, УЗИ/допплер, ЭНМГ, InBody) — Тезкор ўқийди =====
   Манба: «Текширувлар» бўлимида бириктирилган хулосалар (EXAMS), window.TEZ_EXAMS (сервер), «Бошқа натижалар» ва шикоят/анамнез матни.
   Рус ва ўзбек (кирилл) ёзувлари. Инкор («не выявлено», «йўқ») бўлган жумла олинмайди. */
function exText(){const out=[];try{const E=[...((typeof EXAMS!=='undefined'&&Array.isArray(EXAMS))?EXAMS:[]),...(Array.isArray(window.TEZ_EXAMS)?window.TEZ_EXAMS:[])];
  E.forEach(e=>{if(!e)return;if(typeof e==='string'){out.push(e);return}out.push([e.tur,e.sana,e.xulosa,(e.tasnif||[]).join('; '),(e.topilmalar||[]).map(t=>t&&t.t||t).join('; '),(e.icd||[]).map(x=>(x.t||'')+' '+(x.icd||'')).join('; '),e.matn||e.raw||''].filter(Boolean).join('. '))})}catch(er){}
  return out.join('\n')}
function exFind(c){c=c||{lab:{}};const L=c.lab||{},R={dx:[],tek:[],w:[],enmg:null,karotid:null};
  let T='';try{T=exText()+'\n'+String(val('other')||'')+'\n'+symText()}catch(e){T=exText()}
  const CL=T.toLowerCase().replace(/ё/g,'е').split(/(?<!\d)\.(?!\d)|[;\n]/).map(x=>x.trim()).filter(Boolean);
  const NEG=/не выявлен|не определя|не обнаруж|отсутству|без признак|без патолог|в норме|не изменен|йўқ(?![а-яёўқғҳa-z0-9])|йук(?![а-яёўқғҳa-z0-9])|аниқланмади|топилмади|кузатилмади/;
  const pos=re=>CL.filter(x=>re.test(x)&&!NEG.test(x));const F=x=>String(x).replace('.',',');const tek=(...a)=>a.forEach(x=>{if(!R.tek.includes(x))R.tek.push(x)});
  // 1) Брахиоцефал / каротид атеросклерози
  {const K=pos(/(сонн|(?<![а-яёўқғҳa-z0-9])оса(?![а-яёўқғҳa-z0-9])|(?<![а-яёўқғҳa-z0-9])вса(?![а-яёўқғҳa-z0-9])|(?<![а-яёўқғҳa-z0-9])нса(?![а-яёўқғҳa-z0-9])|каротид|уйку артер|уйқу артер|брахиоцефал|(?<![а-яёўқғҳa-z0-9])бцс(?![а-яёўқғҳa-z0-9])|(?<![а-яёўқғҳa-z0-9])бца(?![а-яёўқғҳa-z0-9]))/).filter(x=>/(стеноз|(?<![а-яёўқғҳa-z0-9])асб(?![а-яёўқғҳa-z0-9])|бляшк|атеросклер|атеросклеротик)/.test(x)),all=K.join(' ');
   if(K.length){const pc=[...all.matchAll(/(\d{1,2})\s*%/g)].map(m=>+m[1]).filter(v=>v>0&&v<100),mx=pc.length?Math.max(...pc):null;R.karotid={max:mx};
     const sides=[];{const r=all.match(/прав[а-яёўқғҳa-z0-9_]*[^%]{0,25}?(\d{1,2})\s*%|унг[а-яёўқғҳa-z0-9_]*[^%]{0,25}?(\d{1,2})\s*%|ўнг[а-яёўқғҳa-z0-9_]*[^%]{0,25}?(\d{1,2})\s*%/),l=all.match(/лев[а-яёўқғҳa-z0-9_]*[^%]{0,25}?(\d{1,2})\s*%|чап[а-яёўқғҳa-z0-9_]*[^%]{0,25}?(\d{1,2})\s*%/);if(r)sides.push('ўнгда '+(r[1]||r[2]||r[3])+'%');if(l)sides.push('чапда '+(l[1]||l[2])+'%')}
     R.dx.push({t:`Брахиоцефал артериялар атеросклерози${mx!=null?` (стеноз ${sides.length?sides.join(', '):'гача '+mx+'%'} — гемодинамик ${mx>=50?'АҲАМИЯТЛИ':'аҳамиятсиз'})`:''}`,icd:'I65.2'});
     R.w.push({daraja:'amber',matn:`Допплер: каротид атеросклерози${mx!=null?' (стеноз '+mx+'% гача)':''} — юрак-қон томир хавфи ЖУДА ЮҚОРИ: ЛПНП мақсади <1,4 ммоль/л ва камида 50% камайиш${L.ldl!=null?`; ҳозир ЛПНП ${F(L.ldl)}${L.ldl>1.4?' — мақсадга етмаган':''}`:''}; АҚБ <130/80`});
     if(mx!=null&&mx>=50)R.w.push({daraja:'amber',matn:`Каротид стенози ${mx}% (≥50%) — ацетилсалицил кислота 75–100 мг (қон кетиш хавфи бўлмаса) ва ангиохирург/невролог маслаҳати; 6–12 ойда допплер`});
     if(L.ldl==null)tek('Липидограмма (ЛПНП)')}}
  // 2) ЭНМГ
  {const E=pos(/(энмг|(?<![а-яёўқғҳa-z0-9])эмг(?![а-яёўқғҳa-z0-9])|нейромиограф|миограф|м-ответ|м-жавоб|проведени[а-яёўқғҳa-z0-9_]* по нерв|нерв[а-яёўқғҳa-z0-9_]*[^.]{0,30}(аксон|демиелин))/);const all=E.join(' ')+' '+(E.length?pos(/аксон|демиел|димилиен/).join(' '):'');
   if(E.length&&/аксон|демиел|димилиен|снижени[а-яёўқғҳa-z0-9_]* м-ответ|полинейропат/.test(all)){const ax=/аксон/.test(all),dm=/демиел|димилиен/.test(all),sev=/груб|выраженн|оғир|огир|тяжел/.test(all);
     const sp=[...T.matchAll(/(\d{3,4})\s*(?:м\/с|m\/s)/g)].map(m=>+m[1]).filter(v=>v>100&&v<2000);R.enmg={ax,dm,sev,bad:sp.length?Math.max(...sp):null};
     if(dm)R.w.push({daraja:'amber',matn:'ЭНМГ: демиелинизация элементлари — сурункали яллиғланишли демиелинизацияловчи полинейропатия ва парапротеинемия истисно: қон зардоби оқсил электрофорези ва иммунофиксация, невролог'}),tek('Оқсил электрофорези ва иммунофиксация (қон зардоби)');
     if(R.enmg.bad)R.w.push({daraja:'amber',matn:`ЭНМГ да ўтказиш тезлиги ${R.enmg.bad} м/с — физиологик эмас (норма 40–60): масофа нотўғри киритилган, хулоса ишончсиз. Сезги толалари (сурал нерв) билан қайта ЭНМГ`});
     tek('B12','HbA1c');if(L.tsh==null)tek('ТТГ')}}
  // 3) Диск чурраси / протрузия / листез
  {const H=pos(/(грыж|протруз|экструз|чурра|herni)/).filter(x=>!/(пупоч|пахов|киндик|чов|послеоперац|пищевод|диафрагм)/.test(x));
   if(H.length){const all=H.join(' ')+' '+pos(/(компримир|корешк|илдиз|дуральн|сужен[а-яёўқғҳa-z0-9_]* канал|стеноз[а-яёўқғҳa-z0-9_]* канал|листез)/).join(' ');
     const lv=[...all.matchAll(/v?([lcthлсц])\s?(\d)\s*[-–\/]\s*v?([lcsthлсц]?)\s?(\d)/gi)].map(m=>{const a=m[1].toUpperCase().replace('Л','L').replace('С','S').replace('Ц','C');const b=(m[3]||m[1]).toUpperCase().replace('Л','L').replace('С','S').replace('Ц','C');return a+m[2]+'–'+b+m[4]});
     const lvl=[...new Set(lv)].join(', '),cerv=/^C/.test(lvl)||/шейн|бўйин|буйин/.test(all)&&!/^L/.test(lvl),root=/(компримир|корешк|илдиз)/.test(all),sz=(all.match(/(?:глубин[а-яёўқғҳa-z0-9_]*|размер[а-яёўқғҳa-z0-9_]*|до|ўлчами)\s*(\d{1,2}(?:[.,]\d)?)\s*мм/)||[])[1];
     const lis=(all.match(/(антелистез|ретролистез|спондилолистез)[^.]{0,30}?v?([lл])\s?(\d)/)||all.match(/(антелистез|ретролистез|спондилолистез)/)||[]);lis[2]=lis[3]?'L'+lis[3]:'';
     R.dx.push({t:`${cerv?'Бўйин':'Бел-думғаза'} остеохондрози${lvl?', '+lvl:''} диск чурраси${sz?' '+F(sz)+' мм':''}${root?', илдиз босилиши (радикулопатия)':''}${lis[0]?', '+(lis[1].startsWith('ретро')?'ретролистез':'антелистез')+(lis[2]?' '+lis[2].toUpperCase().replace(/^V/,'').replace('Л','L').replace(/\s/g,''):''):''}`,icd:cerv?(root?'M50.1':'M50.2'):(root?'M51.1':'M51.2')});
     if(!cerv)R.w.push({daraja:'info',matn:`МРТ: ${lvl||'бел'} диск чурраси${root?' илдиз босилиши билан':''} — оёқ оғриғининг бир қисми радикуляр, полинейропатия давосидан тўлиқ натижа кутилмайди. Оёқ осилиши, тос аъзолари бузилиши, тез кучсизланиш — нейрохирург шошилинч; оғир кўтармаслик, физиотерапия`})}}
  // 4) Гипофиз: ясси / бўш турк эгари / аденома
  {const G=pos(/гипофиз|турецк[а-яёўқғҳa-z0-9_]* седл|турк эгари|empty sella/);const all=G.join(' ');
   if(G.length){const ad=all.match(/(микро|макро)?аденом[а-яёўқғҳa-z0-9_]*[^.]{0,40}?(\d{1,2}(?:[.,]\d)?)?\s*(мм)?/);const h=+(((all.match(/высот[а-яёўқғҳa-z0-9_]*[^\d]{0,25}(\d(?:[.,]\d)?)\s*мм|баландлиг[а-яёўқғҳa-z0-9_]*[^\d]{0,15}(\d(?:[.,]\d)?)\s*мм/)||[]).slice(1).find(Boolean))||'0').replace(',','.')||null;
     const pit=()=>{tek('Кортизол (эрталаб 8:00 да)','ТТГ','Эркин Т4','Пролактин','ИФР-1');tek(c.jins==='erkak'?'ЛГ, ФСГ, тестостерон':'ЛГ, ФСГ, эстрадиол')};
     if(ad&&/аденом/.test(ad[0])){const s=ad[2]?+ad[2].replace(',','.'):null,mac=s?s>=10:ad[1]==='макро';R.dx.push({t:`Гипофиз ${mac?'макро':'микро'}аденомаси${s?' ('+F(s)+' мм)':''}`,icd:'D35.2'});pit();if(mac)tek('Кўриш майдони (окулист)')}
     else if(/(уплощ|ясси|истонч|пуст[а-яёўқғҳa-z0-9_]* (турецк[а-яёўқғҳa-z0-9_]* )?седл|бўш турк|буш турк|empty)/.test(all)||(h&&h<3)){R.dx.push({t:`Қисман бўш турк эгари (гипофиз ясси${h?', баландлиги '+F(h)+' мм':''})`,icd:'E23.6'});pit();R.w.push({daraja:'info',matn:'МРТ: гипофиз ясси — кўпинча аҳамиятсиз, лекин гипофиз етишмовчилиги (кортизол, ТТГ/Т4, гонадотропинлар) истисно қилинсин'})}}}
  // 5) Суяк: кўмик шиши, компрессион синиш, денситометрия
  {const B=pos(/(отек|шиш)[а-яёўқғҳa-z0-9_]*[^.]{0,25}(костн[а-яёўқғҳa-z0-9_]* мозг|суяк кўмиг|суяк кумиг)|компрессионн[а-яёўқғҳa-z0-9_]*[^.]{0,20}(перелом|деформац|синиш)|клиновидн[а-яёўқғҳa-z0-9_]* деформац/);
   if(B.length){R.w.push({daraja:'amber',matn:'МРТ: суяк кўмиги шиши / компрессион ўзгариш — остеопоротик синиш эҳтимоли (айниқса 50+ ёш, менопауза): денситометрия ва кальций алмашинуви'});tek('Кальций','Фосфор','ПТГ','25-OH-D','Ишқорий фосфатаза','Денситометрия (DXA)')}
   const ts=[...T.matchAll(/t[-\s]?(?:критери[а-яёўқғҳa-z0-9_]*|баҳо[а-яёўқғҳa-z0-9_]*|score|балл[а-яёўқғҳa-z0-9_]*)[^\d−-]{0,12}([−-]\s?\d(?:[.,]\d)?)/gi)].map(m=>+m[1].replace(/[−\s]/g,'-').replace('--','-').replace(',','.')).filter(v=>v<0&&v>-7);
   if(ts.length){const mn=Math.min(...ts);if(mn<=-2.5){R.dx.push({t:`Остеопороз (денситометрия: T-баҳо ${F(mn)})`,icd:'M81.0'});tek('Кальций','ПТГ','25-OH-D')}else if(mn<-1)R.dx.push({t:`Остеопения (T-баҳо ${F(mn)})`,icd:'M85.8'})}}
  // 6) Тиреоидит гумони
  if(pos(/тиреоидит/).filter(x=>!/аутоиммун|аит|хашимото/.test(x)||/ўткир|уткир|остр|подостр|\?/.test(x)).filter(x=>!/^\[узи\]/.test(x)).length&&!/E06/.test(JSON.stringify((TZ.plan&&TZ.plan.tashxislar)||[]))){tek('ТТГ','Эркин Т4','Анти-ТПО','ЭЧТ','СРБ');R.w.push({daraja:'info',matn:'Текширув хулосасида «тиреоидит» — бўйин оғриғи, иситма, юрак уриши сўралсин; ТТГ, эркин Т4, ЭЧТ ва СРБ билан тасдиқланг'})}
  // 7) Церебрал микроангиопатия
  {const M=pos(/fazekas|фазекас|микроангиопат|лейкоареоз|лейкоэнцефалопат/);if(M.length){const g=(M.join(' ').match(/(?:fazekas|фазекас)[^\di]{0,12}(i{1,3}|[0-3])(?![а-яёўқғҳa-z0-9])/i)||[])[1];const gr=g?(/^i+$/i.test(g)?g.length:+g):null;
    R.dx.push({t:`Церебрал микроангиопатия${gr!=null?' (Fazekas '+gr+')':''}`,icd:'I67.8'});R.w.push({daraja:'info',matn:'МРТ: церебрал микроангиопатия — АҚБ <130/80, статин, қанд ва чекишни назорат қилиш'})}}
  // 8) Буйрак усти бези ҳосиласи
  {const A=pos(/(надпочечн|буйрак усти)/).filter(x=>/(образован|аденом|узел|ҳосила|хосила|тугун|инциденталом|объемн)/.test(x));if(A.length){const s=(A.join(' ').match(/(\d{1,2}(?:[.,]\d)?)\s*(?:[x×*]\s*\d{1,2}(?:[.,]\d)?\s*)?(мм|см)/)||[]);const mm=s[1]?+s[1].replace(',','.')*(s[2]==='см'?10:1):null;
    R.dx.push({t:`Буйрак усти бези ҳосиласи (инциденталома${mm?', '+F(mm)+' мм':''})`,icd:/аденом/.test(A.join(' '))?'D35.0':'E27.8'});tek('1 мг дексаметазон синамаси','Метанефринлар (плазма ёки суткалик сийдик)');if(L.sbp>=140||TZ.sel.includes('hypertension'))tek('Альдостерон/ренин нисбати');
    if(mm&&mm>=40)R.w.push({daraja:'amber',matn:`Буйрак усти бези ҳосиласи ${F(mm)} мм (≥40) — эндокрин жарроҳ маслаҳати`})}}
  // 9) Мия ичи босими: Эхо-ЭГ/вена допплерига асосланган хулоса
  if(pos(/((?<![а-яёўқғҳa-z0-9])вчг(?![а-яёўқғҳa-z0-9])|внутричерепн[а-яёўқғҳa-z0-9_]* гипертенз|ликворн[а-яёўқғҳa-z0-9_]* гипертенз|мия ичи босими)/).length&&pos(/(желудоч|қоринча|коринча)[^.]{0,40}(не расширен|обычн|норма|3\s*мм)/).length)R.w.push({daraja:'info',matn:'«Мия ичи босими ошган» деган хулоса МРТ да тасдиқланмаган (қоринчалар кенгаймаган) — Эхо‑ЭГ ва бўйин вена допплери бу учун ишончли эмас; ацетазоламид (Диакарб) кўрсатмасиз'});
  return R}
/* 5.15.8: «Даво этаплари» (name=plan) — шифокор ёзган/тугмадан танлаган дорилар. Базада бор — режага (дозаси базадан),
   базада йўқ — номи билан бланкага (дозасини шифокор ёзади). «тўхтатилади» деган банд — қўшилмайди */
function planDrugs(){let pt='';try{const e=document.querySelector('#f [name="plan"]')||document.getElementById('plan');pt=e?String(e.value||''):''}catch(e){}
  if(!pt.trim())return {ids:[],free:[]};
  const nz=x=>NRM(String(x||'')).toLowerCase().replace(/\([^)]*\)/g,' ').replace(/\d+([.,]\d+)?\s*(мг|мкг|ме|г|мл|%)?/g,' ').replace(/[^а-яёa-z0-9+ ]/g,' ').replace(/\s+/g,' ').trim();
  const NM=[];Object.entries(DR).forEach(([id,d])=>{if(d.bad||d.holat==='ishlatilmaydi')return;[d.nomi,d.bemor&&d.bemor.inn,d.bemor&&d.bemor.savdo,...(d.savdo_nomlari||[])].forEach(x=>{const n=nz(x);if(n.length>=4)NM.push([n,id])})});
  Object.entries(DALIAS).forEach(([n,id])=>{if(DR[id])NM.push([nz(n),id])});
  const one=q=>{q=nz(q);if(q.length<4)return null;let best=null;for(const[n,id]of NM){let sc=0;/* 5.15.9: ФАҚАТ аниқ мос — «Темир хелат» ≠ Мальтофер, «Амоксициллин» ≠ Амоксиклав. Ортиқча сўз фақат шакл/доза бўлса рухсат */if(n===q)sc=1000;else if(q.startsWith(n+' ')&&/^(таб|табл|таблетка|капс|капсула|амп|ампула|флакон|шприц|ручка|мг|мкг|ме|форте|ретард|мв|хр|xr|sr|ер|ин|в м|в в|м о|т о|\s)+$/.test(q.slice(n.length).trim()+' '))sc=500+n.length;if(sc&&(!best||sc>best[0]))best=[sc,id]}return best&&best[1]};
  const ids=[],free=[];
  pt.split(/[;\n]+|,(?![^(]*\))/).map(x=>x.replace(/^[\s•\-–*\d.)]+/,'').trim()).filter(x=>x.length>=3).forEach(it=>{const L=NRM(it).toLowerCase();
    if(/(тухтат|ташла|ичмасин|бекор|камайтир|оширил|stop)/.test(L))return;
    let id=one(it);const parts=it.split(/\s*\+\s*/);
    if(parts.length>1&&!(id&&nz(it).length<=Math.max(...NM.filter(x=>x[1]===id).map(x=>x[0].length))+2)){const got=parts.map(one);if(got.every(Boolean)){got.forEach(g=>{if(!ids.includes(g))ids.push(g)});return}}
    if(id){if(!ids.includes(id))ids.push(id);return}
    if(!free.some(f=>f.toLowerCase()===it.toLowerCase()))free.push(it)});
  return {ids,free}}
function textDrugs(src){FIXN=[];const t=(src!=null?String(src):symText()).split(/\n/).filter(x=>!LABLINE.test(x)).join('\n').toLowerCase();if(!t.trim())return [];const out=[];
  /* 5.9.2: узун ном аввал («галвусмет» → Галвус Мет, «галвус» эмас); қўшилган жой қайта ишлатилмайди */
  const cand=[];for(const[id,d]of Object.entries(DR)){const nm=[...(d.savdo_nomlari||[]),(d.bemor&&d.bemor.savdo||'')].filter(Boolean);
    for(const x of nm){const full=String(x).toLowerCase().replace(/\d.*$/,'').replace(/[^а-яёўқғҳa-z -]/g,'').trim();const w1=full.split(/\s+/)[0];
      [full,full.replace(/\s+/g,''),w1].forEach(n=>{if(n&&n.length>=5)cand.push([n,id])})}}
  for(const[n,id]of Object.entries(DALIAS))if(DR[id])cand.push([n,id]);
  cand.sort((a,b)=>b[0].length-a[0].length);const used=[];
  for(const[n,id]of cand){let i=-1;while((i=t.indexOf(n,i+1))>=0){if(used.some(([a,b])=>i<b&&i+n.length>a))continue;
      if(/^[^а-яёўқғҳ\n]{0,3}\d+[.,]\d+(?!\s*(мг|мкг|г\b|таб|ме\b|мл|\/))/.test(t.slice(i+n.length,i+n.length+16)))continue;/* «Магний 0,91» — таҳлил */
      const cl=t.slice(Math.max(0,t.lastIndexOf('\n',i)),t.indexOf('\n',i)>0?t.indexOf('\n',i):undefined);if(/(аллерг|ичмай|тўхтат|ташла|ёқмади)/.test(cl))continue;
      used.push([i,i+n.length]);if(!out.some(x=>x.id===id))out.push({id,nom:n});break}}
  /* 5.9.4: имло хатосига чидамли — ўхшаш номни топади («глюкафаж» → Глюкофаж, «тужео» → Туджео) */
  try{const FN=x=>NRM(x).toLowerCase().replace(/ё/g,'е').replace(/[ъь]/g,'').replace(/й/g,'и').replace(/э/g,'е');
    const STOP=/^(диабет|касаллик|гипотиреоз|тиреоид|инсулинорезист|холестерин|гипертензия|гипертония|таблетка|бирлик|эрталаб|кечкурун|кечқурун|олади|ичади|ичаётган|дорилар|дорилари|тасдиқланган|тасдикланган|ташхис|оғриқ|огрик|семизлик|кандли|қандли|ташлаган|тўхтатган)$/;
    const lev=(a,b)=>{if(Math.abs(a.length-b.length)>2)return 9;const d=[...Array(b.length+1).keys()];for(let x=1;x<=a.length;x++){let p=d[0];d[0]=x;for(let y=1;y<=b.length;y++){const q=d[y];d[y]=Math.min(d[y]+1,d[y-1]+1,p+(a[x-1]===b[y-1]?0:1));p=q}}return d[b.length]};
    const single=[...new Map(cand.filter(([n])=>!/\s/.test(n)).map(([n,id])=>[FN(n),id])).entries()];
    const re=/[а-яёўқғҳ]{5,}/g;let m;while((m=re.exec(t))){const w=m[0],i=m.index;if(used.some(([a,b])=>i<b&&i+w.length>a)||STOP.test(w))continue;
      const fw=FN(w);let best=null;for(const[n,id]of single){if(n[0]!==fw[0]||n===fw)continue;const dd=lev(fw,n),thr=fw.length>=10?2:1;if(dd<=thr&&(!best||dd<best[2]))best=[n,id,dd]}
      if(!best||out.some(x=>x.id===best[1]))continue;const cl=t.slice(Math.max(0,t.lastIndexOf('\n',i)),t.indexOf('\n',i)>0?t.indexOf('\n',i):undefined);if(/(аллерг|ичмай|тўхтат|ташла|ёқмади)/.test(cl))continue;
      used.push([i,i+w.length]);out.push({id:best[1],nom:w,taxmin:true});FIXN.push([w,best[0]])}}catch(e){}
  return out}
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
window.__tzDbg=()=>{try{const c=ctx();return {lab:c.lab,belgi:c.belgi,qolda:Object.fromEntries(Object.entries(c.qolda||{}).filter(([k,v])=>v!=null)),sug:[...suggest(c)],sel:TZ.sel,rows:(TZ.plan&&TZ.plan.rows||[]).map(r=>r.dori),ochiq:(TZ.plan&&TZ.plan.ochiq||[]).map(r=>r.dori+':'+(r.holat||'')),W:(TZ.plan&&TZ.plan.W||[]).map(w=>w.matn),rasOld:TZ._rasOld,bq:TZ.plan&&TZ.plan.bq||null,sbDx:TZ.plan&&TZ.plan.sbDx||[],dxs:(TZ.plan&&TZ.plan.dxs||[]).map(d=>d.matn+' |'+(d.mkb||'')),y:Object.fromEntries((TZ.plan&&TZ.plan.rows||[]).map(r=>[r.dori,r.y||''])),/* garmonik: журнал учун — шифокор қўшган/олиб ташлаган дорилар */extra:(TZ.extra||[]).map(id=>(DR[id]&&DR[id].nomi)||id),off:Object.keys(TZ.off||{}).filter(k=>TZ.off[k]).map(id=>(DR[id]&&DR[id].nomi)||id)}}catch(e){return 'E '+e.message}};
window.tezkorDinamika=()=>{try{return dinamika(ctx())}catch(e){return []}};
function prevHtnIds(){const pd=prevDrugs();if(!pd.length)return [];const out=[];const key=x=>String(x||'').toLowerCase().replace(/[^а-яёўқғҳa-z0-9]+/g,' ').split(' ').filter(w=>w.length>3)[0]||'';
  for(const d of pd){const ks=[key(d.savdo),key(d.inn)].filter(Boolean);for(const[id,x]of Object.entries(DR)){if(!/Гипертензия|Юрак-қон томир/.test(x.guruh||''))continue;const a=((x.savdo_nomlari||[]).join(' ')+' '+(x.savdo_asos||'')).toLowerCase();if(ks[0]&&a.includes(ks[0])||(!d.savdo&&ks[0]&&String(x.nomi||'').toLowerCase()===String(d.inn).toLowerCase())){if(!out.includes(id))out.push(id);break}}}
  return out}
function prevDxText(){const pv=prevVisit();if(!pv||!pv.r)return '';const r=pv.r;return [r.asosiy,...(r.asorat||[]),...(r.yondosh||[])].filter(Boolean).map(x=>(x.icd||'')+' '+(x.t||'')).join(' ')}
function prevDrugs(){const pv=prevVisit();return pv&&pv.r&&Array.isArray(pv.r.dori)?pv.r.dori.filter(d=>d&&d.inn):[]}
/* 5.7: альбуминурия — фон ва ишончлилик */
function albFon(){const sb=+((String(val('bp')||'').match(/(\d{2,3})\s*\//)||[])[1]||0);return TZ.sel.some(x=>/^(diabetes_t[12]|hypertension|dm_nephropathy|gout)$/.test(x))||sb>=140||/диабет|гипертон|гипертенз|қандли/i.test(String(val('complaint')||''))}
function acrHisob(){const t=String(val('other')||'');const ma=t.match(/микроальбумин[^:\n]{0,15}:?\s*(\d+(?:[.,]\d+)?)/i),uc=t.match(/(?:сийдик креатинин[иа]?|креатинин\s*\(сийдик\))[^:\n]{0,5}:?\s*(\d+(?:[.,]\d+)?)/i);if(!ma||!uc)return null;const a=+ma[1].replace(',','.');let u=+uc[1].replace(',','.');if(u>100)u=u/1000;/* 5.19.2: мкмоль/л */return u>0?Math.round(a/u*10)/10:null}

/* 5.19.3: сийдикда оқсил/креатинин (ОКН) ва суткалик оқсил — А/К бўлмаганда A даражаси шулардан */
function okHisob(){const t=String(val('other')||'')+'\n'+String(symText()||'');const uc=t.match(/(?:сийдик креатинин[иа]?|креатинин\s*\(сийдик\))[^:\n]{0,5}:?\s*(\d+(?:[.,]\d+)?)/i);let u=uc?+uc[1].replace(',','.'):null;if(u!=null&&u>100)u=u/1000;const r={ucr:u};
  const pr=t.match(/сийдик(?:да|даги)?\s*(?:умумий\s*)?оқсил[^:\d\n]{0,10}:?\s*(\d+(?:[.,]\d+)?)\s*(г\/л|мг\/л|мг\/дл)?/i);
  if(pr){const v=+pr[1].replace(',','.'),un=(pr[2]||'').toLowerCase();const mg=un==='мг/л'?v:un==='мг/дл'?v*10:(v<20?v*1000:v);r.prot_mgL=mg;r.prot_gL=mg/1000;if(u!=null&&u>=3)r.pcr=Math.round(mg/u*10)/10}
  const sut=t.match(/(?:суткалик|24\s*соатлик|кунлик)\s*(?:сийдик(?:да|даги)?\s*)?оқсил[^:\d\n]{0,10}:?\s*(\d+(?:[.,]\d+)?)\s*(г|мг)?/i);
  if(sut){const v=+sut[1].replace(',','.');r.p24=(sut[2]||'').toLowerCase()==='мг'?v:(v<20?v*1000:v)}
  return r}
function albIshonchsiz(){const ah=acrHisob(),ac=+(val('acr')||0);if(ah!=null&&ac&&ah<3&&Math.abs(ah-ac)/ac>0.3)return true;const t=String(val('other')||'')+'\n'+symText();const m=t.match(/сийдик[^\n]{0,40}?лейкоцит[^0-9\n]{0,12}(\d+)/i)||t.match(/лейкоцит[^0-9\n]{0,12}(\d+)[^\n]{0,25}(сийдик|дона|\/мкл|кўриш)/i);/* 5.19.2: Нечипоренко (1 мл да, норма 2000–4000) — лейкоцитурия эмас */if(m&&(/нечипоренко/i.test(m[0])||+m[1]>=1000))return false;return !!(m&&+m[1]>=10)}
function toBlank(){/* 5.19.2 */{const sg=tzSig();if(sg&&TZ._sig&&sg!==TZ._sig){window.tezkorOpen();return}}TZ.open=false;
  const p=TZ.plan;if(!p)return;const c=p.c;
  const isAs=t=>(TP.protokollar.find(q=>q.id===t.protokol)||{}).asorat;const t1=TZ.sel.includes('diabetes_t1');
  const fx=t=>({t:t.matn,icd:t1?String(t.mkb||'').replace(/E11\./g,'E10.'):t.mkb});
  const srt=[...p.tashxislar].sort((a,b)=>ordIx(a.protokol)-ordIx(b.protokol));
  const dmSel=TZ.sel.some(x=>/^diabetes_t[12]$/.test(x));const edAs=t=>dmSel&&t.protokol==='male_hypogonadism'&&/^N48\.4/.test(t.mkb||'');const fx2=t=>{const o=fx(t);if(edAs(t)&&!/диабет/i.test(o.t))o.t+=' (диабет асорати: ангиопатия/нейропатия)';return o};const smp=srt.find(t=>t.protokol==='menopause'&&/^(N95\.3|E89\.4)/.test(t.mkb||''));if(smp){srt.splice(srt.indexOf(smp),1);srt.unshift(smp)}
  const obAs=t=>!!smp&&t.protokol==='obesity'&&/^E66/.test(t.mkb||'')&&!TZ.sel.some(x=>/^diabetes_t[12]$/.test(x));
  const fx3=t=>{const o=fx2(t);if(obAs(t))o.t+=' — эстроген танқислиги фонида (операциядан кейин вазн ортган)';return o};
  const dx0=srt.filter(t=>!isAs(t)&&!edAs(t)&&!obAs(t));{const i=dx0.findIndex(t=>/^E66\.3/.test(t.mkb||''));if(i===0&&dx0.length>1)dx0.push(dx0.shift())}const dx=dx0.map(fx3),asr=srt.filter(t=>isAs(t)||edAs(t)||obAs(t)).map(fx3);
  const lb=c.lab;{const wv=parseFloat(String(val('waist')||'').replace(',','.'));if(wv&&wv>=(c.jins==='erkak'?102:88))dx.forEach(x=>{if(/E66/.test(x.icd||'')&&!/абдоминал/i.test(x.t))x.t+=`, абдоминал тип (бел айланаси ${wv} см)`})}
  dx.forEach(x=>{if(/E66/.test(x.icd||'')&&lb.smi&&lb.smi<(c.jins==='ayol'?5.7:7.0))x.t+=', саркопеник тип (СМИ '+String(lb.smi).replace('.',',')+')'});
  const extra=TZ.dx.map(x=>({t:x.t,icd:x.icd}));
  /* 5.20 */(p.sbDx||[]).forEach(x=>{if(!extra.some(y=>y.icd===x.icd))extra.push({t:x.t,icd:x.icd})});
  const EXF=(()=>{try{return exFind(c)}catch(e){return {dx:[],tek:[]}}})();EXF.dx.forEach(x=>{if(!extra.some(y=>y.icd===x.icd&&y.t===x.t))extra.push({t:x.t,icd:x.icd})});/* 5.13: текширув хулосаларидан ёндош ташхислар */
  if(lb.acr>3&&!TZ.sel.includes('dm_nephropathy')&&!albIshonchsiz())extra.push({t:`Альбуминурия А${lb.acr>30?3:2} (А/К ${String(lb.acr).replace('.',',')} мг/ммоль)${!albFon()&&lb.acr<30?', дастлабки':''}`,icd:'R80'});
  {const gq=TZ.sel.includes('nodular_goiter')?goiter(c):null;const i=dx.findIndex(x=>/^E04/.test(x.icd||''));
   if(i===0&&dx.length>1&&(!gq||!gq.tab)&&!(c.lab.tsh<0.4||c.lab.tsh>4.5)){const g=dx.splice(0,1)[0];dx.push(g)}}   // кузатувдаги тугун асосий ташхис эмас
  {const e=c.lab.egfr,ac=c.lab.acr,dmS=TZ.sel.some(x=>/^diabetes_t[12]$/.test(x)),neph=asr.some(x=>/N18|нефропат/i.test(x.t+' '+(x.icd||'')))||e<60;
   if(dmS&&neph&&(e<45||ac>30)){const mv=(pred,fn)=>{for(const L of [dx,extra]){const i=L.findIndex(pred);if(i>0||(i===0&&L!==dx)){const x=L.splice(i,1)[0];fn(x);const j=asr.findIndex(a=>/N18|нефропат/i.test(a.t+' '+(a.icd||'')));asr.splice(j>=0?j+1:asr.length,0,x);return}}};
     mv(x=>/^I1[05]/.test(x.icd||''),x=>{x.t=x.t.replace(/^Артериал гипертензия/,'Иккиламчи (нефроген) артериал гипертензия — СБК фонида,');x.icd='I15.1'});
     mv(x=>/^D(50|6[34])/.test(x.icd||'')&&e<45,x=>{const fe=c.lab.ferritin;x.t=`Сурункали буйрак касаллиги анемияси (Hb ${c.lab.hb!=null?c.lab.hb:'—'} г/л)${fe!=null&&fe<100?' + темир танқислиги (ферритин '+fe+')':' — темир танқислиги истисно қилинсин (ферритин, трансферрин сатурацияси)'}`;x.icd='D63.8'});
     for(const L of [dx,extra]){const i=L.findIndex(x=>/^E88\.8/.test(x.icd||''));if(i>=0&&!(L===dx&&i===0))L.splice(i,1)}}}
  const cx=p.cx||{DX:[],TX:[],F:{}};
  const C3=x=>String(x.icd||'').split(/[,;\s]+/).filter(Boolean).map(v=>v.slice(0,3));cx.DX.forEach(d=>{if(/^E88\.8/.test(d.icd)&&TZ.sel.some(x=>/^diabetes_t[12]$/.test(x)))return;if(!dx.concat(extra,typeof asr!=='undefined'?asr:[]).some(x=>C3(x).includes(d.icd.slice(0,3)))){if(/^(T78|L50)/.test(d.icd)&&dx.length){dx.splice(1,0,d)}else extra.push(d)}});
  dx.concat(extra).forEach(x=>{if(/^E78/.test(x.icd||'')&&cx.F.hdl!=null){const low=cx.F.hdl<(c.jins==='ayol'?1.29:1.03);if(cx.F.tc!=null&&cx.F.tc<5.2&&!(c.lab.ldl>=4.1))x.t=x.t.replace(/^Гиперхолестеринемия/,'Дислипидемия');if(low&&!/ЛПВП/.test(x.t))x.t=x.t.replace(/\)$/,`, ЛПВП ${String(cx.F.hdl).replace('.',',')} паст)`);x.icd=low&&/^Дислипидемия/.test(x.t)?'E78.5':x.icd}
    if(/^E88/.test(x.icd||'')&&cx.F.metsyn){x.t=cx.F.metsyn;x.icd='E88.8'}
    if(/^D6[34]/.test(x.icd||'')&&cx.F.renalAn&&!/буйрак касаллиги анемияси/.test(x.t))x.t=x.t.replace(/тури аниқланмаган — ферритин керак/,'буйрак етишмовчилиги анемияси эҳтимоли (ферритин ва трансферрин сатурацияси — эритропоэтиндан олдин)');
    if(/^R73/.test(x.icd||'')&&cx.F.a1cIda)x.t=`Дастлабки: предиабет (HbA1c ${String(c.lab.hba1c).replace('.',',')}% — анемияда сохта юқори бўлиши мумкин; ОГТТ билан тасдиқлансин)`});
  if(cx.F.metsyn&&!TZ.sel.some(x=>/^diabetes_t[12]$/.test(x))&&!dx.concat(extra).some(x=>/^E88/.test(x.icd||'')))extra.splice(0,0,{t:cx.F.metsyn,icd:'E88.8'});
  {const big=c.lab.usi_hajm>(c.jins==='erkak'?25:18);dx.concat(extra).forEach(x=>{if(/^E04/.test(x.icd||'')&&!big&&c.lab.tugun>0&&c.lab.tugun<10&&!(c.lab.tirads>=3)&&/буқоқ/.test(x.t)){x.t=`Қалқонсимон безнинг майда тугунлари (энг каттаси ${c.lab.tugun} мм, TI-RADS ${c.lab.tirads||2}), эутиреоз — клиник аҳамиятсиз, кузатув`}})}
  if(cx.F.a1cIda){const i=dx.findIndex(x=>/^R73/.test(x.icd||''));if(i===0&&dx.length>1)dx.push(dx.shift())}
  if(cx.F.addX){const i=extra.findIndex(x=>/шубҳа/.test(x.t));if(i>=0){const d=extra.splice(i,1)[0];dx.unshift(d)}}
  const all=[...dx,...extra];
  const tek=[];TP.protokollar.filter(q=>TZ.sel.includes(q.id)&&q.tekshiruv).forEach(q=>q.tekshiruv.forEach(x=>{if(c.jins==='erkak'&&/^Аёл:|аёлда:/i.test(x))return;if(c.jins==='ayol'&&/^Эркак:/.test(x))return;x=x.replace(/^(Аёл|Эркак):\s*/,'');/* 5.18.2: ҳолатга мос эмас текширувлар чиқмайди */{const m=x.match(/\s*\((eGFR|Hb)\s*<\s*(\d+)\)\s*$/);if(m){const v=m[1]==='eGFR'?c.lab.egfr:c.lab.hb;if(v==null||v>=+m[2])return;x=x.slice(0,m.index)}}if(/^Сцинтиграфия.*АТ-рТТГ манфий/.test(x)&&(c.lab.trab>1.75||c.lab.tugun===0))return;if(/^ЭКГ \(бўлмачалар фибрилляцияси/.test(x)&&(c.yosh||0)<60)x='ЭКГ';x.split(/;\s*|,\s*(?![^()]*\))/).forEach(y=>{y=y.trim();const k=y.toLowerCase().replace(/\s*\(.*?\)/g,'');if(y&&!tek.some(z=>z.toLowerCase().replace(/\s*\(.*?\)/g,'')===k))tek.push(y)})}));
  // натижаси формада бор таҳлилни «шу ҳафта топширинг» га қўймаймиз
  const BOR=[[/^ттг/i,'tsh'],[/анти-?тпо/i,'anti_tpo'],[/^эркин т4/i,'ft4'],[/^сийдик кислотаси/i,'uric'],[/^креатинин/i,'egfr'],[/^ферритин/i,'ferritin'],[/^hba1c/i,'hba1c'],[/^липид/i,'ldl'],[/^алт(?![а-яё])/i,'alt'],[/^аст(?![а-яё])/i,'ast'],[/^пролактин/i,'prolactin'],[/^(умумий )?тестостерон/i,'testosterone'],[/^калий/i,'k'],[/^b12/i,'b12'],[/^(25-oh-d|d витамин)/i,'vitd'],[/^ггт/i,'ggt'],[/^гематокрит/i,'hct'],[/^(сийдикда )?альбумин\/креатинин/i,'acr'],[/^триглицерид/i,'tg'],[/^кальцитонин/i,'calcitonin_x'],[/^кортизол/i,'cortisol'],[/^ифр-?1/i,'igf1'],[/^кальций/i,'ca'],[/^фосфор/i,'phos'],[/^птг/i,'pth'],[/^ишқорий фосфатаза/i,'alp'],[/^эркин т4/i,'ft4'],[/^срб/i,'crp'],[/^эчт/i,'esr']];
  /* 5.7: гипотиреоз фонидаги гиперпролактинемия — МРТ ҳозир эмас (ТТГ меъёрга келгач пролактин юқори қолса) */
  if(c.lab.tsh>4.5&&c.lab.prl_ng!=null&&c.lab.prl_ng<100&&!Object.keys(c.qolda||{}).some(k=>/аденома/i.test(k)&&c.qolda[k]))for(let i=tek.length-1;i>=0;i--)if(/гипофиз МРТ|макропролактин/i.test(tek[i]))tek.splice(i,1);
  if(c.lab.hb!=null&&c.lab.hb>=(c.jins==='erkak'?130:120))for(let i=0;i<tek.length;i++)tek[i]=tek[i].replace(/\s*\(MCV ва ретикулоцит билан\)/i,'');
  for(let i=tek.length-1;i>=0;i--)if(/цикл бузилса/i.test(tek[i])&&!c.belgi.sikl_buzilgan)tek.splice(i,1);else tek[i]=tek[i].replace(/^цикл бузилса\s*/i,'');
  const addT=x=>{if(!tek.some(z=>z.toLowerCase().split(/[ (,]/)[0]===x.toLowerCase().split(/[ (,]/)[0]))tek.push(x)};
  missingForDrugs(p,c).forEach(x=>addT(x.replace(/,\s*[^,]*$/,'').replace(/\s*\(.*\)$/,'')));
  {const kt=otherNum(/кальцитонин[^:\d\n]{0,15}:?\s*(\d+[.,]?\d*)/i);if(kt!=null){const ul=c.jins==='erkak'?NORM('calc_m',1):NORM('calc_f',1);for(let i=tek.length-1;i>=0;i--)if(/^кальцитонин/i.test(tek[i])){if(kt>ul)tek[i]='кальцитонин қайта (3 ойда; ҳозир '+String(kt).replace('.',',')+')';else tek.splice(i,1)}}}/* 5.13.2: кальцитонин топширилган бўлса — «бир марта» сўралмайди */
  EXF.tek.forEach(x=>{if(/^липидограмма/i.test(x)&&tek.some(z=>/липид/i.test(z)))return;if(!tek.some(z=>z.toLowerCase().replace(/\s*\(.*?\)/g,'')===x.toLowerCase().replace(/\s*\(.*?\)/g,'')))tek.push(x)});/* 5.13 */
  if(p.W.some(w=>/^Вазн тез ортган/.test(w.matn)))addT('1 мг дексаметазон синамаси (стероид ичмаган бўлса)');
  if(p.W.some(w=>/^Семизлик \+ хуррак/.test(w.matn)))addT('STOP-BANG сўровномаси (уйқу апноэси)');
  (p.cx?p.cx.TX:[]).forEach(x=>{if(!tek.some(z=>z.toLowerCase().split(/[ (]/)[0]===x.toLowerCase().split(/[ (]/)[0]))tek.push(x)});
  if(t1)t1Tek().forEach(x=>{if(!tek.some(z=>z.toLowerCase().split(/[ (:]/)[0]===x.toLowerCase().split(/[ (:]/)[0]))tek.push(x)});
  if(c.qolda['УЗИда жигар ёғланиши'])for(let i=tek.length-1;i>=0;i--)if(/жигар УЗИ/i.test(tek[i])){tek[i]=tek[i].replace(/\s*(ва\s*)?жигар УЗИ\s*(\(ёғланиш\))?/i,'').trim();if(!tek[i])tek.splice(i,1)}
  for(let i=tek.length-1;i>=0;i--){const b=BOR.find(([re])=>re.test(tek[i]));if(b&&c.lab[b[1]]!=null)tek.splice(i,1)}
  /* 5.9.6: вазиятли ЭД (<40, истак сақланган) — тестостерон, ЛГ/ФСГ, ГСПГ, ПСА, мояк УЗИ шарт эмас; 40+ органик ЭД — ЭКГ */
  if(TZ.sel.includes('male_hypogonadism')&&TZ._edPsy&&(c.yosh||0)<40&&!c.belgi.libido_past)for(let i=tek.length-1;i>=0;i--)if(/тестостерон|ЛГ|ФСГ|ГСПГ|SHBG|ПСА|гематокрит|мояк|липид|пролактин|эстрадиол/i.test(tek[i]))tek.splice(i,1);
  if(TZ.sel.includes('male_hypogonadism')&&c.belgi.erektil&&!TZ._edPsy&&(c.yosh||0)>=40&&!tek.some(x=>/ЭКГ/.test(x)))tek.push('ЭКГ (ЭД — юрак касаллигининг эрта белгиси)');
  /* 5.9.3: Ca паст (гипокальциемия) — гиперпаратиреоз текширувлари (тош, DXA, суткалик Ca, паратиреоид УЗИ) ҳозир эмас */
  if(c.lab.ca!=null&&c.lab.ca<2.15)for(let i=tek.length-1;i>=0;i--)if(/суткалик сийдикда кальций|буйрак УЗИ \(тош\)|денситометрия|паратиреоид УЗИ/i.test(tek[i]))tek.splice(i,1);
  /* 5.9.3: маъноси бир хил таҳлиллар бир марта */
  {const SYN=[[/^(ПТГ|паратгормон)/i,'ptg'],[/^(сийдикда )?(А\/К|альбумин\/креатинин)/i,'acr'],[/^АЛТ(?![а-яё])/i,'alt'],[/монофиламент/i,'mono'],[/^(пульс|оёқ томирларида пульс)/i,'puls'],[/^триглицерид/i,'tg'],[/^(25-OH-D|D витамин)/i,'vitd'],[/^магний/i,'mg'],[/^альбумин$/i,'alb'],[/^креатинин/i,'cr']];const seen={};
   for(let i=0;i<tek.length;i++){const m=SYN.find(([re])=>re.test(tek[i]));if(!m)continue;if(seen[m[1]]!=null){const j=seen[m[1]];if(tek[i].length>tek[j].length)tek[j]=tek[i];tek.splice(i,1);i--}else seen[m[1]]=i}}
  {const met=p.rows.some(r=>DMC.MET.includes(r.dori));for(let i=tek.length-1;i>=0;i--){if(/^(PHQ|GAD|FSS)/i.test(tek[i]))tek.splice(i,1);else if(/метформин/i.test(tek[i])&&!met)tek[i]=tek[i].replace(/\s*\([^)]*метформин[^)]*\)/i,'')}
   const b12=tek.filter(x=>/^B12/i.test(x));if(b12.length>1){const ex=[...new Set(b12.join(' ').replace(/B12/gi,'').split(/[\s,()ва]+/).filter(w=>/^(фолат|ферритин|фолий)/i.test(w)))];const first=tek.findIndex(x=>/^B12/i.test(x));for(let i=tek.length-1;i>=0;i--)if(/^B12/i.test(tek[i]))tek.splice(i,1);tek.splice(first,0,'B12'+(ex.length?', '+ex.join(', '):''))}
   const seen=new Set();for(let i=0;i<tek.length;i++){const k=tek[i].toLowerCase().replace(/\s*\(.*$/,'').trim();if(seen.has(k)){tek.splice(i,1);i--}else seen.add(k)}}
  if(c.belgi.homilador&&!all.some(x=>/^O/.test(String(x.icd||''))))all.push({t:'Ҳомиладорлик'+(c.lab.hafta?` ${c.lab.hafta} ҳафта`:''),icd:'Z33'});
  const gp=TZ.sel.includes('nodular_goiter')?goiter(c):null;
  const self=/semaglutide|tirzepatide|insulin|hcg/;
  // 5.5: бланкадаги ташхис — фақат ташхис; «текширилсин/истисно қилинсин/мақсадли…» каби кўрсатмалар шифокор огоҳлантиришида қолади
  {const ADV=/(ойда қайта|қайта топшир|истисно қилинсин|текширилсин|тасдиқлансин|топширилсин|сўралсин|ҳозир|бугун|қайта текшир|керак\b|билан баҳолансин|аниқлансин|олинган бўлса|эритропоэтиндан олдин)/i;
   const clean=x=>{if(!x||!x.t)return x;let t=x.t;t=t.replace(/\.?\s*Мақсадли HbA1c\s*<\s*[\d,.]+%?/g,'');
     /* 5.16.0: ташхисда таҳлил рақамлари ёзилмайди (улар таҳлиллар бўлимида бор) — жаҳон амалиётидаги каби. Қолади: ТМИ, TI-RADS, фенотип, йил, даража.
        Рақамлар керак бўлса: localStorage 'tz_dx_raqam'='1' ёки window.TEZ_DX_RAQAM=true */
     if(!(window.TEZ_DX_RAQAM||false/* garmonik: localStorage эмас — settings/tezkor_opts.dx_raqam → window.TEZ_DX_RAQAM */)){
       const LABP=/^(HbA1c|Hb\b|гемоглобин|25-OH-D|D витамин|ферритин|ЛПНП|ХС|холестерин|ТТГ|эркин Т4|рТТГ|антитело|анти-ТПО|анти-ТГ|АТ-ТПО|eGFR|СКФ|креатинин|А\/К|сийдик А\/К|ACR|альбумин|калий|натрий|кальций|ионлашган|ПТГ|кортизол|пролактин|тестостерон|эстрадиол|ЛГ|ФСГ|глюкоза|қанд|HOMA|инсулин|C-пептид|С-пептид|ТГ\b|триглицерид|сийдик кислота|АЛТ|АСТ|B12|фолат|ҳажм|объём|тугун|\d+[.,]?\d*\s*(мм|мл|г\/л|нг|ммоль|мкмоль|%))/i;
       t=t.replace(/\s*\(([^()]*)\)/g,(m,inner)=>{if(!/\d/.test(inner))return m;const parts=inner.split(/\s*;\s*|,\s+/);const keep=parts.filter(p=>!(/\d/.test(p)&&LABP.test(p.trim())));if(keep.length===parts.length)return m;return keep.length?` (${keep.join(', ')})`:''});
       t=t.replace(/\s+,/g,',').replace(/\(\s*\)/g,'')}
     t=t.replace(/\s*\(([^()]*)\)/g,(m,inner)=>ADV.test(inner)?'':m);
     t=t.replace(/\s*[—–]\s*дастлабки:[^;]*$/i,' (дастлабки)');
     t=t.replace(/eGFR\s*—\s*мл\/дақ\s*—\s*;\s*/,'');
     try{const M=TZ._mod;if(M&&M.lab.acr2>=3&&+(val('acr')||0)>=3&&/нефропатия|альбуминурия/i.test(t))t=t.replace(/\s*\(дастлабки\)/,'').replace(/,?\s*дастлабки/,'')}catch(e){}
     {const P=[];let d=0,cur='';for(let i=0;i<t.length;i++){const ch=t[i];if(ch==='(')d++;if(ch===')')d--;if(d===0&&/[—–]/.test(ch)&&t[i-1]===' '&&t[i+1]===' '){P.push(cur.trim());cur='';i++;continue}cur+=ch}P.push(cur.trim());t=P.filter((seg,i)=>i===0||!ADV.test(seg)).join(' — ')}
     t=t.replace(/\):\s+([^:()]*)$/,(m,rest)=>ADV.test(rest)?')':m).replace(/:\s+([^:()]*)$/,(m,rest)=>ADV.test(rest)?'':m);
     t=t.replace(/[:;,]\s*$/,'').replace(/\s{2,}/g,' ').trim();return {...x,t}};
   all.forEach((x,i)=>all[i]=clean(x));asr.forEach((x,i)=>asr[i]=clean(x))}
  /* 5.17.5: Кушинг гумони — асосий (дастлабки); қанд ташхиси битта мезон билан бўлса — «дастлабки»; кексада саркопения эҳтимоли */
  try{const SF=specFlags(c),L=c.lab||{};const dmi=all.findIndex(x=>x&&/^E11/.test(x.icd||'')&&/2-тур қандли диабет/.test(x.t||''));
   if(dmi>=0){const known=/(қанд|диабет)[^.;]{0,30}(йил|ой)|(йил|ой)[^.;]{0,25}(қанд|диабет)|метформин|глюкофаж|сиофор|диабетон|гликлазид|глимепирид|амарил|инсулин|галвус|янувия|джардинс|форсига|оземпик|трулисити|лантус|туджео|тресиба|левемир|базаглар|новорапид|хумалог|протафан|ситамет|янумет|дапамет|синджарди|новусита|диампа/i.test(symText())||!!(c.qolda&&c.qolda['Диабет аввал тасдиқланган, даво фонида'])/* 5.19.2 */;
     const n=(L.hba1c>=6.5?1:0)+(L.glucose>=7?1:0);if(!known&&n<2&&!(L.glucose>=11.1)&&!(L.hba1c>=8)){all[dmi]={...all[dmi],t:'Дастлабки: '+all[dmi].t.replace(/,\s*(компенсация|декомпенсация|субкомпенсация)[^,;]*/,'')+' (битта мезон — такрор HbA1c ёки ОГТТ билан тасдиқлансин)'}}}
   if(SF.cush){if(dmi>=0)all[dmi]={...all[dmi],t:all[dmi].t+' — иккиламчи (стероид) бўлиши мумкин'};all.unshift({t:'Дастлабки: эндоген гиперкортицизм (Кушинг синдроми) гумони — истисно қилиниши керак',icd:'E24.9'})}
   if(SF.sarc&&!all.some(x=>/саркопен/i.test(x.t||'')))all.push({t:'Саркопения эҳтимоли (кекса ёш, семизлик фонида) — қўл кучи ва функционал синамалар билан тасдиқлансин',icd:'M62.5'})}catch(e){}
  /* 5.18.1: гипокалиемия, резистент АГ ва гиперальдостеронизм гумони; бир хил ташхис икки марта чиқмайди; асосий муаммо биринчи */
  try{const L=c.lab||{},F1=x=>String(x).replace('.',','),q=c.qolda||{};const hi=all.findIndex(x=>x&&/^I1[05]/.test(x.icd||''));
   if(hi>=0&&q['Олдинги даво: 3 та дори билан мақсадга етмаган (резистент)']&&(L.sbp>=140||L.dbp>=90)&&!/резистент/.test(all[hi].t))all[hi]={...all[hi],t:all[hi].t.replace(/^Артериал гипертензия/,'Резистент артериал гипертензия')};
   if(L.k!=null&&L.k<3.5&&!all.some(x=>/гипокалиемия/i.test(x.t||'')))all.push({t:`Гипокалиемия (K ${F1(L.k)})`,icd:'E87.6'});
   if(hi>=0&&((L.k!=null&&L.k<3.5)||q['Олдинги даво: 3 та дори билан мақсадга етмаган (резистент)'])&&!all.some(x=>/альдостерон/i.test(x.t||'')))all.push({t:'Дастлабки: бирламчи гиперальдостеронизм гумони — альдостерон/ренин нисбати билан истисно қилинсин',icd:'E26.0'});
   for(let i=all.length-1;i>0;i--){const a=all[i];if(!a||!a.icd)continue;const w=s=>String(s||'').toLowerCase().split(/[\s(,]/)[0];if(all.slice(0,i).some(b=>b&&b.icd===a.icd&&w(b.t)===w(a.t)))all.splice(i,1)}
   const mv=re=>{const i=all.findIndex(x=>x&&re.test(x.icd||''));if(i>0)all.unshift(all.splice(i,1)[0])};
   if(q['Ҳозир ўткир хуруж'])mv(/^M10/);if(L.ca_k!=null&&L.ca_k<2.1)mv(/^(E20|E89\.2)/);if(L.ca_k>2.85)mv(/^E21\.0/)}catch(e){}
  /* 5.17.2: Грейвс + тугун — алоҳида «Диффуз-тугунли буқоқ (E04.x, токсик эмас)» ёзилмайди: Грейвс ташхисига бирлаштирилади */
  {const gi=all.findIndex(x=>x&&/^E05\.0/.test(x.icd||'')&&/Грейвс/i.test(x.t||''));const ni=all.findIndex(x=>x&&/^E04\./.test(x.icd||'')&&/тугун/i.test(x.t||''));
   if(gi>=0&&ni>=0){const tr=((all[ni].t||'').match(/TI-RADS\s*\d/)||[''])[0];all[gi]={...all[gi],t:all[gi].t.replace(/\(диффуз токсик буқоқ\)/,'(диффуз-тугунли токсик буқоқ'+(tr?'; тугун '+tr:'')+')')};all.splice(ni,1)}
   /* 5.18.2: алоҳида тугун ташхиси бўлмаса ҳам (TI-RADS 1–2), УЗИда тугун ≥10 мм бўлса Грейвс ташхисида кўрсатилади */
   else if(gi>=0&&ni<0&&!/тугун/.test(all[gi].t||'')){let mm=c.lab&&c.lab.tugun,tr=c.lab&&c.lab.tirads;if(!(mm>0)){const m=String(symText()).match(/(?:узел|узлов\w* образ\w*|тугун)[^.;\n]{0,40}?(\d{1,2})\s*[×xх]\s*(\d{1,2})\s*мм[^.;\n]{0,80}?(?:TI-?RADS\s*(\d))?/i);if(m){mm=Math.max(+m[1],+m[2]);if(m[3])tr=+m[3]}}
     if(mm>=10)all[gi]={...all[gi],t:all[gi].t.replace(/\(диффуз токсик буқоқ\)/,'(диффуз-тугунли токсик буқоқ; тугун '+mm+' мм'+(tr?', TI-RADS '+tr:'')+')')}}}
  R={rejim:'Тезкор — Гормоник протокол',asosiy:all[0]||{t:'',icd:''},asorat:asr,yondosh:all.slice(1),
    dori:(()=>{const rank=r=>{let best=99;TP.protokollar.filter(q=>TZ.sel.includes(q.id)).forEach(q=>{const i=ordIx(q.id);const x=q.dorilar.find(z=>z.dori===r.dori)||(r.protokol===q.id?{asosiy:r.asosiy}:null);if(x&&i!==-1)best=Math.min(best,i*3+(x.asosiy?0:1)+(/^(myo_inositol|d3|udca|magnesium_b6|selenium|omega3|zinc|vit_c|folic_acid|chromium|berberine|calcium_d3)$/.test(r.dori)?1:0))});if(best===99&&r.protokol){const i=ordIx(r.protokol);if(i!==-1)best=i*3+(r.asosiy?0:1)}const U=ustList(),mainIx=Math.min(...TZ.sel.filter(id=>!(TP.protokollar.find(q=>q.id===id)||{}).asorat).map(ordIx).filter(i=>i!==-1),999);if(r.dm)best-=0.2;if(U.length&&!r.tomchi){const own=U.findIndex((id)=>ordIx(id)!==mainIx&&(r.protokol===id||((TP.protokollar.find(q=>q.id===id)||{}).dorilar||[]).some(z=>z.dori===r.dori)));if(own>=0&&best>mainIx*3)best=mainIx*3+0.5+own*0.1+(r.dori==='neuropathic_pain'?-0.05:0)+(/^(thioctic_acid|milgamma)$/.test(r.dori)?0.05:0)+(((TP.protokollar.find(q=>q.id===U[own])||{}).dorilar||[]).some(z=>z.dori===r.dori&&z.asosiy)||r.mh||r.ed?0:0.05)}return r.dori==='sayr'?-1e9:best+(r.tomchi?500:0)};/* 5.32: сайр — бланкада 1-ўринда */
      return p.rows.map((r,i)=>({r,i,k:rank(r)})).sort((a,b)=>a.k-b.k||a.i-b.i).map(x=>x.r)})().map(r=>{const d=DR[r.dori]||{};
      return {tur:r.tomchi?(/вена|томчи/i.test(r.y)?'томчи':'укол'):/^(nebido|testosterone|b12|milgamma)$/.test(r.dori)?'укол':self.test(r.dori)?'уйда (тери остига)':'',
        inn:r.inn,savdo:r.savdo||'',doza:'',qanday:r.y,muddat:r.m,nima:r.nega||'',bad:!!d.bad}}).concat((TZ._planFree||[]).map(nm=>{let fm='';try{const K=(typeof DRUGS!=='undefined'&&Array.isArray(DRUGS))?DRUGS:[];const k=K.find(x=>String(x.inn||'').trim().toLowerCase()===nm.toLowerCase());if(k)fm=[k.trade,k.dose].filter(Boolean).join(', ')}catch(e){}const SD=[[/хелат|бисглицин|глицинат/i,'1 капсула (25–30 мг темир) кунига 1 марта, овқатдан 1 соат олдин ёки 2 соат кейин, сув билан (чой ва сут билан эмас)','3 ой, кейин қон таҳлили'],[/^амоксициллин$/i,'500 мг кунига 3 марта (ҳар 8 соатда), овқатдан қатъи назар','7 кун, тузалса ҳам охиригача'],[/азитромицин/i,'500 мг кунига 1 марта, овқатдан 1 соат олдин','3 кун']].find(([re])=>re.test(nm.trim()));
      return {tur:'',inn:nm,savdo:'',doza:'',qanday:SD?SD[1]+' (стандарт доза — шифокор текширади)':(fm?'('+fm+') ':'')+'доза ва қабул тартиби: ____________ (шифокор кўрсатмаси)',muddat0:SD?SD[2]:'',muddat:'',nima:'',bad:false}})).map(x=>x.muddat0!=null?(({muddat0,...y})=>({...y,muddat:muddat0}))(x):x).concat(TZ._stopL&&TZ._stopL.length?[{tur:'',inn:'ИЧМАНГ — тўхтатилди',savdo:TZ._stopL.join(', '),doza:'',qanday:'Аввал ичган бу дориларни энди ичманг: уларнинг ўрнига юқоридаги дорилар ёзилди ёки улар сизга хавфли',muddat:'',nima:'',bad:false}]:[]),
    ogoh:p.W.filter(w=>w.daraja!=='red').map(w=>w.matn),nazorat:'',
    korik:(()=>{const d=window.TZ_PERIOD_DATE(val('period'));return d.toLocaleDateString('ru-RU')})(),xavf:[],
    kerak:[...(gp&&gp.tab&&!(TZ.nod&&TZ.nod.b)?['Қалқонсимон без тугунидан ТАБ (ингичка игнали биопсия)']:[]),...(p.nod?p.nod.K:[]),...(p.W.some(w=>/^Радикал даво кўрсатмаси/.test(w.matn))?['Эндокрин жарроҳ маслаҳати — тиреоидэктомия (ёки радиоактив йод)']:[]),...(p.W.some(w=>/^Вазн тез ортган/.test(w.matn))?['1 мг дексаметазон синамаси (Кушинг скрининги)']:[]),...(p.W.some(w=>/^Семизлик \+ хуррак/.test(w.matn))?['STOP-BANG сўровномаси; ≥3 балл бўлса полисомнография']:[]),...missingForDrugs(p,c).map(x=>x+' — натижаси йўқ, шартли дори учун керак')],tezkor:true,
    ust:(()=>{const mainId=TZ.sel.filter(id=>!(TP.protokollar.find(q=>q.id===id)||{}).asorat).sort((a,b)=>ordIx(a)-ordIx(b))[0];const U=ustList().filter(id=>id!==mainId);if(!U.length)return null;const nm={male_hypogonadism:'жинсий заифлик',male_health:'простата / сийиш муаммоси',dm_neuropathy:'оёқдаги оғриқ ва ачишиш',menopause:'қизиб кетиш ва климакс белгилари',obesity:'вазн ортиши',hair_loss:'соч тўкилиши',fatigue:'ҳолсизлик',vegetative:'хавотир ва уйқусизлик',dm_retinopathy:'кўриш пасайиши',dm_nephropathy:'буйрак зарарланиши',hypertension:'босим кўтарилиши',infertility:'фарзанд бўлмаслиги',pcos:'ҳайз бузилиши',gout:'бўғим оғриғи',anemia:'камқонлик',thyroid_hypo:'ҳолсизлик ва вазн',nodular_goiter:'бўйиндаги тугун'};const sh=U.map(id=>nm[id]||(TP.protokollar.find(q=>q.id===id)||{}).nomi).join(', ');const CA={male_hypogonadism:['diabetes_t2','diabetes_t1','obesity','hypertension'],male_health:[],dm_neuropathy:['diabetes_t2','diabetes_t1'],dm_nephropathy:['diabetes_t2','diabetes_t1','hypertension'],dm_retinopathy:['diabetes_t2','diabetes_t1'],obesity:['menopause','thyroid_hypo','pcos','insulin_resistance'],hair_loss:['anemia','thyroid_hypo','pcos','thyrotox'],fatigue:['anemia','thyroid_hypo','diabetes_t2','diabetes_t1','vitd','addison'],vegetative:['thyrotox','menopause'],infertility:['pcos','hyperprolactinemia','thyroid_hypo','obesity','male_hypogonadism'],pcos:['obesity','insulin_resistance'],masld:['obesity','diabetes_t2'],gout:['obesity']};const nm2=id=>{if(id==='menopause'&&TZ._smp)return 'тухумдонлар олингани (жарроҳлик менопаузаси)';const q=TP.protokollar.find(x=>x.id===id)||{};const d=(p.dxs||[]).find(t=>t.protokol===id);return String(d?d.matn:q.nomi||'').replace(/\s*\(.*$/,'').replace(/,.*$/,'').replace(/\.\s.*$/,'')};const U2=ustList().filter(id=>id!==mainId||(CA[id]||[]).some(x=>TZ.sel.includes(x)&&x!==id));const L=U2.map(id=>{const c0=(CA[id]||[]).find(x=>TZ.sel.includes(x)&&(id===mainId||!U2.includes(x)));return {sh:nm[id]||nm2(id),sb:c0?nm2(c0):''}});return {items:L,shikoyat:sh,sabab:''}})(),chest:!!(p.cx&&p.cx.F.chest),noUterus:c.belgi.bachadon===false,noPreg:c.belgi.bachadon===false||!!c.belgi.jarrohlik_menopauza,tekshiruv:tek,addX:!!(p.cx&&p.cx.F.addX),lowBp:!!(p.cx&&p.cx.F.lowBp),tovonX:(TZ.sel.includes('diabetes_t2')||t1)&&/ёриқ|ёрик|мозол|яра|қадоқ|кадок/i.test(symText()),angio:!!(p.cx&&p.cx.F.angio),stagger:!!(p.cx&&p.cx.F.stagger),herbal:!!(p.cx&&p.cx.F.herbal),uzi_oy:gp?(p.cx&&p.cx.F.uzi12?12:gp.uzi):null,tab:!!(gp&&gp.tab),homilador:!!c.belgi.homilador,
    omil:OMIL.filter(k=>TZ.belgi[k]).map(k=>TP.belgilar[k]).join('; ')};
  /* 5.24: СИ варианти — назорат ва эслатма тузилишидан ОЛДИН */let _si=false;try{_si=aivOverlay(R,p)}catch(e){}
  try{const dn=dinamika(c);if(dn.length)R.dinamika=dn.map(({k,oldin,hozir,baho,_k,_a,_b,_u,_s})=>({k,oldin,hozir,baho,_k,_a,_b,_u,_s}))}catch(e){}
  try{if(window.buildNazorat)R.nazorat=window.buildNazorat(R)}catch(e){}/* 5.24 */try{if(R.si_varianti&&TZ._aiv&&TZ._aiv.V&&TZ._aiv.V.tek.length){const tk=TZ._aiv.V.tek.join('; ');R.nazorat=typeof R.nazorat==='string'?('Ҳозир ва кейин: '+tk+(R.nazorat?'. '+R.nazorat:'')):R.nazorat}}catch(e){}
  /* 5.17.3б: радикал даво кўрсатмаси — Word бланкаси «Назорат» бўлимига ва эслатмадаги «шу ҳафта ичида» рўйхатига */
  try{if(p.W.some(w=>/^Радикал даво кўрсатмаси/.test(w.matn))){/* 5.18.5: радикал даво режаси бўлса тиреостатик муддати «12–18 ой» эмас */(R.dori||[]).forEach(r=>{if(!r)return;for(const k of Object.keys(r))if(typeof r[k]==='string'&&/жами 12–18 ой/.test(r[k])&&/Тиамазол|Тирозол|Мерказолил|Пропилтиоурацил|thiamazole|propylthiouracil/i.test(JSON.stringify(r)))r[k]=r[k].replace('жами 12–18 ой','операция (ёки радиойод)гача')});const K='Эндокрин жарроҳ маслаҳати — тиреоидэктомия (ёки радиоактив йод): 2 ҳафта ичида';R.nazorat=K+(R.nazorat?'. '+R.nazorat:'');if(Array.isArray(R.tekshiruv)&&!R.tekshiruv.some(x=>/жарроҳ/.test(x)))R.tekshiruv.unshift('эндокрин жарроҳ маслаҳати (радикал даво)')}}catch(e){}
  render();$('#out').insertAdjacentHTML('afterbegin',_si?'<div class="note">✨ СИ варианти қўлланди (Тезкор режаси устидан). Word бланка тугмаси фаол.</div>':'<div class="note">⚡ Тезкор протоколи бўйича тузилди. Word бланка тугмаси фаол.</div>');
}

/* ===== ЎЗ-ЎЗИНИ ТЕКШИРИШ: шифокор дастурнинг ичидан қайси қисмлар ўрнатилганини кўради ===== */
window.tezkorPlan=function(){return TZ.plan?{rows:TZ.plan.rows.map(r=>({dori:r.dori,inn:r.inn,savdo:r.savdo,y:r.y,m:r.m})),W:TZ.plan.W.map(w=>({daraja:w.daraja,matn:w.matn})),rx:TZ.plan.rx,nod:TZ.plan.nod}:null};   // фақат ўқиш (синов ва назорат учун)
window.tezkorSelfCheck=function(){const R=[],t=(n,ok,izoh)=>R.push({n,ok:!!ok,izoh:izoh||''});
  try{t('Тезкор версияси',/^5\.(9|[1-4]\d)/.test(window.TEZKOR_VERSIYA||''),window.TEZ_PAKET||window.TEZKOR_VERSIYA);
    t('Протоколлар',(TP.protokollar||[]).length>=27,(TP.protokollar||[]).length+' та');t('Қанд дорилари — даво зинапояси',typeof dmRec==='function'&&!!(DR.met_dapa&&DR.glimepiride&&DR.insulin_nph));t('Эрекция йўли, тугун режаси, 1-тур шикоятлари',typeof edRec==='function'&&typeof nodRec==='function'&&typeof t1Box==='function');t('Дорилар базаси',(TD.dorilar||[]).length>=153,(TD.dorilar||[]).length+' та');
    t('AI жавобини текшириш',typeof window.tezkorCheckAI==='function');t('Беморга эслатма (Word)',typeof window.buildMemo==='function'&&typeof window.memoWord==='function');
    t('Қалқонсимон без УЗИ (охирги, қисқа хулоса билан)',!!(window.TiroidUSI&&TiroidUSI.state&&TiroidUSI.state.ait&&typeof TiroidUSI.xulosa==='function')&&!!document.getElementById('usiBtn'));t('УЗИ қатори Word да',typeof window.usiWord==='function');
    t('Тайёр анамнез жумлалари',!!window.ANAMNEZ&&!!document.getElementById('anamG'));t('anamnez.js — 5.18 (Бепуштлик аёл/эркак, Сийдик шикоятлари)',(()=>{const A=window.ANAMNEZ||{},k=Object.keys(A.T||A.templates||A).join('|');return /Бепуштлик \(аёл\)/.test(k)&&/Бепуштлик \(эркак\)/.test(k)&&/Сийдик: ачишиш/.test(k)})());t('Лаборатория PDF — AI сиз',!!window.LabPDF);
    t('Бошқа таҳлиллар — гуруҳлар',!!window.LabPanel&&!!document.getElementById('lpWrap'));t('Вазн йўли ва дори алмаштириш',typeof ozRec==='function'&&!!(DR.psyllium&&DR.empagliflozin));t('Ҳар ойлик доза танлови (ГПП-1)',typeof respBox==='function');t('Чарчоқ протоколи ва саволномаси',!!TP.protokollar.find(x=>x.id==='fatigue')&&typeof fatigueBox==='function');t('Шикоят ва анамнездан белгилар',typeof textBelgi==='function');t('Эпикриз (ҳамма кўриклар)',!!window.Epikriz&&!!document.getElementById('epiBtn'));t('Word — русча тугмаси',!!window.RuWord&&!!document.getElementById('ruWord'));t('PDF — 15 бетгача',typeof readPdf==='function'&&/numPages,15/.test(String(readPdf)));t('Динамика',typeof window.tezkorDinamika==='function');
    /* 5.12.4: аралаш ўрнатишни аниқлаш — ҳар бир файл охирги версиядами */
    t('protocols.json — охиргиси (33 протокол, 25 томчи, ЛГ чегараси 12,4)',(TP.protokollar||[]).length===33&&(TP.tomchi_shablonlari||[]).length===25&&/"qiymat":12\.4/.test(JSON.stringify((TP.protokollar.find(x=>x.id==='male_hypogonadism')||{}).tashxislar||[])),`${(TP.protokollar||[]).length} протокол, ${(TP.tomchi_shablonlari||[]).length} томчи`);
    t('drugs.json — охиргиси (185 дори)',(TD.dorilar||[]).length===185&&!!DR.albumin_iv&&!!DR.sevelamer,(TD.dorilar||[]).length+' та');
    t('Текширув хулосаларини ўқиш (МРТ, допплер, ЭНМГ) ва дорилар бирикмаси',typeof exFind==='function'&&typeof exText==='function');t('5.28–5.29: ярим ўткир тиреоидит (де Кервен) — протокол, шикоят, доза',typeof satDoza==='function'&&TP.protokollar.some(p=>p.id==='thyroiditis_sat')&&!!TD.dorilar.find(d=>d.id==='omeprazole_gk'));t('5.42: танилмаган дори номлари',typeof window.TZ_TANILMAGAN==='function'&&window.TZ_TANILMAGAN('Зилпрокс 40 мг, Глюкоза 6',[]).length===1);t('5.40: бошқа мутахассис дорилари танилади',typeof window.TZ_BOSHQA==='function'&&window.TZ_BOSHQA('Програф 1 мг, Реварокс 20').length===2);t('5.37: режа муддати ҳафта/кун, преднизолон 2 марта',typeof window.TZ_PERIOD==='function'&&window.TZ_PERIOD('2 ҳафта').d===14);t('5.32: пиёда сайр — дори қаторида биринчи',!!TD.dorilar.find(d=>d.id==='sayr'));t('5.31: темир кетма-кетлиги, HbA1c ва анемия',typeof dmRec==='function'&&!JSON.stringify(TP).includes('"Икки хил темир бирга"'));t('5.30: ҳар бир беморга сайр қоидаси',typeof window.buildNazorat==='function');t('memo.js — 5.40',window.MEMO_VERSIYA==='5.40',window.MEMO_VERSIYA||'эски');t('5.19.2: бемор алмашса тозаланади, шикоят текширилади, СИ текшируви',typeof tzSig==='function'&&typeof asosOf==='function'&&typeof tzAiCheck==='function');t('5.19.3: А/К → оқсил/креатинин → суткалик оқсил',typeof okHisob==='function');t('5.21: финеренон K ≤4,8 ва иРАС фонида, спиронолактон+финеренон йўқ',typeof window.SiydikBuyrak==='object');t('5.20: буйрак — ягона манба, даво босқичлари, eGFR дозаси',!!(window.SiydikBuyrak&&typeof SiydikBuyrak.gather==='function'&&/^5\.[2-4]\d/.test(window.MEMO_VERSIYA||'')));t('5.19.4: Сийдик ва буйрак модули (siydik.js) ва lab_pdf сийдик қаторлари',!!(window.SiydikBuyrak&&typeof SiydikBuyrak.hisob==='function'&&window.LabPDF&&LabPDF.ver==='5.19.4'));
    t('lab_pdf.js — 5.19.4',!!(window.LabPDF&&window.LabPDF.ver==='5.19.4'),(window.LabPDF&&window.LabPDF.ver)||'эски');
    t('lab_panel.js — қон ва коагулограмма гуруҳи',!!document.querySelector('#lpWrap')&&/Умумий қон ва коагулограмма/.test(document.getElementById('lpWrap').textContent||''));
    {const QA=(()=>{try{return formQA()}catch(e){return []}})(),L=QA.map(([l])=>_N(l)).join(' | ');
     const ed=['кандай бошланди','эрталабки эрекция','либидо','ehs','эрта тукилиш'].filter(x=>L.includes(x)).length,ob=['сон айланаси','кадам','stop-bang|хуррак'].filter(x=>new RegExp(x).test(L)).length,dm=['монофиламент','вибрация','куз туби'].filter(x=>L.includes(x)).length;
     R.push({n:`Мавзу модуллари ўқиляпти (ҳозир очиқ модул ёрлиқлари: жинсий заифлик ${ed}/5, семизлик ${ob}/3, диабет асоратлари ${dm}/3)`,ok:true,izoh:QA.length?'0 бўлса ва модул очиқ бўлса — 07/08/09-йўриқномадаги ёрлиқ матнлари серверда қўйилмаган':'модул очилмаган — модулни очиб, қайта босинг'})}
  }catch(e){R.push({n:'Хато: '+e.message,ok:false})}
  return R};
document.addEventListener('click',e=>{if(e.target&&e.target.id==='tzSelf'){const R=window.tezkorSelfCheck(),bad=R.filter(x=>!x.ok).length,o=document.getElementById('tzSelfOut');
  if(o)o.innerHTML=`<div class="note" style="margin-top:6px"><b>${bad?'⚠ Камчилик бор — '+bad+' та қисм ўрнатилмаган':'✅ Ҳаммаси ўрнатилган'}</b><br>${R.map(x=>`${x.ok?'✅':'❌'} ${esc(x.n)}${x.izoh?' <span class="hint">('+esc(x.izoh)+')</span>':''}`).join('<br>')}</div>`}});
window.tezkorOpen=function(){const yb=TZ&&TZ._sig&&tzSig()&&TZ._sig!==tzSig();reset();TZ._sig=tzSig();TZ._yangiBemor=yb?1:0;if(!init()){draw();return}const c=ctx();const L=c.lab,ay=c.jins==='ayol',izoh=(L.tsh>4.5||L.tsh<0.1||(L.ferritin!=null&&L.ferritin<30)||(L.hb!=null&&L.hb<(ay?120:130))||(L.b12!=null&&L.b12<200)||(L.vitd!=null&&L.vitd<20)||(L.hba1c>=6.5));TZ.sel=[...new Set([...suggest(c),...tasdiqSel()])].filter(id=>protoOk(TP.protokollar.find(p=>p.id===id),c)).filter(id=>!(id==='fatigue'&&izoh));{const T=NRM(String(symText())).toLowerCase();if(TZ.sel.some(x=>/^diabetes_t[12]$/.test(x))&&/(оёк|панжа|товон)[^.;\n]{0,30}(ачиш|увиш|куйиш|игна|санч|сезги)|сезги пасай|монофиламент|тебраниш сезги|нейропат/.test(T)&&TP.protokollar.some(p=>p.id==='dm_neuropathy')&&!TZ.sel.includes('dm_neuropathy'))TZ.sel.push('dm_neuropathy')}if(c.jins!=='ayol'&&(c.belgi.erektil||c.belgi.tez_tugash)&&!TZ.sel.includes('male_hypogonadism'))TZ.sel.push('male_hypogonadism');try{const M=TZ._mod;if(M){M.sel.forEach(id=>{if(TP.protokollar.some(p=>p.id===id)&&!TZ.sel.includes(id))TZ.sel.push(id)});if(TZ.sel.some(x=>/^diabetes_t[12]$/.test(x))&&(M.b.neyropatiya||M.b.tovon)&&!TZ.sel.includes('dm_neuropathy'))TZ.sel.push('dm_neuropathy');if(M.b.retinopatiya&&TP.protokollar.some(p=>p.id==='dm_retinopathy')&&!TZ.sel.includes('dm_retinopathy'))TZ.sel.push('dm_retinopathy');if(TZ.sel.some(x=>/^diabetes_t[12]$/.test(x))&&c.lab.acr>=3&&c.lab.acr2>=3&&!TZ.sel.includes('dm_nephropathy'))TZ.sel.push('dm_nephropathy')}}catch(e){}if(c.belgi.vaziyatli&&c.belgi.erektil&&!/паник|ваҳима|вахима|юрак[^.;]{0,15}(тез ур|уриб)|бўғилиш/i.test(NRM(String(symText()))))TZ.sel=TZ.sel.filter(x=>x!=='vegetative');/* 5.9.6: эркакда ЭД шикояти — протокол ўзи танланади *//* 5.9.1: ҳолсизликнинг сабаби таҳлилда топилган бўлса — «Сурункали чарчоқ» ўзи танланмайди */
  /* 5.19.2: ҳар бир автоматик танлов асос билан; асоси йўқ — танланмайди (шифокор ўзи босса бўлади) */try{TZ._why={};TZ._noAsos=[];const AB=textBelgi(),ts=tasdiqSel(),md=(TZ._mod&&TZ._mod.sel)||[];TZ.sel=TZ.sel.filter(id=>{const w=ts.includes(id)?'анамнез: тасдиқланган ташхис':md.includes(id)?'мавзу формаси':asosOf(id,c,AB);if(w){TZ._why[id]=w;return true}TZ._noAsos.push(id);return false});TZ._ustBad=(TZ._ustAuto||[]).filter(id=>TZ._noAsos.includes(id))}catch(e){}
  draw();$('#out').scrollIntoView({behavior:'smooth',block:'start'})};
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
  // 4.5.5: AI нинг типик хатолари (Сотволдиева бланкасидан)
  {const sx=String(val('sex')||''),fem=/аёл/.test(sx),age=(()=>{const y=parseInt(val('byear'));return y?new Date().getFullYear()-y:null})();
   const tx=(typeof symText==='function'?symText():'').toLowerCase(),bp=String(val('bp')||'').match(/(\d{2,3})\s*\/\s*(\d{2,3})/),sbp=bp?+bp[1]:null;
   const T=num('testo');
   if(fem&&T!=null&&T>=0.3&&T<=2.6&&/E28\.3|гипотестостерон|тестостерон паст/i.test(dxt))W.push(`⛔ Тестостерон ${String(T).replace('.',',')} нмоль/л — аёлда НОРМА (0,3–2,6). «Гипотестостеронемия» ташхиси ва гипофиз МРТ асоссиз; E28.3 — бу тухумдонлар етишмовчилиги коди. Олиб ташланг`);
   if(has(/цианокобаламин|B12|витамин в12/i)&&/укол|ампул|мушак/i.test(D.map(d=>(d.qanday||'')+' '+(d.tur||'')).join(' '))&&num('b12')==null&&!(num('mcv')>100))W.push('B12 уколи: B12 таҳлили йўқ, MCV нормал — кўрсатма тасдиқланмаган. Аввал B12 топширилсин');
   const mg=(String(val('other')||'').match(/магний[^:\d\n]{0,10}:?\s*(\d+[.,]?\d*)/i)||[])[1];
   if(has(/магний|magne/i)&&mg&&+mg.replace(',','.')>=0.66)W.push(`Магний ${mg} ммоль/л — норма; магний препарати учун кўрсатма йўқ`);
   if(/(тери|юз|қўл)[^.;]{0,15}(қорай|корай)|гиперпигмент/.test(tx)&&(/ҳолсиз|холсиз/.test(tx)||(sbp&&sbp<100))&&!/E27|буйрак усти|Аддисон|кортизол/i.test(dxt+' '+JSON.stringify(r.kerak||[])+' '+JSON.stringify(r.tekshiruv||[])))W.push(`⛔ Тери қорайиши + ҳолсизлик${sbp&&sbp<100?' + босим '+val('bp'):''} — жавоби йўқ. Анемия терини ОҚАРТИРАДИ, қорайтирмайди: буйрак усти етишмовчилиги (Аддисон) истисно қилинсин — эрталабки кортизол ва АКТГ`);
   if(sbp&&sbp<100&&!/гипотон|I95/i.test(dxt))W.push(`Босим ${val('bp')} — гипотония баҳоланмаган (сабаби: анемия, суюқлик кам, буйрак усти)`);
   if(fem&&age!=null&&age<45&&/тухумдон гормонлари табиий|қизиб кетиш|климакс|менопауза/i.test(JSON.stringify(r)))W.push(`${age} ёшли аёлга климакс/менопауза матни — асоссиз; цикл бузилишида: пролактин, ХГЧ, ФСГ`);
   if(fem&&/цикл[^.;]{0,20}(мунтазам эмас|бузил)|ҳайз[^.;]{0,20}бузил/.test(tx)&&!/пролактин/i.test(JSON.stringify(r)))W.push('Цикл бузилиши — пролактин, ХГЧ (ҳомиладорлик тести), ФСГ сўралмаган');
   if(/D50/.test(dxt)&&fem&&!/ҳайз миқдори|кўп қон|гинеколог|ахлатда яширин|колоноскоп|ФГДС/i.test(JSON.stringify(r)))W.push('Темир танқислиги сабаби кўрсатилмаган: аёлда ҳайз миқдори сўралсин; ахлатда яширин қон/ФГДС (ошқозон-ичак)')}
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
  /* 5.19.2 */try{const sx=val('sex')==='аёл',T2=NRM(String(symText())).toLowerCase(),plan=/(фарзанд|хомиладор|турмуш|уйлан|келин)/.test(T2),kont=/контрацеп|кок\b|ярина|джес|спираль/.test(T2);
   if(sx&&plan&&!kont&&has(/спиронолактон|верошпирон|финастерид/i))W.push('⛔ Спиронолактон/финастерид — фарзанд режаси бор аёлга контрацепциясиз ёзилмайди (ўғил ҳомилада жинсий аъзолар шаклланиши бузилади)');
   if(sx&&plan&&!kont&&has(/статин|аторвастатин|розувастатин|семаглут|оземпик|тирзепат|периндоприл|лизиноприл|эналаприл|лозартан|валсартан/i))W.push('⛔ Фарзанд режаси: статин, ГПП-1, иАПФ/сартан — ҳомиладорликда мумкин эмас (контрацепция ёки бошқа дори)');
   const kt=otherNum(/кетон[^:\d\n]{0,20}:?\s*(\d+[.,]?\d*)/i);if(kt!=null&&kt>=1&&has(/дапаглифлозин|форсига|эмпаглифлозин|джардинс|диампа|дапамет|ксигдуо|синджарди/i))W.push('⛔ Сийдикда кетон — иНГЛТ2 берилмайди (эугликемик кетоацидоз)');
   const bp=String(val('bp')||'').match(/(\d{2,3})\s*\/\s*(\d{2,3})/);if(bp&&+bp[1]<110&&has(/периндоприл|лизиноприл|диротон|эналаприл|лозартан|валсартан|амлодипин|амлесса|нолипрел|индапамид/i))W.push(`Босим ${bp[1]}/${bp[2]} — янги босим дориси ҳозир бошланмайди`);
   if(dx.some(x=>/ПКОС|поликист|полицист/i.test(x.t))&&!/дастлабки/i.test(dxt)&&!/17-?ОН|17-гидрокси/i.test(JSON.stringify(r)))W.push('ПКОС тасдиқланган деб қўйилган, лекин ТТГ / 17-ОН-прогестерон истисно қилинмаган — «Дастлабки» бўлиши керак')}catch(e){}
  if(FIX.length)W.push('Автоматик тузатилди: '+FIX.join('; '));
  // 3) Хавф белгилари бланкада икки марта чиқмасин — эслатманинг «Дарҳол қўнғироқ қилинг» бўлимига қўшилади
  if(window.buildMemo&&dx.length&&r.xavf&&r.xavf.length){r.xavf_ai=r.xavf;r.xavf=[]}
  if(W.length)r.ogoh=[...W,...(r.ogoh||[])];}catch(e){}return r};
function checkGlobal_ai(dx,r){const W=T.checkGlobal({tashxislar:dx.map(x=>({matn:x.t,mkb:x.icd||''})),dorilar:(r.dori||[]).map(d=>({nomi:(d.inn||'')+' '+(d.savdo||'')}))},ctx(),{});
  return W.map(w=>(w.daraja==='red'?'⛔ ':'')+w.matn)}
})();
/* ===== 5.9: Анамнезда «✅ Аввалдан даволанади» тугмалари — «Тасдиқланган ташхис: …» қаторини қўшади.
   Сервер: window.TASDIQ_TARGET = «Мавжуд касалликлар ва ҳозир қабул қилаётган дорилари» майдони селектори. ===== */
(function(){function mountT(){const ta=document.querySelector(window.TASDIQ_TARGET||'textarea[name="complaint"]');if(window.GARMONIK_TASDIQ||!ta||document.getElementById('tasdiqBox'))return;
  const box=document.createElement('div');box.id='tasdiqBox';box.style.cssText='margin:6px 0 8px;padding:6px 8px;border:1px dashed var(--line,#cfd8d3);border-radius:8px;font-size:13px';
  box.innerHTML=`<div style="font-weight:700;color:var(--brand,#0B6B4A);margin-bottom:4px">✅ Аввалдан даволанади (тасдиқланган ташхис) <span style="font-weight:400;color:#667">— босинг, «…» ни тўлдиринг. Янги шикоят шу касаллик фонида дифференциал қилинади</span></div>`+
    (window.TEZ_TASDIQ||[]).map(([n,t])=>`<button type="button" data-tasdiq="${t.replace(/"/g,'&quot;')}" style="margin:2px 4px 2px 0;padding:3px 9px;border-radius:14px;border:1px solid var(--line,#cfd8d3);background:#fff;cursor:pointer">${n}</button>`).join('');
  const anc=document.getElementById('anamBox');const after=(window.TASDIQ_TARGET?ta:(anc&&anc.parentNode===ta.parentNode?anc:ta));after.insertAdjacentElement('afterend',box);
  box.querySelectorAll('[data-tasdiq]').forEach(b=>b.onclick=()=>{const line='Тасдиқланган ташхис: '+b.dataset.tasdiq;const v=ta.value.replace(/\s+$/,'');/* 5.9.4: қатор аввал қўшилган бўлса ҳам дори тугмалари чиқаверади */{const N0=x=>String(x).toLowerCase().replace(/[ўЎ]/g,'у').replace(/[қҚ]/g,'к').replace(/[ғҒ]/g,'г').replace(/[ҳҲ]/g,'х');if(!N0(v).includes(N0(line.split(' (')[0])))tzSetVal2(ta,(v?v+'\n':'')+line)}b.style.background='#E8F5EE';ta.focus();const i=ta.value.lastIndexOf('…');if(i>0)ta.setSelectionRange(i,i+1);
    const n=b.textContent.trim(),dl=(window.TEZ_TASDIQ_D||{})[n];let row=box.querySelector('#tasdiqDori');if(!row){row=document.createElement('div');row.id='tasdiqDori';row.style.cssText='margin-top:6px;padding-top:4px;border-top:1px dashed #cfd8d3';box.appendChild(row)}
    if(dl){row.innerHTML=`<span style="font-weight:700;color:var(--brand,#0B6B4A)">💊 ${n} — дори номи (тўғри ёзилади):</span> `+dl.map(d=>`<button type="button" data-tdori="${d.replace(/"/g,'&quot;')}" style="margin:2px 4px 2px 0;padding:2px 8px;border-radius:12px;border:1px solid #b6d4c4;background:#f4faf7;cursor:pointer;font-size:12.5px">${d}</button>`).join('');
      row.querySelectorAll('[data-tdori]').forEach(x=>x.onclick=()=>{const v=ta.value.replace(/\s+$/,'');tzSetVal2(ta,v+(/[:(]$/.test(v)?' ':'; ')+x.dataset.tdori);x.style.background='#d9efe3';ta.focus();const k=ta.value.lastIndexOf('…');if(k>0)ta.setSelectionRange(k,k+1)})}})}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(mountT,50));else setTimeout(mountT,50)})();

/* 5.15: нормалар муҳаррири (garmonik: клиника базасида сақланади — window.TEZ_NORMS_SAVE; фақат Тезкор ҳақиқатан ишлатадиган нормалар) */
const NORM_USED=['alp','lh','fsh','ft4','ft3','calc_f','calc_m','testo'];
const NA=s=>String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
document.addEventListener('click',e=>{const t=e.target;if(!t)return;
  const msg=x=>{const m=document.getElementById('tzNormMsg');if(m)m.textContent=x};
  if(t.id==='tzNorm'){const o=document.getElementById('tzNormOut');if(!o)return;if(o.innerHTML){o.innerHTML='';return}
    const u=window.TEZ_NORMS||{};const val=(k,i)=>u[k]&&u[k][i]!=null?String(u[k][i]).replace('.',','):'';
    const inp=(k,i,d)=>d==null&&!val(k,i)?'<span class="hint">—</span>':`<input data-nk="${NA(k)}" data-ni="${i}" value="${NA(val(k,i))}" placeholder="${d==null?'':NA(String(d).replace('.',','))}" inputmode="decimal" aria-label="${NA(k)} ${i?'юқори':'пастки'}" style="width:80px">`;
    o.innerHTML=`<div class="tzNormBox" style="border:1px solid #ccc;border-radius:10px;padding:8px 10px;margin:6px 0;font-size:13px"><b>Лаборатория нормалари</b> <span class="hint">— клиника учун умумий (базада). Бўш майдон — одатий (кулранг рақам). Фақат бош шифокор ўзгартиради</span>
      <table style="margin-top:6px;border-collapse:collapse">${NORM_DEF.filter(x=>NORM_USED.includes(x[0])).map(([k,n,un,lo,hi])=>`<tr><td style="padding:2px 8px 2px 0">${NA(n)}, ${NA(un)}</td><td>пастки ${inp(k,0,lo)}</td><td style="padding-left:8px">юқори ${inp(k,1,hi)}</td></tr>`).join('')}</table>
      <div style="margin-top:6px"><button type="button" id="tzNormSave">Сақлаш</button> <button type="button" id="tzNormReset">Одатийга қайтариш</button> <span id="tzNormMsg" class="hint" role="status"></span></div></div>`}
  const save=u=>{if(typeof window.TEZ_NORMS_SAVE!=='function'){msg('Сақлаб бўлмади: сервер уланмаган');return}
    msg('Сақланмоқда…');Promise.resolve(window.TEZ_NORMS_SAVE(u)).then(()=>{window.TEZ_NORMS=u;msg('✓ Базага сақланди — Тезкорни қайта босинг')},er=>msg('Сақланмади: '+((er&&er.message)||er)))};
  if(t.id==='tzNormSave'){const u={};let bad='';
    document.querySelectorAll('[data-nk]').forEach(x=>{const v=x.value.trim().replace(',','.');if(v==='')return;const k=x.dataset.nk,i=+x.dataset.ni;
      if(!/^\d+(\.\d+)?$/.test(v)){bad=bad||'Нотўғри рақам: «'+x.value+'»';return}(u[k]=u[k]||[null,null])[i]=v});
    Object.keys(u).forEach(k=>{const [lo,hi]=u[k];if(lo!=null&&hi!=null&&+lo>+hi){const d=NORM_DEF.find(x=>x[0]===k);bad=bad||((d?d[1]:k)+': пастки чегара юқорисидан катта')}});
    if(bad){msg(bad);return}save(u)}
  if(t.id==='tzNormReset'){document.querySelectorAll('[data-nk]').forEach(x=>x.value='');save({})}});
window.TEZ_NORM=NORM;
