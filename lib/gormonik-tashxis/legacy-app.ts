// @ts-nocheck
/* eslint-disable */
/**
 * Gormonik Plus — «Ташхис ва даво» dastur mantiqi.
 *
 * Gormonik_Tashxis/src/tashxis_template.html dagi asl JavaScript — o‘zgartirilmagan holda
 * (faqat window.claude o‘rniga server API adapteri va claude.ai matnlari almashtirilgan).
 * Asl dastur bilan bir xil ishlashi uchun mantiq qayta yozilmagan.
 *
 * Qayta yig‘ish: python scripts/gormonik-tashxis/build-legacy.py Gormonik_Tashxis/src/tashxis_template.html lib/gormonik-tashxis/legacy-app.ts
 *
 * - `document` — faqat komponent ildizi (root) ichida qidiradi, sahifaning boshqa qismlariga tegmaydi;
 * - barcha addEventListener lar AbortSignal bilan — komponent yopilganda tozalanadi.
 */
import type { TashxisClaude } from './client-adapter';
import type { LegacyBridge } from './bridge';

export type LabOrderPayload = {
  patient_name: string; patient_byear: string; complaint: string; objective: string;
  items: { item_id: string; name: string; price: number; why: string; zarur: boolean; prep: string }[];
  total_price: number; preparation: string; initial_thought: string; note: string;
};
export type TashxisEnv = {
  claude: TashxisClaude; HDR: string; PLATE: string;
  /** Tanlangan tahlillarni klinikaning laboratoriya buyurtmalariga (/api/lab-orders) yozadi; foydalanuvchiga xabar qaytaradi. */
  onLabOrder?: (order: LabOrderPayload) => Promise<string | null>;
  /** Dastur yuklangach — holatni olish/tiklash uchun ko‘prik (bemor kartasi, qabullar). */
  onReady?: (bridge: LegacyBridge) => void;
  /** Har bir o‘zgarish (forma, tahlil, reja) — avtomatik saqlash uchun. */
  onChange?: (why: string) => void;
  /** «Режани тасдиқлаш» tugmasi. */
  onApprove?: () => void;
  /** Yuklangan tahlil fayllari (PDF, rasm) — bemor kartasiga asl nusxa sifatida. */
  onFiles?: (files: File[]) => void;
  /** Bemor kartasida ochiq bemor (stationar varaqalari shu bemorga bog‘lanadi). */
  getPatient?: () => { id: string; name: string } | null;
};

function scopedDocument(root: HTMLElement) {
  const real = window.document;
  return {
    querySelector: (s: string) => root.querySelector(s),
    querySelectorAll: (s: string) => root.querySelectorAll(s),
    getElementById: (id: string) => root.querySelector('#' + CSS.escape(id)),
    addEventListener: (...a) => real.addEventListener(...a),
    removeEventListener: (...a) => real.removeEventListener(...a),
    createElement: (t: string) => real.createElement(t),
    execCommand: (...a) => real.execCommand(...a),
    get body() { return real.body; },
  };
}

export function mountTashxis(root: HTMLElement, env: TashxisEnv): () => void {
  const ac = new AbortController();
  const signal = ac.signal;
  const document = scopedDocument(root);
  const claude = env.claude;
  const nativeAdd = EventTarget.prototype.addEventListener;
  EventTarget.prototype.addEventListener = function (type, listener, options) {
    const opts = options && typeof options === 'object' ? { ...options, signal } : { capture: !!options, signal };
    return nativeAdd.call(this, type, listener, opts);
  };
  try {
/* ======================= asl kod boshlanishi ======================= */
const HDR=env.HDR;
const PLATE=env.PLATE;
const $=s=>document.querySelector(s);
/* Икки марта босиб тасдиқлаш — браузер ойнали сўровлари ўрнига (айрим муҳитларда блокланади, функция жимгина тўхтайди) */
function armed(btn,label){if(!btn)return true;if(btn.dataset.armed==='1'){clearTimeout(btn._armT);btn.dataset.armed='';if(btn._armTxt!=null)btn.textContent=btn._armTxt;return true}
  btn.dataset.armed='1';btn._armTxt=btn.textContent;btn.textContent=label||'Ростдан?';btn._armT=setTimeout(()=>{btn.dataset.armed='';btn.textContent=btn._armTxt},3000);return false}
const F=$('#f');
/* Next.js qobig'i: bemor kartasi (qabullar), avtomatik saqlash, Word nusxalari */
const ENV=(typeof env!=='undefined'&&env)||{};
let CTX={mode:'first',history:''},RESTORING=false;
function changed(why){if(RESTORING)return;try{ENV.onChange&&ENV.onChange(why||'form')}catch(e){}}
const SIGNS=[['sg_eye','кўз остида шиш'],['sg_face','юзда шиш'],['sg_hands','қўлларда шиш'],['sg_legs','оёқларда шиш'],['sg_skin','теридаги ўзгаришлар'],['sg_thyroid','қалқонсимон бездаги ўзгаришлар']];
const signsOn=()=>SIGNS.filter(([n])=>F.elements[n]&&F.elements[n].checked).map(x=>x[1]);
let STAT_SHOW=null; /* «Стационар» таби очилганда сақланган варақаларни янгилайди */
let user=null, VIDEOS={}, sample=null, dl=null, db=null, maxImgs=5, DRUGS=[], R=null, busy=false, ctl=null;
const EMPTY='<div class="empty"><b>Бланка шу ерда тайёрланади</b>Таҳлилни юкланг ёки маълумотни киритиб, «Ташхис ва давони тузиш» ни босинг.</div>';
$('#out').innerHTML=EMPTY;

/* tabs */
document.querySelectorAll('header .tabs button').forEach(b=>b.onclick=()=>{
  document.querySelectorAll('header .tabs button').forEach(x=>x.setAttribute('aria-selected',x===b));
  ['pat','drugs','sets','lab','exam','rev','stat'].forEach(t=>$('#'+t).hidden=b.dataset.tab!==t);
  if(b.dataset.tab==='rev')loadReview();
  if(b.dataset.tab==='stat'&&STAT_SHOW)STAT_SHOW();
});

(async()=>{
  try{ if(claude){
    sample=await claude.use('sample');
    if(sample){const l=await sample.limits().catch(()=>null); if(l&&l.images&&l.images.maxCount)maxImgs=l.images.maxCount;}
    dl=await claude.use('downloads');
    user=await claude.use('user');
    db=await claude.use('db'); if(db){ subscribeDrugs(); loadSettings(); if(user&&user.canEdit&&user.canEdit())$('#revTab').hidden=false; } else $('#d_msg').textContent='Рўйхат юкланмади — серверга уланиб бўлмади.';
  }}catch(e){}
  if(!sample){$('#go').disabled=true;$('#pick').disabled=true;$('#status').textContent='AI уланмаган — серверда ANTHROPIC_API_KEY созланг.'}
})();

try{const d=localStorage.getItem('gp_doctor');if(d)F.elements.doctor.value=d}catch(e){}
F.elements.doctor.addEventListener('change',()=>{try{localStorage.setItem('gp_doctor',F.elements.doctor.value.trim())}catch(e){}});
const val=n=>{const e=F.elements[n];return e?String(e.value).trim():''};
const num=n=>{const v=val(n).replace(',','.');return v===''?null:parseFloat(v)};
const esc=s=>String(s??'').replace(/[&<>"]/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[m]));
F.addEventListener('input',e=>{e.target.classList&&e.target.classList.remove('ff');renderCalc();renderAlerts();changed('form')});

function ageNow(){const a=num('age');if(a)return a;const y=num('byear');return y?new Date().getFullYear()-y:null}
function egfr(){const cr=num('cr'),age=ageNow(),sex=val('sex');if(!(cr&&age&&sex))return null;const s=cr/88.4,f=sex==='аёл',k=f?0.7:0.9,a=f?-0.241:-0.302;
  return 142*Math.pow(Math.min(s/k,1),a)*Math.pow(Math.max(s/k,1),-1.2)*Math.pow(0.9938,age)*(f?1.012:1)}
function calcs(){
  const c=[];const w=num('weight'),h=num('height');
  if(w&&h)c.push({k:'ТМИ',v:(w/((h/100)**2)).toFixed(1)});
  const g=num('glu'),i=num('ins');if(g&&i)c.push({k:'HOMA-IR',v:(g*i/22.5).toFixed(2)});
  const cp=num('cpep');if(cp!=null)c.push({k:'С-пептид',v:(val('cpepu')==='ng'?cp*0.331:cp).toFixed(2)+' нмоль/л'});
  const e=egfr();if(e)c.push({k:'КФТ (CKD-EPI 2021)',v:Math.round(e)+' мл/дақ/1,73м²'});
  const ag=ageNow(),al=num('alt'),as=num('ast'),pl=num('plt');if(ag&&al&&as&&pl){const f4=ag*as/(pl*Math.sqrt(al));c.push({k:'FIB-4',v:f4.toFixed(2)+(f4<1.3?' (фиброз эҳтимоли паст)':f4>2.67?' (юқори — эластография)':' (оралиқ — эластография)')})}
  return c;
}
function renderCalc(){$('#calc').innerHTML=calcs().map(x=>`<span class="pill">${x.k}: <b>${x.v}</b></span>`).join('')}

/* ---------- қатъий қоидалар: хавф ва дори хавфсизлиги ---------- */
/* ---------- дори курси муддати: олдинги қабуллар (бемор картаси, сервер) — асл дастурдаги архив ўрнига ---------- */
let VISITS=[]; /* [{at, dori:[{inn}]}] — эскидан янгига, setMode({visits}) орқали */
const etxt=x=>typeof x==='string'?x:x&&typeof x==='object'?(x.oldin!=null?`${x.oldin||''} → ${x.orniga||''}`:[x.hafta?x.hafta+'-ҳафта':x.vaqt,x.reja||x.ish||x.dorilar].filter(Boolean).join(' — ')):'';
function courseAlerts(){const out=[];if(!VISITS.length||!DRUGS.length)return out;
  const per=parseInt(val('period'))||0;
  for(const d of DRUGS.filter(x=>x.maxm)){const key=nrm(d.inn).split(' ')[0];if(!key)continue;
    let first=null;for(let i=VISITS.length-1;i>=0;i--){if((VISITS[i].dori||[]).some(x=>nrm(x.inn).includes(key)))first=VISITS[i].at;else break}
    if(!first)continue;const m=(Date.now()-new Date(first))/2629800000;
    if(m>=d.maxm)out.push({lvl:'red',t:`${d.inn}: ${m.toFixed(1)} ойдан бери (макс. ${d.maxm} ой) — алмаштиринг ёки тўхтатинг.`});
    else if(m+per>d.maxm)out.push({lvl:'amber',t:`${d.inn}: ${m.toFixed(1)} ой ичилган, шу режа билан макс. ${d.maxm} ойдан ошади.`})}
  return out}
/* ---------- эслатма: дорига ва ташхисга хос қатъий қоидалар ---------- */
function memoExtras(r){const out=[];const t=(r.dori||[]).map(d=>(d.inn||'')+' '+(d.savdo||'')).join(' ').toLowerCase();
  const dx=[r.asosiy,...(r.asorat||[]),...(r.yondosh||[])].map(x=>(x&&(x.t+' '+x.icd))||'').join(' ').toLowerCase();
  if(/дапаглифлозин|эмпаглифлозин|дапамет|форсига|джардинс|ксигдуо/.test(t))out.push('Касал бўлсангиз (қусиш, ич кетиш, иситма, овқат емасангиз) — ДапаМет/дапаглифлозинни шу кунлари ичманг ва шифокорга қўнғироқ қилинг. Кунига 1,5–2 л сув ичинг, жинсий аъзо гигиенасига эътибор беринг.');
  if(/гликлазид|глимепирид|глибенкламид|диабетон|амарил|инсулин|гларгин|деглудек|аспарт|лизпро|новорапид|лантус|тресиба/.test(t))out.push('Қанд 4 дан паст бўлса: 3 бўлак қанд ёки 150 мл ширин шарбат → 15 дақиқадан кейин қайта ўлчанг → ҳали паст бўлса такрорланг. Ёнингизда доим қанд олиб юринг.');
  if(/семаглутид|оземпик|лираглутид|виктоза|саксенда|дулаглутид|трулисити/.test(t))out.push('Семаглутид кунларида кам-кам ва секин овқатланинг, ёғли ва қовурилган овқатдан қочинг — кўнгил айниш 1–2 ҳафтада ўтади. Қаттиқ қорин оғриғи бўлса — шифокорга.');
  if(/метформин|глюкофаж|сиофор|дапамет|янумет/.test(t))out.push('Метформинни овқат пайтида ёки овқатдан кейин ичинг — ошқозон безовталиги камаяди.');
  if(/статин|аторва|розува|липримар|аторис|крестор/.test(t))out.push('Статинни кечқурун ичинг; мушакларда тушунтириб бўлмайдиган кучли оғриқ бўлса — шифокорга айтинг.');
  if(/левотироксин|эутирокс/.test(t))out.push('Левотироксин — эрталаб оч қоринга, фақат сув билан, нонуштадан 30 дақиқа олдин; кальций ва темирдан 4 соат кейин.');
  if(/e11\.4|e10\.4|нейропат|g63|тўпиқ|e11\.5/.test(dx))out.push('Ҳар куни кечқурун оёқ кафти ва бармоқлар орасини кўздан кечиринг (кўзгу билан). Яланг оёқ юрманг, иссиқ сув ва грелка ишлатманг — куйишни сезмаслигингиз мумкин. Кенг, юмшоқ оёқ кийими.');
  if(/n18|буйрак касаллиги|нефропат/.test(dx))out.push('Туз кунига 1 чой қошиқдан кам. Оғриқ қолдирувчи (диклофенак, ибупрофен) ичманг — буйракка зарар.');
  if(/i10|i11|гипертензия/.test(dx))out.push('Қон босимини эрталаб ва кечқурун ўлчаб, дафтарга ёзинг. Туз — кунига 1 чой қошиқдан кам.');
  return out}
function alertsList(){
  const A=[];const add=(lvl,t)=>A.push({lvl,t});
  const g=num('glu'),k=num('k'),na=num('na'),ca=num('ca'),hb=num('hb'),a1=num('hba1c'),tsh=num('tsh'),ket=num('ket'),hct=num('hct'),e=egfr();
  if(g!=null&&g<3.9)add('red',`Гипогликемия: глюкоза ${g} ммоль/л — сабабини бугун бартараф қилинг.`);
  if(g!=null&&g>15)add('red',`Глюкоза ${g} ммоль/л — кетоацидозни истисно қилинг.`);
  if(ket!=null&&ket>=1.5)add('red',`Кетон ${ket} ммоль/л — кетоацидоз хавфи.`);
  if(k!=null&&k>=6)add('red',`Гиперкалиемия: K ${k} — ЭКГ ва шошилинч даво.`);else if(k!=null&&k>5.5)add('amber',`K ${k} — юқори, назорат.`);
  if(k!=null&&k<3.5)add('amber',`Гипокалиемия: K ${k}.`);
  if(na!=null&&(na>145||na<130))add('amber',`Натрий ${na} ммоль/л — нормадан ташқари.`);
  if(ca!=null&&ca<2.1)add('amber',`Кальций ${ca} — паст (альбумин ва ионлашган Ca ни текширинг).`);
  if(hb!=null&&hb<70)add('red',`Оғир анемия: Hb ${hb} г/л.`);else if(hb!=null&&hb<100)add('amber',`Анемия: Hb ${hb} г/л.`);
  if(e!=null&&e<15)add('red',`КФТ ${Math.round(e)} — буйрак етишмовчилиги (G5): нефролог ва диализга тайёргарлик.`);
  else if(e!=null&&e<30)add('amber',`КФТ ${Math.round(e)} — метформин мумкин эмас, дозаларни мослаштиринг.`);
  if(a1!=null&&a1>10)add('amber',`HbA1c ${a1}% — оғир декомпенсация, инсулин кераклигини баҳоланг.`);
  if(tsh!=null&&(tsh>10||tsh<0.1))add('amber',`ТТГ ${tsh} — сезиларли ўзгариш.`);
  if(hct!=null&&hct>54)add('red',`Гематокрит ${hct}% — тестостерон берилмайди ёки тўхтатилади.`);
  // дори хавфсизлиги
  const txt=(val('plan')+' '+val('complaint')+' '+(R?.dori||[]).map(d=>d.inn+' '+d.savdo).join(' ')).toLowerCase();
  const has=re=>re.test(txt);
  if(e!=null&&e<30&&has(/метформин|глюкофаж|сиофор|дапамет|янумет|галвус мет|ксигдуо/))add('red','Метформин КФТ <30 да қарши кўрсатилган.');
  if(e!=null&&e<20&&has(/дапаглифлозин|эмпаглифлозин|форсига|джардинс/))add('amber','SGLT2 ингибиторини КФТ <20 да бошламанг.');
  if(((e!=null&&e<30)||(g!=null&&g<3.9))&&has(/гликлазид|глимепирид|глибенкламид|диабетон|амарил|манинил/))add('red','Сульфонилмочевина: КФТ паст ёки гипогликемия — тўхтатилсин.');
  if(e!=null&&e<30&&has(/диклофенак|ибупрофен|нимесулид|мелоксикам|кеторол|кетопрофен/))add('red','НЯҚП КФТ <30 да мумкин эмас.');
  if(has(/тадалафил|силденафил|сиалис|виагра/)&&has(/нитроглицерин|нитрат|изосорбид|нитроминт|моночинкве/))add('red','Тадалафил/силденафил + нитрат — ҲАЁТГА ХАВФЛИ.');
  if(has(/тестостерон|омнадрен|сустанон|небидо|андрогель/)&&num('hct')==null)add('amber','Тестостерондан олдин гематокрит ва ПСА керак.');
  if(((num('hba1c')||0)>8||(g||0)>13)&&has(/глюкоза\s*(5|10|40)\s*%|декстроза/))add('amber','Диабет декомпенсацияда глюкоза эритма — натрий хлорид 0,9% га алмаштиринг.');
  if(k!=null&&k>5&&has(/калий хлорид|kcl|панангин|аспаркам/))add('red','K юқори — калий препаратлари мумкин эмас.');
  courseAlerts().forEach(a=>add(a.lvl,a.t));
  const allTxt=(val('plan')+' '+(R?.dori||[]).map(d=>d.inn+' '+d.savdo).join(' ')).toLowerCase();
  for(const [a,b,lvl,t] of IX){if(a.test(allTxt)&&b.test(allTxt))add(lvl,t)}
  doseAlerts().forEach(x=>add('amber',x));
  miss().forEach(t=>add('red',t));
  const alt=num('alt');if(alt!=null&&alt>80)add('amber',`АЛТ ${alt} (нормадан >2 баробар): HBsAg, анти-HCV ва FIB-4 мажбурий; гепатит истисно қилинмагунча «ёғли гепатоз» дастлабки.`);
  const isT2=val('dmtype')==='2-тур'||/E11/.test(R?.asosiy?.icd||'');const acr=num('acr');
  if(isT2&&((acr!=null&&acr>=3)||(e!=null&&e<60))&&!/дапаглифлозин|эмпаглифлозин|форсига|джардинс|дапамет|ксигдуо/.test(allTxt))add('amber','KDIGO/ADA: 2-тур диабет + альбуминурия ёки КФТ <60 — SGLT2 ингибитори тавсия этилади (КФТ ≥20).');
  if((isT2||val('dmtype'))&&num('ldl')==null)add('amber','Липид профили йўқ — диабетда мажбурий.');
  else if(isT2&&(ageNow()||0)>=40&&!/статин|аторва|розува|липримар|крестор/.test(allTxt))add('amber','2-тур диабет, 40 ёшдан катта — статин тавсия этилади (ADA).');
  strengthAlerts().forEach(x=>add('amber',x));
  if(R?.asosiy){const dxs=[R.asosiy,...(R.asorat||[]),...(R.yondosh||[])].map(x=>((x&&x.t)||'')+' '+((x&&x.icd)||'')).join(' ').toLowerCase();
    const all=JSON.stringify(R).toLowerCase();
    if(/товон|яра|l97|e11\.5|тўпиқ/.test(dxs)){
      if(!/юкни камайтир|юк берма|юксизлантир|оффлоуд|ортез|махсус пойабзал|костыл|ҳасса/.test(all)) /* «юк» ёлғиз эмас — «Глюкофаж» ичида ҳам бор */add('amber','Диабетик яра: даво режасида юкни камайтириш (оффлоудинг) йўқ — яра битишининг асосий шарти.');
      if(!/abi|допплер|пульс|артерия/.test(all))add('amber','Диабетик яра: оёқ томирлари баҳоланмаган — пульс ва ABI/допплер (ишемия бўлса даво бошқача).');
      if(!/рентген|остеомиелит|probe/.test(all))add('amber','Диабетик яра: остеомиелитни истисно қилиш — probe-to-bone ва рентген.')}
    if(/e1[0-4]|қандли диабет/.test(dxs)&&!(R.dori||[]).some(d=>/метформин|глиф|глипт|глутид|гликлазид|глимепирид|инсулин|пиоглитазон|дапамет|янумет|галвус|оземпик|акарбоза/i.test((d.inn||'')+' '+(d.savdo||'')))&&!/hba1c/.test(JSON.stringify(R.kerak||[]).toLowerCase()))
      add('amber','Диабет бор, лекин қанд туширувчи даво ёки HbA1c текшируви режада йўқ.')}
  if(R?.dori?.length){const grp={};R.dori.forEach(d=>{const k=nrm(d.inn).split(' ')[0];if(k)(grp[k]=grp[k]||[]).push(d)});
    Object.values(grp).filter(g=>g.length>1).forEach(g=>add('amber',`${g[0].inn}: ${g.length} марта буюрилган (${g.map(d=>d.tur||d.doza).join(' + ')}) — бир вақтда икки шакл керак эмас.`));
    R.dori.forEach(d=>{if(/рух|цинк/i.test(d.inn)){const mg=parseFloat((String(d.doza).replace(',','.').match(/([\d.]+)\s*мг/)||[])[1]);if(mg>40)add('amber',`Рух ${mg} мг/кун — хавфсиз чегарадан (40 мг) юқори, мис етишмовчилиги хавфи.`)}});
    const t=num('testo');if(t!=null&&t>=12&&R.dori.some(d=>d.bad&&/тестостерон/i.test(d.nima||'')))add('amber',`Тестостерон ${t} нмоль/л — нормада; «тестостерон учун» БАД кераксиз.`);
    if(R.dori.length>7)add('amber',`${R.dori.length} та препарат — полипрагмазия. Асосий давони қолдириб, қўшимчаларни қисқартиринг.`)}
  const rem=remission();if(rem)add('amber',rem);
  /* анамнез: қатъий қоидалар (сунъий интеллектсиз) */
  const anTxt=(val('plan')+' '+(R?.dori||[]).map(d=>d.inn+' '+(d.savdo||'')).join(' ')).toLowerCase();
  const hyp=val('an_hypo'),fert=val('an_fert'),sexF=val('sex')==='аёл';
  if(/ҳафтада|оғир/.test(hyp)&&/гликлазид|глимепирид|глибенкламид|диабетон|амарил|инсулин/.test(anTxt))
    add('red','Гипогликемия анамнезда тез-тез ёки оғир — сульфонилмочевина/инсулин дозасини камайтиринг, мақсадли HbA1c ни юмшатинг (7,5–8%).');
  if(/бор|ҳомиладор/.test(fert)&&sexF&&/статин|аторва|розува|лозартан|валсартан|телмисартан|периндоприл|эналаприл|дапаглифлозин|эмпаглифлозин|семаглутид|лираглутид|тиамазол/.test(anTxt))
    add('red','Ҳомиладорлик ёки режаси: статин, иАПФ/сартан, SGLT2, ГПП-1 (2 ой олдин тўхтатилади) мумкин эмас; тиамазол ўрнига 1-триместрда ПТУ.');
  if(fert==='эмизяпти'&&/семаглутид|лираглутид|дапаглифлозин|эмпаглифлозин|статин|аторва|розува/.test(anTxt))
    add('red','Эмизиш даврида ГПП-1, SGLT2 ва статинлар тавсия этилмайди.');
  if(/бор/.test(fert)&&!sexF&&/тестостерон|омнадрен|сустанон|небидо|андрогель/.test(anTxt))
    add('red','Эркакда фарзанд режаси бор — тестостерон сперматогенезни тўхтатади: ХГЧ ёки кломифен.');
  if(val('an_smoke')==='чекади')add('amber','Чекади — юрак-қон томир хавфи юқори: чекишни ташлаш режаси бланкага қўшилсин.');
  if(val('an_alc')==='мунтазам'&&/метформин|глюкофаж|сиофор/.test(anTxt))add('amber','Мунтазам алкоголь + метформин — лактат ацидоз ва гипогликемия хавфи.');
  if(/инфаркт|инсульт|стент|шунт/i.test(val('an_events')))add('amber','Анамнезда юрак-қон томир ҳодисаси: SGLT2/ГПП-1 (исботланган фойда) ва юқори интенсивли статин.');
  return A;
}
function renderAlerts(){$('#alerts').innerHTML=alertsList().map(a=>`<div class="al ${a.lvl}">${a.lvl==='red'?'⚠':'•'} <span>${esc(a.t)}</span></div>`).join('')}

/* ---------- дорилар рўйхати ---------- */
function subscribeDrugs(){
  const t=setTimeout(()=>{if(!DRUGS.length)$('#d_msg').textContent='Рўйхат ҳали бўш ёки юкланмоқда.'},10000);
  db.collection('drugs').onSnapshot(s=>{clearTimeout(t);DRUGS=s.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>(a.group||'').localeCompare(b.group||'')||(a.inn||'').localeCompare(b.inn||''));renderDrugs();renderChips()},
    e=>{clearTimeout(t);$('#d_msg').textContent='Рўйхатни ўқиб бўлмади.'});
}
function renderDrugs(){
  const q=$('#d_q').value.trim().toLowerCase();
  const only=$('#d_only').checked;const L=DRUGS.filter(d=>(!only||d.pharmacy)&&(!q||[d.inn,d.trade,d.group,d.note].join(' ').toLowerCase().includes(q)));
  $('#d_count').textContent=`${L.length} та дори (аптекада: ${DRUGS.filter(d=>d.pharmacy).length})`;
  $('#d_body').innerHTML=L.map(d=>`<tr><td><b>${esc(d.inn)}</b></td><td>${esc(d.trade)}</td><td>${esc(d.dose)}</td><td><input class="maxm" data-mx="${esc(d.id)}" type="number" min="0" value="${d.maxm??''}" style="width:64px;padding:3px 6px"></td><td><input data-md="${esc(d.id)}" type="number" min="0" step="any" value="${d.maxd??''}" style="width:80px;padding:3px 6px"></td><td><button data-ph="${esc(d.id)}" title="Белгини алмаштириш">${d.pharmacy?'✓ бор':'—'}</button></td><td class="g">${esc(d.group)}</td><td class="g">${esc(d.note||'')}</td><td><button data-del="${esc(d.id)}">Ўчириш</button></td></tr>`).join('');
}
$('#d_q').oninput=renderDrugs;
$('#d_body').addEventListener('change',async e=>{const id=e.target.dataset.mx||e.target.dataset.md;if(!id||!db)return;const f=e.target.dataset.mx?'maxm':'maxd';const v=e.target.value.trim();try{await db.collection('drugs').doc(id).update({[f]:v?Number(v):null})}catch(err){$('#d_msg').textContent='Ўзгартиришга рухсат йўқ (фақат муҳаррир).'}});$('#d_only').onchange=renderDrugs;
$('#d_body').onclick=async e=>{const ph=e.target.dataset.ph;if(ph&&db){const d=DRUGS.find(x=>x.id===ph);try{await db.collection('drugs').doc(ph).update({pharmacy:!d.pharmacy})}catch(err){$('#d_msg').textContent='Ўзгартиришга рухсат йўқ.'}return}
  const id=e.target.dataset.del;if(!id||!db)return;if(!armed(e.target,'Ростдан?'))return;
  try{await db.collection('drugs').doc(id).delete()}catch(err){$('#d_msg').textContent='Ўчиришга рухсат йўқ (фақат муҳаррир).'}};
async function addDrug(o){if(!db)return;await db.collection('drugs').add({inn:o.inn,trade:o.trade||'',dose:o.dose||'',group:o.group||'',note:o.note||'',maxm:o.maxm?Number(o.maxm):null,maxd:o.maxd?Number(o.maxd):null})}
$('#d_add').onclick=async()=>{const o={inn:$('#d_inn').value.trim(),trade:$('#d_trade').value.trim(),dose:$('#d_dose').value.trim(),group:$('#d_group').value.trim(),note:$('#d_note').value.trim(),maxm:$('#d_max').value,maxd:$('#d_maxd').value};
  if(!o.inn)return;try{await addDrug(o);['#d_inn','#d_trade','#d_dose','#d_note','#d_max','#d_maxd'].forEach(s=>$(s).value='');$('#d_msg').textContent='Қўшилди: '+o.inn}catch(e){$('#d_msg').textContent='Қўшишга рухсат йўқ (фақат муҳаррир).'}};
$('#d_bulkadd').onclick=async()=>{const lines=$('#d_bulk').value.split('\n').map(l=>l.split(';').map(x=>x.trim())).filter(x=>x[0]);let n=0;
  for(const [inn,trade,dose,group,note,maxm] of lines){try{await addDrug({inn,trade,dose,group,note,maxm});n++}catch(e){break}}
  $('#d_msg').textContent=`${n} та дори қўшилди.`;if(n===lines.length)$('#d_bulk').value=''};
function renderChips(){$('#chips').innerHTML=[...DRUGS.filter(d=>d.pharmacy),...DRUGS.filter(d=>!d.pharmacy)].map(d=>`<button type="button" data-inn="${esc(d.inn)}" title="${esc(d.trade)}">${d.pharmacy?'✓ ':''}${esc(d.inn)}</button>`).join('')}
$('#chips').onclick=e=>{const n=e.target.dataset.inn;if(!n)return;const p=$('#plan');p.value=(p.value.trim()?p.value.trim()+'; ':'')+n;renderAlerts()};

/* ---------- маълумот йиғиш ---------- */
function collect(){
  const L=[];const add=(lab,n,u='')=>{const v=val(n);if(v)L.push(`${lab}: ${v}${u?' '+u:''}`)};
  add('Ф.И.Ш.','name');add('Туғилган йили','byear');const a=ageNow();if(a)L.push('Ёши: '+a);add('Жинси','sex');if(val('preg')==='ҳа')L.push('Ҳомиладор: ҳа');
  add('Вазн','weight','кг');add('Бўй','height','см');add('Бел айланаси','waist','см');add('Қорин айланаси','abd','см');add('Қон босими','bp');add('Пульс','pulse','/дақ');add('Тана ҳарорати','temp','°C');add('Умумий ҳолати','general');{const sg=signsOn();if(sg.length)L.push('Кўрикда аниқланган белгилар: '+sg.join(', '))}add('Объектив кўрик','objective');add('Аллергия','allergy');add('Мавжуд касалликлар','chronic');
  add('Диабет тури (шифокор фикри)','dmtype');add('HbA1c','hba1c','%');add('Глюкоза','glu','ммоль/л');
  if(val('cpep'))L.push(`С-пептид: ${val('cpep')} ${val('cpepu')==='ng'?'нг/мл':'нмоль/л'}`);
  add('Инсулин','ins','мкМЕ/мл');add('ТТГ','tsh','мМЕ/л');add('Гемоглобин','hb','г/л');add('Креатинин','cr','мкмоль/л');
  add('Анти-GAD','gad');add('Кетон','ket','ммоль/л');add('Эркин Т4','ft4','пмоль/л');add('Анти-ТПО','tpo','МЕ/мл');add('Ферритин','ferr','нг/мл');add('MCV','mcv','фл');add('B12','b12','пг/мл');
  add('Калий','k','ммоль/л');add('Натрий','na','ммоль/л');add('Кальций','ca','ммоль/л');add('Фосфор','p','ммоль/л');add('Альбумин/креатинин','acr','мг/ммоль');
  add('ЛПНП','ldl','ммоль/л');add('АЛТ','alt','Б/л');add('АСТ','ast','Б/л');add('Тромбоцитлар','plt','×10⁹/л');add('Тестостерон','testo','нмоль/л');add('Пролактин','prl','мМЕ/л');add('Гематокрит','hct','%');add('D витамин 25-OH','vitd','нг/мл');add('Соч / ҳайз','hair');add('Ёғ массаси (InBody)','pbf','%');add('Скелет мушаги (InBody)','smm','кг');add('Висцерал ёғ даражаси','vfl');
  add('Бошқа натижалар','other');(typeof EXAMS!=='undefined'?EXAMS:[]).forEach(e=>L.push('Инструментал текширув — '+exLine(e)));add('Касаллик давомийлиги','an_dur');add('Касаллик кечиши ва олдинги даво','an_course');add('Гипогликемия анамнези','an_hypo');add('Оғир ҳолатлар анамнезда','an_events');add('Операциялар','an_surg');add('Ирсият','an_fam');add('Чекиш','an_smoke');add('Алкоголь','an_alc');add('Жисмоний фаоллик','an_act');add('Фарзанд режаси / ҳомиладорлик / эмизиш','an_fert');add('Гинекологик анамнез','an_gyn');
  add('Шикоят ва анамнез','complaint');
  add('Қайта кўрик — яхшиланган белгилар','rv_better');add('Қайта кўрик — ўзгармаган белгилар','rv_same');add('Қайта кўрик — кучайган белгилар','rv_worse');add('Қайта кўрик — янги шикоятлар','rv_new');add('Қайта кўрик — дори ножўя таъсирлари','rv_side');add('Давога риоя қилиш','rv_adh');add('Риоя ҳақида изоҳ','rv_adh_note');
  calcs().forEach(x=>L.push(`Ҳисобланган — ${x.k}: ${x.v}`));
  return L;
}

const LABRE=/(HbA1c|АЛТ|АСТ|ТТГ|Hb\b|КФТ|А\/К|ЛПНП|холестерин|глюкоза|креатинин|ферритин|ТМИ|ммоль|мг|г\/л|Б\/л|%)/i;
function cleanDx(t){let s=String(t||'');
  s=s.replace(/\s*\([^()]*\)/g,m=>(/\d/.test(m)||LABRE.test(m)||/УТТ|аниқла|тасдиқла|\?/.test(m))?'':m);
  s=s.replace(/[,;]?\s*мақсадли\s+HbA1c\s*[<>≤≥]?\s*[\d.,]+\s*%?/gi,'');s=s.replace(/[,;]\s*(аниқлаштириш|тасдиқлаш|аниқланиши)\s+керак[^,;]*/gi,'');
  s=s.replace(/\s*[—–]\s*[^—–]*?(учун|сабабли|туфайли|асосида)(?=[\s,.;]|$).*$/i,'');
  s=s.replace(/[,;]\s*[^,;]*?(HbA1c|АЛТ|АСТ|ТТГ|КФТ|А\/К|ЛПНП|Hb)\s*[\d<>≈~=][^,;]*/gi,'');
  s=s.replace(/[,;]\s*(АЛТ|АСТ|ЛПНП|HbA1c|ТТГ)[^,;]*(ошган|юқори|паст|баланд)[^,;]*/gi,'');
  return s.replace(/\s{2,}/g,' ').replace(/\s+([,.;])/g,'$1').replace(/[,;:\s]+$/,'').trim()}
function fixCode(r){const a=r.asosiy;if(!a)return;const m=String(a.icd||'').trim().toUpperCase().match(/^(E1[0-4])\.9$/);if(!m)return;
  const subs=new Set((r.asorat||[]).map(x=>String(x.icd||'').trim().toUpperCase()).filter(c=>c.startsWith(m[1]+'.')).map(c=>c.split('.')[1][0]).filter(d=>/[2-68]/.test(d)));
  if(subs.size>=2)a.icd=m[1]+'.7';else if(subs.size===1)a.icd=m[1]+'.'+[...subs][0]}
function cleanR(r){if(!r)return r;fixCode(r);if(r.asosiy){const o=String(r.asosiy.t||'');const tg=(o.match(/мақсадли\s+HbA1c\s*([<>≤≥]\s*[\d.,]+\s*%)/i)||[])[1];r.asosiy.t=cleanDx(o);
    const a1=val('hba1c');if(a1&&/^(E1[0-4]|O24|R73)/i.test(String(r.asosiy.icd||'').trim())){const mt=(r.maqsad||[]).find(m=>/HbA1c/i.test(m.k||''));const tg2=tg||((mt&&String(mt.target||'').match(/[<>≤≥]\s*[\d.,]+\s*%/)||[])[0]);r.asosiy.t+=`, мақсадли HbA1c ${(tg2||'<7,0%').replace(/\s+/g,'').replace('.',',')} (HbA1c ${a1.replace('.',',')}%)`}}['asorat','yondosh'].forEach(k=>{if(Array.isArray(r[k]))r[k]=r[k].map(x=>({...x,t:cleanDx(x.t)})).filter(x=>x.t)});return r}
const RULES=`Сен Гормоник Плюс клиникасининг тажрибали эндокринологисан. Шифокор маълумотлари асосида бемор бланкаси учун ташхис ва давони ўзбек тилида, кирилл ёзувида тузасан.
ТАШХИС:
- Фақат берилган маълумотга таян, йўқ нарсани ўйлаб топма. Маълумот етарли бўлмаса, ташхис бошига «Дастлабки:» деб ёз ва "kerak" га нимани текшириш кераклигини ёз.
- Фақат ЖССТ МКБ-10 кодлари (масалан E11.6, E11.2, N18.5, D63.8, E03.9, E66.0). Беш белгили ICD-10-CM кодлари (E11.649, E83.51 каби) ТАҚИҚЛАНГАН.
- Асоратлари бор диабетда асосий ташхисга «.9» (асоратсиз) коди қўйилмайди: битта асорат — E11.2/E11.4/E11.5/E11.6, бир нечта — E11.7.
- ТАШХИС ФАҚАТ НОМ ВА КОД: "asosiy", "asorat", "yondosh" — фақат касаллик номи, тури, босқичи/даражаси (I–III, G1–G5/A1–A3, TI-RADS), компенсация ҳолати сўз билан (компенсация / субкомпенсация / декомпенсация). ТАҚИҚЛАНГАН: таҳлил қийматлари ва рақамлари (HbA1c, АЛТ, холестерин, КФТ ва ҳ.к.), мақсадли кўрсаткичлар, қавс ичидаги изоҳлар, сабаб ва асослар («... юқори бўлгани учун», «... сабабли», «УТТ бўйича»), «аниқлаштириш керак». Асослар ва текширувлар — фақат "kerak" ва "maqsad" га.
- ИСТИСНО: диабетда "asosiy" охирида «мақсадли HbA1c <X% (HbA1c Y%)» қолади — бу ягона рухсат этилган рақам.
- "asosiy" — 20 сўздан кам.
- Ҳар бир асорат ва йўлдош касаллик — 12 сўздан кам, коди билан; таҳлил рақамларини қавсга ёзма. СБК босқичи: G1–G5, A1–A3.
- Сурункали ташхис БИТТА таҳлил ёки БИТТА УТТ белгисига асосланмайди: альбуминурия (А/К) 3–6 ой ичида 2 марта тасдиқланмагунча «Альбуминурия, тасдиқлаш керак» (СБК эмас); УТТ даги ноаниқ белгилар (диффуз ўзгариш, «...белгилари», «?» билан) ташхис эмас — фақат «kerak» га; простатит — фақат симптомлар бўлса.
- Объектив маълумот (вазн, бўй, АБ) берилмаган бўлса: семизлик ва артериал гипертензия ташхиси ҚЎЙИЛМАЙДИ, антигипертензив дори БУЮРИЛМАЙДИ — «kerak» га «вазн, бўй, АБ ўлчаш» ёзилади.
- АЛТ ёки АСТ нормадан >2 баробар: HBsAg ва анти-HCV натижаси бўлмаса, «ёғли гепатоз» олдига «Дастлабки:» ва «kerak» га HBsAg, анти-HCV, FIB-4.
- Диабет тури: С-пептид <0,2 нмоль/л — 1-тур эҳтимоли; 0,2–0,6 — оралиқ; >0,6 — 2-тур эҳтимоли; анти-GAD мусбат, >30 ёш, бошида инсулинсиз — LADA.
БОСҚИЧ ("bosqich"): асосий касалликнинг босқичи ва оғирлик даражаси — битта қисқа жумла (масалан «Субкомпенсация, ўрта оғир даража»); маълумот етарли бўлмаса «аниқланмаган».
ХАВФ ОМИЛЛАРИ ("xavf_omil"): 2–5 та, фақат маълумотда борлари (семизлик, гиподинамия, ирсият, чекиш, АГ, дислипидемия ва ҳ.к.), ҳар бири 5 сўздан кам.
МАҚСАДЛАР ("maqsad", 3–5 қатор): шифокор мақсадини ҳисобга ол; HbA1c, вазн, қон босими ва асосий муаммо бўйича кўрсаткич: ҳозир → 3–6 ойлик мақсад → бу нима беради (5 сўз). КФТ паст ёки гипогликемия бўлса, HbA1c мақсади 7,5–8,0%.
АНАМНЕЗ: касаллик давомийлиги, олдинги даво ва унинг самарасини ҳисобга ол — самарасиз бўлган дорини такрорлама, ножўя таъсир берганини буюрма. Гипогликемия анамнези бўлса — гипогликемия чақирувчи дорилардан қоч ва HbA1c мақсадини юмшат. Ҳомиладорлик, эмизиш ёки фарзанд режаси бўлса — тератоген ва қарши кўрсатилган дориларни буюрма. Ирсият ва юрак-қон томир ҳодисалари хавф баҳосига киради. Чекиш ва алкоголь бўлса — "eslatma.maxsus" га аниқ тавсия.
ДАВО ("dori"):
- Шифокор кўрсатган этапларга АНИҚ амал қил, уларга доза, қабул тартиби ва муддатни қўш. Этап хавфли бўлса, ўзгартирма — "ogoh" га огоҳлантириш ёз. Шифокор этап бермаса, стандарт давони ўзинг туз.
- Аввал «[АПТЕКАДА]» белгили дорилардан танла (клиника аптекасида сотилади), савдо номини ўшандан ол. Аптекада мос дори бўлмаса — рўйхатдаги бошқа дори ёки стандарт дорини ёз ва "taklif" га «Аптекада йўқ: [дори] — нима учун керак» деб ёз. Аптекада бор аналогни сабабсиз алмаштирма.
- Укол ва томчилар ("tur": "укол" ёки "томчи"): эритувчи ва ҳажми, юбориш йўли (вена ичига томчилаб / оқимда / мушак ичига), тезлиги (томчи/дақиқа ёки дақиқа), курс кунлари. Препаратларни бир флаконда аралаштириш мумкинлигини (физик-кимёвий мослик) текшир; мос бўлмаса "ogoh" га ёз. Бемор ҳолатида қарши кўрсатма бўлса (шу жумладан шифокор изоҳидаги), "ogoh" га ёз. Диабетда глюкоза эритувчидан қоч, натрий хлорид 0,9% афзал. Таблеткалар учун "tur": "таблетка".
- Доза ФАҚАТ «ДОРИЛАР РЎЙХАТИ» даги мавжуд таблетка/ампула кучларидан (масалан телмисартан 20/40/80 мг — 30 мг йўқ); ярим таблетка мумкин.
- Бир дорини бир вақтда икки шаклда буюрма (масалан тиоктик кислота томчи курси пайтида таблеткаси йўқ — томчидан кейин). БАД — фақат аниқ кўрсатма ёки тасдиқланган етишмовчилик бўлса (тестостерон нормал бўлса — «тестостерон учун» БАД йўқ); рух кунига ≤40 мг. Жами препаратлар 7 тадан кўп бўлмасин — асосий даво устун.
- Диабетик товон ва ярада (IWGDF 2023): даво режасида АЛБАТТА — юкни камайтириш (оффлоудинг: ярали оёққа юк бермаслик, махсус пойабзал/ортез), ярани тозалаш ва боғлов, «kerak» га — оёқ артериялари пульси ва ABI/допплер, probe-to-bone ва рентген (остеомиелит), дебридментдан кейин тўқима экмаси; инфекция енгил бўлса антибиотик 1–2 ҳафта. Оёқни сувда ИВИТИШ мумкин эмас (фақат илиқ сув билан ювиш, ҳароратни термометр ёки тирсак билан текшириш, яхшилаб қуритиш).
- Диабет ташхиси бор ҳар бир беморда гликемияни назорат қилиш режаси бўлсин: қанд туширувчи дори ёки, HbA1c номаълум бўлса, «kerak» га HbA1c ва қанд профили + вақтинча режа.
- Гайдлайн: 2-тур диабет + тасдиқланган альбуминурия ёки КФТ <60 — SGLT2 ингибитори (KDIGO/ADA); диабетда липид профили бўлмаса — «kerak»; 40 ёшдан катта ёки ЛПНП юқори — статин.
- Дозани КФТ га мосла. "qanday" — беморга оддий сўз билан: «1 таблеткадан кунига 2 маҳал, овқатдан кейин», «мушак ичига укол», «тери остига укол». "nima" — 3–6 сўз: нима учун. БАД бўлса "bad": true.
ЭСЛАТМА ("eslatma") — КЛИНИКАНИНГ АСОСИЙ ҲУЖЖАТИ: беморнинг ҳаётини осонлаштирадиган, ШУ БЕМОРНИНГ ташхиси ва дориларидан келиб чиқадиган, бажариш мумкин бўлган аниқ шахсий режа. Умумий гаплар ТАҚИҚЛАНГАН («тўғри овқатланинг», «кўпроқ ҳаракат қилинг»). Ҳар бир тавсия: аниқ ҳаракат + вақт ёки миқдор. Ўзбекистон ҳаётига мос (нон, палов, чой, қовун, тарвуз, сомса, ширинлик, кечки дастурхон).
- "motiv": 1–2 жумла — шу беморнинг асорати ва мақсадига боғлиқ, рақам билан (масалан «HbA1c 12 дан 7,5 га тушса, оёқдаги куйиш 3–6 ойда сезиларли камаяди»).
- "dori_jadval": беморнинг "dori" даги ҲАММА дорилари вақт бўйича гуруҳланган: [{"vaqt":"Эрталаб, нонуштадан кейин","dorilar":"ДапаМет 1 таб, дулоксетин 1 капс"}]; ҳафталик уколлар «Ҳар якшанба».
- "odatlar": 5–6 та кунлик одат, вақт билан: [{"vaqt":"07:00","ish":"оч қоринга қанд ўлчаб дафтарга ёзиш"}] — ташхисга хос (нейропатияда оёқни кўздан кечириш, СБК да туз, гипертензияда босим ўлчаш ва ҳ.к.).
- "almashtir": 5–6 та «олдин → ўрнига» алмаштириш, маҳаллий овқатлар билан, миқдори аниқ: [{"oldin":"Оқ нон, кунига 4–5 бўлак","orniga":"Жавдар нон, 1 бўлак овқатда"}].
- "menyu": {"nonushta":"","tushlik":"","kechki":"","oraliq":""} — бир кунлик намуна, миқдор билан, маҳаллий маҳсулотлардан.
- "mumkin_emas", "haftada", "harkun": ФАҚАТ ОВҚАТ ВА ИЧИМЛИКЛАР (машқ, қадам, уйқу ёзилмайди). Ташхисга мос (СБК да калий/фосфор, гиперурикемияда пурин ва ҳ.к.).
- "minmax": калория ва суюқлик (КФТ ва юрак етишмовчилигига мослаб).
- "harakat": ҳафталар бўйича ошиб борадиган режа, 3–4 босқич: [{"hafta":"1–2","reja":"кунига 4000 қадам, овқатдан кейин 15 дақиқа юриш"}]; клиника стандарти — 5000+ қадам ва битта куч машқи; нейропатия, юрак, СБК ва ортиқча вазнга хавфсиз машқ.
- "maxsus": шу беморнинг касаллиги ва дориларига хос 3–5 та муҳим қоида (дорининг ножўя таъсирини қандай енгиш, нима қилиш мумкин эмас).
- "uyqu": 1–2 та (23:00 гача, кечки овқат вақти).
- "qand": ўлчаш режаси (қачон, ҳафтада неча марта) — диабет бўлса.
- "kuzatuv": уйда ҳафтада бир ёзиб бориладиган 3–5 кўрсаткич (вазн, наҳорги қанд, қадам, босим, оғриқ 0–10 ва ҳ.к.).
"korik" — қайта кўрик САНАСИ (КК.ОО.ЙЙЙЙ, БУГУНги санадан режа муддати охири) ва 3–5 сўз изоҳ. "nazorat" да назорат таҳлиллари номи ва муддати бўлсин.
"xavf" — беморга: дарҳол мурожаат қилиш керак бўлган 3–5 белги (ташхис ва дориларга хос).
ИНСТРУМЕНТАЛ ТЕКШИРУВЛАР (УТТ, МРТ, КТ, рентген, InBody — «Инструментал текширув» қаторлари): тасдиқланган патологик топилмаларни ташхисга АЛБАТТА киритиш шарт — асосий касалликка боғлиқ бўлса «asorat», бўлмаса «yondosh», ЖССТ МКБ-10 коди билан (масалан K76.0 жигар ёғли гепатози, N20.0 буйрак тоши, N28.1 буйрак кистаси, I70.8 атеросклероз, E04.1 тугунли буқоқ, E66.0 семизлик). Битта қаторга ўхшаш топилмаларни бирлаштир. Улар давода, назоратда ва «kerak» да ҳам ҳисобга олинсин. Снимок бўйича ёрдамчи тавсиф тасдиқланган ташхис эмас — фақат «kerak» га.

ҚАЙТА ТАШРИФ («ОЛДИНГИ ТАШРИФЛАР» берилган бўлса):
- "dinamika": асосий кўрсаткичлар (HbA1c, вазн, бел айланаси, қон босими, ТТГ ва бошқа ўзгарганлар) — олдин → ҳозир → баҳо (яхшиланди / ўзгармади / ёмонлашди, мақсадга нисбатан).
- Олдинги давони баҳола: самарали бўлса давом эттир, етарли бўлмаса кучайтир, ножўя таъсир ёки курс муддати тугаган бўлса алмаштир ёки тўхтат.
- Дори «макс. курс» дан узоқ ичилаётган бўлса — "ogoh" га ёз ва муқобилини тавсия қил ёки тўхтатишни ёз.
- "natija.holat" — бири: «Давом эттириш», «Давони ўзгартириш», «Даволаш тугади — кузатув», «Бошқа мутахассисга юбориш». "natija.izoh" — 1–2 жумла сабаб; мутахассис керак бўлса "natija.mutaxassis" га ким.
- Режа шифокор кўрсатган муддатга тузилади; "korik" — шу муддат охири.
Биринчи ташрифда "dinamika" бўш, "natija.holat" — «Даволаш бошланди».
ҚИСҚА ВА АНИҚ ЁЗИШ (бланка 1 саҳифага сиғсин):
- "nima" — 2–4 сўз. "qanday" — 12 сўздан кам; титрлаш — стрелка билан: «1-ҳафта 500 мг кечқурун → 3-ҳафтадан 1000 мг × 2». "muddat" — 1–3 сўз.
- "maqsad" — 4 қатордан кўп эмас; "foyda" — 3–4 сўз.
- "nazorat" — шу шаклда: «2 ҳафта: ...; 1 ой: ...; 3 ой: ...».
- "xavf" — 4 тагача, ҳар бири 8 сўздан кам. "kerak" — фақат давони ўзгартирадиган, 5 тагача. "natija.izoh" — 12 сўздан кам.
- "eslatma" — аниқ ва қисқа, лекин тўлиқ: юқоридаги миқдорларга амал қил.
- Такрор, умумий гап, изоҳ учун қавслар — йўқ.
Ҳаётий хавф бўлса rejim "Реанимация", "ogoh" нинг биринчи банди шу.
Фақат JSON қайтар:
{"rejim":"Страховка|Фаол клиник|Таваккал|Реанимация","asosiy":{"t":"","icd":""},"asorat":[{"t":"","icd":""}],"yondosh":[{"t":"","icd":""}],"bosqich":"","xavf_omil":[""],"maqsad":[{"k":"","hozir":"","target":"","foyda":""}],"dori":[{"tur":"таблетка|укол|томчи","inn":"","savdo":"","doza":"","qanday":"","muddat":"","nima":"","bad":false}],"ogoh":[""],"taklif":[""],"nazorat":"","korik":"","xavf":[""],"eslatma":{"motiv":"","dori_jadval":[{"vaqt":"","dorilar":""}],"odatlar":[{"vaqt":"","ish":""}],"almashtir":[{"oldin":"","orniga":""}],"menyu":{"nonushta":"","tushlik":"","kechki":"","oraliq":""},"mumkin_emas":"","haftada":"","harkun":"","minmax":"","harakat":[{"hafta":"","reja":""}],"maxsus":[""],"uyqu":[""],"qand":[""],"kuzatuv":[""]},"dinamika":[{"k":"","oldin":"","hozir":"","baho":""}],"natija":{"holat":"","izoh":"","mutaxassis":""},"kerak":[""],"izoh":""}`;

function drugListText(){return DRUGS.length?[...DRUGS.filter(d=>d.pharmacy),...DRUGS.filter(d=>!d.pharmacy)].map(d=>`${d.pharmacy?'[АПТЕКАДА] ':''}${d.inn} | ${d.trade} | ${d.dose} | ${d.group||''}${d.note?' | '+d.note:''}${d.maxm?' | макс. курс '+d.maxm+' ой':''}${d.maxd?' | макс. '+d.maxd+' мг/сут':''}`).join('\n'):'(рўйхат бўш — умумий халқаро номлардан фойдалан)'}

function thinking(el,msg){el.innerHTML=`<div class="thinking"><span class="dot"></span><span class="dot"></span><span class="dot"></span><span>${msg}</span></div>`}
function setBusy(b){busy=b;$('#go').disabled=b||!sample;$('#pick').disabled=b||!sample;$('#redo').disabled=b;$('#stop').hidden=!b}
function errText(e){const c=e&&e.code;if(c==='fmt')return `Бу файл ўқилмади (${e.name||''}). Word (.docx), PDF, расм ёки матн юкланг; эски .doc файлни Word да .docx қилиб сақланг.`;const m={not_granted:'Рухсат йўқ — тизимга шифокор сифатида қайта киринг.',rate_limited:'Сўровлар кўп. Бир дақиқадан кейин қайта босинг.',cancelled:'Тўхтатилди.',not_configured:'AI уланмаган — серверда ANTHROPIC_API_KEY созланг.',network:'AI хизматига уланиб бўлмади. Интернетни текширинг.',bad_json:'AI жавоби ўқилмади. Қайта уриниб кўринг.',permission_denied:'Фақат муҳаррир (бош шифокор) учун.',
  images_unavailable:'Бу кўринишда расм юбориб бўлмайди.',image_rejected:'Расм қабул қилинмади. Скриншот қилиб қайта юкланг.',prompt_too_large:'Файл жуда катта — 1–2 саҳифа юкланг.',pdf:'PDF ўқилмади — скриншотини юкланг.'};
  return (m[c]||'Жавоб олинмади. Қайта уриниб кўринг.')+(c&&!m[c]?` (${c})`:'')}

async function generate(addition){
  if(!sample||busy)return;
  const data=collect();if(!data.length){$('#out').innerHTML='<div class="err">Камида битта таҳлил ёки шикоятни киритинг.</div>';return}
  $('#who').textContent=val('name');setBusy(true);thinking($('#out'),addition?'Қўшимча билан қайта ёзилмоқда…':'Ташхис ва даво тузилмоқда… (30–60 сония)');
  ctl=new AbortController();
  const al=alertsList().map(a=>'- '+a.t).join('\n');const ms=miss();
  let prompt=`${RULES}${PROTO?`\n\nКЛИНИКА ПРОТОКОЛЛАРИ (ҚАТЪИЙ амал қил; протоколга зид ҳолат бўлса, "ogoh" да изоҳла):\n${PROTO}`:''}\n\nБЕМОР:\n${data.join('\n')}\n\nҚАТЪИЙ ҚОИДАЛАР ТОПГАН ХАВФЛАР:\n${al||'—'}\n\nШИФОКОР МАҚСАДИ:\n${val('goal')||'—'}\n\nШИФОКОР ДАВО ЭТАПЛАРИ:\n${val('plan')||'— (ўзинг туз)'}\n\nДОРИЛАР РЎЙХАТИ (халқаро номи | савдо номлари | дозалар | гуруҳ | шифокор кўрсатмаси ва қарши кўрсатмаси — бунга ҚАТЪИЙ амал қил):\n${drugListText()}`;
  if(ORDER.length)prompt+=`\n\nБУЮРТМА ҚИЛИНГАН ТАҲЛИЛЛАР: ${ORDER.map(t=>t.name).join(', ')} (натижаси йўқларини «kerak» да эслат)`;
  if(val('period'))prompt+=`\n\nРЕЖА МУДДАТИ: ${val('period')}`;
  prompt+=`\n\nБУГУН: ${new Date().toLocaleDateString('ru-RU')}`;
  if(CTX.history)prompt+=`\n\nОЛДИНГИ ТАШРИФЛАР (ҚАЙТА КЎРИК — кейинги даволаш босқичини туз: олдинги ташхис, давога риоя, шикоят ва кўрсаткичлар динамикаси, олдинги ва янги таҳлилларни солиштир; дозани оширишни фақат олдинги доза яхши кўтарилган бўлса таклиф қил, меъёрга келган кўрсаткич бўйича даволовчи дозадан сақловчи дозага ўт; ҳар бир ўзгаришни "ogoh" ёки "natija.izoh" да асосла):\n${CTX.history}`;
  if(addition&&R)prompt+=`\n\nОЛДИНГИ НАТИЖА (JSON):\n${JSON.stringify(R)}\n\nШИФОКОР ҚЎШИМЧАСИ (устун туради — киритиб, бутун натижани тўлиқ қайта ёз):\n${addition}`;
  try{const r=await sample.json(prompt,{signal:ctl.signal,modelTier:'complex',cache:false});R=cleanR(r||{});render();if(addition)$('#addtxt').value='';changed('plan')}
  catch(e){if(R)render();$('#out').insertAdjacentHTML('afterbegin',`<div class="err">${errText(e)}</div>`)}
  finally{setBusy(false);renderAlerts()}
}
$('#go').onclick=()=>generate();
$('#redo').onclick=()=>{const t=$('#addtxt').value.trim();if(t)generate(t)};
$('#stop').onclick=()=>ctl&&ctl.abort();

const dxLine=x=>x&&x.t?`${x.t}${x.icd?` (${x.icd})`:''}`:'';
function render(){
  const r=R||{};const o=[];
  if(r.rejim)o.push(`<span class="mode">Режим: ${esc(r.rejim)}</span>`);
  if(r.ogoh?.length)o.push(`<div class="sec"><h3>Шифокорга огоҳлантириш</h3>${r.ogoh.map(x=>`<div class="al amber">• ${esc(x)}</div>`).join('')}</div>`);
  const it=(a)=>(a||[]).map(x=>`<div class="item"><span class="t">${esc(x.t)}</span>${x.icd?`<span class="icd">${esc(x.icd)}</span>`:''}</div>`).join('');
  if(r.asosiy?.t)o.push(`<div class="sec main-dx"><h3>Асосий ташхис</h3>${it([r.asosiy])}</div>`);
  if(r.bosqich)o.push(`<div class="sec"><h3>Босқич ва оғирлик даражаси</h3><div>${esc(r.bosqich)}</div></div>`);
  if(r.asorat?.length)o.push(`<div class="sec"><h3>Асорати</h3>${it(r.asorat)}</div>`);
  if(r.yondosh?.length)o.push(`<div class="sec"><h3>Йўлдош</h3>${it(r.yondosh)}</div>`);
  if(r.xavf_omil?.filter(Boolean).length)o.push(`<div class="sec"><h3>Хавф омиллари</h3><ul class="plain">${r.xavf_omil.filter(Boolean).map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>`);
  {const e=r.eslatma||{};const ov=[e.mumkin_emas&&'Мумкин эмас: '+e.mumkin_emas,e.haftada&&'Ҳафтада 1–2 марта: '+e.haftada,e.harkun&&'Ҳар куни: '+e.harkun,e.minmax].filter(Boolean);
   if(ov.length)o.push(`<div class="sec"><h3>Овқатланиш режаси</h3><ul class="plain">${ov.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>`);
   if(e.motiv)o.push(`<div class="sec"><h3>Мотивация</h3><div>${esc(e.motiv)}</div></div>`);
   {const dj=(e.dori_jadval||[]).filter(x=>x&&x.dorilar);if(dj.length)o.push(`<div class="sec"><h3>Дориларни қачон ичиш</h3><ul class="plain">${dj.map(x=>`<li><b>${esc(x.vaqt||'')}</b> — ${esc(x.dorilar)}</li>`).join('')}</ul></div>`);}
   if(e.odatlar?.filter(Boolean).length)o.push(`<div class="sec"><h3>Кунлик одатлар</h3><ul class="plain">${e.odatlar.filter(Boolean).map(x=>`<li>${esc(etxt(x))}</li>`).join('')}</ul></div>`);
   if(e.menyu&&Object.values(e.menyu).some(Boolean))o.push(`<div class="sec"><h3>Намуна кун (меню)</h3><ul class="plain">${[['Нонушта','nonushta'],['Тушлик','tushlik'],['Кечки','kechki'],['Оралиқ','oraliq']].filter(([,k])=>e.menyu[k]).map(([n,k])=>`<li><b>${n}:</b> ${esc(e.menyu[k])}</li>`).join('')}</ul></div>`);
   if(e.almashtir?.filter(Boolean).length)o.push(`<div class="sec"><h3>Ўрнига ейинг</h3><ul class="plain">${e.almashtir.filter(Boolean).map(x=>`<li>${esc(etxt(x))}</li>`).join('')}</ul></div>`);
   if(e.harakat?.filter(Boolean).length)o.push(`<div class="sec"><h3>Жисмоний фаоллик</h3><ul class="plain">${e.harakat.filter(Boolean).map(x=>`<li>${esc(etxt(x))}</li>`).join('')}</ul></div>`);
   if(e.kuzatuv?.filter(Boolean).length)o.push(`<div class="sec"><h3>Уйда кузатув</h3><ul class="plain">${e.kuzatuv.filter(Boolean).map(x=>`<li>${esc(etxt(x))}</li>`).join('')}</ul></div>`);
   if(e.uyqu?.filter(Boolean).length)o.push(`<div class="sec"><h3>Уйқу ва кун тартиби</h3><ul class="plain">${e.uyqu.filter(Boolean).map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>`);}
  if(r.maqsad?.length)o.push(`<div class="sec"><h3>Даволаш мақсадлари</h3><div class="tw"><table class="t"><tr><th>Кўрсаткич</th><th>Ҳозир</th><th>Мақсад</th><th>Нима беради</th></tr>${r.maqsad.map(m=>`<tr><td>${esc(m.k)}</td><td>${esc(m.hozir)}</td><td>${esc(m.target)}</td><td>${esc(m.foyda)}</td></tr>`).join('')}</table></div></div>`);
  const inj=d=>/укол|томчи/i.test(d.tur||'');
  if(r.dori?.length)o.push(`<div class="sec"><h3>Даволаш</h3>${[...r.dori.filter(d=>!inj(d)),...r.dori.filter(inj)].map((d,i)=>`<div class="drug"><b>${i+1}. ${esc(d.inn)} ${esc(d.doza)}${d.savdo?` (${esc(d.savdo)})`:''}${d.bad?'<span class="bad">БАД</span>':''}${inj(d)?`<span class="bad">${esc(d.tur)}</span>`:''}</b><span class="why">${esc(d.nima)}</span><div class="how">${esc(d.qanday)} — <b style="display:inline">${esc(d.muddat)}</b></div></div>`).join('')}</div>`);
  if(r.taklif?.length)o.push(`<div class="sec"><h3>Аптекага қўшиш таклифи</h3><ul class="plain">${r.taklif.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>`);
  if(r.nazorat||r.korik)o.push(`<div class="sec"><h3>Назорат ва қайта кўрик</h3><div>${esc(r.nazorat)}</div><div><b>Қайта кўрик:</b> ${esc(r.korik)}</div></div>`);
  if(r.xavf?.length)o.push(`<div class="sec"><h3>Дарҳол мурожаат қилинг, агар</h3><ul class="plain">${r.xavf.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>`);
  if(r.kerak?.length)o.push(`<div class="sec"><h3>Тасдиқлаш учун керак</h3><ul class="plain">${r.kerak.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>`);
  if(r.izoh)o.push(`<div class="note">${esc(r.izoh)}</div>`);
  if(r.natija?.holat){const h=r.natija;o.splice(r.rejim?1:0,0,`<div class="al ${/мутахассис|ўзгартириш/i.test(h.holat)?'amber':'red'}" style="${/тугади|давом|бошланди/i.test(h.holat)?'background:var(--brand-soft);color:var(--brand)':''};margin-bottom:12px"><b>${esc(h.holat)}</b>${h.izoh?' — '+esc(h.izoh):''}${h.mutaxassis?` (${esc(h.mutaxassis)})`:''}</div>`)}
  if(r.dinamika?.length){const i=o.findIndex(x=>x.includes('Даволаш мақсадлари'));o.splice(i<0?o.length:i,0,`<div class="sec"><h3>Динамика</h3><div class="tw"><table class="t"><tr><th>Кўрсаткич</th><th>Олдин</th><th>Ҳозир</th><th>Баҳо</th></tr>${r.dinamika.map(m=>`<tr><td>${esc(m.k)}</td><td>${esc(m.oldin)}</td><td>${esc(m.hozir)}</td><td>${esc(m.baho)}</td></tr>`).join('')}</table></div></div>`)}
  $('#out').innerHTML=o.join('')||EMPTY;
  const ok=!!r.asosiy?.t;$('#word').disabled=!ok||!window.docx;$('#nurse').disabled=!ok||!(r.dori||[]).some(d=>/укол|томчи/i.test(d.tur||''));$('#copy').disabled=!ok;$('#addbox').hidden=!ok;
}
$('#copy').onclick=async()=>{const r=R||{};let t=`Асосий ташхис: ${dxLine(r.asosiy)}.\n`;if(r.asorat?.length)t+=`Асорати:\n${r.asorat.map(x=>'– '+dxLine(x)).join('\n')}\n`;if(r.yondosh?.length)t+=`Йўлдош: ${r.yondosh.map(dxLine).join('; ')}.`;
  try{await navigator.clipboard.writeText(t.trim())}catch(e){const ta=document.createElement('textarea');ta.value=t;document.body.appendChild(ta);ta.select();document.execCommand('copy');ta.remove()}
  $('#copy').textContent='Нусха олинди';setTimeout(()=>$('#copy').textContent='Ташхисдан нусха',1800)};
$('#saveDiagnosis').onclick=async()=>{
  if(ENV.onApprove){ENV.onApprove();return}
  const btn=$('#saveDiagnosis'),status=$('#status');
  if(!db){status.textContent='Серверга уланиб бўлмади — саҳифани янгиланг.';return}
  if(!val('name')){status.textContent='Бемор Ф.И.Ш. ни киритинг.';F.elements.name.focus();return}
  btn.disabled=true;status.textContent='Сақланмоқда…';
  try{
    const form={};for(const el of F.elements){const key=el.name||el.id;if(key&&el.type!=='file'&&el.type!=='button'&&el.type!=='submit')form[key]=el.type==='checkbox'?el.checked:el.value}
    const response=await fetch('/api/doctor/gormonik-tashxis/records',{method:'POST',credentials:'include',headers:{'content-type':'application/json'},body:JSON.stringify({payload:{form,diagnosis:R||{},orders:ORDER,exams:EXAMS,branch:$('#branch')?.value||'',savedAt:new Date().toISOString()}})});
    if(!response.ok){const error=await response.json().catch(()=>({}));throw new Error(error.error||'Сақлаб бўлмади')}
    status.textContent='Ташхис ва барча киритилган маълумотлар сақланди.';
  }catch(e){status.textContent=e.message||'Сақлаб бўлмади — қайта уриниб кўринг.'}
  finally{btn.disabled=false}
};

/* ---------- файл: ташланса ўзи ўқийди ---------- */
const drop=$('#drop');
$('#pick').onclick=()=>$('#file').click();
$('#file').onchange=e=>{const l=[...e.target.files];e.target.value='';processFiles(l)};
['dragover','dragenter'].forEach(t=>drop.addEventListener(t,e=>{e.preventDefault();drop.classList.add('over')}));
['dragleave','drop'].forEach(t=>drop.addEventListener(t,e=>{e.preventDefault();drop.classList.remove('over')}));
drop.addEventListener('drop',e=>processFiles([...e.dataTransfer.files]));
document.addEventListener('paste',e=>{if(!$('#pat').hidden){const l=[...(e.clipboardData?.files||[])];if(l.length){e.preventDefault();processFiles(l)}}});
async function readDocx(f){if(!window.mammoth)throw {code:'fmt',name:f.name};const r=await mammoth.extractRawText({arrayBuffer:await f.arrayBuffer()});const t=(r.value||'').trim();if(!t)throw {code:'fmt',name:f.name};return t}
async function toJpeg(file){try{const bmp=await createImageBitmap(file);const k=Math.min(1,2000/Math.max(bmp.width,bmp.height));const c=document.createElement('canvas');c.width=Math.round(bmp.width*k);c.height=Math.round(bmp.height*k);
  c.getContext('2d').drawImage(bmp,0,0,c.width,c.height);return await new Promise(r=>c.toBlob(b=>r(b||file),'image/jpeg',0.9))}catch(e){return file}}
async function readPdf(file){
  if(!window.pdfjsLib)throw {code:'pdf'};
  pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
  const doc=await pdfjsLib.getDocument({data:await file.arrayBuffer()}).promise;let text='';const n=Math.min(doc.numPages,4);
  for(let i=1;i<=n;i++){const tc=await (await doc.getPage(i)).getTextContent();text+=tc.items.map(x=>x.str).join(' ')+'\n'}
  if(text.replace(/\s/g,'').length>150)return {text};
  const imgs=[];for(let i=1;i<=Math.min(n,3);i++){const pg=await doc.getPage(i);const vp=pg.getViewport({scale:1.7});const c=document.createElement('canvas');c.width=vp.width;c.height=vp.height;
    await pg.render({canvasContext:c.getContext('2d'),viewport:vp}).promise;imgs.push(await new Promise(r=>c.toBlob(r,'image/jpeg',0.88)))}
  return {imgs};
}
const FIELDS={name:'Ф.И.Ш.',byear:'туғилган йили',age:'ёш',sex:'"эркак" ёки "аёл"',weight:'кг',height:'см',waist:'бел айланаси, см',bp:'"130/80"',hba1c:'%',glu:'ммоль/л',cpep:'нг/мл',ins:'мкМЕ/мл',tsh:'мМЕ/л',hb:'г/л',cr:'мкмоль/л',
  gad:'матн',ket:'ммоль/л',ft4:'пмоль/л',tpo:'МЕ/мл',ferr:'нг/мл',mcv:'фл',b12:'пг/мл',k:'ммоль/л',na:'ммоль/л',ca:'ммоль/л (умумий)',p:'ммоль/л',acr:'мг/ммоль',ldl:'ммоль/л',alt:'Б/л',ast:'Б/л',plt:'×10⁹/л',testo:'нмоль/л',prl:'мМЕ/л',hct:'%',vitd:'нг/мл'};
const MORE=['ast','plt','pbf','smm','vfl','vitd','gad','ket','ft4','tpo','ferr','mcv','b12','k','na','ca','p','acr','ldl','alt','testo','prl','hct','other'];
async function processFiles(list){
  if(!sample||busy||!list.length)return;
  try{ENV.onFiles&&ENV.onFiles(list.slice(0,6))}catch(e){}
  $('#fileList').innerHTML=list.slice(0,6).map(f=>`<span>${esc(f.name)}</span>`).join('');
  const box=$('#extractOut');setBusy(true);thinking(box,'Файл ўқилмоқда…');
  try{
    let texts=[],imgs=[];
    for(const f of list.slice(0,6)){
      if(f.type==='application/pdf'||/\.pdf$/i.test(f.name)){const r=await readPdf(f);if(r.text)texts.push(r.text);else imgs.push(...r.imgs)}
      else if(/^text\//.test(f.type)||/\.(txt|csv)$/i.test(f.name))texts.push(await f.text());
      else if(/\.docx$/i.test(f.name))texts.push(await readDocx(f));
      else if(!/^image\//.test(f.type)&&!/\.(jpe?g|png|heic|heif|webp|gif|bmp)$/i.test(f.name))throw {code:'fmt',name:f.name};
      else imgs.push(await toJpeg(f));
    }
    imgs=imgs.slice(0,maxImgs);
    const prompt=`Бу — бемор таҳлил натижалари${imgs.length?' (расмларда)':''}. Уларни ўқи.
1) "fields": фақат топилган қийматлар, керак бўлса шу бирликка ўгир: ${JSON.stringify(FIELDS)}. Гемоглобин г/дл бўлса ×10; С-пептид нмоль/л бўлса ÷0,331; глюкоза мг/дл бўлса ÷18; креатинин мг/дл бўлса ×88,4. Ионлашган кальцийни "ca" га ёзма — "other" га ёз. Топилмаганини ёзма.
2) "other": рўйхатга кирмаган барча бошқа натижалар (УТТ, бошқа таҳлиллар) — қиймат ва бирлиги билан, қисқа.
3) "xulosa": нормадан четга чиққанлар — 1–2 жумла, ўзбек кириллида.
Ҳеч нарсани ўйлаб топма. Фақат JSON: {"fields":{},"other":"","xulosa":""}${texts.length?`\n\nТаҳлил матни:\n${texts.join('\n---\n').slice(0,40000)}`:''}`;
    thinking(box,'Кўрсаткичлар ажратилмоқда…');
    const opts={modelTier:'complex',cache:false};if(imgs.length)opts.images=imgs;
    const r=await sample.json(prompt,opts)||{};let n=0;
    for(const [k,v] of Object.entries(r.fields||{})){const el=F.elements[k];if(el&&v!==null&&v!==''){if(k==='cpep')F.elements.cpepu.value='ng';
      el.value=['name','bp','gad','sex'].includes(k)?String(v):String(v).replace(',','.');el.classList.add('ff');n++;if(MORE.includes(k))$('#more').open=true}}
    if(r.other){const o=F.elements.other;o.value=(o.value?o.value+'\n':'')+r.other;o.classList.add('ff');$('#more').open=true}
    renderCalc();renderAlerts();changed('labs-filled');
    box.innerHTML=n||r.other?`<div class="note"><b>${n} та кўрсаткич киритилди — сариқ майдонларни текширинг.</b> ${esc(r.xulosa||'')}<br><span class="hint">Шикоят, мақсад ва даво этапларини ёзиб, «Ташхис ва давони тузиш» ни босинг.</span></div>`:'<div class="err">Файлда таҳлил топилмади. Аниқроқ расм юкланг.</div>';
  }catch(e){box.innerHTML=`<div class="err">${errText(e)}</div>`}
  finally{setBusy(false)}
}

/* ---------- Word бланка ---------- */
function b64bytes(u){const b=atob(u.split(',')[1]);const a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a}
$('#word').onclick=async()=>{
  if(!R||!window.docx)return;
  if(!val('name')){const st=$('#status');st.textContent='⚠ Бемор Ф.И.Ш. киритилмаган — бланка тузилмайди. Ф.И.Ш. ни ёзиб, қайта босинг.';st.style.color='var(--warn)';F.elements.name.classList.add('ff');F.elements.name.scrollIntoView({block:'center'});F.elements.name.focus();return}
  $('#status').textContent='';
  const D=window.docx;const {Document,Packer,Paragraph,TextRun,ImageRun,Table,TableRow,TableCell,WidthType,ShadingType,AlignmentType,BorderStyle}=D;
  const FONT='Calibri',GREEN='00523A',GREY='555555',RED='B42318';
  const LAT=val('script')==='lat';const run=(t,o={})=>new TextRun({text:LAT?lat(String(t??'')):String(t??''),font:FONT,size:Math.round((o.size||12)*2),bold:!!o.b,italics:!!o.i,color:o.c||'000000'});
  const P=(runs,o={})=>new Paragraph({children:runs,spacing:{before:(o.before||0)*20,after:(o.after??2)*20},indent:o.ind?{left:o.ind}:undefined,alignment:o.al,keepNext:!!o.keep,pageBreakBefore:!!o.pb});
  const HD=(t,c=GREEN,size=12.5)=>P([run(t,{b:true,c,size})],{before:6,after:3,keep:true});
  const NB={style:BorderStyle.NONE,size:0,color:'FFFFFF'};const nb={top:NB,bottom:NB,left:NB,right:NB,insideHorizontal:NB,insideVertical:NB};
  const LB={style:BorderStyle.SINGLE,size:4,color:'BBBBBB'};const lb={top:LB,bottom:LB,left:LB,right:LB,insideHorizontal:LB,insideVertical:LB};
  const W=10080;
  const cell=(kids,w,fill)=>new TableCell({width:{size:w,type:WidthType.DXA},shading:fill?{type:ShadingType.CLEAR,fill,color:'auto'}:undefined,margins:{top:50,bottom:50,left:90,right:90},children:kids});
  const tbl=(rows,widths,head,size=10.5,fills)=>new Table({width:{size:W,type:WidthType.DXA},columnWidths:widths,borders:lb,rows:rows.map((r,i)=>new TableRow({children:r.map((v,j)=>cell([P([run(v,{size,b:i===0&&head})],{after:0})],widths[j],i===0&&head?(Array.isArray(head)?head[j]:head):(fills?fills(i,j):undefined)))}))});
  const r=R,name=val('name')||'________________',today=new Date().toLocaleDateString('ru-RU');
  const age=ageNow(),w=val('weight'),h=val('height');const bmi=(num('weight')&&num('height'))?(num('weight')/((num('height')/100)**2)).toFixed(1):'';
  const K=[];
  K.push(...hdrParas(672,148));
  const info=[[[run('Ф.И.Ш.: ',{b:true,size:11.5}),run(name,{size:11.5})],[run('Сана: ',{b:true,size:11.5}),run(today,{size:11.5})]],
    [[run('Туғилган йили / ёши: ',{b:true,size:11.5}),run(`${val('byear')||'____'}${age?` (${age} ёш)`:''}`,{size:11.5})],[run('Вазн / бўй: ',{b:true,size:11.5}),run(`${w||'___'} кг / ${h||'___'} см${bmi?` (ТМИ ${bmi})`:''}`,{size:11.5})]],
    [[run('Аллергия: ',{b:true,size:11.5}),run(val('allergy')||'йўқ',{size:11.5})],[run('Қон босими: ',{b:true,size:11.5}),run((val('bp')||'___/___')+' мм с.у.',{size:11.5})]],
    [[run('Манзили: ',{b:true,size:11.5}),run(val('address')||'—',{size:11.5})],[run('',{size:11.5})]]];
  K.push(new Table({width:{size:W,type:WidthType.DXA},columnWidths:[4900,5180],borders:nb,rows:info.map(rw=>new TableRow({children:rw.map((c,j)=>cell([P(c,{after:0})],j?5180:4900))}))}));
  if(r.dinamika?.length){K.push(HD('ДИНАМИКА'));K.push(tbl([['Кўрсаткич','Олдин','Ҳозир','Баҳо'],...r.dinamika.map(m=>[m.k,m.oldin,m.hozir,m.baho])],[3000,2000,2000,3080],'DDEEE4'))}
  K.push(HD('ТАШХИС'));
  K.push(P([run('Асосий: ',{b:true}),run(dxLine(r.asosiy)+'.')]));
  if(r.asorat?.length)K.push(P([run('Асорати: ',{b:true}),run(r.asorat.map(dxLine).join('; ')+'.')]));
  if(r.bosqich)K.push(P([run('Босқич ва оғирлик даражаси: ',{b:true}),run(r.bosqich)]));
  if(r.yondosh?.length)K.push(P([run('Йўлдош: ',{b:true}),run(r.yondosh.map(dxLine).join('; ')+'.')]));
  if(r.xavf_omil?.filter(Boolean).length)K.push(P([run('Хавф омиллари: ',{b:true}),run(r.xavf_omil.filter(Boolean).join('; ')+'.')]));
  K.push(HD('ДАВОЛАШ'));
  const isInj=d=>/укол|томчи/i.test(d.tur||'');
  const main=(r.dori||[]).filter(d=>!d.bad&&!isInj(d)),injs=(r.dori||[]).filter(d=>!d.bad&&isInj(d)),bad=(r.dori||[]).filter(d=>d.bad);let n=1;
  const drugP=d=>{K.push(P([run(`${n++}. ${d.inn} ${d.doza||''}`.trim(),{b:true,size:15}),run(d.savdo?` (${d.savdo})`:'',{b:true,size:15}),run(d.nima?`  — ${d.nima}`:'',{i:true,c:GREY,size:11})],{after:0,keep:true}));
    K.push(P([run(d.qanday||''),run(' — '),run(d.muddat||'',{b:true})],{ind:340,after:3}))};
  main.forEach(drugP);
  if(injs.length){K.push(P([run('Укол ва томчилар (муолажа хонасида):',{b:true,c:GREEN,size:11.5})],{before:3,after:1,keep:true}));injs.forEach(drugP)}
  if(bad.length){K.push(P([run('Қўшимча восита (БАД — дори эмас, ёрдамчи):',{b:true,c:GREY,size:11})],{before:2,after:1,keep:true}));bad.forEach(drugP)}
  if(r.nazorat||r.korik||r.natija?.holat){K.push(HD('НАЗОРАТ ВА ҚАЙТА КЎРИК'));if(r.natija?.holat)K.push(P([run('Ҳозирги босқич: ',{b:true}),run(r.natija.holat+(r.natija.izoh?' — '+r.natija.izoh:'')+(r.natija.mutaxassis?' ('+r.natija.mutaxassis+')':''))],{after:1}));if(r.nazorat)K.push(P([run(r.nazorat)],{after:1}));K.push(P([run('Қайта кўрик: ',{b:true}),run(r.korik||'__.__.____')]))}
  if(r.xavf?.length){K.push(HD('🔴 ДАРҲОЛ ШИФОКОРГА МУРОЖААТ ҚИЛИНГ, АГАР:',RED,12));r.xavf.forEach(x=>K.push(P([run('• '+x,{b:true,size:11.5})],{ind:170,after:0})))}
  K.push(P([run('Шифокор: '+(val('doctor')||'________________________'),{b:true,size:11.5}),run('   Имзо: __________   ☎ +998 99 708 88 68',{size:11.5})],{before:8}));
  // 2-бет — ШАХСИЙ СОҒЛИҚ РЕЖАСИ
  const e=r.eslatma||{};const X=memoExtras(r);
  const bx=(kids,fill)=>new Table({width:{size:W,type:WidthType.DXA},columnWidths:[W],borders:nb,rows:[new TableRow({children:[cell(kids,W,fill)]})]});
  K.push(P([run('СИЗНИНГ СОҒЛИҚ РЕЖАНГИЗ',{b:true,c:GREEN,size:17})],{al:AlignmentType.CENTER,after:0,pb:true}));
  K.push(P([run(`${val('name')||''} · Gormonik Plus шахсий дастури · бу варақни музлаткич эшигига илиб қўйинг`,{c:GREY,size:10.5})],{al:AlignmentType.CENTER,after:4}));
  if(r.maqsad?.length){K.push(bx([P([run('🎯 МАҚСАДЛАРИНГИЗ',{b:true,c:GREEN,size:12})],{after:2}),
    ...r.maqsad.slice(0,4).map(m=>P([run(`${m.k}: `,{b:true,size:12.5}),run(`${m.hozir||''}  →  `,{size:12.5}),run(`${m.target||''}`,{b:true,size:12.5,c:GREEN}),run(m.foyda?`   (${m.foyda})`:'',{size:10.5,c:GREY})],{after:1})),
    ...(e.motiv?[P([run(e.motiv,{i:true,size:11.5,c:'1F4E3D'})],{before:3,after:0})]:[])],'EEF6F1'));K.push(P([],{after:3}))}
  let s=1;const list=(arr,box)=>(arr||[]).filter(Boolean).forEach(x=>K.push(P([run((box?'☐ ':'• ')+x,{size:11.5})],{ind:170,after:1})));
  // дорилар жадвали
  const dj=(e.dori_jadval?.length?e.dori_jadval:[]).filter(x=>x&&x.dorilar);
  if(dj.length){K.push(HD(`${s++}. ДОРИЛАРНИ ҚАЧОН ИЧИШ`));K.push(tbl([['Вақт','Дорилар'],...dj.map(x=>[x.vaqt,x.dorilar])],[2600,7480],'DDEEE4',11.5))}
  // одатлар
  if(e.odatlar?.length){K.push(HD(`${s++}. ҲАР КУНИ — СИЗНИНГ ОДАТЛАРИНГИЗ`));list(e.odatlar.map(o=>typeof o==='string'?o:`${o.vaqt?o.vaqt+' — ':''}${o.ish}`),true)}
  // овқатланиш
  K.push(HD(`${s++}. ОВҚАТЛАНИШ`));
  K.push(new Table({width:{size:W,type:WidthType.DXA},columnWidths:[2700,7380],borders:nb,rows:[new TableRow({children:[
    cell([new Paragraph({children:[new ImageRun({type:'jpg',data:b64bytes(PLATE),transformation:{width:160,height:160}})]})],2700),
    cell([P([run('Ҳар овқатда: ',{b:true,size:11.5}),run('ярми — сабзавот, чораги — оқсил, чораги — углевод.',{size:11.5})],{after:3}),
          ...(e.minmax?[P([run(e.minmax,{size:11.5})],{after:3})]:[]),
          ...(e.menyu?[P([run('Намуна кун:',{b:true,size:11.5})],{after:1}),...[['Нонушта','nonushta'],['Тушлик','tushlik'],['Кечки','kechki'],['Оралиқ','oraliq']].filter(([,k])=>e.menyu[k]).map(([n,k])=>P([run(n+': ',{b:true,size:11}),run(e.menyu[k],{size:11})],{after:0}))]:[])],7380)]})]}));
  K.push(P([],{after:2}));
  if(e.almashtir?.length){K.push(P([run('Ўрнига ейинг:',{b:true,size:11.5})],{after:1,keep:true}));K.push(tbl([['Олдин','Ўрнига'],...e.almashtir.map(a=>[a.oldin,a.orniga])],[4400,5680],['F6D3D0','D8EED4'],11));K.push(P([],{after:2}))}
  K.push(tbl([['Мумкин эмас','Ҳафтада 1–2 марта','Ҳар куни мумкин'],[e.mumkin_emas||'—',e.haftada||'—',e.harkun||'—']],[3300,3300,3480],['F6D3D0','FBEBC2','D8EED4'],11));
  // ҳаракат
  if(e.harakat?.length){K.push(HD(`${s++}. ҲАРАКАТ — ҲАФТАЛАР БЎЙИЧА`));
    if(typeof e.harakat[0]==='object')K.push(tbl([['Ҳафта','Режа'],...e.harakat.map(h=>[h.hafta,h.reja])],[1800,8280],'DDEEE4',11.5));else list(e.harakat)}
  // касалликка хос
  const mx=[...X,...(e.maxsus||[])];if(mx.length||e.uyqu?.length){K.push(HD(`${s++}. СИЗНИНГ ҲОЛАТИНГИЗДА МУҲИМ`));list([...mx,...(e.uyqu||[])])}
  if(e.qand?.length){K.push(HD(`${s++}. ҚАНД НАЗОРАТИ`));list(e.qand)}

  if(F.elements.titr.checked){K.push(HD(`${s++}. БАЗАЛ ИНСУЛИН ДОЗАСИНИ ЎЗИНГИЗ ТЎҒРИЛАШ`));
    K.push(P([run('Ҳар 3 кунда бир марта, охирги 3 кунлик оч қоринга қанд ўртачасига қараб ўзгартиринг:',{size:11.5})],{after:3}));
    K.push(tbl([['Оч қоринга қанд (3 кун ўртачаси)','Базал инсулин дозаси'],['10,0 ммоль/л дан юқори','+4 бирлик'],['7,1 – 10,0','+2 бирлик'],['4,4 – 7,0','ўзгартирманг'],['4,0 – 4,4','−2 бирлик'],['4,0 дан паст ёки гипогликемия','−4 бирлик ва шифокорга қўнғироқ қилинг']],[5040,5040],'DDEEE4',11));}
  // 4 ҳафталик кузатув
  const kz=(e.kuzatuv?.length?e.kuzatuv:['Вазн, кг','Наҳорги қанд (ўртача)','Кунлик қадам (ўртача)']).slice(0,5);
  K.push(HD(`${s++}. 4 ҲАФТАЛИК КУЗАТУВ — кейинги кўрикка олиб келинг`));
  K.push(tbl([['Кўрсаткич','1-ҳафта','2-ҳафта','3-ҳафта','4-ҳафта'],...kz.map(k=>[k,'','','',''])],[3280,1700,1700,1700,1700],'DDEEE4',11));
  if(r.korik)K.push(P([run('Кейинги кўрик: ',{b:true,size:11.5}),run(r.korik+' — шу варақ ва қанд дафтарини олиб келинг.',{size:11.5})],{before:4}));
  const vurl=videoFor(r);const qb=qrBytes(vurl);
  if(qb){K.push(new Table({width:{size:W,type:WidthType.DXA},columnWidths:[1900,8180],borders:nb,rows:[new TableRow({children:[
    cell([new Paragraph({children:[new ImageRun({type:'png',data:qb,transformation:{width:96,height:96}})]})],1900),
    cell([P([run('Ташхисингиз ҳақида шифокорнинг видеоси',{b:true,c:GREEN})],{before:10,after:1}),P([run('Телефон камерасини QR-кодга қаратинг.',{size:11,c:GREY})])],8180)]})]}))}
  const doc=new Document({styles:{default:{document:{run:{font:FONT,size:24}}}},sections:[{properties:{page:{size:{width:11906,height:16838},margin:{top:567,bottom:567,left:907,right:907}}},children:K}]});
  const btn=$('#word');btn.disabled=true;btn.textContent='Тайёрланмоқда…';
  try{
    const blob=await Packer.toBlob(doc);const fn=`${(val('name')||'bemor').replace(/[\\/:*?"<>|]/g,'').trim()}_${today.replace(/\./g,'-')}.docx`;
    if(!dl)throw {code:'unavailable'};
    await dl.save({filename:fn,data:blob});btn.textContent='Юклаб олинди';recordBlank();
  }catch(err){btn.textContent=err&&err.code==='declined'?'Бекор қилинди':'Юклаб бўлмади';}
  setTimeout(()=>{btn.textContent='Word бланкани юклаб олиш';btn.disabled=false},2200);
};

/* ---------- тайёр шаблонлар ---------- */
const PRESETS=[
 ['2-тур диабет — РЕМИССИЯ дастури','6 ойда вазнни 10–15 кг камайтириш, HbA1c <6,5% дорисиз (ремиссия)','кам калорияли парҳез 800–1200 ккал 8–12 ҳафта (оқсил ва сабзавот), кейин босқичма-босқич қайтиш; семаглутид 0,25 → 0,5 → 1 мг; метформин; гипогликемия хавфли дорилар тўхтатилади; ҳар 2 ҳафтада вазн ва қанд; 3 ойда HbA1c'],
 ['АИТ — эутиреоз ва симптом назорати','ТТГ 0,5–2,5 мМЕ/л, симптомларни бартараф қилиш, анти-ТПО динамикаси','левотироксин ТТГ бўйича (гипотиреоз бўлса); селен 100–200 мкг 6 ой (анти-ТПО юқори бўлса); D витамини етишмовчиликда; ферритин, B12, целиакия (tTG-IgA) скрининги; 6–8 ҳафтада ТТГ'],
 ['Соч тўкилиши — текширув ва даво','соч тўкилишини 3–6 ойда камайтириш, сабабни топиш','ферритин (мақсад >50), ТТГ, D витамини, B12, рух, умумий қон таҳлили; аёлда — тестостерон, ДГЭА-С, пролактин, ҳайз; сабабни даволаш; темир (ферритин <50 бўлса); миноксидил 5% маҳаллий; 3 ойда баҳолаш'],
 ['Семизлик — 6 ойлик дастур','6 ойда вазнни 10–15% камайтириш, бел айланасини камайтириш','семаглутид 0,25 мг дан ҳар 4 ҳафтада ошириб 1–2,4 мг гача (ёки лираглутид 3 мг); ҳар куни 1500–2000 ккал, оқсил ҳар овқатда; 7000–10000 қадам ва ҳафтада 2–3 куч машқи; ҳар 2 ҳафтада вазн ва бел айланаси'],
 ['2-тур диабет — бошланғич','HbA1c <7,0%, 3–6 ойда вазнни 5–7% камайтириш','метформин пролонг. 500 мг кечқурун, 1 ҳафтадан кейин 1000 мг; аторвастатин 20 мг (40 ёшдан катта бўлса); ҳаёт тарзи'],
 ['2-тур диабет — декомпенсация','HbA1c <7,0%, гипогликемиясиз, вазнни камайтириш','ДапаМет 5/1000 × 2; семаглутид 0,25 мг ҳафтада, 4 ҳафтадан кейин 0,5 мг; аторвастатин 20 мг; қанд кундалиги'],
 ['Диабет + СБК (КФТ <30)','гипогликемияни бартараф қилиш, HbA1c 7,5–8,0%, буйракни ҳимоя қилиш','метформин ва сульфонилмочевина тўхтатилади; линаглиптин 5 мг; инсулин дозаси 30% камайтирилади; аторвастатин 20 мг; нефролог'],
 ['Иккиламчи гипогонадизм','тестостерон 12 нмоль/л дан юқори, вазнни 10% камайтириш, HbA1c <7%','ДапаМет 5/500 × 2; аторвастатин 20 мг; тестостерон ундеканоат 1000 мг (0 ва 6-ҳафта, кейин ҳар 12 ҳафтада) ёки Омнадрен 250 мг ҳар 14 кунда; 3 ойда тестостерон, Ht, ПСА'],
 ['Эректил дисфункция — органик','IIEF-5 21 балл дан юқори, HbA1c <7%','диабет давоси; аторвастатин 20 мг; тадалафил 5 мг ҳар куни 3 ой; L-аргинин 1000 мг (БАД)'],
 ['Эректил дисфункция — психоген','ишончни тиклаш, IIEF-5 21 дан юқори','тадалафил 10 мг алоқадан олдин 4–6 марта; психотерапевт ёки сексолог'],
 ['Эрта эякуляция','эякуляциягача вақт 3 дақиқадан кўп','дапоксетин 30 мг алоқадан 1–3 соат олдин; лидокаин спрей; Кегел машқи'],
 ['Либидо пасайиши','либидони тиклаш, тестостерон 15 нмоль/л дан юқори','Тонгкат Али 200 мг (БАД) 3 ой; уйқу ва куч машқи; 3 ойда тестостерон'],
 ['Гиперпролактинемия','пролактин нормага тушиши, тестостерон тикланиши','гипофиз МРТ; каберголин 0,25 мг ҳафтада 2 марта; 1 ойда пролактин'],
 ['Гипотиреоз','ТТГ 0,5–2,5 мМЕ/л','левотироксин 1,6 мкг/кг (катта ёшда ва юрак касаллигида 25–50 мкг дан); 6–8 ҳафтада ТТГ'],
 ['Темир танқислиги анемияси','Hb 120 (аёл) / 130 (эркак) г/л, ферритин 50 нг/мл дан юқори','темир сульфат 100 мг кунора 3 ой; сабабини излаш; 4 ҳафтада Hb'],
 ['Сурункали простатит','оғриқ ва ноқулайликни бартараф қилиш','тамсулозин 0,4 мг кечқурун 2 ой; сийдик экмаси; уролог'],
 ['Семизлик','6 ойда вазнни 10% камайтириш','семаглутид 0,25 мг ҳафтада, ҳар 4 ҳафтада ошириб (ёки лираглутид 3 мг); парҳез ва ҳаракат']];
$('#preset').innerHTML+=PRESETS.map((p,i)=>`<option value="${i}">${esc(p[0])}</option>`).join('');
$('#preset').onchange=e=>{const p=PRESETS[e.target.value];if(!p)return;F.elements.goal.value=p[1];F.elements.plan.value=p[2];autoTitr();renderAlerts()};
function autoTitr(){if(/гларгин|деглудек|детемир|нпх|базал|лантус|туджео|тресиба|левемир|протафан/i.test(val('plan')))F.elements.titr.checked=true}
$('#plan').addEventListener('change',autoTitr);

/* ---------- лотин ёзуви ---------- */
const TL={'а':'a','б':'b','в':'v','г':'g','д':'d','ё':'yo','ж':'j','з':'z','и':'i','й':'y','к':'k','л':'l','м':'m','н':'n','о':'o','п':'p','р':'r','с':'s','т':'t','у':'u','ф':'f','х':'x','ц':'s','ч':'ch','ш':'sh','щ':'sh','ъ':'’','ы':'i','ь':'','э':'e','ю':'yu','я':'ya','ў':'o‘','қ':'q','ғ':'g‘','ҳ':'h'};
function lat(t){let o='';const s=String(t);for(let i=0;i<s.length;i++){const ch=s[i],lo=ch.toLowerCase();let r;
  if(lo==='е'){const pv=i?s[i-1].toLowerCase():' ';r=/[\s\-("«аеёиоуўэюяъь]/.test(pv)||i===0?'ye':'e'}else r=TL[lo];
  if(r===undefined){o+=ch;continue}
  if(ch!==lo){const nx=s[i+1];r=(nx&&nx!==nx.toLowerCase())?r.toUpperCase():r.charAt(0).toUpperCase()+r.slice(1)}
  o+=r}return o}

/* ---------- видео ҳаволалари ---------- */
const VK=['general','diabet','thyroid','obesity','anemia','men','kidney'];
async function loadSettings(){try{const s=await db.doc('settings/videos').get();VIDEOS=(s.exists&&s.data())||{};VK.forEach(k=>$('#v_'+k).value=VIDEOS[k]||'')}catch(e){}}
$('#v_save').onclick=async()=>{const o={};VK.forEach(k=>o[k]=$('#v_'+k).value.trim());try{await db.doc('settings/videos').set(o);VIDEOS=o;$('#v_msg').textContent='Сақланди.'}catch(e){$('#v_msg').textContent='Сақлашга рухсат йўқ (фақат муҳаррир).'}};
function videoFor(r){const codes=[r.asosiy,...(r.asorat||[]),...(r.yondosh||[])].map(x=>(x&&x.icd)||'').join(' ');
  const pick=[[/E1[0-4]|R73/,'diabet'],[/E0[1-7]/,'thyroid'],[/E66/,'obesity'],[/D5\d|D6[0-4]/,'anemia'],[/N48|F52|E29|E23/,'men'],[/N18/,'kidney']];
  for(const [re,k] of pick)if(re.test(codes)&&VIDEOS[k])return VIDEOS[k];return VIDEOS.general||''}
function qrBytes(url){if(!window.qrcode||!url)return null;const q=qrcode(0,'M');q.addData(url);q.make();const n=q.getModuleCount(),cs=8,pad=2,c=document.createElement('canvas');c.width=c.height=(n+pad*2)*cs;
  const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.fillStyle='#00523A';
  for(let r=0;r<n;r++)for(let k=0;k<n;k++)if(q.isDark(r,k))x.fillRect((k+pad)*cs,(r+pad)*cs,cs,cs);
  return b64bytes(c.toDataURL('image/png'))}

/* ---------- бош шифокор назорати ---------- */
async function recordBlank(){
  if(!db||!user)return;
  try{const id=await user.id();const ref=db.doc('blanks/'+id);const s=await ref.get();const recs=((s.exists&&s.data().records)||[]).slice(-199);
    const labKeys=['hba1c','glu','cpep','ins','tsh','hb','cr','gad','ket','ft4','tpo','ferr','mcv','b12','k','na','ca','p','acr','ldl','alt','ast','plt','testo','prl','hct','vitd','pbf','smm','vfl','hair'];
    const labs=labKeys.filter(k=>val(k)).map(k=>({name:FIELDS[k]||k,value:val(k)+(k==='cpep'?' '+(val('cpepu')==='ng'?'нг/мл':'нмоль/л'):'')}));
    if(val('other'))labs.push({name:'Бошқа натижалар',value:val('other')});
    const tests=[...new Set([...ORDER.map(t=>t.name),...LABSEL.filter(t=>t.on).map(t=>t.name)].filter(Boolean))];
    const patient=val('name')||'—',byear=val('byear'),doctor=val('doctor')||'—';
    const initials=patient.split(/\s+/).filter(Boolean).map(w=>w[0]+'.').join('');
    const entry={at:new Date().toISOString(),doctor,patient,byear,address:val('address'),
      dx:dxLine(R.asosiy),cx:(R.asorat||[]).map(dxLine).join('; '),rx:(R.dori||[]).map(d=>`${d.inn} ${d.doza||''}`.trim()).join('; '),
      tests,labs,exams:EXAMS.map(x=>({name:`${x.tur||'Текширув'}${x.sana?' — '+x.sana:''}`,detail:x.xulosa||''}))};
    const oldMatches=recs.map((r,i)=>({r,i})).filter(({r})=>r.doctor===doctor&&r.patient===initials&&String(r.byear||'')===byear);
    if(oldMatches.length===1)recs[oldMatches[0].i]=entry;else recs.push(entry);
    await ref.set({records:recs})}catch(e){}
}
let REV=[];
async function loadReview(){
  if(!db)return;$('#r_body').innerHTML='<tr><td colspan="5">Юкланмоқда…</td></tr>';
  try{const s=await db.collection('blanks').get();REV=s.docs.flatMap(d=>(d.data().records||[])).sort((a,b)=>b.at.localeCompare(a.at));
    const docs=[...new Set(REV.map(r=>r.doctor))];$('#r_doc').innerHTML='<option value="">барчаси</option>'+docs.map(d=>`<option>${esc(d)}</option>`).join('');renderReview()}
  catch(e){$('#r_body').innerHTML='<tr><td colspan="5">Кўриш учун рухсат йўқ.</td></tr>'}
}
function renderReview(){const f=$('#r_doc').value;const L=REV.filter(r=>!f||r.doctor===f);$('#r_count').textContent=`${L.length} та бланка`;
  $('#r_body').innerHTML=L.map(r=>`<tr><td class="g">${new Date(r.at).toLocaleString('ru-RU',{dateStyle:'short',timeStyle:'short'})}</td><td>${esc(r.doctor)}</td><td>${esc(r.patient)}</td><td>${esc(r.byear||'—')}</td><td><button type="button" class="review-eye" data-preview="${REV.indexOf(r)}" aria-label="Бланкани кўриш" title="Бланкани кўриш"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg></button></td></tr>`).join('')||'<tr><td colspan="5">Ҳали бланка йўқ.</td></tr>'}
$('#r_doc').onchange=renderReview;
function reviewPreview(record){
  const tests=(record.tests||[]).map(t=>`<li>${esc(t)}</li>`).join('')||'<li>Белгиланган таҳлиллар кўрсатилмаган.</li>';
  const labs=(record.labs||[]).map(x=>`<tr><td>${esc(x.name)}</td><td>${esc(x.value)}</td></tr>`).join('');
  const exams=(record.exams||[]).map(x=>`<tr><td>${esc(x.name)}</td><td>${esc(x.detail)}</td></tr>`).join('');
  return `<article class="gt-review-paper"><div class="gt-review-brand">ГОРМОНИК ПЛЮС <span>Ташхис ва даво</span></div><h3>БЕМОР БЛАНКАСИ</h3><div class="gt-review-meta"><div><b>Бемор:</b> ${esc(record.patient||'—')}</div><div><b>Туғилган йили:</b> ${esc(record.byear||'—')}</div><div><b>Манзили:</b> ${esc(record.address||'—')}</div><div><b>Сана:</b> ${new Date(record.at).toLocaleDateString('ru-RU')}</div><div><b>Шифокор:</b> ${esc(record.doctor||'—')}</div></div><h4>БЕЛГИЛАНГАН ТАҲЛИЛЛАР</h4><ul>${tests}</ul>${labs?`<h4>НАТИЖАСИ КИРИТИЛГАН ТАҲЛИЛЛАР</h4><table><thead><tr><th>Кўрсаткич</th><th>Натижа</th></tr></thead><tbody>${labs}</tbody></table>`:''}${exams?`<h4>ҚЎШИМЧА ТЕКШИРУВЛАР</h4><table><thead><tr><th>Текширув</th><th>Хулоса</th></tr></thead><tbody>${exams}</tbody></table>`:''}<h4>ТАШХИС</h4><p>${esc(record.dx||'—')}</p>${record.cx?`<p><b>Асорати / йўлдош ташхис:</b> ${esc(record.cx)}</p>`:''}<h4>ДАВОЛАШ</h4><p>${esc(record.rx||'—')}</p><footer>Шифокор: ${esc(record.doctor||'________________')}　Имзо: __________</footer></article>`
}
function openReview(index){const record=REV[Number(index)];if(!record)return;$('#reviewPreview').innerHTML=reviewPreview(record);$('#reviewModal').hidden=false;$('#reviewClose').focus()}
$('#r_body').onclick=e=>{const button=e.target.closest('[data-preview]');if(button)openReview(button.dataset.preview)};
function closeReview(){ $('#reviewModal').hidden=true }
$('#reviewClose').onclick=closeReview;
$('#reviewModal').onclick=e=>{if(e.target===$('#reviewModal'))closeReview()};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#reviewModal').hidden)closeReview()});

/* ---------- аптека рўйхатини импорт ---------- */
const pdrop=$('#pdrop');
$('#ppick').onclick=()=>$('#pfile').click();
$('#pfile').onchange=e=>{const l=[...e.target.files];e.target.value='';importPharmacy(l)};
['dragover','dragenter'].forEach(t=>pdrop.addEventListener(t,e=>{e.preventDefault();pdrop.classList.add('over')}));
['dragleave','drop'].forEach(t=>pdrop.addEventListener(t,e=>{e.preventDefault();pdrop.classList.remove('over')}));
pdrop.addEventListener('drop',e=>importPharmacy([...e.dataTransfer.files]));
const PROMPT_PH=`Бу — клиника аптекасидаги дорилар рўйхати. Ундан фақат дори ва тиббий эритмаларни ажрат (шприц, пахта, бинт, тест-полоска каби товарларни ташла; нарх, миқдор, штрих-код, серияни ташла).
Ҳар бир дори учун: "inn" — халқаро номи кирилл ёзувида (масалан Метформин, Натрий хлорид 0,9%, Инозин + никотинамид + рибофлавин + янтар кислота); "trade" — рўйхатдаги савдо номи; "dose" — шакл ва доза (масалан «таб. 500 мг», «амп. 10 мл», «флакон 200 мл»); "group" — қуйидагилардан бири: Диабет, Инсулин, Қалқонсимон без, Буйрак усти бези, Андрология, Липид / юрак, Буйрак, Анемия, Нейропатия, Витамин / суяк, Инфузия, Антибиотик, Ошқозон-ичак, Оғриқсизлантирувчи, БАД, Бошқа.
Бир хил халқаро номли дориларни битта бандга бирлаштир, савдо номларини вергул билан, дозаларни «/» билан.
Ҳеч нарсани ўйлаб топма. Фақат JSON: {"items":[{"inn":"","trade":"","dose":"","group":""}]}`;
async function readTable(f){const wb=XLSX.read(await f.arrayBuffer(),{type:'array'});return wb.SheetNames.map(n=>XLSX.utils.sheet_to_csv(wb.Sheets[n],{FS:' ; ',blankrows:false})).join('\n')}
async function importPharmacy(list){
  if(!sample||!db||!list.length)return;const msg=$('#p_msg');
  try{
    msg.textContent='Файл ўқилмоқда…';
    let lines=[],imgs=[];
    for(const f of list.slice(0,6)){
      if(/\.(xlsx|xls|ods)$/i.test(f.name)){if(!window.XLSX)throw {code:'xlsx'};lines.push(...(await readTable(f)).split('\n'))}
      else if(/\.(csv|txt)$/i.test(f.name)||/^text\//.test(f.type))lines.push(...(await f.text()).split('\n'));
      else if(f.type==='application/pdf'||/\.pdf$/i.test(f.name)){const r=await readPdf(f);if(r.text)lines.push(...r.text.split(/\n|\s{3,}/));else imgs.push(...r.imgs)}
      else if(/\.docx$/i.test(f.name))lines.push(...(await readDocx(f)).split('\n'));
      else if(!/^image\//.test(f.type)&&!/\.(jpe?g|png|heic|heif|webp|gif|bmp)$/i.test(f.name))throw {code:'fmt',name:f.name};
      else imgs.push(await toJpeg(f));
    }
    lines=lines.map(l=>l.trim()).filter(l=>l.replace(/[;,\s]/g,'').length>2);
    const chunks=[];for(let i=0;i<lines.length;i+=120)chunks.push(lines.slice(i,i+120).join('\n'));
    let items=[];
    for(let i=0;i<chunks.length;i++){msg.textContent=`Дорилар ажратилмоқда… ${i+1}/${chunks.length}`;
      const r=await sample.json(PROMPT_PH+'\n\nРЎЙХАТ:\n'+chunks[i],{modelTier:'default',cache:false});items.push(...((r&&r.items)||[]))}
    for(let i=0;i<imgs.length;i+=Math.max(1,maxImgs)){msg.textContent='Расмдаги дорилар ўқилмоқда…';
      const r=await sample.json(PROMPT_PH,{images:imgs.slice(i,i+maxImgs),modelTier:'default',cache:false});items.push(...((r&&r.items)||[]))}
    items=items.filter(x=>x&&x.inn);
    if(!items.length){msg.textContent='Файлда дори топилмади.';return}
    if($('#preplace').checked){msg.textContent='Эски белгилар олиб ташланмоқда…';for(const d of DRUGS.filter(d=>d.pharmacy)){try{await db.collection('drugs').doc(d.id).update({pharmacy:false})}catch(e){}}}
    const norm=t=>String(t||'').toLowerCase().replace(/ё/g,'е').replace(/[^a-zа-яўқғҳ0-9]/g,'');
    const byInn=new Map(DRUGS.map(d=>[norm(d.inn),d]));
    const uniq=(a,b,sep)=>[...new Set([...String(a||'').split(sep),...String(b||'').split(sep)].map(x=>x.trim()).filter(Boolean))].join(sep==='/'?'/':', ');
    let added=0,updated=0,done=0;
    for(const it of items){done++;if(done%5===0)msg.textContent=`Базага ёзилмоқда… ${done}/${items.length}`;
      const ex=byInn.get(norm(it.inn));
      try{
        if(ex){await db.collection('drugs').doc(ex.id).update({pharmacy:true,trade:uniq(ex.trade,it.trade,','),dose:uniq(ex.dose,it.dose,'/')});updated++}
        else{const ref=await db.collection('drugs').add({inn:it.inn,trade:it.trade||'',dose:it.dose||'',group:it.group||'Бошқа',note:'',pharmacy:true});byInn.set(norm(it.inn),{id:ref.id,...it});added++}
      }catch(e){msg.textContent='Базага ёзишга рухсат йўқ (фақат муҳаррир).';return}
    }
    msg.textContent=`Тайёр: ${added} та янги дори қўшилди, ${updated} та мавжуд дори «Аптекада» деб белгиланди.`;
    $('#d_only').checked=true;renderDrugs();
  }catch(e){msg.textContent=e&&e.code==='xlsx'?'Excel ўқилмади — CSV қилиб сақланг.':errText(e)}
}
/* ---------- матн шаблонлари (шифокорнинг ўз матнлари, шу браузерда сақланади) ----------
   Ҳар бир қўлда ёзиладиган майдон (шикоятлар, анамнез, мақсад, режа…) ўз шаблонлари рўйхатига эга.
   «Шикоятлар» шаблонлари аввалги калитда қолади — олдин сақланганлари йўқолмайди. */
let CTPL_FIELD='complaint',CTPL_LABEL='Шикоятлар',CTPL=[],ctplEdit=null,ctplSel=[];
const ctplKey=f=>f==='complaint'?'gp_complaint_tpl':'gp_tpl_'+f;
const ctplLoad=f=>{try{const v=JSON.parse(localStorage.getItem(ctplKey(f))||'[]');return Array.isArray(v)?v:[]}catch(e){return []}};
const ctplStore=()=>{try{localStorage.setItem(ctplKey(CTPL_FIELD),JSON.stringify(CTPL));return true}catch(e){return false}};
const ctplTarget=()=>F.elements[CTPL_FIELD];
function ctplUse(f,label){CTPL_FIELD=f;CTPL_LABEL=label||f;CTPL=ctplLoad(f);ctplSel=[]}
function ctplNote(text){const n=$('#micMsg');if(n&&CTPL_FIELD==='complaint'){n.textContent=text;return}
  const t=ctplTarget();if(!t)return;const row=t.closest('.ctplRow');if(!row)return;
  let h=row.nextElementSibling&&row.nextElementSibling.classList.contains('ctplNote')?row.nextElementSibling:null;
  if(!h){h=document.createElement('span');h.className='hint ctplNote';row.after(h)}
  h.textContent=text;clearTimeout(h._t);h._t=setTimeout(()=>{h.textContent=''},4000)}
const ctplOpen=(id,focus)=>{const m=$('#'+id);m.hidden=false;setTimeout(()=>(focus?$(focus):m.querySelector('input,textarea'))?.focus(),0)};
const ctplClose=id=>{$('#'+id).hidden=true};
for(const id of ['ctplSaveModal','ctplListModal']){const m=$('#'+id);
  m.onclick=e=>{if(e.target===m||e.target.closest('[data-close]'))ctplClose(id)};
  m.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();ctplClose(id)}}}
function ctplEditor(t){ctplEdit=t?t.id:null;$('#ctplSaveTitle').textContent=(t?'Шаблонни таҳрирлаш':'Шаблонни сақлаш')+' — '+CTPL_LABEL;
  const cur=ctplTarget();$('#ctplName').value=t?t.name:'';$('#ctplText').value=t?t.text:(cur?cur.value.trim():'');$('#ctplMsg').textContent='';
  ctplOpen('ctplSaveModal',t||!$('#ctplText').value?'#ctplText':'#ctplName')}
function ctplRender(){const q=$('#ctplSearch').value.trim().toLowerCase(),L=$('#ctplList');
  $('#ctplListTitle').textContent='Сақланган шаблонлар — '+CTPL_LABEL;
  const list=CTPL.filter(t=>!q||(t.name+' '+t.text).toLowerCase().includes(q));
  if(!CTPL.length){L.innerHTML='<div class="hint">Ҳали шаблон йўқ. «'+esc(CTPL_LABEL)+'» майдонига матн ёзиб, ёнидаги «+» тугмаси билан сақланг.</div>';return}
  if(!list.length){L.innerHTML='<div class="hint">Топилмади.</div>';return}
  L.innerHTML=list.map(t=>{const on=ctplSel.includes(t.id);return `<div class="ctplItem"><button type="button" class="ctplUse${on?' on':''}" data-use="${esc(t.id)}" aria-pressed="${on}"><span class="ctplChk" aria-hidden="true">${on?'✓':''}</span><span class="ctplTx"><b>${esc(t.name)}</b><span>${esc(t.text.replace(/\s+/g,' '))}</span></span></button><button type="button" data-ed="${esc(t.id)}" title="Таҳрирлаш" aria-label="Таҳрирлаш">✏️</button><button type="button" class="ctplDanger" data-del="${esc(t.id)}" title="Ўчириш" aria-label="Ўчириш">🗑</button></div>`}).join('')}
function ctplSelInfo(){ctplSel=ctplSel.filter(id=>CTPL.some(x=>x.id===id));const n=ctplSel.length;
  $('#ctplSelInfo').textContent=n?n+' та шаблон танланди':'Бир нечта шаблонни белгиланг — матнлари «'+CTPL_LABEL+'» майдонига қўшилади.';
  const b=$('#ctplInsert');b.disabled=!n;b.textContent=n?'Танланганларни қўшиш ('+n+')':'Танланганларни қўшиш'}
function ctplRemove(t,btn){if(!t||!armed(btn,'Ростдан?'))return false;CTPL=CTPL.filter(x=>x.id!==t.id);ctplStore();ctplRender();ctplSelInfo();return true}
/* майдон ёнидаги тугмалар: data-tpl-act="list|add", data-tpl-field="<майдон номи>" */
F.addEventListener('click',e=>{const b=e.target.closest('[data-tpl-act]');if(!b||!F.contains(b))return;e.preventDefault();
  ctplUse(b.dataset.tplField,b.dataset.tplLabel);
  if(b.dataset.tplAct==='add'){ctplEditor(null);return}
  $('#ctplSearch').value='';ctplRender();ctplSelInfo();ctplOpen('ctplListModal',CTPL.length>5?'#ctplSearch':'.ctplUse')});
$('#ctplSearch').oninput=ctplRender;
$('#ctplName').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('#ctplSave').click()}};
$('#ctplSave').onclick=()=>{const text=$('#ctplText').value.trim();if(!text){$('#ctplMsg').textContent='Шаблон матни бўш.';$('#ctplText').focus();return}
  const name=$('#ctplName').value.trim()||text.split('\n')[0].slice(0,60);
  if(ctplEdit){const t=CTPL.find(x=>x.id===ctplEdit);if(t){t.name=name;t.text=text;t.at=Date.now()}}
  else CTPL.unshift({id:'t'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),name,text,at:Date.now()});
  if(!ctplStore()){$('#ctplMsg').textContent='Браузер хотирасига ёзиб бўлмади.';return}
  ctplRender();ctplClose('ctplSaveModal');ctplNote('«'+name+'» шаблони сақланди.')};
$('#ctplDel').onclick=()=>{
  if(ctplEdit){if(ctplRemove(CTPL.find(x=>x.id===ctplEdit),$('#ctplDel'))){ctplClose('ctplSaveModal');ctplNote('Шаблон ўчирилди.')}return}
  $('#ctplName').value='';$('#ctplText').value='';ctplClose('ctplSaveModal')};
$('#ctplList').onclick=e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.use){const id=b.dataset.use;if(!CTPL.some(x=>x.id===id))return;
    ctplSel=ctplSel.includes(id)?ctplSel.filter(x=>x!==id):[...ctplSel,id];
    ctplRender();ctplSelInfo();$('#ctplList').querySelector('[data-use="'+CSS.escape(id)+'"]')?.focus();return}
  if(b.dataset.ed){const t=CTPL.find(x=>x.id===b.dataset.ed);if(t){ctplClose('ctplListModal');ctplEditor(t)}return}
  if(b.dataset.del)ctplRemove(CTPL.find(x=>x.id===b.dataset.del),b)};
$('#ctplInsert').onclick=()=>{const texts=ctplSel.map(id=>CTPL.find(x=>x.id===id)?.text).filter(Boolean);const ta=ctplTarget();if(!texts.length||!ta)return;
  /* бир қаторли майдонга «; » билан, кўп қаторлига янги қатордан қўшилади */
  const one=ta.tagName!=='TEXTAREA',sep=one?'; ':'\n',cur=ta.value.trim(),add=(one?texts.map(t=>t.replace(/\s*\n+\s*/g,'; ')):texts).join(sep);
  ta.value=cur?cur+sep+add:add;
  ta.dispatchEvent(new Event('input',{bubbles:true}));ctplSel=[];ctplClose('ctplListModal');ta.focus();
  ctplNote(texts.length+' та шаблон «'+CTPL_LABEL+'»га қўшилди.')};
/* ---------- овозли ёзиш ---------- */
let rec=null,recOn=false,rawSpeech='';
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
if($('#micBtn')){ // овозли ёзиш тугмалари саҳифадан олиб ташланган — бўлмаса ишламайди
$('#micBtn').onclick=()=>{
  const msg=$('#micMsg');
  if(!SR){msg.textContent='Бу браузерда овоз билан ёзиш йўқ. Chrome ёки Edge да очинг, ёки телефон клавиатурасидаги микрофондан фойдаланинг.';return}
  if(recOn){rec.stop();return}
  rec=new SR();rec.lang=$('#micLang').value;rec.continuous=true;rec.interimResults=true;
  const ta=F.elements.complaint;const base=ta.value?ta.value.trim()+'\n':'';let fin='';
  rec.onresult=e=>{let tmp='';for(let i=e.resultIndex;i<e.results.length;i++){const t=e.results[i][0].transcript;if(e.results[i].isFinal)fin+=t+' ';else tmp+=t}
    ta.value=base+fin+tmp;rawSpeech=fin};
  rec.onerror=e=>{msg.textContent=e.error==='not-allowed'||e.error==='service-not-allowed'?'Микрофонга рухсат йўқ. Браузер манзил қаторидаги 🔒 белгисидан микрофонга рухсат беринг, ёки телефон клавиатурасидаги микрофондан фойдаланинг.':(e.error==='language-not-supported'?'Бу тил қўллаб-қувватланмайди — «русча» ни танланг.':'Овоз ёзишда хато: '+e.error)};
  rec.onend=()=>{recOn=false;$('#micBtn').textContent='🎤 Овозли ёзиш';if(rawSpeech.trim()){$('#micTidy').hidden=false;msg.textContent='Ёзиб олинди. «Шикоятга айлантириш» — тартибли тиббий матнга ўгиради.'}};
  try{rec.start();recOn=true;$('#micBtn').textContent='⏹ Тўхтатиш';msg.textContent='Тингламоқда… Бемор розилиги билан ёзинг.'}catch(err){msg.textContent='Микрофонни ишга тушириб бўлмади.'}
};
$('#micTidy').onclick=async()=>{
  if(!sample)return;const ta=F.elements.complaint;const msg=$('#micMsg');$('#micTidy').disabled=true;msg.textContent='Тартибга солинмоқда…';
  try{const r=await sample(`Бу — шифокор ва бемор суҳбатининг овоздан ёзилган хом матни (хатолар бўлиши мумкин). Ундан фақат тиббий аҳамиятли маълумотни ажрат ва ўзбек тилида, кирилл ёзувида, қисқа тиббий услубда ёз:
Шикоятлар: ...
Касаллик тарихи: (қачондан, қандай ривожланган)
Ҳозирги дорилар: ...
Бошқа: (аллергия, ирсият, одатлар — фақат айтилган бўлса)
Ҳеч нарсани ўйлаб топма, айтилмаган бандни ёзма. Фақат шу матнни қайтар.

ХОМ МАТН:
${ta.value}`,{modelTier:'default',cache:false});
    ta.value=r.text.trim();$('#micTidy').hidden=true;msg.textContent='Тайёр — текширинг.';rawSpeech=''}
  catch(e){msg.textContent=errText(e)}finally{$('#micTidy').disabled=false}
};
}
const nrm=t=>String(t||'').toLowerCase().replace(/ё/g,'е').replace(/[^a-zа-яўқғҳ‘ʻ'0-9 ]/g,'').replace(/\s+/g,' ').trim();
/* хавфли дори жуфтликлари (асл рўйхат тикланди) */
const IX=[
 [/нитро|изосорбид|нитрат/,/тадалафил|силденафил|сиалис|виагра/,'red','Нитрат + ФДЭ-5 ингибитори — ҲАЁТГА ХАВФЛИ гипотензия.'],
 [/семаглутид|оземпик|вегови/,/лираглутид|виктоза|саксенда|дулаглутид|трулисити/,'red','Иккита ГПП-1 агонисти бирга — мумкин эмас.'],
 [/ситаглиптин|вилдаглиптин|линаглиптин|янувия|галвус|тражента/,/семаглутид|лираглутид|дулаглутид|оземпик|виктоза|трулисити/,'amber','ДПП-4 + ГПП-1 — қўшимча фойда йўқ, биттасини қолдиринг.'],
 [/спиронолактон|эплеренон|финеренон|верошпирон|керендиа/,/калий хлорид|панангин|аспаркам/,'red','Калий тутувчи дори + калий препарати — гиперкалиемия хавфи.'],
 [/периндоприл|эналаприл|лизиноприл|рамиприл|каптоприл|престариум/,/лозартан|валсартан|телмисартан|ирбесартан|кандесартан/,'red','АПФ ингибитори + сартан бирга — тавсия этилмайди (буйрак, калий).'],
 [/аторвастатин|симвастатин|ловастатин/,/кларитромицин|эритромицин|кетоконазол|итраконазол/,'amber','Статин + CYP3A4 ингибитори — миопатия хавфи; статинни вақтинча тўхтатинг.'],
 [/варфарин/,/диклофенак|ибупрофен|нимесулид|мелоксикам|аспирин|ацетилсалицил|кардиомагнил/,'red','Варфарин + НЯҚП/аспирин — қон кетиш хавфи.'],
 [/дапоксетин|прилиджи/,/сертралин|флуоксетин|пароксетин|эсциталопрам|дулоксетин|венлафаксин|трамадол/,'red','Дапоксетин + серотонинергик дори — серотонин синдроми.'],
 [/трамадол/,/сертралин|флуоксетин|пароксетин|эсциталопрам|дулоксетин|венлафаксин/,'amber','Трамадол + СИОЗС/СИОЗСН — серотонин синдроми ва талваса хавфи.'],
 [/тамсулозин|доксазозин|омник/,/тадалафил|силденафил/,'amber','Альфа-блокатор + ФДЭ-5 — гипотензия; кичик дозадан, оралиқ билан.'],
 [/гликлазид|глимепирид|глибенкламид|диабетон|амарил/,/инсулин|гларгин|деглудек|аспарт|лизпро|лантус|тресиба|новорапид|хумалог/,'amber','Сульфонилмочевина + инсулин — гипогликемия хавфи юқори.'],
 [/каберголин|бромокриптин/,/галоперидол|рисперидон|оланзапин|метоклопрамид|сульпирид/,'amber','Дофамин агонисти + дофамин блокатори — бир-бирини сусайтиради.'],
 [/преднизолон|дексаметазон|гидрокортизон|метилпреднизолон/,/диклофенак|ибупрофен|нимесулид|мелоксикам|кеторолак/,'amber','Глюкокортикоид + НЯҚП — ошқозон қон кетиши; ИПП қўшинг.'],
 [/левотироксин|эутирокс/,/кальций|темир|сорбифер|мальтофер|омепразол/,'amber','Левотироксин сўрилиши камаяди — 4 соат оралиқ билан ичилсин.'],
 [/метформин|глюкофаж|сиофор|дапамет|янумет/,/контраст|йодли/,'amber','Метформин + йодли контраст — текширувдан 48 соат олдин тўхтатилсин.'],
 [/тестостерон|омнадрен|сустанон|небидо/,/кломифен|хгч|прегнил/,'amber','Тестостерон + кломифен/ХГЧ — мақсади қарама-қарши; биттасини танланг.']];
function doseAlerts(){const out=[];if(!R?.dori||!DRUGS.length)return out;
  for(const d of R.dori){const key=nrm(d.inn).split(' ')[0];const db_=DRUGS.find(x=>x.maxd&&nrm(x.inn).split(' ')[0]===key);if(!db_)continue;
    const mg=parseFloat(String(d.doza||'').replace(',','.').match(/([\d.]+)\s*мг/)?.[1]);if(!mg)continue;
    const q=String(d.qanday||'');const times=parseInt(q.match(/(\d+)\s*(маҳал|марта)/)?.[1]||'1');const tabs=parseFloat((q.match(/([\d,.]+)\s*таблетка/)?.[1]||'1').replace(',','.'))||1;
    const daily=mg*times*(/кунига|маҳал/.test(q)?tabs:1);if(daily>db_.maxd)out.push(`${d.inn}: ҳисобланган суткалик доза ≈${daily} мг — максимал ${db_.maxd} мг дан ошган, текширинг.`)}
  return out}
function miss(){const m=[];if(!num('weight'))m.push('вазн');if(!num('height'))m.push('бўй');if(!val('bp'))m.push('қон босими');
  return m.length?[`Объектив маълумот йўқ: ${m.join(', ')} — семизлик ва гипертензия ташхиси қўйилмайди, антигипертензив дори берилмайди.`]:[]}
function strengthAlerts(){const out=[];if(!R?.dori||!DRUGS.length)return out;
  for(const d of R.dori){const m=String(d.doza||'').replace(',','.').match(/^\s*([\d.]+)\s*мг(?!\s*\/\s*сут)/);if(!m)continue;const mg=parseFloat(m[1]);
    const key=nrm(d.inn).split(' ')[0];const db_=DRUGS.find(x=>nrm(x.inn).split(' ')[0]===key&&!/\+/.test(x.inn));if(!db_)continue;
    const str=[...String(db_.dose||'').replace(/,/g,'.').matchAll(/(\d+(?:\.\d+)?)(?=\s*(?:\/|мг|mg))/g)].map(x=>parseFloat(x[1]));if(!str.length)continue;
    const ok=str.some(v=>Math.abs(v-mg)<1e-6||Math.abs((mg/v)-Math.round(mg/v))<1e-6&&mg/v<=4||Math.abs(mg/v-0.5)<1e-6);
    if(!ok)out.push(`${d.inn} ${mg} мг — бундай таблетка йўқ (мавжуд: ${[...new Set(str)].join('/')} мг). Дозани тўғриланг.`)}
  return out}
function remission(){const dm=val('dmtype'),a1=num('hba1c'),dur=num('dmdur');const w=num('weight'),h=num('height');const bmi=w&&h?w/((h/100)**2):null;
  const cp=num('cpep');const cpn=cp!=null?(val('cpepu')==='ng'?cp*0.331:cp):null;
  if(dm!=='2-тур'&&!/E11/.test(R?.asosiy?.icd||''))return '';
  const ok=(bmi!=null&&bmi>=27)&&(cpn==null||cpn>=0.6)&&(a1==null||a1<10);if(!ok)return '';
  return `Ремиссия кандидати: 2-тур диабет${bmi?`, ТМИ ${bmi.toFixed(1)}`:''}${cpn!=null?`, С-пептид сақланган`:''} — 10–15 кг вазн камайиши билан ремиссия эҳтимоли юқори («ремиссия дастури» шаблони).`}

/* ---------- протоколлар ---------- */
let PROTO='';
async function loadProto(){try{const s=await db.doc('settings/protocols').get();PROTO=(s.exists&&s.data().text)||'';$('#proto').value=PROTO}catch(e){}}
$('#proto_save').onclick=async()=>{const t=$('#proto').value.trim();try{await db.doc('settings/protocols').set({text:t});PROTO=t;$('#proto_msg').textContent='Сақланди.'}catch(e){$('#proto_msg').textContent='Сақлашга рухсат йўқ (фақат муҳаррир).'}};
(async()=>{for(let i=0;i<40&&!db;i++)await new Promise(r=>setTimeout(r,250));if(db)loadProto()})();

/* ---------- муолажа варақаси ---------- */
const isInjD=d=>/укол|томчи/i.test(d.tur||'');
$('#nurse').onclick=async()=>{
  if(!R||!window.docx)return;const inj=(R.dori||[]).filter(isInjD);if(!inj.length)return;
  const {Document,Packer,Paragraph,TextRun,ImageRun,Table,TableRow,TableCell,WidthType,ShadingType,AlignmentType,BorderStyle,PageOrientation}=window.docx;
  const LAT=val('script')==='lat';const run=(t,o={})=>new TextRun({text:LAT?lat(String(t??'')):String(t??''),font:'Calibri',size:Math.round((o.size||11)*2),bold:!!o.b,color:o.c||'000000'});
  const P=(r,o={})=>new Paragraph({children:r,spacing:{after:(o.after??2)*20},alignment:o.al});
  const days=Math.min(14,Math.max(...inj.map(d=>parseInt(String(d.muddat||'').match(/(\d+)\s*кун/)?.[1]||'10'))));
  const LB={style:BorderStyle.SINGLE,size:4,color:'999999'};const lb={top:LB,bottom:LB,left:LB,right:LB,insideHorizontal:LB,insideVertical:LB};
  const W=15400,first=4600,dw=Math.floor((W-first)/days);
  const cell=(t,w,o={})=>new TableCell({width:{size:w,type:WidthType.DXA},shading:o.fill?{type:ShadingType.CLEAR,fill:o.fill,color:'auto'}:undefined,margins:{top:60,bottom:60,left:60,right:60},children:[P([run(t,{b:o.b,size:o.size||10})],{after:0,al:o.al})]});
  const head=new TableRow({tableHeader:true,children:[cell('Муолажа',first,{b:true,fill:'DDEEE4'}),...Array.from({length:days},(_,i)=>cell(`${i+1}-кун`,dw,{b:true,fill:'DDEEE4',al:AlignmentType.CENTER,size:9}))]});
  const rows=inj.map(d=>new TableRow({children:[cell(`${d.inn} ${d.doza||''}${d.savdo?' ('+d.savdo+')':''} — ${d.qanday||''}`,first),...Array.from({length:days},()=>cell('',dw))]}));
  const sign=new TableRow({children:[cell('Ҳамшира имзоси',first,{b:true}),...Array.from({length:days},()=>cell('',dw))]});
  const K=[...hdrParas(560,123),
    P([run('МУОЛАЖА ВАРАҚАСИ',{b:true,size:15,c:'00523A'})],{al:AlignmentType.CENTER,after:4}),
    P([run('Бемор: ',{b:true}),run(val('name')||'________________'),run('    Туғилган йили: ',{b:true}),run(val('byear')||'____'),run('    Аллергия: ',{b:true}),run(val('allergy')||'йўқ'),run('    Шифокор: ',{b:true}),run(val('doctor')||'________________')],{after:6}),
    new Table({width:{size:W,type:WidthType.DXA},columnWidths:[first,...Array(days).fill(dw)],borders:lb,rows:[head,...rows,sign]}),
    P([run('Ҳар муолажадан олдин: бемор исми, дори номи, доза ва аллергияни текширинг. Ножўя реакцияда — муолажани тўхтатиб, шифокорни чақиринг.',{size:10,c:'555555'})],{after:0})];
  const doc=new Document({sections:[{properties:{page:{size:{width:11906,height:16838,orientation:PageOrientation.LANDSCAPE},margin:{top:567,bottom:567,left:567,right:567}}},children:K}]});
  const btn=$('#nurse');btn.disabled=true;
  try{const blob=await Packer.toBlob(doc);await dl.save({filename:`muolaja_${(val('name')||'bemor').replace(/[\\/:*?"<>|]/g,'')}.docx`,data:blob});btn.textContent='Юклаб олинди'}catch(e){btn.textContent='Юклаб бўлмади'}
  setTimeout(()=>{btn.textContent='Муолажа варақаси';btn.disabled=false},2000)};

/* ---------- текширувлар: УТТ/МРТ хулосаси, InBody, снимок ---------- */
let EXT='report',EXR=null,EXF=[];
const EXH={report:'Радиолог ёки УТТ шифокори ёзган хулоса (матн, расм ёки PDF). Дастур асосий топилмаларни ажратади, тасниф (TI-RADS ва б.) ва кейинги қадамни ёзади.',
 inbody:'InBody натижаси (расм ёки PDF). Кўрсаткичлар ажратилади, нормага солиштирилади, мақсад ва тавсиялар ёзилади; вазн, ёғ % ва мушак массаси бемор маълумотига қўшилади.',
 image:'⚠ Тасвирнинг ўзи (снимок). Дастур радиолог эмас: тасвир фақат ёрдамчи тавсифланади, ташхис қўйилмайди. Ҳар доим радиолог хулосаси асосида қарор қилинг.'};
function setEx(t){EXT=t;document.querySelectorAll('#exType button').forEach(b=>b.setAttribute('aria-selected',b.dataset.t===t));$('#exHint').textContent=EXH[t];$('#exOut').innerHTML='';$('#exAct').hidden=true;EXR=null}
$('#exType').onclick=e=>{const t=e.target.dataset.t;if(t)setEx(t)};setEx('report');
const exDrop=$('#exDrop');$('#exPick').onclick=()=>$('#exFile').click();
$('#exFile').onchange=e=>{const l=[...e.target.files];e.target.value='';readExam(l)};
['dragover','dragenter'].forEach(t=>exDrop.addEventListener(t,e=>{e.preventDefault();exDrop.classList.add('over')}));
['dragleave','drop'].forEach(t=>exDrop.addEventListener(t,e=>{e.preventDefault();exDrop.classList.remove('over')}));
exDrop.addEventListener('drop',e=>readExam([...e.dataTransfer.files]));
document.addEventListener('paste',e=>{if($('#exam').hidden)return;const l=[...(e.clipboardData?.files||[])];if(l.length){e.preventDefault();e.stopImmediatePropagation();readExam(l)}},true);
const PATI=()=>`Бемор: ${val('sex')||'жинси номаълум'}, ${ageNow()?ageNow()+' ёш':'ёши номаълум'}${val('weight')?', вазн '+val('weight')+' кг':''}${val('height')?', бўй '+val('height')+' см':''}.`;
const EXP={
 report:`Бу — инструментал текширув хулосаси (УТТ, рентген, МРТ, КТ ва б.), уни радиолог ёки УТТ шифокори ёзган. Хулосани ўқи ва эндокринолог учун ўзбек тилида, кирилл ёзувида қисқа шарҳ туз.
Қоидалар: фақат хулосада ёзилганга таян, ҳеч нарсани ўйлаб топма. Ўлчамларни ўзгартирма.
Таснифлар: қалқонсимон без тугунига ACR TI-RADS (ва ТИАБ кераклиги ўлчам бўйича), буйрак усти бези тасодифий ҳосиласига (HU <10 — хавфсиз эҳтимоли; >4 см ёки HU >20 — қўшимча текширув ва гормонал скрининг), гипофиз аденомасига (микро <10 мм / макро ≥10 мм, кўриш нерви кесишмаси), остеопорозга (T-баҳо ≤ −2,5), жигар стеатозига даража — маълумот бор бўлса қўлла.
JSON: {"tur":"текширув ва соҳа","sana":"хулосадаги сана ёки бўш","topilmalar":[{"t":"топилма — қисқа","holat":"норма|ўзгариш"}],"tasnif":["масалан: Чап бўлак тугуни 14 мм, TI-RADS 4 — ТИАБ кўрсатилган"],"xulosa":"1–3 жумла","icd":[{"t":"","icd":""}],"tavsiya":["кейинги қадам"]}`,
 inbody:`Бу — InBody (биоимпеданс) таҳлили натижаси. Кўрсаткичларни ўқи ва эндокринолог учун ўзбек тилида, кирилл ёзувида шарҳ туз.
Ўқилади (бор бўлса): вазн, скелет мушаги массаси (SMM), ёғ массаси (BFM), ёғ фоизи (PBF), ТМИ, висцерал ёғ даражаси (VFL), асосий алмашинув (BMR), ECW/TBW, фаза бурчаги, бел-сон нисбати (WHR), InBody балли.
Нормалар: PBF эркак 10–20%, аёл 18–28%; VFL <10; ECW/TBW 0,36–0,39 (>0,39 — шиш/сув йиғилиши); WHR эркак <0,90, аёл <0,85; фаза бурчаги эркак >5°, аёл >4,5°. Ёғ юқори + мушак паст бўлса — «саркопеник семизлик» деб белгила.
Тавсияларда: ёғни камайтириш ва мушакни сақлаш мақсади, оқсил (г/кг), кунлик калория (BMR асосида, дефицит 500 ккал), куч машқи.
Фақат топилган рақамлар, ўйлаб топма.
JSON: {"tur":"InBody","sana":"","metrics":[{"k":"кўрсаткич","v":"қиймат ва бирлик","norma":"норма оралиғи","holat":"норма|юқори|паст"}],"fields":{"weight":0,"pbf":0,"smm":0,"vfl":0},"xulosa":"2–3 жумла","maqsad":[{"k":"","hozir":"","target":""}],"tavsiya":[""]}`,
 image:`Бу — тиббий тасвирнинг ўзи (снимок: УТТ, рентген, МРТ ёки КТ кесими). Сен радиолог эмассан ва тасвир сифати чекланган бўлиши мумкин. Эндокринологга ЁРДАМЧИ тавсиф бер, ўзбек тилида, кирилл ёзувида.
Қоидалар: аниқ ташхис қўйма; кўринаётган нарсани эҳтиёткорлик билан тавсифла («... га ўхшаш соҳа кўринади»); ишончинг паст бўлса, буни очиқ айт; ўлчамни тасвирдан тахмин қилма, агар тасвирда шкала/ўлчов ёзуви бўлмаса.
JSON: {"tur":"тахминий текширув тури ва соҳа","sifat":"тасвир сифати","ishonch":"паст|ўрта","topilmalar":[{"t":"","holat":"норма|ўзгариш|аниқ эмас"}],"xulosa":"1–2 жумла, «радиолог хулосаси керак» билан","tavsiya":["радиолог кўриги, қўшимча текширув"]}`};
async function readExam(list){
  if(!sample||busy||!list.length)return;EXF=list.slice(0,6);$('#exList').innerHTML=EXF.map(f=>`<span>${esc(f.name)}</span>`).join('');
  const out=$('#exOut');setBusy(true);thinking(out,'Ўқилмоқда… (20–60 сония)');$('#exAct').hidden=true;
  try{let texts=[],imgs=[];
    for(const f of EXF){if(f.type==='application/pdf'||/\.pdf$/i.test(f.name)){const r=await readPdf(f);if(r.text&&EXT!=='image')texts.push(r.text);else if(r.imgs)imgs.push(...r.imgs);else texts.push(r.text)}
      else if(/^text\//.test(f.type)||/\.txt$/i.test(f.name))texts.push(await f.text());else if(/\.docx$/i.test(f.name))texts.push(await readDocx(f));else if(!/^image\//.test(f.type)&&!/\.(jpe?g|png|heic|heif|webp|gif|bmp)$/i.test(f.name))throw {code:'fmt',name:f.name};else imgs.push(await toJpeg(f))}
    imgs=imgs.slice(0,maxImgs);
    const q=$('#exQ').value.trim();
    const prompt=`${EXP[EXT]}\n\n${PATI()}${q?'\nКлиник савол: '+q:''}${texts.length?'\n\nМАТН:\n'+texts.join('\n---\n').slice(0,40000):''}`;
    const opts={modelTier:'complex',cache:false};if(imgs.length)opts.images=imgs;
    EXR=await sample.json(prompt,opts)||{};renderExam();if(addExam(EXR,true))$('#exMsg').textContent='Бемор маълумотига автоматик қўшилди — ташхис тузилганда ҳисобга олинади.'}
  catch(e){out.innerHTML=`<div class="err">${errText(e)}</div>`}finally{setBusy(false)}
}
function renderExam(){const r=EXR||{};const o=[];
  if(EXT==='image')o.push(`<div class="al red">⚠ Ёрдамчи тавсиф — радиолог хулосаси ўрнини босмайди.${r.ishonch?' Ишонч даражаси: '+esc(r.ishonch)+'.':''}</div>`);
  o.push(`<div class="sec"><h3>${esc(r.tur||'Текширув')}${r.sana?' — '+esc(r.sana):''}</h3>${r.sifat?`<div class="hint">Тасвир сифати: ${esc(r.sifat)}</div>`:''}</div>`);
  if(r.metrics?.length)o.push(`<div class="sec"><div class="tw"><table class="t"><tr><th>Кўрсаткич</th><th>Натижа</th><th>Норма</th><th>Ҳолат</th></tr>${r.metrics.map(m=>`<tr><td>${esc(m.k)}</td><td><b>${esc(m.v)}</b></td><td class="g">${esc(m.norma)}</td><td style="${/юқори|паст/.test(m.holat)?'color:var(--warn);font-weight:600':''}">${esc(m.holat)}</td></tr>`).join('')}</table></div></div>`);
  if(r.topilmalar?.length)o.push(`<div class="sec"><h3>Топилмалар</h3><ul class="plain">${r.topilmalar.map(x=>`<li style="${/ўзгариш/.test(x.holat)?'color:var(--warn)':''}">${esc(x.t)}</li>`).join('')}</ul></div>`);
  if(r.tasnif?.length)o.push(`<div class="sec"><h3>Тасниф</h3><ul class="plain">${r.tasnif.map(x=>`<li><b>${esc(x)}</b></li>`).join('')}</ul></div>`);
  if(r.xulosa)o.push(`<div class="sec"><h3>Хулоса</h3><div>${esc(r.xulosa)}</div></div>`);
  if(r.icd?.length)o.push(`<div class="sec">${r.icd.map(x=>`<div class="item"><span class="t">${esc(x.t)}</span>${x.icd?`<span class="icd">${esc(x.icd)}</span>`:''}</div>`).join('')}</div>`);
  if(r.maqsad?.length)o.push(`<div class="sec"><h3>Мақсад</h3><div class="tw"><table class="t"><tr><th>Кўрсаткич</th><th>Ҳозир</th><th>Мақсад</th></tr>${r.maqsad.map(m=>`<tr><td>${esc(m.k)}</td><td>${esc(m.hozir)}</td><td>${esc(m.target)}</td></tr>`).join('')}</table></div></div>`);
  if(r.tavsiya?.length)o.push(`<div class="sec"><h3>Тавсиялар</h3><ul class="plain">${r.tavsiya.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>`);
  $('#exOut').innerHTML=o.join('');$('#exAct').hidden=false;$('#exWord').disabled=!window.docx;$('#exMsg').textContent=''}
let EXAMS=[];
function exLine(e){return `${e.tur||'Текширув'}${e.sana?' ('+e.sana+')':''}: ${e.xulosa||''}${e.tasnif?.length?' Тасниф: '+e.tasnif.join('; ')+'.':''}${e.topilmalar?.length?' Топилмалар: '+e.topilmalar.map(t=>t.t).join('; ')+'.':''}${e.icd?.length?' Кодлар: '+e.icd.map(x=>`${x.t} (${x.icd})`).join('; ')+'.':''}${e.metrics?.length?' Кўрсаткичлар: '+e.metrics.map(m=>`${m.k} ${m.v} (${m.holat})`).join('; ')+'.':''}${e.ext==='image'?' [снимок — ёрдамчи тавсиф, ишонч паст]':''}`}
function renderExams(){changed('exams');$('#exAttached').innerHTML=EXAMS.length?`<div class="note" style="margin-top:8px"><b>Бириктирилган текширувлар (ташхисга киради):</b>${EXAMS.map((e,i)=>`<div class="item"><span class="t">${esc(e.tur||'Текширув')}${e.sana?' — '+esc(e.sana):''}: ${esc(e.xulosa||'')}</span><button type="button" data-exrm="${i}">✕</button></div>`).join('')}</div>`:''}
$('#exAttached').onclick=e=>{const i=e.target.dataset.exrm;if(i!==undefined){EXAMS.splice(+i,1);renderExams()}};
function addExam(r,silent){if(!r||!(r.xulosa||r.topilmalar?.length||r.metrics?.length))return 0;let n=0;
  for(const [k,v] of Object.entries(r.fields||{})){const el=F.elements[k];if(el&&v){el.value=String(v).replace(',','.');el.classList.add('ff');n++}}
  const e={tur:r.tur,sana:r.sana,xulosa:r.xulosa,tasnif:r.tasnif||[],topilmalar:(r.topilmalar||[]).filter(t=>t.holat!=='норма'),icd:r.icd||[],metrics:(r.metrics||[]).filter(m=>m.holat&&m.holat!=='норма'),ext:EXT};
  const key=nrm(e.tur+'|'+e.sana);EXAMS=EXAMS.filter(x=>nrm(x.tur+'|'+x.sana)!==key);EXAMS.push(e);renderExams();renderCalc();renderAlerts();
  if(!silent)$('#exMsg').textContent=`Бемор маълумотига қўшилди${n?` (${n} та кўрсаткич)`:''} — ташхисга киради.`;return 1}
$('#exAdd').onclick=()=>addExam(EXR);
$('#exWord').onclick=async()=>{
  const r=EXR;if(!r||!window.docx)return;const D=window.docx;const {Document,Packer,Paragraph,TextRun,ImageRun,Table,TableRow,TableCell,WidthType,ShadingType,AlignmentType,BorderStyle}=D;
  const LAT=val('script')==='lat';const run=(t,o={})=>new TextRun({text:LAT?lat(String(t??'')):String(t??''),font:'Calibri',size:Math.round((o.size||12)*2),bold:!!o.b,italics:!!o.i,color:o.c||'000000'});
  const P=(rs,o={})=>new Paragraph({children:rs,spacing:{before:(o.before||0)*20,after:(o.after??2)*20},alignment:o.al,keepNext:!!o.keep,indent:o.ind?{left:o.ind}:undefined});
  const HD=(t,c='00523A')=>P([run(t,{b:true,c,size:12.5})],{before:6,after:3,keep:true});
  const LB={style:BorderStyle.SINGLE,size:4,color:'BBBBBB'};const lb={top:LB,bottom:LB,left:LB,right:LB,insideHorizontal:LB,insideVertical:LB};const W=10080;
  const cell=(t,w,o={})=>new TableCell({width:{size:w,type:WidthType.DXA},shading:o.fill?{type:ShadingType.CLEAR,fill:o.fill,color:'auto'}:undefined,margins:{top:50,bottom:50,left:90,right:90},children:[P([run(t,{size:10.5,b:o.b,c:o.c})],{after:0})]});
  const tbl=(rows,ws)=>new Table({width:{size:W,type:WidthType.DXA},columnWidths:ws,borders:lb,rows:rows.map((rw,i)=>new TableRow({children:rw.map((v,j)=>cell(v,ws[j],{b:i===0,fill:i===0?'DDEEE4':undefined,c:i>0&&j===3&&/юқори|паст/.test(v)?'B42318':undefined}))}))});
  const K=[...hdrParas(672,148)];
  const title=EXT==='inbody'?'ТАНА ТАРКИБИ ТАҲЛИЛИ (InBody) — ХУЛОСА':EXT==='image'?'ТАСВИР БЎЙИЧА ЁРДАМЧИ ТАВСИФ':'ИНСТРУМЕНТАЛ ТЕКШИРУВ ХУЛОСАСИ ШАРҲИ';
  K.push(P([run(title,{b:true,size:14,c:'00523A'})],{al:AlignmentType.CENTER,after:4}));
  K.push(P([run('Бемор: ',{b:true}),run(val('name')||'________________'),run('   Туғилган йили: ',{b:true}),run(val('byear')||'____'),run('   Сана: ',{b:true}),run(new Date().toLocaleDateString('ru-RU'))],{after:4}));
  K.push(P([run('Текширув: ',{b:true}),run((r.tur||'')+(r.sana?' ('+r.sana+')':''))],{after:4}));
  if(EXT==='image')K.push(P([run('Диққат: бу ёрдамчи тавсиф, радиолог хулосаси ўрнини босмайди.',{b:true,c:'B42318',size:11})],{after:4}));
  if(r.metrics?.length){K.push(HD('КЎРСАТКИЧЛАР'));K.push(tbl([['Кўрсаткич','Натижа','Норма','Ҳолат'],...r.metrics.map(m=>[m.k,m.v,m.norma,m.holat])],[3400,2200,2600,1880]))}
  if(r.topilmalar?.length){K.push(HD('ТОПИЛМАЛАР'));r.topilmalar.forEach(x=>K.push(P([run('• '+x.t,{c:/ўзгариш/.test(x.holat)?'B42318':'000000'})],{ind:170,after:1})))}
  if(r.tasnif?.length){K.push(HD('ТАСНИФ'));r.tasnif.forEach(x=>K.push(P([run('• '+x,{b:true})],{ind:170,after:1})))}
  if(r.xulosa){K.push(HD('ХУЛОСА'));K.push(P([run(r.xulosa)]))}
  if(r.icd?.length)K.push(P([run(r.icd.map(x=>`${x.t}${x.icd?' ('+x.icd+')':''}`).join('; '),{i:true,size:11})],{before:2}));
  if(r.maqsad?.length){K.push(HD('МАҚСАД'));K.push(tbl([['Кўрсаткич','Ҳозир','Мақсад'],...r.maqsad.map(m=>[m.k,m.hozir,m.target])],[3800,2600,3680]))}
  if(r.tavsiya?.length){K.push(HD('ТАВСИЯЛАР'));r.tavsiya.forEach(x=>K.push(P([run('• '+x)],{ind:170,after:1})))}
  K.push(P([run('Шифокор: '+(val('doctor')||'________________________'),{b:true,size:11.5}),run('   Имзо: __________',{size:11.5})],{before:10}));
  const doc=new Document({styles:{default:{document:{run:{font:'Calibri',size:24}}}},sections:[{properties:{page:{size:{width:11906,height:16838},margin:{top:567,bottom:567,left:907,right:907}}},children:K}]});
  const btn=$('#exWord');btn.disabled=true;
  try{const blob=await Packer.toBlob(doc);await dl.save({filename:`${EXT==='inbody'?'InBody':'xulosa'}_${(val('name')||'bemor').replace(/[\\/:*?"<>|]/g,'')}.docx`,data:blob});btn.textContent='Юклаб олинди'}catch(e){btn.textContent='Юклаб бўлмади'}
  setTimeout(()=>{btn.textContent='Word хулоса';btn.disabled=false},2000)};
/* ---------- филиал ---------- */
const BRN={tash:'Тошкент филиали',bux:'Бухоро филиали'};
let BR='tash',BUXLOGO=null;try{BR=localStorage.getItem('gp_branch')||'tash'}catch(e){}
$('#branch').value=BR;$('#ldropBr').textContent=BRN[BR];
$('#branch').onchange=()=>{BR=$('#branch').value;try{localStorage.setItem('gp_branch',BR)}catch(e){}$('#ldropBr').textContent=BRN[BR];
  if(typeof renderLabs==='function')renderLabs();if(LABSEL.length){LABSEL.forEach(t=>{const l=LABS.find(x=>x.id===t.id);if(l)t.price=priceOf(l)});renderOrder(true)}};
const priceOf=l=>Number(l?.['price_'+BR]??l?.price??0)||0;
(async()=>{for(let i=0;i<40&&!db;i++)await new Promise(r=>setTimeout(r,250));if(!db)return;try{const s=await db.doc('settings/branding').get();BUXLOGO=(s.exists&&s.data().bux)||null;if(BUXLOGO)$('#buxMsg').textContent='Бухоро бланкаси юкланган.'}catch(e){}})();
$('#buxLogo').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;
  try{const bmp=await createImageBitmap(f);const k=Math.min(1,1600/bmp.width);const c=document.createElement('canvas');c.width=Math.round(bmp.width*k);c.height=Math.round(bmp.height*k);
    const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(bmp,0,0,c.width,c.height);
    const o={url:c.toDataURL('image/jpeg',0.88),w:c.width,h:c.height};await db.doc('settings/branding').set({bux:o});BUXLOGO=o;$('#buxMsg').textContent='Сақланди.'}
  catch(err){$('#buxMsg').textContent='Сақлаб бўлмади (фақат муҳаррир ёки расм жуда катта).'}};
function hdrParas(w,h){const D=window.docx;
  if(BR==='bux'){
    if(BUXLOGO)return [new D.Paragraph({children:[new D.ImageRun({type:'jpg',data:b64bytes(BUXLOGO.url),transformation:{width:w,height:Math.round(w*BUXLOGO.h/BUXLOGO.w)}})],alignment:D.AlignmentType.CENTER,spacing:{after:60}})];
    const t=(x,o={})=>new D.TextRun({text:x,font:'Calibri',size:o.size||20,bold:!!o.b,color:o.c||'00523A'});
    return [new D.Paragraph({children:[t('GORMONIK PLUS',{b:true,size:40}),t('   |   GORMON VA DIABET MARKAZI',{b:true,size:24})],alignment:D.AlignmentType.CENTER,spacing:{after:0}}),
      new D.Paragraph({children:[t('BUXORO FILIALI',{b:true,size:20,c:'75AA3E'})],alignment:D.AlignmentType.CENTER,spacing:{after:40}}),
      new D.Paragraph({children:[t('Manzil: Buxoro sh., Severniy mikrorayon, G‘azli shossesi 4 (Sadaf to‘yxonasi yonida)     Murojaat uchun: +998 99 708 88 68',{size:18,c:'333333'})],alignment:D.AlignmentType.CENTER,spacing:{after:120},border:{bottom:{style:D.BorderStyle.SINGLE,size:18,color:'00523A',space:4}}})]}
  return [new D.Paragraph({children:[new D.ImageRun({type:'jpg',data:b64bytes(HDR),transformation:{width:w,height:h}})],alignment:D.AlignmentType.CENTER,spacing:{after:60}})]}

/* ---------- лаборатория нархномаси ---------- */
let LABS=[],LABSEL=[],ORDER=[];
const fmt=n=>Number(n||0).toLocaleString('ru-RU').replace(/,/g,' ');
(async()=>{for(let i=0;i<40&&!db;i++)await new Promise(r=>setTimeout(r,250));if(!db)return;
  db.collection('labs').onSnapshot(s=>{LABS=s.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>(a.group||'').localeCompare(b.group||'')||(a.name||'').localeCompare(b.name||''));renderLabs()},()=>{})})();
function renderLabs(){const q=nrm($('#l_q').value);const L=LABS.filter(l=>!q||nrm(l.name+' '+l.group).includes(q));$('#l_count').textContent=`${L.length} та таҳлил`;
  $('#labNames').innerHTML=LABS.map(l=>`<option value="${esc(l.name)}">${fmt(priceOf(l))} сўм</option>`).join('');
  $('#l_body').innerHTML=L.map(l=>`<tr><td><b>${esc(l.name)}</b></td><td><input data-lp="${esc(l.id)}" data-br="tash" type="number" min="0" value="${l.price_tash??l.price??''}" style="width:100px;padding:3px 6px"></td><td><input data-lp="${esc(l.id)}" data-br="bux" type="number" min="0" value="${l.price_bux??l.price??''}" style="width:100px;padding:3px 6px"></td><td class="g">${esc(l.group||'')}</td><td class="g">${esc(l.prep||'')}</td><td><button data-ldel="${esc(l.id)}">Ўчириш</button></td></tr>`).join('')||'<tr><td colspan="5">Нархнома ҳали юкланмаган.</td></tr>'}
$('#l_q').oninput=renderLabs;
$('#l_body').addEventListener('change',async e=>{const id=e.target.dataset.lp,br=e.target.dataset.br;if(!id||!br)return;try{await db.collection('labs').doc(id).update({['price_'+br]:Number(e.target.value)||0})}catch(err){$('#l_msg').textContent='Ўзгартиришга рухсат йўқ (фақат муҳаррир).'}});
$('#l_body').onclick=async e=>{const id=e.target.dataset.ldel;if(!id)return;try{await db.collection('labs').doc(id).delete()}catch(err){$('#l_msg').textContent='Ўчиришга рухсат йўқ (фақат муҳаррир).'}};
$('#l_add').onclick=async()=>{const o={name:$('#l_name').value.trim(),price_tash:Number($('#l_price').value)||0,price_bux:Number($('#l_price_b').value)||0,group:$('#l_group').value.trim(),prep:$('#l_prep').value.trim()};if(!o.name)return;
  try{await db.collection('labs').add(o);['#l_name','#l_price','#l_price_b','#l_prep'].forEach(x=>$(x).value='');$('#l_msg').textContent='Қўшилди: '+o.name}catch(e){$('#l_msg').textContent='Қўшишга рухсат йўқ (фақат муҳаррир).'}};
const ldrop=$('#ldrop');$('#lpick').onclick=()=>$('#lfile').click();
$('#lfile').onchange=e=>{const l=[...e.target.files];e.target.value='';importLabs(l)};
['dragover','dragenter'].forEach(t=>ldrop.addEventListener(t,e=>{e.preventDefault();ldrop.classList.add('over')}));
['dragleave','drop'].forEach(t=>ldrop.addEventListener(t,e=>{e.preventDefault();ldrop.classList.remove('over')}));
ldrop.addEventListener('drop',e=>importLabs([...e.dataTransfer.files]));
const PROMPT_LAB=`Бу — лаборатория нархномаси. Ҳар бир таҳлилни ажрат: "name" — таҳлил номи (қисқа ва аниқ, кирилл ёзувида, масалан «ТТГ», «Гликирланган гемоглобин (HbA1c)», «Умумий қон таҳлили»), "price" — нархи сўмда (фақат рақам), "group" — бири: Гематология, Биокимё, Гормонлар, Қалқонсимон без, Диабет, Витамин ва микроэлементлар, Сийдик, Иммунология ва инфекциялар, Коагулограмма, Бошқа; "prep" — тайёргарлик бўлса (оч қоринга, эрталаб, циклнинг 3–5-куни ва б.), бўлмаса бўш.
Комплекс/пакетларни ҳам ўз номи билан битта банд қил. Ҳеч нарсани ўйлаб топма. Фақат JSON: {"items":[{"name":"","price":0,"group":"","prep":""}]}`;
async function importLabs(list){
  if(!sample||!db||!list.length)return;const msg=$('#l_msg');
  try{msg.textContent='Файл ўқилмоқда…';let lines=[],imgs=[];
    for(const f of list.slice(0,6)){
      if(/\.(xlsx|xls|ods)$/i.test(f.name)){if(!window.XLSX)throw {code:'xlsx'};lines.push(...(await readTable(f)).split('\n'))}
      else if(/\.(csv|txt)$/i.test(f.name)||/^text\//.test(f.type))lines.push(...(await f.text()).split('\n'));
      else if(f.type==='application/pdf'||/\.pdf$/i.test(f.name)){const r=await readPdf(f);if(r.text)lines.push(...r.text.split(/\n|\s{3,}/));else imgs.push(...r.imgs)}
      else if(/\.docx$/i.test(f.name))lines.push(...(await readDocx(f)).split('\n'));
      else if(!/^image\//.test(f.type)&&!/\.(jpe?g|png|heic|heif|webp|gif|bmp)$/i.test(f.name))throw {code:'fmt',name:f.name};
      else imgs.push(await toJpeg(f))}
    lines=lines.map(l=>l.trim()).filter(l=>l.replace(/[;,\s]/g,'').length>2);
    const chunks=[];for(let i=0;i<lines.length;i+=150)chunks.push(lines.slice(i,i+150).join('\n'));
    let items=[];
    for(let i=0;i<chunks.length;i++){msg.textContent=`Таҳлиллар ажратилмоқда… ${i+1}/${chunks.length}`;const r=await sample.json(PROMPT_LAB+'\n\nНАРХНОМА:\n'+chunks[i],{modelTier:'default',cache:false});items.push(...((r&&r.items)||[]))}
    for(let i=0;i<imgs.length;i+=Math.max(1,maxImgs)){msg.textContent='Расмдаги нархнома ўқилмоқда…';const r=await sample.json(PROMPT_LAB,{images:imgs.slice(i,i+maxImgs),modelTier:'default',cache:false});items.push(...((r&&r.items)||[]))}
    items=items.filter(x=>x&&x.name);if(!items.length){msg.textContent='Файлда таҳлил топилмади.';return}
    if($('#lreplace').checked){msg.textContent='Эски нархнома ўчирилмоқда…';for(const l of LABS){try{await db.collection('labs').doc(l.id).delete()}catch(e){}}}
    const byName=new Map(($('#lreplace').checked?[]:LABS).map(l=>[nrm(l.name),l]));let add=0,upd=0,k=0;
    for(const it of items){k++;if(k%5===0)msg.textContent=`Базага ёзилмоқда… ${k}/${items.length}`;const ex=byName.get(nrm(it.name));
      const o={name:it.name,['price_'+BR]:Number(it.price)||0,group:it.group||'Бошқа',prep:it.prep||''};
      try{if(ex){await db.collection('labs').doc(ex.id).update(o);upd++}else{await db.collection('labs').add(o);byName.set(nrm(it.name),o);add++}}catch(e){msg.textContent='Ёзишга рухсат йўқ (фақат муҳаррир).';return}}
    msg.textContent=`Тайёр (${BRN[BR]} нархлари): ${add} та янги таҳлил, ${upd} та нарх янгиланди.`}
  catch(e){msg.textContent=e&&e.code==='xlsx'?'Excel ўқилмади — CSV қилиб сақланг.':errText(e)}
}

/* ---------- таҳлил буюртмаси ---------- */
async function pickLabs(redo){
  if(!sample||busy)return;const data=collect();
  if(!val('complaint')&&!val('objective')&&!CTX.history){$('#labMsg').textContent='Аввал шикоят ёки объектив кўрикни ёзинг.';return}
  const cat=LABS.length?LABS.map(l=>`${l.id} | ${l.name} | ${priceOf(l)} | ${l.group||''}`).join('\n'):'';
  setBusy(true);$('#labMsg').textContent='Таҳлиллар танланмоқда…';
  const keepOn=LABSEL.filter(t=>t.on).map(t=>t.name),keepOff=LABSEL.filter(t=>!t.on).map(t=>t.name);
  const redoTxt=redo?`\nШИФОКОР ТАНЛАГАН (албатта қолдир): ${keepOn.join('; ')||'—'}\nШИФОКОР ОЛИБ ТАШЛАГАН (қайта қўшма): ${keepOff.join('; ')||'—'}\nШИФОКОР ИЗОҲИ: ${$('#labNote').value||'—'}\n`:'';
  const prompt=`Сен тажрибали эндокринологсан. Бемор шикояти, анамнези ва объектив кўригига қараб ташхис учун ЭНГ КЕРАКЛИ лаборатория таҳлилларини танла.${redoTxt}
Қоидалар: аввал ташхисни аниқлаш ва хавфли ҳолатни истисно қилиш учун зарурлари ("zarur": true), кейин қўшимчалари ("zarur": false). Ортиқча таҳлил буюрма — бемор пулини ҳисобга ол. Яқинда (3 ойдан кам) қилинган ва натижаси бор таҳлилни қайта буюрма, агар клиник зарурат бўлмаса.
${cat?'Фақат шу НАРХНОМАДАН танла ("id" — нархномадаги id). Керакли таҳлил нархномада бўлмаса, "id" бўш қолдириб "name" ини ёз.\nНАРХНОМА (id | номи | нархи | гуруҳи):\n'+cat:'Нархнома йўқ — таҳлил номларини ёз.'}
"tayyorlov" — беморга тайёргарлик бўйича 1–3 жумла (оч қоринга, эрталаб 08–10, биотин 72 соат олдин тўхтатилсин, аёлда циклнинг куни ва б., фақат танланган таҳлилларга мос).
Фақат JSON: {"tests":[{"id":"","name":"","why":"3–6 сўз","zarur":true}],"tayyorlov":"","yonalish":"дастлабки фикр — 1 жумла"}

БЕМОР:
${data.join('\n')}${CTX.history?`

ҚАЙТА КЎРИК: олдинги қабулда нормадан четга чиққан кўрсаткичларни (масалан инсулин, кортизол, ферритин, D витамин, АЛТ/АСТ юқори ёки паст бўлса) қайта текширишни биринчи навбатда таклиф қил — "why" да «аввал юқори эди» каби ёз; дори самарадорлиги ва хавфсизлигини назорат қилувчи таҳлилларни қўш; меъёрда бўлган ва барқарор кўрсаткичларни такрорлама.
ОЛДИНГИ ТАШРИФЛАР:
${CTX.history}`:''}`;
  try{const r=await sample.json(prompt,{modelTier:'complex',cache:false})||{};
    const offSet=new Set(redo?keepOff.map(nrm):[]);const prevOn=redo?LABSEL.filter(t=>t.on):[];
    LABSEL=(r.tests||[]).filter(t=>!offSet.has(nrm(t.name))).map(t=>{const l=LABS.find(x=>x.id===t.id)||LABS.find(x=>nrm(x.name)===nrm(t.name));return {id:l?.id||'',name:l?.name||t.name,price:l?priceOf(l):0,prep:l?.prep||'',why:t.why||'',zarur:!!t.zarur,on:!!t.zarur,missing:!l&&LABS.length>0}});
    for(const t of prevOn)if(!LABSEL.some(x=>nrm(x.name)===nrm(t.name)))LABSEL.push({...t,on:true});
    LABSEL.tayyorlov=r.tayyorlov||'';LABSEL.yonalish=r.yonalish||'';renderOrder(true);changed('labs');$('#labMsg').textContent=r.yonalish?'Дастлабки фикр: '+r.yonalish:''}
  catch(e){$('#labMsg').textContent=errText(e)}finally{setBusy(false)}
}
$('#labPick').onclick=()=>pickLabs(false);$('#labRedo').onclick=()=>pickLabs(true);
$('#labAdd').addEventListener('change',()=>{const v=nrm($('#labAdd').value);const l=LABS.find(x=>nrm(x.name)===v)||LABS.find(x=>nrm(x.name).includes(v));
  if(!l){$('#labMsg').textContent='Нархномада топилмади.';return}const ex=LABSEL.find(t=>t.id===l.id);if(ex)ex.on=true;else{const tp=LABSEL.tayyorlov,yo=LABSEL.yonalish;LABSEL.push({id:l.id,name:l.name,price:priceOf(l),prep:l.prep||'',why:'шифокор қўшди',zarur:true,on:true});LABSEL.tayyorlov=tp;LABSEL.yonalish=yo}
  $('#labAdd').value='';renderOrder(true);changed('labs')});
function renderOrder(fromPick){
  const L=fromPick?LABSEL:(ORDER.length?ORDER.map(t=>({...t,on:true})):LABSEL);if(!fromPick&&ORDER.length)LABSEL=L;
  if(!L.length){$('#labList').innerHTML='';$('#labAct').hidden=true;$('#labEdit').hidden=true;return}
  $('#labList').innerHTML=`<div class="tw"><table class="t"><tr><th></th><th>Таҳлил</th><th>Нима учун</th><th style="text-align:right">Нархи</th></tr>${L.map((t,i)=>`<tr${t.zarur?'':' style="opacity:.85"'}><td><input type="checkbox" data-li="${i}" ${t.on?'checked':''} style="width:auto"></td><td><b>${esc(t.name)}</b>${t.zarur?'':' <span class="bad">қўшимча</span>'}${t.missing?' <span class="bad" style="color:var(--warn)">нархномада йўқ</span>':''}</td><td class="g">${esc(t.why)}</td><td style="text-align:right;white-space:nowrap">${t.price?fmt(t.price):'—'}</td></tr>`).join('')}</table></div>${LABSEL.tayyorlov?`<div class="note" style="margin-top:8px"><b>Тайёргарлик:</b> ${esc(LABSEL.tayyorlov)}</div>`:''}`;
  $('#labAct').hidden=false;$('#labEdit').hidden=false;updTotal()}
function updTotal(){const sel=LABSEL.filter(t=>t.on);$('#labTotal').textContent=`${sel.length} та таҳлил — жами ${fmt(sel.reduce((s,t)=>s+(t.price||0),0))} сўм`}
$('#labList').addEventListener('change',e=>{const i=e.target.dataset.li;if(i===undefined)return;LABSEL[i].on=e.target.checked;updTotal();changed('labs')});
$('#labWord').onclick=async()=>{
  const sel=LABSEL.filter(t=>t.on);if(!sel.length||!window.docx)return;
  const {Document,Packer,Paragraph,TextRun,ImageRun,Table,TableRow,TableCell,WidthType,ShadingType,AlignmentType,BorderStyle}=window.docx;
  const LAT=val('script')==='lat';const run=(t,o={})=>new TextRun({text:LAT?lat(String(t??'')):String(t??''),font:'Calibri',size:Math.round((o.size||12)*2),bold:!!o.b,color:o.c||'000000'});
  const P=(r,o={})=>new Paragraph({children:r,spacing:{before:(o.before||0)*20,after:(o.after??2)*20},alignment:o.al});
  const LB={style:BorderStyle.SINGLE,size:4,color:'BBBBBB'};const lb={top:LB,bottom:LB,left:LB,right:LB,insideHorizontal:LB,insideVertical:LB};
  const ws=[700,6080,1300,2000];const cell=(t,w,o={})=>new TableCell({width:{size:w,type:WidthType.DXA},shading:o.fill?{type:ShadingType.CLEAR,fill:o.fill,color:'auto'}:undefined,margins:{top:50,bottom:50,left:90,right:90},children:[P([run(t,{b:o.b,size:11})],{after:0,al:o.al})]});
  const total=sel.reduce((s,t)=>s+(t.price||0),0);
  const rows=[new TableRow({tableHeader:true,children:['№','Таҳлил','✓','Нархи, сўм'].map((h,j)=>cell(h,ws[j],{b:true,fill:'DDEEE4',al:j>1?AlignmentType.CENTER:undefined}))}),
    ...sel.map((t,i)=>new TableRow({children:[cell(String(i+1),ws[0]),cell(t.name,ws[1]),cell('☐',ws[2],{al:AlignmentType.CENTER}),cell(t.price?fmt(t.price):'—',ws[3],{al:AlignmentType.RIGHT})]})),
    new TableRow({children:[cell('',ws[0]),cell('ЖАМИ',ws[1],{b:true}),cell('',ws[2]),cell(fmt(total),ws[3],{b:true,al:AlignmentType.RIGHT})]})];
  const K=[...hdrParas(672,148),
    P([run('ТАҲЛИЛЛАРГА ЙЎЛЛАНМА',{b:true,size:15,c:'00523A'})],{al:AlignmentType.CENTER,after:4}),
    P([run('Бемор: ',{b:true}),run(val('name')||'________________'),run('   Туғилган йили: ',{b:true}),run(val('byear')||'____'),run('   Сана: ',{b:true}),run(new Date().toLocaleDateString('ru-RU')),run('   Филиал: ',{b:true}),run(BRN[BR])],{after:6}),
    new Table({width:{size:10080,type:WidthType.DXA},columnWidths:ws,borders:lb,rows})];
  const preps=[LABSEL.tayyorlov,...new Set(sel.map(t=>t.prep).filter(Boolean))].filter(Boolean);
  if(preps.length){K.push(P([run('Тайёргарлик:',{b:true,c:'00523A'})],{before:8,after:2}));preps.forEach(p=>K.push(P([run('• '+p,{size:11.5})],{after:1})))}
  K.push(P([run('Натижалар тайёр бўлгач, шифокорга қайта келинг — даво режаси натижага қараб тузилади.',{size:11.5,c:'555555'})],{before:6}));
  K.push(P([run('Шифокор: '+(val('doctor')||'________________________'),{b:true,size:11.5}),run('   Имзо: __________',{size:11.5})],{before:10}));
  const doc=new Document({styles:{default:{document:{run:{font:'Calibri',size:24}}}},sections:[{properties:{page:{size:{width:11906,height:16838},margin:{top:567,bottom:567,left:907,right:907}}},children:K}]});
  const btn=$('#labWord');btn.disabled=true;
  try{const blob=await Packer.toBlob(doc);await dl.save({filename:`tahlil_${(val('name')||'bemor').replace(/[\\/:*?"<>|]/g,'')}.docx`,data:blob});btn.textContent='Юклаб олинди';
    ORDER=sel.map(({id,name,price,prep,why,zarur})=>({id,name,price,prep,why,zarur}));changed('order');if(ENV.onLabOrder){ENV.onLabOrder({patient_name:val('name'),patient_byear:val('byear'),complaint:val('complaint'),objective:val('objective'),items:ORDER.map(t=>({item_id:String(t.id),name:t.name,price:Number(t.price)||0,why:t.why||'',zarur:!!t.zarur,prep:t.prep||''})),total_price:ORDER.reduce((s,t)=>s+(Number(t.price)||0),0),preparation:LABSEL.tayyorlov||'',initial_thought:LABSEL.yonalish||'',note:'Gormonik Plus — Ташхис ва даво ('+BRN[BR]+')'}).then(m=>{if(m)$('#labMsg').textContent=($('#labMsg').textContent+' '+m).trim()}).catch(()=>{})}}
  catch(e){btn.textContent='Юклаб бўлмади'}
  setTimeout(()=>{btn.textContent='Йўлланма ва чек (Word)';btn.disabled=false},2200)};

renderCalc();renderAlerts();

/* ======================= СТАЦИОНАР ======================= */
{
const sv=id=>{const e=$('#'+id);if(!e)return null;const v=String(e.value||'').trim().replace(',','.');if(v==='')return null;const n=parseFloat(v);return Number.isFinite(n)?n:null};
const r1=x=>Math.round(x*10)/10, r0=x=>Math.round(x);
const ST_FIELDS=['st_name','st_w','st_age','st_sex','st_glu','st_ket','st_ph','st_hco3','st_k','st_na','st_urea','st_cr','st_ca','st_alb','st_bp','st_hr','st_t','st_gcs','st_risk','st_preg','st_note'];
const KU_FIELDS=['ku_days','ku_alg','ku_home','ku_note'];
let ST_APPROVED=null,ST_SEL='',ST_PLAN=null,ST_ID=null,KU_ID=null,ST_RESTORING=false;
const stPatient=()=>{try{return ENV.getPatient?ENV.getPatient():null}catch(e){return null}};
const stName=()=>$('#st_name').value.trim()||(stPatient()?.name||'');
const fileSafe=s=>String(s||'bemor').replace(/[\\/:*?"<>|]/g,'').trim()||'bemor';
const stInputs=()=>{const o={};for(const id of [...ST_FIELDS,...KU_FIELDS]){const e=$('#'+id);if(e)o[id]=e.value}return o};
const stSetInputs=v=>{if(!v)return;for(const id of [...ST_FIELDS,...KU_FIELDS]){const e=$('#'+id);if(e&&id in v)e.value=v[id]??''}};
const stDb=()=>db&&db.stationary?db.stationary:null;

/* ---------- протоколлар тасдиғи (settings/stationary, фақат муҳаррир ёзади) ---------- */
function stBanner(){const b=$('#st_banner');const ok=!!(ST_APPROVED&&ST_APPROVED.approved);
  $('#st_appr').checked=ok;$('#st_apprby').value=(ST_APPROVED&&ST_APPROVED.by)||'';
  if(ok){b.className='note mb-3';b.textContent=`✓ Протоколлар тасдиқланган: ${ST_APPROVED.by||''}${ST_APPROVED.at?', '+new Date(ST_APPROVED.at).toLocaleDateString('ru-RU'):''}. Ҳар бир дозани шифокор текширади.`}
  else{b.className='al red mb-3';b.textContent='⚠ СИНОВ РЕЖИМИ: протоколлар клиника реаниматологи томонидан ҳали тасдиқланмаган. Ҳар бир дозани шифокор текширади.'}}
(async()=>{for(let i=0;i<40&&!db;i++)await new Promise(r=>setTimeout(r,250));if(!db)return;
  try{if(user&&user.canEdit&&user.canEdit())$('#st_apprBox').hidden=false}catch(e){}
  try{const s=await db.doc('settings/stationary').get();ST_APPROVED=s.exists?s.data():null}catch(e){}stBanner()})();
$('#st_apprsave').onclick=async()=>{const by=$('#st_apprby').value.trim(),ok=$('#st_appr').checked;
  if(ok&&!by){$('#st_apprmsg').textContent='Ким тасдиқлаганини ёзинг.';$('#st_apprby').focus();return}
  const v={approved:ok,by,at:new Date().toISOString()};
  try{await db.doc('settings/stationary').set(v);ST_APPROVED=v;stBanner();$('#st_apprmsg').textContent='Сақланди.'}
  catch(e){$('#st_apprmsg').textContent=e&&e.code==='permission_denied'?'Фақат бош шифокор (муҳаррир).':errText(e)}};

/* ---------- ҳисоблар ---------- */
function stEgfr(){const cr=sv('st_cr'),age=sv('st_age'),f=$('#st_sex').value==='f';if(!(cr&&age))return null;
  const s=cr/88.4,k=f?0.7:0.9,a=f?-0.241:-0.302;
  return Math.round(142*Math.pow(Math.min(s/k,1),a)*Math.pow(Math.max(s/k,1),-1.2)*Math.pow(0.9938,age)*(f?1.012:1))}
function stP(){return {w:sv('st_w'),age:sv('st_age'),sex:$('#st_sex').value,glu:sv('st_glu'),k:sv('st_k'),na:sv('st_na'),ph:sv('st_ph'),
  risk:!!$('#st_risk').value,gcs:$('#st_gcs').value,preg:!!$('#st_preg').value,egfr:stEgfr()}}
function stCalc(){const out=[];const na=sv('st_na'),g=sv('st_glu'),u=sv('st_urea'),ca=sv('st_ca'),al=sv('st_alb');
  if(na&&g){const osm=2*na+g+(u||0);out.push({k:'Осмолярлик',v:r0(osm)+' мОсм/кг'+(u==null?' (мочевинасиз)':''),w:osm>320});out.push({k:'Тузатилган Na',v:r1(na+0.3*Math.max(0,g-5.5))+' ммоль/л'})}
  if(ca&&al){const cc=ca+0.02*(40-al);out.push({k:'Тузатилган Ca',v:cc.toFixed(2)+' ммоль/л',w:cc>2.6||cc<2.1})}
  const e=stEgfr();if(e!=null)out.push({k:'КФТ (CKD-EPI)',v:e+' мл/дақ',w:e<30});
  if(!sv('st_w'))out.push({k:'Вазн',v:'киритилмаган — доза ҳисобланмайди',w:true});
  $('#st_calc').innerHTML=out.map(x=>`<span class="pill${x.w?' warn':''}">${esc(x.k)}: <b>${esc(x.v)}</b></span>`).join('')}

/* ---------- эндокрин шошилинч протоколлар (қатъий ҳисоб) ---------- */
const KCL=[['7,5%','1 мл = 1 ммоль',1],['4%','1 мл = 0,54 ммоль',0.54]];
const kml=m=>KCL.map(([n,_,c])=>`KCl ${n} — ${r1(m/c)} мл`).join(' ёки ');
const PROTOS={
 dka:{t:'Диабетик кетоацидоз (ДКА)',crit:'Глюкоза ≥11 ммоль/л (ёки маълум диабет) + кетон ≥3 ммоль/л + pH <7,3 ёки HCO₃ <18.',
  plan(p){const S=[],W=[];const w=p.w;
   S.push(['1. Суюқлик',p.risk?'NaCl 0,9% 500 мл 1 соатда, кейин қайта баҳолаш (юрак/буйрак/кекса)':'NaCl 0,9% 1000 мл 1-соатда','Кейин: 1000 мл 2 соатда × 2, 1000 мл 4 соатда × 2 — АБ ва диурезга қараб']);
   if(p.k!=null&&p.k<3.5){W.push(`K ${p.k} <3,5 — ИНСУЛИННИ БОШЛАМАНГ. Аввал калий тўлдирилади (K ≥3,5 бўлгунча).`);
     S.push(['2. Калий (биринчи навбатда)','KCl 20 ммоль/соат марказий венага (ЭКГ назорати) ёки 10 ммоль/соат периферик',`20 ммоль = ${kml(20)}. Периферик венада концентрация ≤40 ммоль/л.`])}
   const rate=Math.min(0.1*w,15);
   S.push([p.k!=null&&p.k<3.5?'3. Инсулин (K ≥3,5 бўлгач)':'2. Инсулин (доимий тезликда)',`Актрапид 50 ЕД + NaCl 0,9% 50 мл (1 ЕД = 1 мл) — перфузор ${r1(rate)} мл/соат (${r1(rate)} ЕД/соат = 0,1 ЕД/кг/соат)`,'Болюс шарт эмас. Узайтирилган инсулин (гларгин/деглудек) тўхтатилмайди.']);
   if(p.k==null)W.push('Калий номаълум — инсулиндан олдин K ни текширинг.');
   else if(p.k>5.5)S.push(['Калий','K >5,5 — калий берилмайди','1 соатдан кейин қайта K']);
   else if(p.k>=3.5)S.push(['Калий',`ҳар 1 литр суюқликка 40 ммоль KCl (${kml(40)})`,'K 4,0–5,0 оралиғида ушланади']);
   S.push(['Глюкоза <14 ммоль/л бўлганда','Глюкоза 10% 125 мл/соат қўшилади (NaCl билан параллел), инсулин давом этади','Мақсад: глюкоза 9–14, кетон камайиши давом этсин']);
   S.push(['Бикарбонат','Фақат pH <6,9 бўлса','']);
   if(p.ph!=null&&p.ph<6.9)W.push('pH <6,9 — бикарбонат масаласини реаниматолог билан ҳал қилинг.');
   return {S,W,mon:'Глюкоза ва кетон ҳар соатда; K — 1, 2 соатда, кейин ҳар 2 соатда; pH/HCO₃ — 1, 2, 6, 12 соатда; диурез ҳар соатда (≥0,5 мл/кг/соат = '+r0(0.5*w)+' мл/соат).',
    goal:'Кетон ≥0,5 ммоль/л/соат, глюкоза ~3 ммоль/л/соат, HCO₃ ≥3 ммоль/л/соат камаяди/ошади. Етмаса — инсулин +1 ЕД/соат.',
    stop:'Тугаш мезони: кетон <0,6 ва pH >7,3. Тери остига инсулинга ўтгач, инфузия яна 30–60 дақиқа давом этади.'}}},
 hhs:{t:'Гиперосмоляр гипергликемик ҳолат',crit:'Глюкоза ≥30 ммоль/л + осмолярлик >320 + кетон <3, pH ≥7,3.',
  plan(p){const S=[],W=[];const w=p.w;
   S.push(['1. Суюқлик',p.risk?'NaCl 0,9% 500 мл 1 соатда, қайта баҳолаш':'NaCl 0,9% 1000 мл 1-соатда','Кейинги 12 соатда 3–6 л; мақсад: осмолярлик 3–8 мОсм/кг/соат камайиши']);
   S.push(['2. Инсулин',`Фақат кетон >1 ёки суюқлик билан глюкоза тушмаса: Актрапид 50 ЕД/50 мл — ${r1(0.05*w)} мл/соат (0,05 ЕД/кг/соат)`,'Глюкоза соатига 5 ммоль/л дан тез тушмасин']);
   if(p.k!=null&&p.k<3.5)S.push(['Калий',`K <3,5: 20 ммоль/соат (${kml(20)}), ЭКГ`,'']);else if(p.k!=null&&p.k<=5.5)S.push(['Калий',`ҳар литрга 40 ммоль (${kml(40)})`,'']);
   S.push(['Тромбопрофилактика',p.egfr!=null&&p.egfr<30?'Эноксапарин 20 мг т/о кунига 1 марта (КФТ <30)':'Эноксапарин 40 мг т/о кунига 1 марта','Қарши кўрсатма бўлмаса']);
   W.push('Na ни 24 соатда 10 ммоль/л дан кўп туширманг (осмотик демиелинизация хавфи).');
   return {S,W,mon:'Глюкоза ҳар соатда; Na, K, мочевина, осмолярлик — 1, 2, 4, 6 соатда, кейин ҳар 4–6 соатда; диурез ҳар соатда.',goal:'Глюкоза 4–6 ммоль/л/соат, Na ≤10 ммоль/л/24 соат ўзгаради.',stop:'Осмолярлик <300, онг тикланган, бемор ичиб-ея олади.'}}},
 hypo:{t:'Гипогликемия',crit:'Глюкоза <3,9 ммоль/л (оғир: <3,0 ёки бегона ёрдам керак).',
  plan(p){const S=[],W=[];
   if(p.gcs==='coma'||p.gcs==='confused'){S.push(['1. Вена ичига','Глюкоза 40% 50 мл (20 г) в/и 3–5 дақиқада (ёки глюкоза 10% 200 мл 15 дақиқада)','15 дақиқадан кейин глюкоза; <4 бўлса такрорланади (3 мартагача)']);
     S.push(['Вена бўлмаса','Глюкагон 1 мг м/и','Сульфонилмочевина гипогликемиясида самараси кам']);
     S.push(['2. Кейин','Глюкоза 10% 100 мл/соат томчилаб','Глюкоза 6–10 ммоль/л да ушланади'])}
   else S.push(['1. Ичиш','15–20 г тез углевод: 4–5 бўлак қанд ёки 150–200 мл шарбат','15 дақиқадан кейин қайта; >4 бўлгач — мураккаб углевод']);
   S.push(['Алкоголь ёки тўйиб овқатланмаслик','Тиамин 100 мг в/и глюкозадан олдин','']);
   W.push('Сульфонилмочевина ёки узайтирилган инсулин сабаб бўлса — 24–72 соат кузатув, гипогликемия қайталаниши мумкин.');
   return {S,W,mon:'Глюкоза 15 дақиқада, кейин ҳар соатда 6 соат.',goal:'Глюкоза >4 ва онг тикланган.',stop:'Сабаб аниқланиб, даво дозаси тузатилгач.'}}},
 adr:{t:'Буйрак усти бези кризи',crit:'Гипотензия/шок + ҳолсизлик, қусиш, қорин оғриғи; Na паст, K юқори, гипогликемия бўлиши мумкин. Таҳлилни кутмасдан бошланади.',
  plan(p){const S=[],W=[];
   S.push(['1. Гидрокортизон','100 мг в/и оқимда (кортизол учун қон олингач, лекин кутмасдан)','']);
   S.push(['2. Кейин','Гидрокортизон 50 мг в/и ёки м/и ҳар 6 соатда (ёки 200 мг/24 соат томчилаб)','Ҳолат яхшилангач 24–72 соатда аста-секин камайтирилади']);
   S.push(['3. Суюқлик',p.risk?'NaCl 0,9% 500 мл 1 соатда, қайта баҳолаш':'NaCl 0,9% 1000 мл 1-соатда','Кейин гемодинамикага қараб; гипогликемия бўлса — глюкоза 5–10% қўшилади']);
   W.push('Гидрокортизон ≥50 мг/сут да флудрокортизон керак эмас.');
   return {S,W,mon:'АБ, пульс ҳар 15–30 дақиқада; глюкоза, Na, K — 2, 6, 12 соатда.',goal:'АБ барқарор, Na ва глюкоза нормаллашади.',stop:'Ичишга ўтилгач — стресс дозадан аста-секин физиологик дозага.'}}},
 storm:{t:'Тиреотоксик криз',crit:'Тиреотоксикоз + иситма, тахикардия/аритмия, онг бузилиши, ошқозон-ичак белгилари (Burch–Wartofsky ≥45).',
  plan(p){const S=[],W=[];
   S.push(['1. Бета-блокатор','Пропранолол 60–80 мг ичишга ҳар 4–6 соатда','Юрак етишмовчилиги ёки астмада — эҳтиёт, реаниматолог билан']);
   S.push(['2. Тиреостатик',p.preg?'Пропилтиоурацил 500 мг юклама, кейин 250 мг ҳар 4 соатда (ҳомиладорлик 1-триместр)':'Тиамазол 20 мг ҳар 6 соатда (60–80 мг/сут) ёки пропилтиоурацил 500 мг, кейин 250 мг ҳар 4 соатда','Ичиш мумкин бўлмаса — зонд орқали']);
   S.push(['3. Йод','Тиреостатикдан камида 1 соат кейин: калий йодид ёки Люгол эритмаси','Тиреостатиксиз бериш мумкин эмас']);
   S.push(['4. Гидрокортизон','100 мг в/и ҳар 8 соатда','']);
   S.push(['5. Иситма','Парацетамол 1 г ҳар 6 соатда + совутиш','Аспирин мумкин эмас']);
   return {S,W,mon:'Пульс, ЭКГ, ҳарорат, АБ доимий; глюкоза, электролитлар 6–12 соатда.',goal:'Пульс <100, ҳарорат нормал, онг тикланган.',stop:'24–72 соатда яхшиланиш; кейин стандарт тиреостатик даво.'}}},
 myx:{t:'Микседема кома',crit:'Оғир гипотиреоз + онг бузилиши, гипотермия, брадикардия, гипонатриемия.',
  plan(p){const S=[],W=[];const w=p.w;const ld=p.risk||(p.age||0)>65?200:300;
   S.push(['1. Гидрокортизон (аввал)','100 мг в/и ҳар 8 соатда','Буйрак усти бези етишмовчилиги истисно қилингунча']);
   S.push(['2. Левотироксин в/и',`Юклама ${ld} мкг в/и, кейин ${r0(1.6*w*0.75)} мкг/сут в/и (ёки ичишга ўтгач ${r0(1.6*w)} мкг)`,'Вена ичига шакли бўлмаса: зонд орқали 300–500 мкг, кейин 100–150 мкг/сут (сўрилиши ишончсиз)']);
   S.push(['3. Иссиқлик','Пассив иситиш (адёл); фаол иситиш — фақат реаниматолог билан','Фаол иситиш шок чақириши мумкин']);
   S.push(['4. Суюқлик','NaCl 0,9% эҳтиёткорлик билан; гипотоник эритмалар мумкин эмас','Гипогликемияда глюкоза 5–10%']);
   W.push('Кекса ва юрак касаллигида левотироксин дозаси паст — ишемия ва аритмия хавфи.');
   return {S,W,mon:'ЭКГ доимий; глюкоза, Na, газлар; ТТГ ва эркин Т4 — 3–7 кунда.',goal:'Онг, ҳарорат ва гемодинамика тикланиши.',stop:'Ичишга ўтилгач — стандарт левотироксин дозаси.'}}},
 hypok:{t:'Гипокалиемия',crit:'K <3,5 ммоль/л.',
  plan(p){const S=[],W=[];const k=p.k;
   if(k==null)W.push('K киритилмаган.');
   else if(k>=3.0)S.push(['Ичишга','Калий хлорид 40–80 ммоль/сут бир неча қабулга (масалан Панангин/Аспаркам — калий миқдорини ҳисобланг)','3 кунда K қайта']);
   else if(k>=2.5)S.push(['Вена ичига',`KCl 10 ммоль/соат периферик (40 ммоль 1 л NaCl 0,9% да 4 соатда). 40 ммоль = ${kml(40)}`,'Концентрация ≤40 ммоль/л']);
   else S.push(['Вена ичига (оғир)',`KCl 20 ммоль/соат — фақат марказий венага, ЭКГ мониторинг. 20 ммоль = ${kml(20)}`,'Реаниматолог назоратида']);
   S.push(['Магний','Mg ни текширинг; паст бўлса магний сульфат 25% 8 мл (2 г) 100 мл NaCl да 30 дақиқада','Mg паст бўлса K тўлмайди']);
   W.push('KCl ни ҳеч қачон оқимда (струйно) юборманг.');
   return {S,W,mon:`K — ${k!=null&&k<2.5?'ҳар 2 соатда':'4–6 соатда'}; ЭКГ.`,goal:'K 4,0–5,0.',stop:'K ≥3,5 ва сабаби бартараф этилган.'}}},
 hyperk:{t:'Гиперкалиемия',crit:'K ≥6,0 (оғир: ≥6,5 ёки ЭКГ ўзгариши).',
  plan(p){const S=[],W=[];
   S.push(['1. Юракни ҳимоя (ЭКГ ўзгариши ёки K ≥6,5)','Кальций глюконат 10% 30 мл в/и 5–10 дақиқада','5 дақиқада ЭКГ ўзгармаса — такрорланади']);
   S.push(['2. Калийни ҳужайрага',`Актрапид 10 ЕД + глюкоза 40% 60 мл (24 г) в/и 15 дақиқада${p.glu!=null&&p.glu>=15?' (глюкоза ≥15 — глюкозасиз)':''}`,'Кейин 6 соат ҳар соатда глюкоза (гипогликемия хавфи)']);
   S.push(['3. Сальбутамол','10–20 мг небулайзер орқали','Тахикардияда эҳтиёт']);
   S.push(['4. Сабаб','K оширувчи дорилар тўхтатилади (АПФ, сартан, спиронолактон, калий)','Рефрактер ёки КФТ жуда паст — гемодиализ']);
   return {S,W,mon:'K — 1, 2, 4, 6 соатда; ЭКГ доимий; глюкоза ҳар соатда 6 соат.',goal:'K <5,5.',stop:'K барқарор <5,5 ва сабаб бартараф этилган.'}}},
 hypona:{t:'Гипонатриемия',crit:'Na <135; оғир — <125 ёки неврологик белгилар (талваса, кома).',
  plan(p){const S=[],W=[];const w=p.w,na=p.na;const tbw=w*((p.age||0)>65?(p.sex==='f'?0.45:0.5):(p.sex==='f'?0.5:0.6));
   const d3=na!=null?(513-na)/(tbw+1):null,d09=na!=null?(154-na)/(tbw+1):null;
   S.push(['Оғир симптомлар бўлса',`NaCl 3% ${r0(Math.min(150,2*w))} мл в/и 20 дақиқада, 2–3 мартагача, Na +5 ммоль/л бўлгунча`,'3% эритма тайёрлаш: NaCl 0,9% 380 мл + NaCl 10% 120 мл = 500 мл ≈3%']);
   if(d3!=null)S.push(['Ҳисоб (Adrogué–Madias)',`1 л NaCl 3% Na ни ≈${r1(d3)} ммоль/л га, 1 л NaCl 0,9% эса ≈${r1(d09)} ммоль/л га оширади (тана суви ${r1(tbw)} л)`,'']);
   S.push(['Симптомсиз','Сабабга қараб: гиповолемия — NaCl 0,9%; SIADH — суюқлик чеклаш; гипотиреоз ва буйрак усти бези етишмовчилигини истисно қилинг','']);
   W.push('Na ни 24 соатда 10 ммоль/л дан (хавф гуруҳида — алкоголизм, гипокалиемия, озиб кетиш — 8 дан) кўп оширманг.');
   return {S,W,mon:'Na — 2, 4, 6 соатда, кейин ҳар 6 соатда; диурез.',goal:'Биринчи соатларда +5, 24 соатда ≤10 ммоль/л.',stop:'Симптомлар йўқолди ёки Na +10.'}}},
 hyperca:{t:'Гиперкальциемия',crit:'Тузатилган Ca >2,6; оғир — >3,5 ёки симптомлар.',
  plan(p){const S=[],W=[];const w=p.w;
   S.push(['1. Суюқлик',p.risk?'NaCl 0,9% 100–150 мл/соат, эҳтиёткорлик билан':'NaCl 0,9% 200–300 мл/соат','Мақсад: диурез 100–150 мл/соат']);
   if(p.egfr!=null&&p.egfr<30)S.push(['2. Бисфосфонат ўрнига','КФТ <30: золедрон кислота мумкин эмас — деносумаб 60 мг т/о (гипокальциемия хавфи)','']);
   else S.push(['2. Золедрон кислота','4 мг в/и 100 мл NaCl да 15 дақиқадан кам эмас','Таъсири 2–4 кунда']);
   S.push(['3. Кальцитонин (тез таъсир)',`${r0(4*w)} ХБ т/о ёки м/и ҳар 12 соатда, 48 соатгача`,'']);
   S.push(['Фуросемид','Фақат суюқлик тўлдирилгандан кейин ва гиперволемияда','']);
   return {S,W,mon:'Ca, креатинин — 12–24 соатда; диурез ҳар соатда.',goal:'Тузатилган Ca <3,0 ва симптомлар йўқ.',stop:'Сабаб (ПТГ, ўсма) аниқланиб, даволанмоқда.'}}},
 hypoca:{t:'Гипокальциемия (масалан тиреоидэктомиядан кейин)',crit:'Тузатилган Ca <2,1; оғир — тетания, талваса, QT узайиши.',
  plan(p){const S=[],W=[];
   S.push(['1. Симптомли','Кальций глюконат 10% 10–20 мл 50–100 мл NaCl 0,9% да в/и 10 дақиқада','ЭКГ мониторинг']);
   S.push(['2. Давоми','Кальций глюконат 10% 100 мл + NaCl 0,9% 1000 мл — 50 мл/соат','Ca га қараб тезлик ўзгаради']);
   S.push(['3. Магний','Mg паст бўлса — магний сульфат 2 г в/и','']);
   S.push(['4. Ичишга ўтиш','Кальций карбонат 1–2 г элемент Ca/сут + альфакальцидол 0,5–1 мкг/сут','']);
   return {S,W,mon:'Ca — 4–6 соатда; ЭКГ.',goal:'Тузатилган Ca 2,0–2,2, симптомсиз.',stop:'Ичишга ўтилгач барқарор.'}}}};
$('#st_protos').innerHTML=Object.entries(PROTOS).map(([k,v])=>`<button type="button" data-pr="${k}">${esc(v.t)}</button>`).join('');
$('#st_protos').onclick=e=>{const k=e.target.closest('button')?.dataset.pr;if(k)stRender(k)};
function stRender(k){if(!PROTOS[k])return;if(k!==ST_SEL&&!ST_RESTORING)ST_ID=null;ST_SEL=k;
  document.querySelectorAll('#st_protos button').forEach(b=>b.classList.toggle('on',b.dataset.pr===k));
  const p=stP();const pr=PROTOS[k];
  if(!p.w){$('#st_plan').innerHTML='<div class="err">Вазнни киритинг — дозалар вазнга қараб ҳисобланади.</div>';$('#st_act').hidden=true;ST_PLAN=null;return}
  const r=pr.plan(p);ST_PLAN={k,t:pr.t,crit:pr.crit,...r,p};
  $('#st_plan').innerHTML=`<div class="sec"><h3>${esc(pr.t)}</h3><div class="hint">Мезон: ${esc(pr.crit)}</div></div>
   ${r.W.map(x=>`<div class="al red mb-1.5">⚠ <span>${esc(x)}</span></div>`).join('')}
   <div class="tw"><table class="t"><tr><th>Босқич</th><th>Тайинлаш</th><th>Изоҳ</th></tr>${r.S.map(s=>`<tr><td><b>${esc(s[0])}</b></td><td>${esc(s[1])}</td><td class="g">${esc(s[2])}</td></tr>`).join('')}</table></div>
   <div class="sec mt-2.5"><h3>Мониторинг</h3><div>${esc(r.mon)}</div></div>
   <div class="sec"><h3>Мақсад</h3><div>${esc(r.goal)}</div></div><div class="sec"><h3>Тугатиш</h3><div>${esc(r.stop)}</div></div>`;
  $('#st_act').hidden=false}

/* шошилинч варақани сақлаш (draft) ёки Word чиқарилганда (issued) */
async function stSave(status){const api=stDb();if(!ST_PLAN||!api)return null;const pt=stPatient();
  const body={kind:'emergency',protocolKey:ST_PLAN.k,status:status||'draft',title:ST_PLAN.t,patientName:stName(),
    data:{inputs:stInputs(),protocol:ST_PLAN.k,approved:!!(ST_APPROVED&&ST_APPROVED.approved),
      plan:{crit:ST_PLAN.crit,S:ST_PLAN.S,W:ST_PLAN.W,mon:ST_PLAN.mon,goal:ST_PLAN.goal,stop:ST_PLAN.stop}}};
  if(!ST_ID&&pt)body.patientId=pt.id;
  const doc=ST_ID?await api.update(ST_ID,body):await api.create(body);ST_ID=doc.id;stHistLoad();return doc}
$('#st_save').onclick=async()=>{const m=$('#st_msg');m.textContent='Сақланмоқда…';
  try{await stSave('draft');m.textContent='Сақланди.'}catch(e){m.textContent=errText(e)}};

/* ---------- инфузия калькулятори ---------- */
function icCalc(){const a=sv('ic_amt'),v=sv('ic_vol'),d=sv('ic_dose'),du=$('#ic_du').value,u=$('#ic_u').value,w=sv('st_w'),dr=+$('#ic_drop').value||20,o=$('#ic_out');
  if(!a||!v||!d){o.textContent='Миқдор, ҳажм ва дозани киритинг.';return}
  const c=a/v;let perH=null;
  if(du==='kgh'){if(!w){o.textContent='Вазнни киритинг (Бемор блокида).';return}perH=d*w}
  else if(du==='h')perH=d;
  else if(du==='kgmin'){if(!w){o.textContent='Вазнни киритинг (Бемор блокида).';return}perH=d*w*60}
  else perH=d*60;
  const ml=perH/c;let warn='';
  if(u==='ммоль'&&perH>20)warn='⚠ Калий бўлса: >20 ммоль/соат мумкин эмас. ';
  if(u==='ммоль'&&c*1000>40)warn+='⚠ Концентрация '+r1(c*1000)+' ммоль/л — периферик венага >40 ммоль/л мумкин эмас (фақат марказий). ';
  if(u==='ЕД'&&du==='kgh'&&d>0.15)warn+='⚠ Инсулин >0,15 ЕД/кг/соат — одатий протоколдан юқори. ';
  o.innerHTML=`${warn?`<div class="al red mb-1.5">${esc(warn)}</div>`:''}Концентрация: <b>${+c.toPrecision(4)} ${esc(u)}/мл</b> · Доза: <b>${+perH.toPrecision(4)} ${esc(u)}/соат</b><br>Перфузор: <b class="text-lg">${r1(ml)} мл/соат</b> · Томчи: <b>${r0(ml*dr/60)} томчи/дақиқа</b> (${dr} томчи = 1 мл)`}

/* ---------- AI: протокол таклифи (дозасиз) ---------- */
$('#st_ai').onclick=async()=>{if(!sample){$('#st_aimsg').textContent='AI уланмаган — серверда ANTHROPIC_API_KEY созланг.';return}
  const p=stP();$('#st_aimsg').textContent='Таҳлил қилинмоқда…';
  const data=Object.entries({Вазн:p.w,Ёш:p.age,Жинс:p.sex==='f'?'аёл':'эркак',Глюкоза:p.glu,Кетон:sv('st_ket'),pH:p.ph,HCO3:sv('st_hco3'),K:p.k,Na:p.na,Мочевина:sv('st_urea'),Креатинин:sv('st_cr'),КФТ:p.egfr,Ca:sv('st_ca'),Альбумин:sv('st_alb'),АБ:$('#st_bp').value,Пульс:sv('st_hr'),Ҳарорат:sv('st_t'),Онг:$('#st_gcs').value||'аниқ',Ҳомиладорлик:p.preg?'ҳа':'',Ҳолат:$('#st_note').value})
    .filter(([,v])=>v!=null&&v!=='').map(([k,v])=>k+': '+v).join('\n');
  try{const r=await sample.json(`Сен эндокринолог-реаниматологсан. Қуйидаги беморда қайси эндокрин шошилинч протокол(лар) керак — фақат шу рўйхатдан: ${Object.entries(PROTOS).map(([k,v])=>k+'='+v.t).join('; ')}.
ДОЗА ЁЗМА — дозаларни дастур ҳисоблайди. Ўзбек тилида, кирилл ёзувида, қисқа.
JSON: {"protokol":["калит"],"sabab":"1–2 жумла","diqqat":["эътибор бериладиган 3 тагача нарса"],"yetishmaydi":["қарорни ўзгартирадиган етишмаётган таҳлил"]}

${data}`,{modelTier:'complex',cache:false})||{};
    const ks=(r.protokol||[]).filter(k=>PROTOS[k]);
    $('#st_aiout').innerHTML=`<div class="note mt-2"><b>Таклиф:</b> ${ks.map(k=>esc(PROTOS[k].t)).join(', ')||'—'}. ${esc(r.sabab||'')}${r.diqqat?.length?`<ul class="plain">${r.diqqat.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:''}${r.yetishmaydi?.length?`<div class="hint">Етишмайди: ${r.yetishmaydi.map(esc).join('; ')}</div>`:''}</div>`;
    if(ks[0])stRender(ks[0]);$('#st_aimsg').textContent=''}
  catch(e){$('#st_aimsg').textContent=errText(e)}};

/* ---------- тайинлаш варақаси (Word) ---------- */
$('#st_word').onclick=async()=>{if(!ST_PLAN||!window.docx)return;const D=window.docx;
  const {Document,Packer,Paragraph,TextRun,Table,TableRow,TableCell,WidthType,ShadingType,AlignmentType,BorderStyle,PageOrientation}=D;
  const run=(t,o={})=>new TextRun({text:String(t??''),font:'Calibri',size:Math.round((o.size||10.5)*2),bold:!!o.b,color:o.c});
  const P=(r,o={})=>new Paragraph({children:r,spacing:{after:(o.after??2)*20},alignment:o.al});
  const LB={style:BorderStyle.SINGLE,size:4,color:'999999'};const lb={top:LB,bottom:LB,left:LB,right:LB,insideHorizontal:LB,insideVertical:LB};
  const cell=(t,w,o={})=>new TableCell({width:{size:w,type:WidthType.DXA},shading:o.fill?{type:ShadingType.CLEAR,fill:o.fill,color:'auto'}:undefined,margins:{top:40,bottom:40,left:70,right:70},children:[P([run(t,{b:o.b,size:o.size})],{after:0})]});
  const W=15600,ws=[3000,7600,5000];const pl=ST_PLAN;
  const K=[...hdrParas(560,123),P([run('ТАЙИНЛАШ ВАРАҚАСИ — '+pl.t.toUpperCase(),{b:true,size:14,c:'00523A'})],{al:AlignmentType.CENTER,after:4}),
   P([run('Бемор: ',{b:true}),run(stName()||'________________'),run(`    Вазн: ${pl.p.w} кг    Сана: ${new Date().toLocaleString('ru-RU',{dateStyle:'short',timeStyle:'short'})}    Шифокор: `,{b:true}),run(val('doctor')||'________________')],{after:4}),
   ...(ST_APPROVED&&ST_APPROVED.approved?[]:[P([run('СИНОВ РЕЖИМИ — протоколлар реаниматолог томонидан тасдиқланмаган. Ҳар бир доза шифокор томонидан текширилади.',{b:true,c:'B42318'})],{after:4})]),
   ...pl.W.map(x=>P([run('⚠ '+x,{b:true,c:'B42318'})],{after:2})),
   new Table({width:{size:W,type:WidthType.DXA},columnWidths:ws,borders:lb,rows:[new TableRow({children:['Босқич','Тайинлаш','Изоҳ'].map((t,i)=>cell(t,ws[i],{b:true,fill:'DDEEE4'}))}),...pl.S.map(s=>new TableRow({children:s.map((t,i)=>cell(t,ws[i],{b:i===0}))}))]}),
   P([run('Мониторинг: ',{b:true}),run(pl.mon)],{after:2}),P([run('Мақсад: ',{b:true}),run(pl.goal)],{after:2}),P([run('Тугатиш: ',{b:true}),run(pl.stop)],{after:6})];
  const cw=[1200,1700,1700,1500,2300,2600,2300,2300];const hd=['Соат','Глюкоза','Кетон','K','Инсулин мл/соат','Суюқлик/тезлик','Ҳамшира 1','Ҳамшира 2'];
  K.push(new Table({width:{size:W,type:WidthType.DXA},columnWidths:cw,borders:lb,rows:[new TableRow({tableHeader:true,children:hd.map((t,i)=>cell(t,cw[i],{b:true,fill:'DDEEE4',size:9.5}))}),...Array.from({length:12},()=>new TableRow({children:cw.map(w=>cell(' ',w))}))]}));
  const doc=new Document({sections:[{properties:{page:{size:{width:11906,height:16838,orientation:PageOrientation.LANDSCAPE},margin:{top:500,bottom:500,left:600,right:600}}},children:K}]});
  const btn=$('#st_word');btn.disabled=true;
  try{const blob=await Packer.toBlob(doc);await dl.save({filename:`statsionar_${pl.k}_${fileSafe(stName())}.docx`,data:blob});btn.textContent='Юклаб олинди';
    try{await stSave('issued');$('#st_msg').textContent='Варақа сақланди.'}catch(e){$('#st_msg').textContent='Word тайёр, лекин сақланмади: '+errText(e)}}
  catch(e){btn.textContent='Юклаб бўлмади'}
  setTimeout(()=>{btn.textContent='Тайинлаш варақаси (Word)';btn.disabled=false},2000)};

/* ---------- стационар даволаш режаси (курс) ---------- */
const KU_DX=['Диабетик кетоацидоз — тикланиш даври','Декомпенсацияланган қандли диабет (инсулин титрлаш)','Диабетик нефропатия / СБК','Диабетик полинейропатия','Диабетик тўпиқ / тери яраси','Диабетик кардиомиопатия / юрак етишмовчилиги','Артериал гипертензия','Жигар ёғли гепатози (МАСЛД)','Семизлик','Анемия','D витамини / B12 етишмовчилиги','Гипотиреоз','Дислипидемия','Диабетик ретинопатия'];
let KU_SEL=new Set(),KU=null;
function kuChips(){$('#ku_dx').innerHTML=KU_DX.map((d,i)=>`<button type="button" data-ku="${i}" class="${KU_SEL.has(i)?'on':''}" aria-pressed="${KU_SEL.has(i)}">${esc(d)}</button>`).join('')}
$('#ku_dx').onclick=e=>{const b=e.target.closest('button');if(!b||b.dataset.ku===undefined)return;const i=+b.dataset.ku;KU_SEL.has(i)?KU_SEL.delete(i):KU_SEL.add(i);kuChips()};
const kuRisk=()=>!!$('#st_risk').value;
function kuPatient(){const L=[];const g=(id,n,u='')=>{const e=$('#'+id);if(e&&String(e.value).trim())L.push(`${n}: ${e.value}${u?' '+u:''}`)};
  g('st_age','Ёш');L.push('Жинс: '+($('#st_sex').value==='f'?'аёл':'эркак'));g('st_w','Вазн','кг');g('st_glu','Глюкоза','ммоль/л');g('st_k','K','ммоль/л');g('st_na','Na','ммоль/л');g('st_cr','Креатинин','мкмоль/л');g('st_urea','Мочевина','ммоль/л');g('st_bp','АБ');g('st_hr','Пульс');g('st_alb','Альбумин','г/л');
  const e=stEgfr();if(e)L.push('КФТ (CKD-EPI): '+e+' мл/дақ');if(kuRisk())L.push('Юрак/буйрак етишмовчилиги ёки кекса — суюқлик чекланган');
  if($('#st_preg').value)L.push('Ҳомиладор: ҳа');
  if($('#ku_alg').value)L.push('Аллергия: '+$('#ku_alg').value);if($('#ku_home').value)L.push('Уйда ичаётган дорилари: '+$('#ku_home').value);
  return L}
const KU_RULES=`Сен Гормоник Плюс клиникасининг тажрибали эндокринологисан. Стационар учун КУНЛАР БЎЙИЧА даволаш режасини (тайинлаш варақаси) туз — ўзбек тилида, кирилл ёзувида, қисқа.
Қоидалар:
- Фақат белгиланган касалликлар ва бемор маълумотига асосла. Ҳар бир дори аниқ мақсадга хизмат қилсин; бир хил таъсирли дориларни такрорлама; полипрагмазиядан қоч.
- Дориларни аввал «[АПТЕКАДА]» белгилилардан, савдо номини рўйхатдан ол; шифокор изоҳлари ва қарши кўрсатмаларига ҚАТЪИЙ амал қил.
- Доза — мавжуд таблетка/ампула кучларидан; КФТ ва вазнга мосла; КФТ <30 да метформин йўқ; K >5,0 да калий препаратлари йўқ.
- Томчилар: эритувчи — NaCl 0,9% (диабетда глюкоза эритмасидан қоч); ҳар бир дори алоҳида флаконда, агар мослиги аниқ бўлмаса; тиоктик кислота глюкоза ва Рингер билан аралаштирилмайди, ёруғликдан ҳимоя; кальций — бикарбонат ва цефтриаксон билан эмас. Юрак етишмовчилиги ёки КФТ паст бўлса — кунлик суюқлик ҳажмини камайтир (кунига 1 томчидан ошмасин).
- Ҳар бир томчи учун тезликни мл/соат ёки «N дақиқада» деб аниқ ёз.
- Уйда ичаётган зарур дориларни давом эттир (кераксизини тўхтатишни "ogoh" да изоҳла).
- "dalil": «исботланган» (халқаро гайдлайнда бор), «ўртача» ёки «чекланган» (масалан метаболик ва витамин томчилар) — ҳалол белгила.
- "kun_dan"/"kun_gacha" — курс кунлари оралиғида.
- "nazorat" — қайси кунда қайси таҳлил ва кўрсаткич (қанд профили, K, креатинин ва ҳ.к.), 6 тагача.
Фақат JSON: {"kurs":[{"tur":"томчи|укол|таблетка|бошқа","dori":"халқаро номи (савдо номи)","doza":"","eritma":"масалан NaCl 0,9% 200 мл ёки бўш","yol":"в/и томчилаб|в/и оқимда|м/и|т/о|ичишга","tezlik":"масалан 60 дақиқада ёки 50 мл/соат","vaqt":"08:00","kun_dan":1,"kun_gacha":7,"maqsad":"2–4 сўз","dalil":""}],"nazorat":[{"kun":1,"tahlil":""}],"ogoh":[""],"izoh":""}`;
const mlOf=s=>parseFloat((String(s||'').match(/(\d+(?:[.,]\d+)?)\s*мл/)||[])[1]?.replace(',','.'))||0;
function kuDrops(it){const t=String(it.tezlik||'');const vol=mlOf(it.eritma);let mlh=null;
  const m1=t.match(/([\d.,]+)\s*мл\s*\/\s*соат/);if(m1)mlh=parseFloat(m1[1].replace(',','.'));
  const m2=t.match(/(\d+)\s*дақ/);if(!mlh&&m2&&vol)mlh=vol*60/parseFloat(m2[1]);
  const m3=t.match(/(\d+(?:[.,]\d+)?)\s*соат/);if(!mlh&&m3&&vol&&!m1)mlh=vol/parseFloat(m3[1].replace(',','.'));
  return mlh&&Number.isFinite(mlh)?{mlh:Math.round(mlh),drops:Math.round(mlh*20/60)}:null}
function kuChecks(){const A=[];if(!KU)return A;const e=stEgfr(),k=sv('st_k'),w=sv('st_w');
  if(!w)A.push({lvl:'red',t:'Вазн киритилмаган — дозалар текширилмади.'});
  const kurs=KU.kurs||[];const txt=kurs.map(i=>[i.dori,i.eritma,i.doza].join(' ')).join(' | ').toLowerCase();
  for(const it of kurs){const tx=(String(it.dori||'')+' '+String(it.eritma||'')).toLowerCase();
    if(/тиоктик|берлитион|тиогамма|эспа-липон/.test(tx)&&/глюкоза|рингер/.test(tx))A.push({lvl:'red',t:`${it.dori}: глюкоза/Рингер билан аралаштирилмайди — фақат NaCl 0,9%.`});
    if(/кальций/.test(tx)&&/бикарбонат|цефтриаксон/.test(tx))A.push({lvl:'red',t:`${it.dori}: кальций бикарбонат/цефтриаксон билан бир флаконда мумкин эмас.`});
    if(/калий хлорид|kcl|панангин|аспаркам/.test(tx)&&k!=null&&k>5)A.push({lvl:'red',t:`K ${k} — ${it.dori} мумкин эмас.`});
    if(/калий хлорид|kcl/.test(tx)){const mm=parseFloat((String(it.doza).match(/([\d.,]+)\s*ммоль/)||[])[1]?.replace(',','.'));const vol=mlOf(it.eritma);
      if(mm&&vol&&mm/vol*1000>40)A.push({lvl:'red',t:`KCl концентрацияси ${Math.round(mm/vol*1000)} ммоль/л — периферик венага ≤40 ммоль/л.`})}
    if(it.tur==='томчи'&&/глюкоза\s*(5|10)/.test(String(it.eritma).toLowerCase()))A.push({lvl:'amber',t:`${it.dori}: эритувчи глюкоза — диабетда NaCl 0,9% афзал.`});
    if(it.tur==='томчи'&&!kuDrops(it))A.push({lvl:'amber',t:`${it.dori}: юбориш тезлиги аниқ эмас.`})}
  if(e!=null&&e<30&&/метформин|глюкофаж|сиофор|дапамет|янумет/.test(txt))A.push({lvl:'red',t:`КФТ ${e} — метформин мумкин эмас.`});
  if(e!=null&&e<30&&/диклофенак|кеторол|ибупрофен|нимесулид|мелоксикам/.test(txt))A.push({lvl:'red',t:`КФТ ${e} — НЯҚП мумкин эмас.`});
  const ivn=kurs.filter(i=>i.tur==='томчи');const maxDay=+$('#ku_days').value;
  for(let d=1;d<=maxDay;d++){const n=ivn.filter(i=>d>=i.kun_dan&&d<=i.kun_gacha);const vol=n.reduce((s,i)=>s+mlOf(i.eritma),0);
    if((kuRisk()||(e!=null&&e<30))&&vol>500){A.push({lvl:'amber',t:`${d}-кун: томчилар жами ${vol} мл — юрак/буйрак етишмовчилигида кўп.`});break}
    if(n.length>3){A.push({lvl:'amber',t:`${d}-кун: ${n.length} та томчи — камайтиринг.`});break}}
  // мавжуд кучлар ва ўзаро таъсир (амбулатор модулдаги қоидалар)
  const saveR=R;
  try{R={dori:kurs.map(i=>({inn:String(i.dori||'').replace(/\s*\(.*\)/,''),doza:i.doza,qanday:i.tezlik||''}))};
    strengthAlerts().forEach(t=>A.push({lvl:'amber',t}));
    for(const [a,b,lvl,t] of IX){if(a.test(txt)&&b.test(txt))A.push({lvl,t})}}
  catch(err){}finally{R=saveR}
  if(kurs.length&&!kurs.some(i=>i.dalil==='исботланган'))A.push({lvl:'amber',t:'Режада далили исботланган дори йўқ — асосий давони текширинг.'});
  return A}
const inDay=(it,d)=>d>=it.kun_dan&&d<=it.kun_gacha;
function kuRender(){if(!KU)return;const D=+$('#ku_days').value;
  $('#ku_alerts').innerHTML=kuChecks().map(a=>`<div class="al ${a.lvl}">${a.lvl==='red'?'⚠':'•'} <span>${esc(a.t)}</span></div>`).join('');
  const rows=(KU.kurs||[]).map((it,i)=>{const dr=kuDrops(it);
    const cells=Array.from({length:D},(_,d)=>inDay(it,d+1)?'<td class="stOn">●</td>':'<td class="stDay"></td>').join('');
    return `<tr><td>${i+1}</td><td><b>${esc(it.dori)} ${esc(it.doza)}</b>${it.eritma?` + ${esc(it.eritma)}`:''}<div class="g">${esc(it.yol)}${it.tezlik?', '+esc(it.tezlik):''}${dr?` (${dr.mlh} мл/соат ≈ ${dr.drops} томчи/дақ)`:''}${it.vaqt?' · '+esc(it.vaqt):''} · ${esc(it.maqsad||'')}</div></td><td class="g"${it.dalil==='чекланган'?' data-weak="1"':''}>${esc(it.dalil||'')}</td>${cells}</tr>`}).join('');
  $('#ku_out').innerHTML=`<div class="tw"><table class="t"><tr><th>№</th><th>Тайинлаш</th><th>Далил</th>${Array.from({length:D},(_,d)=>`<th class="stDay">${d+1}</th>`).join('')}</tr>${rows}</table></div>
   ${KU.nazorat?.length?`<div class="sec mt-2.5"><h3>Назорат</h3><ul class="plain">${KU.nazorat.map(n=>`<li><b>${esc(n.kun)}-кун:</b> ${esc(n.tahlil)}</li>`).join('')}</ul></div>`:''}
   ${KU.ogoh?.filter(Boolean).length?`<div class="sec"><h3>Эслатма</h3>${KU.ogoh.filter(Boolean).map(x=>`<div class="al amber mb-1">• <span>${esc(x)}</span></div>`).join('')}</div>`:''}${KU.izoh?`<div class="note">${esc(KU.izoh)}</div>`:''}`;
  $('#ku_act').hidden=false}
async function kuSave(status){const api=stDb();if(!KU||!api)return null;const pt=stPatient();const dx=[...KU_SEL].map(i=>KU_DX[i]);
  const body={kind:'course',days:+$('#ku_days').value,status:status||'draft',title:dx.join('; '),patientName:stName(),data:{inputs:stInputs(),dx,plan:KU}};
  if(!KU_ID&&pt)body.patientId=pt.id;
  const doc=KU_ID?await api.update(KU_ID,body):await api.create(body);KU_ID=doc.id;stHistLoad();return doc}
async function kuGenerate(fix){
  if(!sample){$('#ku_msg').textContent='AI уланмаган — серверда ANTHROPIC_API_KEY созланг.';return}
  if(busy)return;if(!KU_SEL.size){$('#ku_msg').textContent='Касалликни белгиланг.';return}
  if(!sv('st_w')){$('#ku_msg').textContent='Вазнни киритинг (Бемор блокида).';$('#st_w').focus();return}
  const pat=kuPatient();const D=$('#ku_days').value;setBusy(true);$('#ku_go').disabled=true;$('#ku_redo').disabled=true;
  $('#ku_msg').textContent=fix?'Тузатилмоқда…':'Режа тузилмоқда… (30–60 сония)';
  let p=`${KU_RULES}${PROTO?`\n\nКЛИНИКА ПРОТОКОЛЛАРИ:\n${PROTO}`:''}\n\nКАСАЛЛИКЛАР:\n${[...KU_SEL].map(i=>'- '+KU_DX[i]).join('\n')}\n\nКУРС: ${D} кун\n\nБЕМОР:\n${pat.join('\n')||'—'}\n\nШИФОКОР КЎРСАТМАСИ: ${$('#ku_note').value||'—'}\n\nДОРИЛАР РЎЙХАТИ (халқаро номи | савдо | дозалар | гуруҳ | изоҳ):\n${drugListText()}`;
  if(fix&&KU)p+=`\n\nОЛДИНГИ РЕЖА (JSON):\n${JSON.stringify(KU)}\n\nШИФОКОР ТУЗАТИШИ (устун туради, бутун режани қайта туз):\n${fix}`;
  try{const r=await sample.json(p,{modelTier:'complex',cache:false})||{};
    if(!Array.isArray(r.kurs)||!r.kurs.length)throw Object.assign(new Error('Режа бўш қайтди — қайта уриниб кўринг.'),{code:'empty'});
    r.kurs.forEach(i=>{i.kun_dan=Math.max(1,+i.kun_dan||1);i.kun_gacha=Math.min(+D,Math.max(i.kun_dan,+i.kun_gacha||+D))});
    KU=r;kuRender();$('#ku_fix').value='';$('#ku_msg').textContent='Режа тайёр.';
    try{await kuSave('draft');$('#ku_msg').textContent='Режа тайёр ва сақланди.'}catch(e){$('#ku_msg').textContent='Режа тайёр, лекин сақланмади: '+errText(e)}}
  catch(e){$('#ku_msg').textContent=e&&e.code==='empty'?e.message:errText(e)}
  finally{setBusy(false);$('#ku_go').disabled=false;$('#ku_redo').disabled=false}}
$('#ku_go').onclick=()=>kuGenerate();
$('#ku_redo').onclick=()=>{const f=$('#ku_fix').value.trim();if(f)kuGenerate(f);else $('#ku_fix').focus()};
$('#ku_days').onchange=()=>kuRender();
$('#ku_word').onclick=async()=>{if(!KU||!window.docx)return;
  const {Document,Packer,Paragraph,TextRun,Table,TableRow,TableCell,WidthType,ShadingType,AlignmentType,BorderStyle,PageOrientation}=window.docx;
  const D=+$('#ku_days').value;const run=(t,o={})=>new TextRun({text:String(t??''),font:'Calibri',size:Math.round((o.size||10)*2),bold:!!o.b,color:o.c});
  const P=(r,o={})=>new Paragraph({children:r,spacing:{before:(o.before||0)*20,after:(o.after??1)*20},alignment:o.al});
  const LB={style:BorderStyle.SINGLE,size:4,color:'999999'};const lb={top:LB,bottom:LB,left:LB,right:LB,insideHorizontal:LB,insideVertical:LB};
  const W=15700,w0=450,w1=6400,w2=1100,wd=Math.floor((W-w0-w1-w2)/D);const ws=[w0,w1,w2,...Array(D).fill(wd)];
  const cell=(c,w,o={})=>new TableCell({width:{size:w,type:WidthType.DXA},shading:o.fill?{type:ShadingType.CLEAR,fill:o.fill,color:'auto'}:undefined,margins:{top:30,bottom:30,left:50,right:50},children:Array.isArray(c)?c:[P([run(c,{b:o.b,size:o.size})],{after:0,al:o.al})]});
  const head=new TableRow({tableHeader:true,children:[cell('№',w0,{b:true,fill:'DDEEE4'}),cell('Тайинлаш',w1,{b:true,fill:'DDEEE4'}),cell('Далил',w2,{b:true,fill:'DDEEE4'}),...Array.from({length:D},(_,d)=>cell(String(d+1),wd,{b:true,fill:'DDEEE4',al:AlignmentType.CENTER}))]});
  const rows=(KU.kurs||[]).map((it,i)=>{const dr=kuDrops(it);return new TableRow({children:[cell(String(i+1),w0),
    cell([P([run(`${it.dori} ${it.doza}`,{b:true}),run(it.eritma?' + '+it.eritma:'')],{after:0}),P([run(`${it.yol||''}${it.tezlik?', '+it.tezlik:''}${dr?` (${dr.mlh} мл/соат ≈ ${dr.drops} томчи/дақ)`:''}${it.vaqt?' · '+it.vaqt:''}`,{size:9,c:'444444'})],{after:0})],w1),
    cell(it.dalil||'',w2,{size:8.5}),...Array.from({length:D},(_,d)=>cell('',wd,{fill:inDay(it,d+1)?'FFFFFF':'D9D9D9'}))]})});
  const e=stEgfr();
  const K=[...hdrParas(560,123),P([run('СТАЦИОНАР ДАВОЛАШ ВАРАҚАСИ',{b:true,size:14,c:'00523A'})],{al:AlignmentType.CENTER,after:2}),
    P([run('Бемор: ',{b:true}),run(stName()||'________________'),run('      Вазн: ',{b:true}),run((sv('st_w')||'___')+' кг'),run('      КФТ: ',{b:true}),run(e?e+' мл/дақ':'—'),run('      Аллергия: ',{b:true}),run($('#ku_alg').value||'йўқ'),run('      Сана: ',{b:true}),run(new Date().toLocaleDateString('ru-RU'))],{after:1}),
    P([run('Ташхис/муаммолар: ',{b:true}),run([...KU_SEL].map(i=>KU_DX[i]).join('; '))],{after:4}),
    new Table({width:{size:W,type:WidthType.DXA},columnWidths:ws,borders:lb,rows:[head,...rows]}),
    P([run('Оқ катак — шу куни бажарилади (ҳамшира имзо/вақт қўяди); кулранг — тайинланмаган.',{size:8.5,c:'555555'})],{after:3})];
  if(KU.nazorat?.length)K.push(P([run('Назорат: ',{b:true}),run(KU.nazorat.map(n=>`${n.kun}-кун: ${n.tahlil}`).join('; '))],{after:2}));
  if(KU.ogoh?.filter(Boolean).length)K.push(P([run('Эслатма: ',{b:true}),run(KU.ogoh.filter(Boolean).join('; '))],{after:2}));
  K.push(P([run('Даволовчи шифокор: '+(val('doctor')||'____________________')+'         Бўлим мудири: ____________________         Катта ҳамшира: ____________________',{b:true,size:10})],{before:8}));
  const doc=new Document({sections:[{properties:{page:{size:{width:11906,height:16838,orientation:PageOrientation.LANDSCAPE},margin:{top:450,bottom:450,left:450,right:450}}},children:K}]});
  const btn=$('#ku_word');btn.disabled=true;
  try{const blob=await Packer.toBlob(doc);await dl.save({filename:`davolash_varaqasi_${fileSafe(stName())}.docx`,data:blob});btn.textContent='Юклаб олинди';
    try{await kuSave('issued');$('#ku_msg').textContent='Варақа сақланди.'}catch(e){$('#ku_msg').textContent='Word тайёр, лекин сақланмади: '+errText(e)}}
  catch(e){btn.textContent='Юклаб бўлмади'}
  setTimeout(()=>{btn.textContent='Даволаш варақаси (Word)';btn.disabled=false},2000)};

/* ---------- асосий формадан олиш, янги варақа ---------- */
$('#st_fill').onclick=()=>{const map=[['st_name','name'],['st_w','weight'],['st_glu','glu'],['st_ket','ket'],['st_k','k'],['st_na','na'],['st_cr','cr'],['st_ca','ca'],['st_bp','bp'],['st_hr','pulse'],['st_t','temp'],['ku_alg','allergy'],['ku_home','chronic']];let n=0;
  for(const [a,b] of map){const v=val(b);if(v){$('#'+a).value=v;n++}}
  const age=ageNow();if(age){$('#st_age').value=age;n++}
  const sx=val('sex');if(sx){$('#st_sex').value=sx==='аёл'?'f':'m';n++}
  if(val('preg')==='ҳа')$('#st_preg').value='1';
  if(!$('#st_name').value&&stPatient())$('#st_name').value=stPatient().name;
  stInput();$('#st_fillmsg').textContent=n?n+' та майдон асосий формадан олинди.':'Асосий формада маълумот йўқ.'};
function stReset(){ST_RESTORING=true;try{
  for(const id of [...ST_FIELDS,...KU_FIELDS]){const e=$('#'+id);if(!e)continue;e.value=e.tagName==='SELECT'?(e.querySelector('option[selected]')||e.options[0]).value:''}
  $('#st_sex').value='m';$('#ku_days').value='7';
  KU_SEL=new Set();KU=null;KU_ID=null;ST_PLAN=null;ST_ID=null;ST_SEL='';kuChips();
  ['#ku_out','#ku_alerts','#st_plan','#st_aiout'].forEach(q=>$(q).innerHTML='');['#ku_msg','#st_msg','#st_aimsg','#st_fillmsg'].forEach(q=>$(q).textContent='');
  $('#ku_act').hidden=true;$('#st_act').hidden=true;document.querySelectorAll('#st_protos button').forEach(b=>b.classList.remove('on'));
  stCalc();icCalc()}finally{ST_RESTORING=false}stHistLoad()}
$('#st_new').onclick=()=>{if((KU||ST_PLAN)&&!armed($('#st_new'),'Ёпилсинми? Яна босинг'))return;stReset()};

/* ---------- сақланган варақалар ---------- */
let histSeq=0;
async function stHistLoad(){const L=$('#st_hist'),api=stDb();const pt=stPatient();$('#st_histPt').textContent=pt?pt.name:'танланмаган';
  if(!api){L.innerHTML='<div class="hint">Серверга уланмаган.</div>';return}
  const only=$('#st_histMine').checked&&pt;const seq=++histSeq;
  try{const docs=await api.list({patientId:only?pt.id:null,limit:50});if(seq!==histSeq)return;
    if(!docs.length){L.innerHTML=`<div class="hint">${only?'Бу беморда сақланган варақа йўқ.':'Сақланган варақа йўқ.'}</div>`;return}
    L.innerHTML=docs.map(d=>{const kind=d.kind==='course'?'Даволаш режаси'+(d.days?' · '+d.days+' кун':''):'Шошилинч';
      const when=d.updatedAt?new Date(d.updatedAt).toLocaleString('ru-RU',{dateStyle:'short',timeStyle:'short'}):'';
      return `<div class="stHistItem${d.id===ST_ID||d.id===KU_ID?' on':''}"><button type="button" class="stHistOpen" data-open="${esc(d.id)}"${d.unreadable?' disabled':''}><b>${esc(kind)} — ${esc(d.unreadable?'(шифрлаш калити ўзгарган — ўқиб бўлмади)':d.title||'—')}</b><span>${esc(d.patientName||'Ф.И.Ш. кўрсатилмаган')} · ${esc(when)} · ${esc(d.doctorName||'')} · ${d.status==='issued'?'Word чиқарилган':'қоралама'}</span></button><button type="button" class="ctplDanger" data-del="${esc(d.id)}" title="Ўчириш" aria-label="Ўчириш">🗑</button></div>`}).join('')}
  catch(e){if(seq===histSeq)L.innerHTML=`<div class="err">${esc(errText(e))}</div>`}}
async function stOpen(id){const api=stDb();if(!api)return;
  if(ST_PLAN&&!ST_ID){try{await stSave('draft')}catch(e){}} /* очиқ шошилинч варақа йўқолмасин — қоралама сифатида сақланади */
  const hm=$('#st_histMsg');hm.textContent='';
  let d;try{d=await api.get(id)}catch(e){hm.textContent=errText(e);return}
  if(d.unreadable){hm.textContent='Варақани ўқиб бўлмади — шифрлаш калити ўзгарган.';return}
  const data=d.data||{};stReset();ST_RESTORING=true;
  try{stSetInputs(data.inputs||{});stCalc();icCalc();
    if(d.kind==='course'){KU_SEL=new Set((data.dx||[]).map(x=>KU_DX.indexOf(x)).filter(i=>i>=0));kuChips();KU=data.plan||null;KU_ID=d.id;
      if(KU)kuRender();$('#ku_msg').textContent='Сақланган режа очилди ('+(d.status==='issued'?'Word чиқарилган':'қоралама')+').';$('#ku_box').scrollIntoView({behavior:'smooth',block:'start'})}
    else{const k=data.protocol||d.protocolKey;stRender(k);ST_ID=d.id;$('#st_msg').textContent='Сақланган варақа очилди. Дозалар жорий маълумотлар бўйича қайта ҳисобланди.';$('#st_plan').scrollIntoView({behavior:'smooth',block:'start'})}}
  finally{ST_RESTORING=false}stHistLoad()}
$('#st_hist').onclick=async e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.open){stOpen(b.dataset.open);return}
  if(b.dataset.del){if(!armed(b,'Ростдан?'))return;
    try{await stDb().remove(b.dataset.del);if(b.dataset.del===ST_ID)ST_ID=null;if(b.dataset.del===KU_ID)KU_ID=null;stHistLoad()}catch(err){$('#st_histMsg').textContent=errText(err)}}};
$('#st_histMine').onchange=stHistLoad;$('#st_histRefresh').onclick=stHistLoad;
STAT_SHOW=stHistLoad;

/* ---------- ҳодисалар ---------- */
function stInput(){stCalc();if(ST_SEL)stRender(ST_SEL);icCalc()}
document.querySelectorAll('#stat input,#stat select').forEach(e=>{if(['st_histMine','st_appr','st_apprby','ku_fix'].includes(e.id))return;e.addEventListener('input',stInput)});
kuChips();stCalc();icCalc();
}

/* ---------- Next.js кўприги: карточка, қабуллар, автоматик сақлаш ---------- */
const BKEYS=()=>[...F.elements].filter(el=>(el.name||el.id)&&!['file','button','submit','reset'].includes(el.type)&&el.tagName!=='FIELDSET');
const DEF={};for(const el of BKEYS()){const k=el.name||el.id;if(!(k in DEF))DEF[k]=el.type==='checkbox'?el.checked:el.value}
const clone=x=>x==null?x:JSON.parse(JSON.stringify(x));
function snapshot(){const form={};for(const el of BKEYS()){const k=el.name||el.id;form[k]=el.type==='checkbox'?el.checked:el.value}
  return {form,R:clone(R),ORDER:clone(ORDER),LABSEL:{items:clone([...LABSEL]),tayyorlov:LABSEL.tayyorlov||'',yonalish:LABSEL.yonalish||''},EXAMS:clone(EXAMS),branch:BR}}
function restore(s,keep){s=s||{};const form=s.form||{};RESTORING=true;
  try{for(const el of BKEYS()){const k=el.name||el.id;if(keep&&keep.includes(k)&&!(k in form))continue;const v=k in form?form[k]:DEF[k];
      if(el.type==='checkbox')el.checked=!!v;else el.value=v??'';el.classList.remove('ff')}
    if(s.branch&&s.branch!==BR&&$('#branch')){$('#branch').value=s.branch;$('#branch').onchange()}
    R=s.R?clone(s.R):null;ORDER=clone(s.ORDER)||[];
    LABSEL=Object.assign(clone(s.LABSEL?.items)||[],{tayyorlov:s.LABSEL?.tayyorlov||'',yonalish:s.LABSEL?.yonalish||''});
    EXAMS=clone(s.EXAMS)||[];renderExams();
    $('#fileList').innerHTML='';$('#extractOut').innerHTML='';$('#labMsg').textContent='';$('#status').textContent='';$('#addtxt').value='';
    if(R)render();else{$('#out').innerHTML=EMPTY;$('#addbox').hidden=true;['#word','#nurse','#copy'].forEach(q=>$(q).disabled=true)}
    renderOrder(LABSEL.length>0);$('#who').textContent=val('name');renderCalc();renderAlerts();
  }finally{RESTORING=false}}
function setMode(m){CTX={mode:m&&m.mode==='revisit'?'revisit':'first',history:(m&&m.history)||''};VISITS=Array.isArray(m&&m.visits)?m.visits.filter(v=>v&&v.at):[];renderAlerts();const rv=CTX.mode==='revisit';
  $('#go').textContent=rv?'Кейинги даволаш босқичини тузиш':'Ташхис ва даволаш режасини тузиш';
  $('#labPick').textContent=rv?'Қайта топшириладиган таҳлилларни таклиф қилиш':'Керакли таҳлилларни танлаш';
  const box=$('#revisitBox');if(box)box.hidden=!rv}
if(ENV.onReady)ENV.onReady({snapshot,restore,setMode,
  getR:()=>clone(R),setR:r=>{R=r?clone(r):null;if(R)render();else{$('#out').innerHTML=EMPTY;$('#addbox').hidden=true}renderAlerts();changed('plan-edit')},
  processFiles:list=>processFiles(list),collect:()=>collect(),val,isBusy:()=>busy,word:()=>$('#word').click()});

/* ======================= asl kod tugashi ======================= */
  } finally {
    EventTarget.prototype.addEventListener = nativeAdd;
  }
  return () => ac.abort();
}
