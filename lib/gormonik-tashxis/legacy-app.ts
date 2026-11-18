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
  try{tmAlerts().forEach(a=>A.push(a))}catch(e){}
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
  try{L.push(...tmCollect())}catch(e){}
  return L;
}

/* ======================= ТЗ «МАВЗУ МОДУЛЛАРИ» (мини-формалар) =======================
   Қатъий қатлам: тўлиқлик, балллар, таснифлар, қарши кўрсатмалар — сунъий интеллектсиз.
   Майдонлар асосий форма (#f) ичида name билан — ташриф билан бирга архивга сақланади. */
const TM_YN=['','йўқ','ҳа'];
const TM={
 dm:{title:'Диабет асоратлари',fields:[
  {n:'dmtype',main:'Диабет тури',req:1},{n:'an_dur',main:'Давомийлиги',req:1},{n:'hba1c',main:'HbA1c',req:1},{n:'cr',main:'Креатинин',req:1},
  {n:'acr',main:'А/К 1',req:1},{n:'dm_acr1_date',l:'А/К 1 сана',t:'date',req:1},{n:'dm_acr2',l:'А/К 2, мг/ммоль',t:'num'},{n:'dm_acr2_date',l:'А/К 2 сана (3–6 ой ичида)',t:'date'},
  {n:'dm_egfr3m',l:'КФТ <60 камида 3 ой давомида (олдинги таҳлил бор)',t:'chk'},{n:'bp',main:'Қон босими',req:1},{n:'ldl',main:'ЛПНП'},
  {n:'dm_mono',l:'Монофиламент 10 г',o:['','норма','пасайган','йўқ'],req:1},{n:'dm_vibr',l:'Вибрация 128 Гц',o:['','норма','пасайган','йўқ']},
  {n:'dm_pulse',l:'Оёқ пульси (товон, тўпиқ)',o:['','бор','сусайган','йўқ'],req:1},{n:'dm_deform',l:'Оёқ деформацияси',o:['','йўқ','бор']},
  {n:'dm_ulcer_hx',l:'Олдин яра / ампутация',o:['','йўқ','яра','ампутация'],req:1},{n:'dm_ulcer_now',l:'Ҳозир яра',o:['','йўқ','бор'],req:1},{n:'dm_ulcer_inf',l:'Ярада инфекция белгилари',o:['','йўқ','бор']},
  {n:'dm_eye_date',l:'Охирги кўз туби текшируви',t:'date'},{n:'dm_eye_never',l:'кўз туби ҳеч қачон текширилмаган',t:'chk'},
  {n:'dm_eye_res',l:'Кўз туби натижаси',o:['','йўқ','пролифератив бўлмаган','оғир','пролифератив','макуляр шиш']},
  {n:'dm_cvd',l:'Юрак-қон томир',multi:['йўқ','инфаркт','инсульт','периферик артерия','юрак етишмовчилиги'],req:1},{n:'an_smoke',main:'Чекиш'},
  {n:'dm_dn4',l:'DN4 сўровномаси (ҳар «ҳа» = 1 балл)',multi:['куйиш','совуқ оғриқ','электр токи уриши','чумоли юриши','санчиш','увишиш','қичишиш','тегишга сезувчанлик пасайган','игна санчишга сезувчанлик пасайган','тегиш оғриқни кучайтиради']}]},
 ed:{title:'Жинсий заифлик',fields:[
  {n:'ed_iief1',l:'IIEF-5 · 1. Эрекцияга ишончингиз',o:['','1 — жуда паст','2 — паст','3 — ўртача','4 — юқори','5 — жуда юқори'],req:1},
  {n:'ed_iief2',l:'2. Киритиш учун етарли қаттиқлик',o:['','1 — деярли ҳеч қачон','2 — камдан-кам','3 — баъзан','4 — кўпинча','5 — деярли доим'],req:1},
  {n:'ed_iief3',l:'3. Киритгандан кейин сақлаб туриш',o:['','1 — деярли ҳеч қачон','2 — камдан-кам','3 — баъзан','4 — кўпинча','5 — деярли доим'],req:1},
  {n:'ed_iief4',l:'4. Охиригача сақлаш қийинлиги',o:['','1 — жуда қийин','2 — қийин','3 — анча қийин','4 — бироз қийин','5 — қийин эмас'],req:1},
  {n:'ed_iief5',l:'5. Жинсий алоқадан қониқиш',o:['','1 — деярли ҳеч қачон','2 — камдан-кам','3 — баъзан','4 — кўпинча','5 — деярли доим'],req:1},
  {n:'ed_onset',l:'Бошланиши',o:['','аста-секин','тўсатдан'],req:1},{n:'ed_morning',l:'Эрталабки эрекция',o:['','норма','камайган','йўқ'],req:1},
  {n:'ed_situational',l:'Вазиятга боғлиқ (бошқа жуфт, мастурбацияда норма)',o:TM_YN},{n:'ed_libido',l:'Либидо',o:['','норма','пасайган'],req:1},
  {n:'ed_ielt',l:'Эякуляциягача вақт',o:['','<1 дақ','1–2 дақ','>2 дақ']},
  {n:'ed_nitrates',l:'Нитрат (нитроглицерин, изосорбид) ичадими — ҲАЁТИЙ',o:TM_YN,req:1},{n:'ed_alpha',l:'Альфа-блокатор (тамсулозин, доксазозин)',o:TM_YN,req:1},
  {n:'ed_stairs',l:'2 қават зинапояга қийналмай чиқадими (≈4 MET)',o:TM_YN,req:1},{n:'ed_cv_recent',l:'Сўнгги 6 ойда инфаркт/инсульт, беқарор стенокардия',o:TM_YN,req:1},
  {n:'testo',main:'Тестостерон 1',req:1},{n:'ed_testo2',l:'Тестостерон 2 (такрорий), нмоль/л',t:'num'},{n:'ed_shbg',l:'ГСПГ (SHBG), нмоль/л',t:'num'},{n:'ed_alb',l:'Альбумин, г/л',t:'num'},
  {n:'ed_lh',l:'ЛГ, МЕ/л',t:'num'},{n:'prl',main:'Пролактин'},{n:'ferr',main:'Ферритин'},{n:'hct',main:'Гематокрит'},{n:'ed_psa',l:'ПСА, нг/мл (40 ёшдан катта)',t:'num'},
  {n:'ed_fertility',l:'Фарзанд режаси (1 йил ичида)',o:['','йўқ','бор'],req:1},{n:'ed_pde5_prev',l:'Олдин ФДЭ-5 ичганми',o:['','йўқ','ёрдам берган','ёрдам бермаган']},
  {n:'ed_drugs_risk',l:'Хавфли дорилар',multi:['СИОЗС','бета-блокатор','тиазид','финастерид','опиоид','нейролептик','спиронолактон']},
  {n:'ed_phq1',l:'Қизиқиш йўқолиши (0–3)',o:['','0','1','2','3']},{n:'ed_phq2',l:'Тушкунлик (0–3)',o:['','0','1','2','3']}]},
 ob:{title:'Семизлик',fields:[
  {n:'weight',main:'Вазн',req:1},{n:'height',main:'Бўй',req:1},{n:'waist',main:'Бел',req:1},{n:'ob_hip',l:'Сон айланаси, см',t:'num'},
  {n:'ob_wt_hist',l:'Энг кам вазн (ёш, кг), вазн ортиши қачон бошланган',t:'text',req:1},
  {n:'ob_trigger',l:'Сабаб',multi:['туғруқ','дори','стресс','иш','йўқ'],req:1},
  {n:'ob_eating',l:'Овқатланиш',multi:['тунги еб қўйиш','хуруж (binge)','эмоционал','кечки кўп овқат','ширинлик кўп'],req:1},
  {n:'ob_stopbang',l:'STOP-BANG (ТМИ>35, ёш>50, эркак — ўзи ҳисобланади)',multi:['хуррак','кундузи уйқучанлик','нафас тўхташи','АГ','бўйин >40 см']},
  {n:'ob_steps',l:'Кунлик қадам (тахминан)',t:'num',req:1},{n:'ob_attempts',l:'Олдинги уринишлар: парҳез / дори (қайси) / натижа',t:'text',req:1},
  {n:'ob_comorb',l:'Ёндош',multi:['2-тур диабет','предиабет','АГ','дислипидемия','жигар ёғланиши','уйқу апноэ','бўғим касаллиги','ПКОС','бепуштлик','юрак касаллиги','ГЭРБ'],req:1},
  {n:'ob_limits',l:'Кундалик ҳаётда чекланиш (ҳансираш, оғриқ)',o:['','йўқ','енгил','жиддий'],req:1},{n:'ob_psych',l:'Депрессия / овқатланиш бузилиши анамнези',o:['','йўқ','бор'],req:1},
  {n:'ob_wg_drugs',l:'Вазн оширувчи дорилар',multi:['инсулин','сульфонилмочевина','глюкокортикоид','антидепрессант','нейролептик']},
  {n:'tsh',main:'ТТГ',req:1},{n:'ob_cushing',l:'Кушинг белгилари (стрия, проксимал кучсизлик)',o:['','йўқ','бор']},
  {n:'ob_glp1',l:'МТК/MEN2 (оилада), панкреатит, ҳомиладорлик/режа, эмизиш',o:['','йўқ','бор'],req:1},{n:'ob_glp1_which',l:'Агар бор — қайси',t:'text'}]}};
const TM_KEYS=Object.keys(TM);
const tmOn=k=>!!(F.elements['tm_on_'+k]&&F.elements['tm_on_'+k].checked);
const tmMulti=n=>[...F.querySelectorAll(`input[data-tmm="${n}"]`)].filter(i=>i.checked).map(i=>i.value);
const tmFilled=f=>f.multi?tmMulti(f.n).length>0:!!val(f.n);
/* ---------- DOM: форма ичида, юклашда бир марта (snapshot/restore name лар билан ишлайди) ---------- */
(function tmBuild(){const tg=$('#tm_toggles'),box=$('#tm_mods');if(!tg||!box)return;
  tg.innerHTML=TM_KEYS.map(k=>`<label class="tmToggle"><input type="checkbox" name="tm_on_${k}" class="sr-only"><span>${esc(TM[k].title)}</span></label>`).join('');
  box.innerHTML=TM_KEYS.map(k=>`<div class="tmMod" data-tm="${k}" hidden><div class="tmHead"><b>${esc(TM[k].title)}</b><span class="tmPct" id="tm_pct_${k}"></span></div>
    <div class="tmBar"><i id="tm_bar_${k}"></i></div><div class="hint" id="tm_miss_${k}"></div>
    <div class="gt-grid mt-2">${TM[k].fields.map(f=>{
      if(f.main)return `<div class="tmMain" data-main="${f.n}"><span class="hint">${esc(f.main)}${f.req?' *':''}</span><b data-mainv="${f.n}">—</b></div>`;
      const lab=`${esc(f.l)}${f.req?' *':''}`;
      if(f.multi)return `<div class="tmMulti"><span class="hint">${lab}</span><div class="gt-signs">${f.multi.map((o,i)=>`<label><input type="checkbox" name="${f.n}__${i}" data-tmm="${f.n}" value="${esc(o)}"> ${esc(o)}</label>`).join('')}</div></div>`;
      if(f.t==='chk')return `<label class="flex-row items-center gap-2 text-gt-ink"><input type="checkbox" name="${f.n}" class="w-auto"> ${lab}</label>`;
      if(f.o)return `<label>${lab}<select name="${f.n}">${f.o.map(o=>`<option value="${esc(o)}">${o===''?'—':esc(o)}</option>`).join('')}</select></label>`;
      return `<label>${lab}<input name="${f.n}"${f.t==='num'?' type="number" step="any" inputmode="decimal"':f.t==='date'?' type="date"':''}></label>`}).join('')}</div>
    <div class="tmCalc" id="tm_calc_${k}"></div></div>`).join('')})();
/* ---------- ҳисоблар ---------- */
const tmNum=n=>{const v=val(n).replace(',','.');return v===''?null:parseFloat(v)};
const tmBpHigh=()=>{const m=val('bp').match(/(\d{2,3})\s*\/\s*(\d{2,3})/);return m?{s:+m[1],d:+m[2]}:null};
const daysBetween=(a,b)=>a&&b?Math.abs((new Date(b)-new Date(a))/86400000):null;
function tmDm(){const o={};const e=egfr();o.egfr=e!=null?Math.round(e):null;
  o.G=e==null?'':e>=90?'G1':e>=60?'G2':e>=45?'G3a':e>=30?'G3b':e>=15?'G4':'G5';
  const a1=num('acr'),a2=tmNum('dm_acr2'),gap=daysBetween(val('dm_acr1_date'),val('dm_acr2_date'));
  const aSt=x=>x==null?'':x<3?'A1':x<=30?'A2':'A3';o.A=aSt(Math.max(a1??-1,a2??-1)>=0?Math.max(a1??0,a2??0):null);
  o.albConf=a1!=null&&a2!=null&&a1>=3&&a2>=3&&gap!=null&&gap>=90&&gap<=180;o.albNeed=!o.albConf&&((a1!=null&&a1>=3)||(a2!=null&&a2>=3));
  o.ckd=(e!=null&&e<60&&!!F.elements.dm_egfr3m?.checked)||o.albConf;o.egfrNeed=e!=null&&e<60&&!o.ckd;
  const mono=val('dm_mono'),vibr=val('dm_vibr'),pulse=val('dm_pulse'),def=val('dm_deform')==='бор',hx=val('dm_ulcer_hx');
  o.lops=/пасайган|йўқ/.test(mono)||vibr==='йўқ';o.pad=/сусайган|йўқ/.test(pulse);
  const known=!!(mono||vibr)&&!!pulse;
  o.iwgdf=!known?null:((o.lops||o.pad)&&(/яра|ампутация/.test(hx)||o.G==='G5'))?3:((o.lops&&o.pad)||(o.lops&&def)||(o.pad&&def))?2:(o.lops||o.pad)?1:0;
  o.dn4=tmMulti('dm_dn4').length;o.dn4Known=TM_KEYS&&F.querySelectorAll('input[data-tmm="dm_dn4"]:checked').length>0;
  o.eyeLate=F.elements.dm_eye_never?.checked||(val('dm_eye_date')?daysBetween(val('dm_eye_date'),new Date().toISOString().slice(0,10))>365:false);
  o.retino=/пролифератив|оғир|макуляр/.test(val('dm_eye_res'));
  const cvd=tmMulti('dm_cvd');o.ascvd=cvd.some(x=>/инфаркт|инсульт|периферик/.test(x));o.hf=cvd.includes('юрак етишмовчилиги');
  const t2=val('dmtype')==='2-тур';const age=ageNow();const R1=[];
  if(t2&&e!=null&&e>=20&&(o.albConf||e<60||o.hf))R1.push('SGLT2 ингибитори тавсия этилади (KDIGO/ADA)');
  if(o.albConf)R1.push('иАПФ ёки сартан — максимал чидаладиган доза (K >5,0 ёки КФТ тез пасайса — эҳтиёт)');
  if(o.albConf&&num('k')!=null&&num('k')<=4.8&&e!=null&&e>=25)R1.push('иАПФ/сартан фонида А/К ≥3 сақланса — финеренон кўриб чиқинг');
  if(o.ascvd)R1.push('атеросклероз: ГПП-1 агонисти (исботланган фойда) ёки SGLT2');
  if(e!=null)R1.push(e>=45?'метформин — тўлиқ доза мумкин':e>=30?'метформин ≤1000 мг/кун':'метформин тўхтатилади');
  if(age&&age>=40&&age<=75)R1.push(o.ascvd?'статин — юқори интенсивлик, ЛПНП <1,4':'статин — камида ўртача интенсивлик, ЛПНП <1,8 (юқори хавф)');
  if(o.dn4>=4)R1.push('нейропатик оғриқ: биттаси — прегабалин ёки дулоксетин ёки амитриптилин'+(e!=null&&e<30?' (КФТ <30 — дулоксетин йўқ, прегабалин дозаси камайтирилади)':'')+(age>65||o.ascvd||o.hf?' (65+ / юрак — амитриптилин йўқ)':'')+'; тиоктик кислота фақат қўшимча');
  if(val('dm_ulcer_now')==='бор')R1.push('яра: оффлоудинг, ABI/допплер, probe-to-bone + рентген'+(val('dm_ulcer_inf')==='бор'?', антибиотик':'')+'; ивитиш тақиқ');
  if(o.eyeLate||o.retino)R1.push('офтальмолог'+(o.retino?' (ретинопатия: семаглутидда HbA1c ни жуда тез туширманг, кўз назорати)':''));
  R1.push('мақсадли АБ <130/80');o.must=R1;return o}
function tmEd(){const o={};const sc=[1,2,3,4,5].map(i=>parseInt(val('ed_iief'+i)));o.iief=sc.every(x=>x>=1)?sc.reduce((a,b)=>a+b,0):null;
  o.iiefCat=o.iief==null?'':o.iief>=22?'йўқ':o.iief>=17?'енгил':o.iief>=12?'енгил-ўрта':o.iief>=8?'ўрта':'оғир';
  const on=val('ed_onset'),mo=val('ed_morning');o.gen=on==='аста-секин'&&/камайган|йўқ/.test(mo)?'органик эҳтимоли юқори':on==='тўсатдан'&&val('ed_situational')==='ҳа'&&mo==='норма'?'психоген эҳтимоли юқори':(on||mo)?'аралаш':'';
  const t1=num('testo'),t2=tmNum('ed_testo2'),shbg=tmNum('ed_shbg'),alb=tmNum('ed_alb');
  if(t1!=null&&shbg!=null&&alb!=null){const TT=t1*1e-9,S=shbg*1e-9,A=alb/69000,N=1+3.6e4*A,a=N*1e9,b=N+1e9*(S-TT),c=-TT;o.ft=Math.round((-b+Math.sqrt(b*b-4*a*c))/(2*a)*1e12)}
  const tCat=t=>t==null?'':t<8?'паст':t<=12?'чегара':'норма';o.tCat=tCat(t1);o.t2Cat=tCat(t2);
  const sym=val('ed_libido')==='пасайган'||/камайган|йўқ/.test(mo)||(o.iief!=null&&o.iief<22);
  o.lowTwice=t1!=null&&t2!=null&&t1<8&&t2<8;o.hypo=sym&&(o.lowTwice||(t1!=null&&t1<=12&&o.ft!=null&&o.ft<225));
  const low=t1!=null&&t1<8,lh=tmNum('ed_lh'),prl=num('prl');
  o.type=!low?'':lh==null?'ЛГ керак':lh>9.4?'бирламчи (мояк)':'иккиламчи';
  o.mri=low&&(t1<5.2||(prl!=null&&prl>324))&&o.type!=='бирламчи (мояк)';
  const w=num('weight'),h=num('height'),bmi=w&&h?w/((h/100)**2):null;o.functional=o.type==='иккиламчи'&&((bmi&&bmi>=30)||val('dmtype')==='2-тур');
  const bp=tmBpHigh();o.cv=val('ed_cv_recent')==='ҳа'||(bp&&(bp.s>=180||bp.d>=110))?'ЮҚОРИ':val('ed_stairs')==='йўқ'?'ЎРТА':val('ed_stairs')==='ҳа'?'ПАСТ':'';
  o.pe=val('ed_ielt')==='<1 дақ';const R1=['хавф омилларини даволаш (қанд, босим, липид, чекиш, вазн); хавфли дориларни алмаштириш'];
  const nit=val('ed_nitrates')==='ҳа';
  if(o.iief!=null&&o.iief<22){if(nit)R1.push('НИТРАТ — ФДЭ-5 МУТЛАҚО МУМКИН ЭМАС');else if(o.cv==='ЮҚОРИ')R1.push('юрак хавфи юқори — жинсий фаоллик кейинга, кардиолог; ФДЭ-5 йўқ');else if(o.cv==='ЎРТА')R1.push('кардиолог / юклама синамаси, кейин ФДЭ-5 қарори');else if(o.cv==='ПАСТ')R1.push('ФДЭ-5 мумкин (тадалафил 5 мг ҳар куни ёки 10–20 мг; силденафил 50–100 мг)'+(val('ed_alpha')==='ҳа'?' — альфа-блокатор: энг кичик доза':''))}
  if(t1!=null&&(t2==null||(t1>=8&&t1<=12)))R1.push('тестостерон такрорий (эрталаб, оч қоринга)'+(o.ft==null?' + ГСПГ ва альбумин (эркин Т)':''));
  if(low&&lh==null)R1.push('ЛГ керак');if(o.type==='иккиламчи')R1.push('пролактин, ферритин');if(o.mri)R1.push('гипофиз МРТ');
  if(o.hypo){if(val('ed_fertility')==='бор')R1.push('фарзанд режаси — тестостерон ЙЎҚ: ХГЧ ёки кломифен (уролог-андролог)');else if(o.functional)R1.push('функционал гипогонадизм — аввал вазн ва гликемия, 3–6 ойда қайта Т');else R1.push('тестостерон (олдин Ht <50%, ПСА <4); назорат 3, 6, 12 ойда Ht ва ПСА')}
  if(o.pe)R1.push('эрта эякуляция: дапоксетин (юрак, СИОЗС, алкоголь бўлса — йўқ) ёки маҳаллий лидокаин-прилокаин; хулқ машқлари');
  if(o.gen.startsWith('психоген'))R1.push('психотерапевт/сексолог + қисқа ФДЭ-5');o.must=R1;return o}
function tmOb(){const o={};const w=num('weight'),h=num('height'),wa=num('waist'),hip=tmNum('ob_hip'),male=val('sex')!=='аёл',age=ageNow();
  o.bmi=w&&h?Math.round(w/((h/100)**2)*10)/10:null;o.cls=o.bmi==null?'':o.bmi>=40?'III':o.bmi>=35?'II':o.bmi>=30?'I':o.bmi>=25?'ортиқча вазн':'норма';
  o.waistRisk=wa==null?'':male?(wa>=102?'юқори':wa>=94?'хавф':'норма'):(wa>=88?'юқори':wa>=80?'хавф':'норма');
  o.whtr=wa&&h?Math.round(wa/h*100)/100:null;o.whr=wa&&hip?Math.round(wa/hip*100)/100:null;o.abd=o.whr!=null&&(male?o.whr>=0.9:o.whr>=0.85);
  o.sb=tmMulti('ob_stopbang').length+(o.bmi>35?1:0)+(age>50?1:0)+(male?1:0);
  const cm=tmMulti('ob_comorb'),lim=val('ob_limits');
  o.eoss=(cm.includes('юрак касаллиги')||lim==='жиддий')?3:(cm.some(x=>/2-тур|^АГ$|апноэ|жигар/.test(x))||cm.includes('АГ'))?2:(cm.includes('предиабет')||lim==='енгил'||cm.includes('дислипидемия'))?1:cm.length||lim?0:null;
  const tsh=num('tsh');o.hypoT=tsh!=null&&tsh>4.5;o.cush=val('ob_cushing')==='бор';
  const R1=['калория дефицити 500–750 ккал, оқсил 1,2–1,5 г/кг, куч машқи, уйқу'];
  if(tmMulti('ob_eating').some(x=>/хуруж|тунги/.test(x)))R1.push('хуруж/тунги еб қўйиш — психотерапевт (қатъий парҳез ЭМАС)');
  const drug=o.bmi!=null&&(o.bmi>=30||(o.bmi>=27&&(o.eoss||0)>=1));
  if(drug)R1.push(val('ob_glp1')==='бор'?'ГПП-1 мумкин эмас — орлистат':'дори: ГПП-1 агонисти (семаглутид; тирзепатид — мавжуд бўлса), дозани ҳар 4 ҳафтада; муқобил — лираглутид 3 мг');
  if(cm.includes('2-тур диабет')&&tmMulti('ob_wg_drugs').some(x=>/инсулин|сульфонил/.test(x)))R1.push('вазн оширувчи (инсулин, сульфонилмочевина) → ГПП-1/SGLT2 га алмаштириш кўриб чиқилсин');
  if(o.bmi>=40||(o.bmi>=35&&cm.length)||(o.bmi>=30&&cm.includes('2-тур диабет')&&num('hba1c')>8))R1.push('бариатрик жарроҳ маслаҳати');
  if(o.sb>=3)R1.push('уйқу апноэси шубҳаси — полисомнография');if(o.hypoT)R1.push('ТТГ юқори — гипотиреоз (иккиламчи сабаб)');if(o.cush)R1.push('Кушинг белгилари — 1 мг дексаметазон синамаси керак');
  R1.push('мақсад: 6–12 ойда 10–15%'+((o.eoss||0)>=2?' + ёндош касалликлар назорати':'')+'; 12 ҳафтада <5% бўлса даво ўзгартирилади');o.must=R1;return o}
const TM_CALC={dm:tmDm,ed:tmEd,ob:tmOb};
function tmPct(k){const req=TM[k].fields.filter(f=>f.req);const miss=req.filter(f=>!tmFilled(f)).map(f=>f.main||f.l.replace(/\s*\(.*$/,''));let n=req.length;
  if(k==='dm'){n++;if(!(val('dm_eye_date')||F.elements.dm_eye_never?.checked))miss.push('кўз туби санаси')}
  return {pct:n?Math.round((n-miss.length)/n*100):100,miss}}
const clr=(c,t)=>`<span class="tmR ${c}">${esc(t)}</span>`;
function tmView(k,o){if(k==='dm')return [o.egfr!=null&&clr(o.G==='G1'||o.G==='G2'?'g':o.egfr>=30?'y':'r',`КФТ ${String(Math.round(egfr()*10)/10).replace('.',',')} (${o.G})`),o.A&&clr(o.A==='A1'?'g':'y',`${o.A}${o.albConf?' — тасдиқланган':''}`),o.albNeed&&clr('y','Альбуминурия — тасдиқлаш керак (ташхис эмас)'),
    o.ckd&&clr('y','СБК ташхиси'),o.egfrNeed&&clr('y','КФТ <60 — 3 ойдан кейин такрорлаш керак (ҳозирча СБК ташхиси эмас)'),o.lops&&clr('y','LOPS бор'),o.pad&&clr('y','PAD шубҳаси — ABI/допплер керак'),o.iwgdf!=null&&clr(o.iwgdf>=2?'r':o.iwgdf===1?'y':'g',`IWGDF тоифа ${o.iwgdf} (кўрик ${['йилига 1 марта','6–12 ойда','3–6 ойда','1–3 ойда'][o.iwgdf]})`),
    o.dn4Known&&clr(o.dn4>=4?'y':'g',`DN4 ${o.dn4}${o.dn4>=4?' — нейропатик оғриқ':''}`),o.eyeLate&&clr('y','Кўз скрининги кечиккан'),val('dm_ulcer_now')==='бор'&&clr('r','Ҳозир яра бор')].filter(Boolean);
  if(k==='ed')return [o.iief!=null&&clr(o.iief>=22?'g':o.iief>=12?'y':'r',`IIEF-5 ${o.iief} (${o.iiefCat})`),o.gen&&clr('y',o.gen),o.tCat&&clr(o.tCat==='норма'?'g':o.tCat==='чегара'?'y':'r',`Тестостерон ${num('testo')} — ${o.tCat}`),
    o.ft!=null&&clr(o.ft<225?'y':'g',`Эркин Т ${o.ft} пмоль/л`),o.hypo&&clr('y','Гипогонадизм'),o.type&&clr('y',o.type),o.mri&&clr('r','Гипофиз МРТ керак'),o.functional&&clr('y','функционал эҳтимоли — аввал вазн'),
    o.cv&&clr(o.cv==='ПАСТ'?'g':o.cv==='ЎРТА'?'y':'r',`Юрак хавфи ${o.cv}`),val('ed_nitrates')==='ҳа'&&clr('r','НИТРАТ — ФДЭ-5 мумкин эмас'),o.pe&&clr('y','Эрта эякуляция')].filter(Boolean);
  return [o.bmi!=null&&clr(o.bmi>=30?'r':o.bmi>=25?'y':'g',`ТМИ ${String(o.bmi).replace('.',',')} (${o.cls})`),o.waistRisk&&clr(o.waistRisk==='норма'?'g':o.waistRisk==='хавф'?'y':'r',`Бел ${num('waist')} см — ${o.waistRisk}`),
    o.whtr!=null&&clr(o.whtr>=0.5?'y':'g',`Бел/бўй ${String(o.whtr).replace('.',',')}${o.whtr>=0.5?' — висцерал':''}`),o.whr!=null&&clr(o.abd?'y':'g',`Бел/сон ${String(o.whr).replace('.',',')}${o.abd?' — абдоминал':''}`),
    clr(o.sb>=3?'y':'g',`STOP-BANG ${o.sb}${o.sb>=3?' — апноэ шубҳаси':''}`),o.eoss!=null&&clr(o.eoss>=2?'y':'g',`EOSS ${o.eoss}`),o.hypoT&&clr('y','ТТГ юқори'),o.cush&&clr('y','Кушинг — синама керак'),val('ob_glp1')==='бор'&&clr('r','ГПП-1 қарши кўрсатма')].filter(Boolean)}
function tmRender(){let warn=[];
  for(const k of TM_KEYS){const on=tmOn(k);const m=F.querySelector(`.tmMod[data-tm="${k}"]`);if(!m)continue;m.hidden=!on;
    const tg=F.elements['tm_on_'+k]?.closest('.tmToggle');if(tg)tg.classList.toggle('on',on);if(!on)continue;
    m.querySelectorAll('[data-mainv]').forEach(b=>{const v=val(b.dataset.mainv);b.textContent=v||'— (асосий формада тўлдиринг)';b.parentElement.classList.toggle('miss',!v)});
    const {pct,miss}=tmPct(k);$('#tm_pct_'+k).textContent=`Маълумот тўлиқлиги: ${pct}%`;const bar=$('#tm_bar_'+k);bar.style.width=pct+'%';bar.dataset.lvl=pct<60?'r':pct<100?'y':'g';
    $('#tm_miss_'+k).textContent=miss.length?'Етишмайди: '+miss.join(', '):'';if(pct<60)warn.push(`${TM[k].title}: маълумот ${pct}% — натижа аниқлиги паст бўлади`);
    const o=TM_CALC[k]();$('#tm_calc_'+k).innerHTML=`<div class="hint mb-1">Дастур ўзи ҳисоблайди:</div><div class="flex flex-wrap gap-1.5">${tmView(k,o).join('')}</div>${o.must.length?`<div class="hint mt-2">Мажбурий / тавсия:</div><ul class="plain">${o.must.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:''}`}
  const w=$('#tm_warn');if(w){w.textContent=warn.join(' · ');w.classList.toggle('tmWarn',!!warn.length)}}
F.addEventListener('input',()=>tmRender());F.addEventListener('change',()=>tmRender());
/* ---------- 5.1 collect() га блок ---------- */
function tmCollect(){const on=TM_KEYS.filter(tmOn);if(!on.length)return [];
  const L=['ТЕМАТИК БАҲОЛАШ (қатъий ҳисоблар — ЎЗГАРТИРИЛМАЙДИ, қарама-қаршилик бўлмасин):'];
  for(const k of on){const o=TM_CALC[k](),{pct}=tmPct(k);const v=tmView(k,o).map(h=>h.replace(/<[^>]+>/g,'')).join('; ');
    const raw=TM[k].fields.filter(f=>!f.main&&tmFilled(f)).map(f=>`${f.l.replace(/\s*\(.*$/,'')}: ${f.multi?tmMulti(f.n).join(', '):val(f.n)}`).join('; ');
    L.push(`[${TM[k].title}] тўлиқлик ${pct}%. ${v}.${raw?' Маълумот: '+raw+'.':''} Мажбурий: ${o.must.join('; ')}.`)}
  return L}
/* ---------- 5.3 / 2.4, 3.4, 4.4 — қизил огоҳлантиришлар (сунъий интеллект жавоби ва режа бўйича) ---------- */
function tmAlerts(){const A=[];const add=(lvl,t)=>A.push({lvl,t});
  const rx=((R?.dori||[]).map(d=>(d.inn||'')+' '+(d.savdo||'')+' '+(d.doza||'')).join(' ')+' '+val('plan')).toLowerCase();
  const all=(R?JSON.stringify(R):'').toLowerCase();const dxT=R?[R.asosiy,...(R.asorat||[]),...(R.yondosh||[])].map(x=>(x&&(x.t+' '+x.icd))||'').join(' ').toLowerCase():'';
  if(tmOn('dm')){const o=tmDm();
    if(o.egfr!=null&&o.egfr<30&&/метформин|глюкофаж|сиофор|дапамет|янумет/.test(rx))add('red',`Диабет асоратлари: КФТ ${o.egfr} — метформин мумкин эмас.`);
    if(/n18|сбк|буйрак касаллиги/.test(dxT)&&!o.albConf&&o.egfr!=null&&o.egfr>=60)add('red','СБК ташхиси қўйилган, лекин альбуминурия тасдиқланмаган ва КФТ ≥60 — ташхис асоссиз.');
    if(val('dm_ulcer_now')==='бор'&&R&&!/оффлоуд|юкни камайт|abi|допплер|томир/.test(all))add('red','Яра бор, лекин режада оффлоудинг ёки томир баҳоси (ABI/допплер) йўқ.');
    if(o.dn4>=4&&['прегабалин|лирика','дулоксетин|симбалта','амитриптилин','габапентин'].filter(r=>new RegExp(r).test(rx)).length>=2)add('red','DN4 ≥4: нейропатик оғриқ учун 2 ва ундан кўп дори бирга — биттасини қолдиринг.')}
  if(tmOn('ed')){const o=tmEd();const pde=/силденафил|тадалафил|варденафил|аванафил|виагра|сиалис|левитра/.test(rx),tes=/тестостерон|омнадрен|сустанон|небидо|андрогель/.test(rx);
    if(val('ed_nitrates')==='ҳа'&&pde)add('red','НИТРАТ + ФДЭ-5 — мутлақ қарши кўрсатма (ҳаёт учун хавфли гипотензия).');
    if(o.cv==='ЮҚОРИ'&&pde)add('red','Юрак хавфи ЮҚОРИ — ФДЭ-5 мумкин эмас, аввал кардиолог.');
    if(val('ed_fertility')==='бор'&&tes)add('red','Фарзанд режаси бор — тестостерон мумкин эмас (ХГЧ ёки кломифен).');
    if(tes&&(num('hct')>54||tmNum('ed_psa')>4))add('red','Ht >54% ёки ПСА >4 — тестостерон мумкин эмас.');
    if(/гипогонадизм|e29\.1|e23\.0/.test(dxT)&&!(o.lowTwice||(o.ft!=null&&o.ft<225)))add('red','«Гипогонадизм» ташхиси: тестостерон бир марта ўлчанган ёки чегарада — такрорий Т ва эркин Т керак.');
    if(/дапоксетин|прилиджи/.test(rx)&&(tmMulti('ed_drugs_risk').includes('СИОЗС')||val('ed_cv_recent')==='ҳа'||o.cv==='ЮҚОРИ'))add('red','Дапоксетин + СИОЗС ёки юрак касаллиги — мумкин эмас.')}
  if(tmOn('ob')){const glp=/семаглутид|лираглутид|тирзепатид|дулаглутид|оземпик|саксенда|виктоза|мунджаро|трулисити/.test(rx);
    if(val('ob_glp1')==='бор'&&glp)add('red','ГПП-1 қарши кўрсатмаси бор (МТК/MEN2, панкреатит, ҳомиладорлик/режа, эмизиш) — орлистат.');
    const kc=[...all.matchAll(/(\d{3,4})\s*ккал/g)].map(m=>+m[1]);if(val('ob_psych')==='бор'&&kc.some(x=>x<1000))add('red','Овқатланиш бузилиши анамнези + 1000 ккал дан паст парҳез — мумкин эмас.');
    if(/бирламчи семизлик|алиментар|конституционал/.test(dxT)&&(!val('tsh')||!val('ob_cushing')))add('red','ТТГ ёки Кушинг белгилари текширилмаган ҳолда «бирламчи семизлик» ташхиси.')}
  return A}
/* ---------- 6. Word: «ТАШХИС» дан кейин 1–3 қатор ---------- */
function tmWordLines(){const L=[];
  if(tmOn('ed')){const o=tmEd();const p=[o.iief!=null&&`IIEF-5 ${o.iief} (${o.iiefCat})`,o.tCat&&`Тестостерон ${o.tCat}`,o.cv&&`Юрак хавфи ${o.cv.toLowerCase()}`].filter(Boolean);if(p.length)L.push(p.join(' · '))}
  if(tmOn('dm')){const o=tmDm();const p=[o.ckd&&o.G&&`СБК ${o.G}${o.A?' '+o.A:''}`,!o.ckd&&o.G&&`КФТ ${o.egfr} (${o.G})`,o.iwgdf!=null&&`IWGDF тоифа ${o.iwgdf}`,o.dn4Known&&`DN4 ${o.dn4}`].filter(Boolean);if(p.length)L.push(p.join(' · '))}
  if(tmOn('ob')){const o=tmOb();const p=[o.bmi!=null&&`ТМИ ${String(o.bmi).replace('.',',')} (${o.cls})`,num('waist')&&`бел ${num('waist')} см`,o.eoss!=null&&`EOSS ${o.eoss}`].filter(Boolean);if(p.length)L.push(p.join(' · '))}
  return L}
const TM_RULES=`
ТЕМАТИК БАҲОЛАШ:
- «ТЕМАТИК БАҲОЛАШ» блоки берилган бўлса — ундаги таснифлар, балллар ва «Мажбурий» тавсияларга ҚАТЪИЙ амал қил; уларни ўзгартирма ва уларга зид дори буюрма. Маълумот «керак» деб белгиланган бўлса — ташхис «Дастлабки» ва текширув "kerak" га.
- Даво зинапоясининг кўрсатилган поғонасидан бошла; юқори поғонага фақат аввалги поғона «самарасиз» деб кўрсатилган бўлса ўт.
- Қайта ташрифда "dinamika" га IIEF-5, DN4, бел айланаси, ТМИ, А/К, тестостерон ҳам қўшилсин (олдинги қиймат бўлса).
`;
tmRender();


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
ТЕМАТИК БАҲОЛАШ:
- «ТЕМАТИК БАҲОЛАШ» блоки берилган бўлса — ундаги таснифлар, балллар ва «Мажбурий» тавсияларга ҚАТЪИЙ амал қил; уларни ўзгартирма ва уларга зид дори буюрма. Маълумот «керак» деб белгиланган бўлса — ташхис «Дастлабки» ва текширув "kerak" га.
- Даво зинапоясининг кўрсатилган поғонасидан бошла; юқори поғонага фақат аввалги поғона «самарасиз» деб кўрсатилган бўлса ўт.
- Қайта ташрифда "dinamika" га IIEF-5, DN4, бел айланаси, ТМИ, А/К, тестостерон ҳам қўшилсин (олдинги қиймат бўлса).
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
  try{const r=await sample.json(prompt,{signal:ctl.signal,modelTier:'complex',cache:false});R=tezkorCheckAI(cleanR(r||{}));render();if(addition)$('#addtxt').value='';changed('plan')}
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
  if(r.dori?.length)o.push(`<div class="sec"><h3>Даволаш</h3>${[...r.dori.filter(d=>!inj(d)),...r.dori.filter(inj)].map((d,i)=>`<div class="drug"><b>${i+1}. ${esc(d.inn)} ${esc(d.doza)}${d.savdo?` (${esc(d.savdo)})`:''}${d.bad?'<span class="bad">БАД</span>':''}${inj(d)?`<span class="bad">${esc(d.tur)}</span>`:''}</b><span class="why">${esc(d.nima)}</span><div class="how" style="white-space:pre-line">${esc(d.qanday)}${d.muddat?` — <b style="display:inline">${esc(d.muddat)}</b>`:''}</div></div>`).join('')}</div>`);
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
  try{for(const t of tmWordLines())K.push(P([run('Баҳолаш: ',{b:true}),run(t)]))}catch(e){}
  K.push(HD('ДАВОЛАШ'));
  const isInj=d=>/укол|томчи/i.test(d.tur||'');
  const main=(r.dori||[]).filter(d=>!d.bad&&!isInj(d)),injs=(r.dori||[]).filter(d=>!d.bad&&isInj(d)),bad=(r.dori||[]).filter(d=>d.bad);let n=1;
  const drugP=d=>{K.push(P([run(`${n++}. ${d.inn} ${d.doza||''}`.trim(),{b:true,size:20}),run(d.savdo?` (${d.savdo})`:'',{b:true,size:20}),run(d.nima?`  — ${d.nima}`:'',{i:true,c:GREY,size:11})],{after:0,keep:true}));
    const QL=String(d.qanday||'').split('\n');let MI=QL.length-1;while(MI>0&&/^Эслатма:/.test(QL[MI]))MI--;QL.forEach((ln,ii)=>{const LB=ln.match(/^(Таркиби|Юбориш|Вақти):\s*/);K.push(P([...(LB?[run(LB[1]+': ',{b:true}),run(ln.slice(LB[0].length))]:[run(ln,ii&&/^Эслатма:/.test(ln)?{i:true,c:GREY,size:11}:{})]),...(ii===MI&&d.muddat?[run(' — '),run(d.muddat,{b:true})]:[])],{ind:340,after:ii===QL.length-1?3:0}))})};
  main.forEach(drugP);
  if(injs.length){K.push(P([run('Укол ва томчилар (муолажа хонасида):',{b:true,c:GREEN,size:11.5})],{before:3,after:1,keep:true}));injs.forEach(drugP)}
  if(bad.length){K.push(P([run('Қўшимча восита (БАД — дори эмас, ёрдамчи):',{b:true,c:GREY,size:11})],{before:2,after:1,keep:true}));bad.forEach(drugP)}
  if(r.nazorat||r.korik||r.natija?.holat){K.push(HD('НАЗОРАТ ВА ҚАЙТА КЎРИК'));if(r.natija?.holat)K.push(P([run('Ҳозирги босқич: ',{b:true}),run(r.natija.holat+(r.natija.izoh?' — '+r.natija.izoh:'')+(r.natija.mutaxassis?' ('+r.natija.mutaxassis+')':''))],{after:1}));if(r.nazorat)K.push(P([run(r.nazorat)],{after:1}));K.push(P([run('Қайта кўрик: ',{b:true}),run(r.korik||'__.__.____')]))}
  if(r.xavf?.length){K.push(HD('🔴 ДАРҲОЛ ШИФОКОРГА МУРОЖААТ ҚИЛИНГ, АГАР:',RED,12));r.xavf.forEach(x=>K.push(P([run('• '+x,{b:true,size:11.5})],{ind:170,after:0})))}
  K.push(P([run('Шифокор: '+(val('doctor')||'________________________'),{b:true,size:11.5}),run('   Имзо: __________   ☎ +998 99 708 88 68',{size:11.5})],{before:8}));
  /* ⚡ Тезкор 2.4а — беморга эслатма (тасдиқланган жумлалардан); Тезкор бланкасида протокол версияси */
  try{K.push(P([],{after:4}),...window.memoWord(window.buildMemo(r),run,P,W))}catch(e){}
  /* ⚡ Тезкор 2.4б — эски 2-бет ўчирилмаган, фақат шартга ўралган: window.MEMO_FULL=true бўлса яна чиқади */
  if(window.MEMO_FULL){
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
  } /* window.MEMO_FULL — эски 2-бет охири */
  const doc=new Document({styles:{default:{document:{run:{font:FONT,size:24}}}},sections:[{properties:{page:{size:{width:11906,height:16838},margin:{top:567,bottom:567,left:907,right:907}}},children:K}]});
  const btn=$('#word');btn.disabled=true;btn.textContent='Тайёрланмоқда…';
  try{
    const blob=await Packer.toBlob(doc);const fn=`${(val('name')||'bemor').replace(/[\\/:*?"<>|]/g,'').trim()}_${today.replace(/\./g,'-')}.docx`;
    if(!dl)throw {code:'unavailable'};
    await dl.save({filename:fn,data:blob});btn.textContent='Юклаб олинди';recordBlank();tezJournal();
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
/* ---------- матн шаблонлари (шифокорнинг ўз матнлари, серверда сақланади) ----------
   Ҳар бир қўлда ёзиладиган майдон (шикоятлар, анамнез, мақсад, режа…) ўз шаблонлари рўйхатига эга.
   «Шикоятлар» шаблонлари аввалги калитда қолади — олдин сақланганлари йўқолмайди. */
let CTPL_FIELD='complaint',CTPL_LABEL='Шикоятлар',CTPL=[],ctplEdit=null,ctplSel=[];
/* Ҳар бир шаблон фақат ўз майдонига ва фақат уни ёзган шифокорга тегишли:
   заҳира нусха калити ҳам фойдаланувчи + майдон бўйича ажратилган (умумий компьютерда аралашмасин). */
let TPL_UID=null;
const ctplOldKey=f=>f==='complaint'?'gp_complaint_tpl':'gp_tpl_'+f;
const ctplKey=f=>'gp_tpl_u_'+TPL_UID+'_'+f;
/* Шаблонлар серверда (ҳар бир шифокорга алоҳида, tpl/me) сақланади — исталган компьютер ва браузерда чиқади.
   localStorage — фақат заҳира нусха (сервер жавоб бермаса ёки ҳали юкланмаган бўлса). */
let TPL_SRV=null,tplSaveT=null;
const ctplRead=k=>{try{const v=JSON.parse(localStorage.getItem(k)||'[]');return Array.isArray(v)?v:[]}catch(e){return []}};
const ctplLocal=f=>TPL_UID?ctplRead(ctplKey(f)):[];
const ctplOldLocal=f=>ctplRead(ctplOldKey(f));
/* сервер юклангач — фақат сервердаги (шу шифокорнинг) рўйхат; бўш майдон учун заҳирага қайтилмайди */
const ctplLoad=f=>TPL_SRV?(Array.isArray(TPL_SRV[f])?TPL_SRV[f]:[]):ctplLocal(f);
const ctplFields=()=>[...new Set([...F.querySelectorAll('[data-tpl-act]')].map(b=>b.dataset.tplField).filter(Boolean))];
function tplPush(){if(!db||!TPL_SRV)return;clearTimeout(tplSaveT);
  tplSaveT=setTimeout(async()=>{try{await db.doc('tpl/me').set({fields:TPL_SRV})}catch(e){try{ctplNote('Шаблон серверга сақланмади: '+errText(e))}catch(_){}}},300)}
(async()=>{for(let i=0;i<40&&!db;i++)await new Promise(r=>setTimeout(r,250));if(!db)return;
  try{TPL_UID=String((user&&await user.id())||'').replace(/[^A-Za-z0-9_-]/g,'')||null}catch(e){TPL_UID=null}
  try{const snap=await db.doc('tpl/me').get();const srv=(snap.exists&&snap.data().fields)||{};
    let migrated=false;try{migrated=localStorage.getItem('gp_tpl_migrated')==='1'}catch(e){}
    let changed=false;
    if(!migrated){for(const f of ctplFields()){const loc=ctplOldLocal(f);if(!loc.length)continue;const cur=Array.isArray(srv[f])?srv[f]:[];const ids=new Set(cur.map(t=>t.id));
      const add=loc.filter(t=>t&&t.text&&!ids.has(t.id));if(add.length){srv[f]=[...cur,...add];changed=true}}}
    if(changed)await db.doc('tpl/me').set({fields:srv});
    TPL_SRV=srv;
    try{localStorage.setItem('gp_tpl_migrated','1');if(TPL_UID)for(const f of Object.keys(srv))localStorage.setItem(ctplKey(f),JSON.stringify(srv[f]))}catch(e){}
    if(!$('#ctplListModal').hidden){CTPL=ctplLoad(CTPL_FIELD);ctplRender();ctplSelInfo()}}
  catch(e){/* сервер жавоб бермади — заҳира нусха (localStorage) ишлатилади */}})();
const ctplStore=()=>{try{if(TPL_UID)localStorage.setItem(ctplKey(CTPL_FIELD),JSON.stringify(CTPL))}catch(e){}if(TPL_SRV){TPL_SRV[CTPL_FIELD]=CTPL;tplPush()}return true};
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
/* ҳар бир майдон рўйхатида фақат шу майдоннинг шаблонлари — бошқа майдонларники кўрсатилмайди */
const ctplAll=()=>CTPL.map(t=>({...t,_key:t.id}));
function ctplRender(){const q=$('#ctplSearch').value.trim().toLowerCase(),L=$('#ctplList');
  $('#ctplListTitle').textContent='Сақланган шаблонлар — '+CTPL_LABEL;
  const hit=t=>!q||(t.name+' '+t.text).toLowerCase().includes(q);
  const own=CTPL.filter(hit);
  if(!CTPL.length){L.innerHTML='<div class="hint">Ҳали шаблон йўқ. «'+esc(CTPL_LABEL)+'» майдонига матн ёзиб, ёнидаги «+» тугмаси билан сақланг.</div>';return}
  if(!own.length){L.innerHTML='<div class="hint">Топилмади.</div>';return}
  const row=(t,key,mine)=>{const on=ctplSel.includes(key);return `<div class="ctplItem"><button type="button" class="ctplUse${on?' on':''}" data-use="${esc(key)}" aria-pressed="${on}"><span class="ctplChk" aria-hidden="true">${on?'✓':''}</span><span class="ctplTx"><b>${esc(t.name)}</b><span>${esc(t.text.replace(/\s+/g,' '))}</span>${mine?'':`<span class="ctplFrom">«${esc(t._lab)}» майдонидан</span>`}</span></button>${mine?`<button type="button" data-ed="${esc(t.id)}" title="Таҳрирлаш" aria-label="Таҳрирлаш">✏️</button><button type="button" class="ctplDanger" data-del="${esc(t.id)}" title="Ўчириш" aria-label="Ўчириш">🗑</button>`:''}</div>`};
  L.innerHTML=own.map(t=>row(t,t.id,true)).join('')}
function ctplSelInfo(){const all=ctplAll();ctplSel=ctplSel.filter(id=>all.some(x=>x._key===id));const n=ctplSel.length;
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
  if(b.dataset.use){const id=b.dataset.use;if(!ctplAll().some(x=>x._key===id))return;
    ctplSel=ctplSel.includes(id)?ctplSel.filter(x=>x!==id):[...ctplSel,id];
    ctplRender();ctplSelInfo();$('#ctplList').querySelector('[data-use="'+CSS.escape(id)+'"]')?.focus();return}
  if(b.dataset.ed){const t=CTPL.find(x=>x.id===b.dataset.ed);if(t){ctplClose('ctplListModal');ctplEditor(t)}return}
  if(b.dataset.del)ctplRemove(CTPL.find(x=>x.id===b.dataset.del),b)};
$('#ctplInsert').onclick=()=>{const all=ctplAll();const texts=ctplSel.map(id=>all.find(x=>x._key===id)?.text).filter(Boolean);const ta=ctplTarget();if(!texts.length||!ta)return;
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
let BR='tash',BUXLOGO=null,BUXDEF=null;
(async()=>{try{const r=await fetch('/gormonik-tashxis/letterhead-bux.jpg');if(!r.ok)return;const b=await r.blob();const url=await new Promise((ok,no)=>{const f=new FileReader();f.onload=()=>ok(f.result);f.onerror=no;f.readAsDataURL(b)});const im=new Image();await new Promise((ok,no)=>{im.onload=ok;im.onerror=no;im.src=url});BUXDEF={url,w:im.naturalWidth,h:im.naturalHeight}}catch(e){}})();
try{BR=localStorage.getItem('gp_branch')||'tash'}catch(e){}
$('#branch').value=BR;$('#ldropBr').textContent=BRN[BR];
$('#branch').onchange=()=>{BR=$('#branch').value;try{localStorage.setItem('gp_branch',BR)}catch(e){}$('#ldropBr').textContent=BRN[BR];
  if(typeof renderLabs==='function')renderLabs();if(LABSEL.length){LABSEL.forEach(t=>{const l=LABS.find(x=>x.id===t.id);if(l)t.price=priceOf(l)});renderOrder(true)}};
const priceOf=l=>Number(l?.['price_'+BR]??l?.price??0)||0;
function buxTrim(c){const W=c.width,H=c.height,d=c.getContext('2d').getImageData(0,0,W,H).data;const mx=Math.ceil(W*0.015),my=Math.ceil(H*0.015);let x0=W,y0=H,x1=-1,y1=-1;
  for(let y=my;y<H-my;y++)for(let x=mx;x<W-mx;x++){const i=(y*W+x)*4;if(d[i]<230||d[i+1]<230||d[i+2]<230){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}}
  if(x1<0)return c;const p=Math.round(W*0.01);x0=Math.max(0,x0-p);y0=Math.max(0,y0-p);x1=Math.min(W-1,x1+p);y1=Math.min(H-1,y1+p);
  const w=x1-x0+1,h=y1-y0+1;if(w>=W*0.97&&h>=H*0.97)return c;
  const o=document.createElement('canvas');o.width=w;o.height=h;const g=o.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,w,h);g.drawImage(c,x0,y0,w,h,0,0,w,h);return o}
async function buxFit(src){const bmp=await createImageBitmap(src);const k=Math.min(1,1600/bmp.width);const c=document.createElement('canvas');c.width=Math.round(bmp.width*k);c.height=Math.round(bmp.height*k);
  const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(bmp,0,0,c.width,c.height);const t=buxTrim(c);
  return {url:t.toDataURL('image/jpeg',0.88),w:t.width,h:t.height}}
(async()=>{for(let i=0;i<40&&!db;i++)await new Promise(r=>setTimeout(r,250));if(!db)return;try{const s=await db.doc('settings/branding').get();BUXLOGO=(s.exists&&s.data().bux)||null;if(BUXLOGO)$('#buxMsg').textContent='Бухоро бланкаси юкланган.';
  if(BUXLOGO&&BUXLOGO.h>BUXLOGO.w*0.5){try{const b=await (await fetch(BUXLOGO.url)).blob();BUXLOGO=await buxFit(b)}catch(e){}}}catch(e){}})();
$('#buxLogo').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;
  try{const o=await buxFit(f);await db.doc('settings/branding').set({bux:o});BUXLOGO=o;$('#buxMsg').textContent='Сақланди.'}
  catch(err){$('#buxMsg').textContent='Сақлаб бўлмади (фақат муҳаррир ёки расм жуда катта).'}};
function hdrParas(w,h){const D=window.docx;
  if(BR==='bux'){
    const L=BUXLOGO||BUXDEF;
    if(L)return [new D.Paragraph({children:[new D.ImageRun({type:'jpg',data:b64bytes(L.url),transformation:{width:w,height:Math.round(w*L.h/L.w)}})],alignment:D.AlignmentType.CENTER,spacing:{after:60}})];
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
const ST_FIELDS=['st_name','st_w','st_age','st_sex','st_glu','st_ket','st_ph','st_hco3','st_k','st_na','st_urea','st_cr','st_ca','st_alb','st_bp','st_hr','st_t','st_gcs','st_risk','st_preg','st_note','st_hb'];
const KU_FIELDS=['ku_days','ku_alg','ku_home','ku_note','ku_start'];
const FZ_IDS=()=>[...document.querySelectorAll('#fz_flags input[type=checkbox]')].map(i=>i.id);
let ST_APPROVED=null,ST_SEL='',ST_PLAN=null,ST_ID=null,KU_ID=null,ST_RESTORING=false;
const stPatient=()=>{try{return ENV.getPatient?ENV.getPatient():null}catch(e){return null}};
const stName=()=>$('#st_name').value.trim()||(stPatient()?.name||'');
const fileSafe=s=>String(s||'bemor').replace(/[\\/:*?"<>|]/g,'').trim()||'bemor';
const stInputs=()=>{const o={};for(const id of [...ST_FIELDS,...KU_FIELDS,...FZ_IDS()]){const e=$('#'+id);if(e)o[id]=e.type==='checkbox'?e.checked:e.value}o.ku_src=$('#ku_src_ai')?.checked?'ai':'tpl';return o};
const stSetInputs=v=>{if(!v)return;for(const id of [...ST_FIELDS,...KU_FIELDS,...FZ_IDS()]){const e=$('#'+id);if(e&&id in v){if(e.type==='checkbox')e.checked=!!v[id];else e.value=v[id]??''}}if(v.ku_src&&$('#ku_src_'+v.ku_src)){$('#ku_src_'+v.ku_src).checked=true;try{kuSrcSync()}catch(e){}}};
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
  g('st_age','Ёш');L.push('Жинс: '+($('#st_sex').value==='f'?'аёл':'эркак'));g('st_w','Вазн','кг');g('st_glu','Глюкоза','ммоль/л');g('st_k','K','ммоль/л');g('st_na','Na','ммоль/л');g('st_cr','Креатинин','мкмоль/л');g('st_urea','Мочевина','ммоль/л');g('st_bp','АБ');g('st_hr','Пульс');g('st_alb','Альбумин','г/л');g('st_hb','Hb','г/л');
  const e=stEgfr();if(e)L.push('КФТ (CKD-EPI): '+e+' мл/дақ');if(kuRisk())L.push('Юрак/буйрак етишмовчилиги ёки кекса — суюқлик чекланган');
  if($('#st_preg').value)L.push('Ҳомиладор: ҳа');
  if($('#ku_alg').value)L.push('Аллергия: '+$('#ku_alg').value);if($('#ku_home').value)L.push('Уйда ичаётган дорилари: '+$('#ku_home').value);
  return L}
/* ===== ТЗ «Стационар» (тўлиқ): Илова А қоидалари, стационар дорилар базаси, шаблонлар, физиотерапия ===== */
const KU_RULES_BASE=`Сен Гормоник Плюс клиникасининг тажрибали эндокринологисан. Стационар учун КУНЛАР БЎЙИЧА томчи ва укол курсини (тайинлаш варақаси) туз — ўзбек тилида, кирилл ёзувида, қисқа.
АСОСИЙ ҚОИДА — СТАЦИОНАРДА ТАБЛЕТКА ЁЗИЛМАЙДИ:
- "kurs" га ФАҚАТ инъекцион шакллар: в/и томчилаб, в/и оқимда, м/и, т/о. Таблетка, капсула, «ичишга» — ТАҚИҚЛАНГАН.
- Беморнинг уйда ичаётган зарур дорилари (қанд туширувчи, гипотензив, статин, левотироксин, антикоагулянт ва ҳ.к.) ТЎХТАТИЛМАЙДИ — "uy_dorilari" га «давом этади» деб ёзилади; янги таблетка қўшилмайди. Хавфлисини (масалан КФТ <30 да метформин, гипогликемия бериётган сульфонилмочевина) «тўхтатилади» ёки «ўрнига инсулин т/о» деб ёз.
- Курсдан кейин уйда давом этадиган даво — "chiqish" (бу ерда таблетка мумкин), 5 тагача.
ТОМЧИ ВА УКОЛЛАР — ДАЛИЛ ДАРАЖАСИ ("dalil"):
 A (исботланган): инсулин т/о ёки в/и (декомпенсация, гипергликемия); NaCl 0,9% регидратация (сувсизланиш); в/и антибиотик (ўрта-оғир диабетик яра инфекцияси, экма ва гайдлайн бўйича); в/и темир — темир сахарат ёки карбоксимальтозат (темир танқислиги анемияси, СБК; ферритин <100 ёки TSAT <20%); B12 м/и (тасдиқланган B12 танқислиги); калий, магний, кальций в/и (тасдиқланган танқислик, концентрация ва тезлик чегараларида); фуросемид в/и (шиш, юрак етишмовчилиги); золедрон кислота 5 мг в/и (остеопороз, КФТ ≥35); метилпреднизолон пульс (фаол ўрта-оғир Грейвс офтальмопатияси, EUGOGO схемаси); семаглутид ёки лираглутид т/о (семизлик, 2-тур диабет — биринчи укол ва ўргатиш); эноксапарин т/о (ётоқ режими, тромбоз профилактикаси).
 B (ўртача): тиоктик кислота 600 мг в/и (диабетик полинейропатия белгилари, 10–15 кун); бенфотиамин/тиамин м/и (тиамин танқислиги хавфи, алкоголь).
 C (чекланган): актовегин, цитофлавин, мексидол, пентоксифиллин, гепатопротектор томчилар (фосфолипидлар, адеметионин), «метаболик» ва витамин томчилари.
- Асосий даво камида битта A ёки B дан бўлсин. C — фақат қўшимча, курсда 2 тадан кўп эмас ва асосий даво ўрнига эмас.
- Тасдиқланмаган танқисликка (масалан ферритин, B12, K маълум бўлмаса) A-даражадаги тўлдириш берма — "nazorat" га 1-кун таҳлили ёз.
ХАВФСИЗЛИК:
- "kurs" даги ҲАР БИР дори ва эритувчи ФАҚАТ «СТАЦИОНАР ДОРИЛАРИ» рўйхатидан: халқаро номи, савдо номи, шакли ва кучи айнан шу рўйхатдагидек. Рўйхатда йўқ дорини "kurs" га ЁЗМА.
- Ташхис учун зарур, лекин рўйхатда йўқ дори — "taklif" га: {"dori":"","nima_uchun":"шу беморда нега керак — 1 жумла","dalil":"A|B|C","orniga":"рўйхатдаги энг яқин муқобил ёки «муқобил йўқ»"}. Фақат A ва B даражадаги дорилар таклиф қилинади (C — таклиф қилинмайди).
- Рўйхатдаги дорининг "qarshi" ва "eritma_mos" изоҳларига ҚАТЪИЙ амал қил.
- Доза ампула кучига каррали бўлсин (масалан 600 мг ампула — 600 мг ёки 1200 мг).
- Доза — мавжуд ампула/флакон кучларидан; КФТ ва вазнга мосла; K >5,0 да калий йўқ.
- Эритувчи — NaCl 0,9% (диабетда глюкоза эритмасидан қоч); ҳар бир дори алоҳида флаконда, агар мослиги аниқ бўлмаса; тиоктик кислота глюкоза ва Рингер билан аралаштирилмайди, ёруғликдан ҳимоя; кальций — бикарбонат ва цефтриаксон билан эмас.
- Юрак етишмовчилиги ёки КФТ <30: кунлик томчи ҳажми ≤500 мл, кунига 1 томчидан ошмасин; бошқаларда кунига 3 томчидан ошмасин.
ЖАДВАЛ:
- Ҳар бир томчи ва укол учун "vaqt" (08:00–15:00 оралиғида), бир беморга бир вақтда битта томчи; томчилар орасида камида 1 соат.
- Ҳар бир томчи учун тезликни мл/соат ёки «N дақиқада» деб аниқ ёз.
- "kun_dan"/"kun_gacha" — курс кунлари оралиғида.
- "nazorat" — қайси кунда қайси таҳлил (1-кун ва охирги кун албатта: қанд профили, K, креатинин, Hb ва ташхисга хос), 6 тагача.
- "olchov" — курс самарасини ўлчаш учун 3–5 кўрсаткич (оғриқ 0–10, увишиш DN4, ўртача қанд, АБ, вазн, Hb, шиш ва ҳ.к.) — ташхисга мос.
ШАБЛОН ВА ФИЗИОТЕРАПИЯ:
- «ШАБЛОН» берилган бўлса — асос шаблон; ✓ бандларни сақла; ⚠ бандларни таклиф бўйича тузат; ✗ бандларни ЎЧИР ва имкони бўлса шу синфдаги мос аналог билан алмаштир (фақат «СТАЦИОНАР ДОРИЛАРИ» рўйхатидан); ўзгаришни "ozgarish" га ёз.
- Шаблонда йўқ, лекин ташхис учун зарур A/B даво бўлса — қўш ва "ozgarish" га «қўшилди — сабаб» деб ёз.
- Физиотерапия фақат «ФИЗИОТЕРАПИЯ АППАРАТЛАРИ» рўйхатидаги ФАОЛ аппаратлар билан; аппарат номини рўйхатдан ол; беморда қарши кўрсатма бўлса — берма.
- Кун ичида КЕТМА-КЕТЛИК ("tartib", "vaqt"): 07:00–08:00 оч қоринга таҳлил, қанд ўлчаш; 08:00–09:00 нонушта, т/о инсулин, м/и уколлар; 09:00–13:00 в/и томчилар (бир вақтда битта, орасида ≥1 соат); томчидан ≥30 дақиқа кейин — аппарат физиотерапияси; 15:00–17:00 ЛФК, массаж (томчи ва овқатдан кейин ≥1 соат); кечқурун т/о инсулин (керак бўлса), кечки қанд. Бир кунда физио муолажалари ≤3 та.
Фақат JSON: {"kurs":[{"tur":"томчи|укол","dori":"халқаро номи (савдо номи)","doza":"","eritma":"масалан NaCl 0,9% 200 мл ёки бўш","yol":"в/и томчилаб|в/и оқимда|м/и|т/о","tezlik":"масалан 60 дақиқада ёки 50 мл/соат","vaqt":"09:00","kun_dan":1,"kun_gacha":7,"maqsad":"2–4 сўз","dalil":"A|B|C"}],"uy_dorilari":[{"dori":"","holat":"давом этади|тўхтатилади","izoh":""}],"chiqish":[{"dori":"","doza":"","qanday":"","muddat":""}],"nazorat":[{"kun":1,"tahlil":""}],"olchov":[""],"ogoh":[""],"izoh":"","taklif":[{"dori":"","nima_uchun":"","dalil":"","orniga":""}],"fizio":[{"protsedura":"","apparat":"реестрдаги номи","soha":"","daqiqa":15,"kun_dan":2,"kun_gacha":10,"vaqt":"11:30","tartib":3,"dalil":"A|B|C"}],"ozgarish":[{"band":"","nima":"ўзгартирилди|ўчирилди|қўшилди","sabab":""}],"shablon":"асос шаблон номи"}`;

/* ---------- умумий ёрдамчилар ---------- */
const isEd=()=>{try{return !!(user&&user.canEdit&&user.canEdit())}catch(e){return false}};
const nrmS=t=>String(t||'').toLowerCase().replace(/ё/g,'е').replace(/[^a-zа-яўқғҳ0-9 ]+/g,' ').replace(/\s+/g,' ').trim();
const firstW=t=>nrmS(String(t||'').replace(/\(.*$/,'')).split(' ')[0]||'';
const tradeW=t=>{const m=String(t||'').match(/\(([^)]*)\)/);return m?nrmS(m[1]).split(' ')[0]||'':''};
const uid=()=>'i'+Date.now().toString(36)+Math.random().toString(36).slice(2,7);
/* маҳаллий сана (UTC эмас — Тошкентда кун силжимасин) */
const isoLocal=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const today=()=>isoLocal(new Date());
const addDays=(iso,n)=>{const d=new Date((iso||today())+'T00:00:00');d.setDate(d.getDate()+n);return isoLocal(d)};
const toMin=t=>{const m=String(t||'').match(/(\d{1,2})[:.](\d{2})/);return m?(+m[1])*60+(+m[2]):null};
const fromMin=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
const isOral=i=>/таблетк|капсул|ичишга|перорал|сублингв/i.test((i.tur||'')+' '+(i.yol||''));
const setDoc=async(k,items)=>{if(!db)throw new Error('Серверга уланмаган');await db.doc('settings/'+k).set({items})};
const getDoc=async k=>{try{const s=await db.doc('settings/'+k).get();const v=s.exists&&s.data();return v&&Array.isArray(v.items)?v.items:[]}catch(e){return []}};
const waitDb=async()=>{for(let i=0;i<40&&!db;i++)await new Promise(r=>setTimeout(r,250));return !!db};

/* ---------- 2А. Стационар дорилари базаси ---------- */
let SD=[];
const sdAvail=d=>d&&d.faol!==false&&!(d.qoldiq===0||d.qoldiq==='0');
function sdFind(name){const a=firstW(name),b=tradeW(name);if(!a&&!b)return null;
  return SD.find(d=>firstW(d.inn)===a)||SD.find(d=>b&&firstW(d.savdo)===b)||SD.find(d=>firstW(d.savdo)===a)||null}
const sdLine=d=>`${d.inn} | ${d.savdo||'—'} | ${d.shakl||''} ${d.kuch||''} | ${(d.yol||[]).join(', ')||'—'} | ${d.dalil||'—'} | қарши: ${d.qarshi||'—'} | мос: ${d.eritma_mos||'—'}`;
const sdListText=()=>SD.filter(sdAvail).map(sdLine).join('\n');
/* Стационар дорилари — алоҳида жадвал ва API (/api/doctor/gormonik-tashxis/stationary-drugs).
   Ёзиш — муҳаррир (бош шифокор) ёки катта ҳамшира; SD_W сервердан келади. */
let SD_W=false,SD_EDIT=null,SD_ERR='';
const sdApi=()=>db&&db.stDrugs?db.stDrugs:null;
/* Базадан (қайта) ўқиш. Хато бўлса SD ўзгармайди — «бўш» билан «ўқилмади» аралашмасин. */
async function sdLoad(){const api=sdApi();if(!api){SD_ERR='Серверга уланмаган.';return false}
  try{const r=await api.list();SD=r.docs||[];SD_W=!!r.canWrite;SD_ERR='';sdRender();return true}catch(e){SD_ERR=errText(e)||'сервер жавоб бермади';return false}}
const sdErr=e=>{const m=errText(e);$('#sd_msg').textContent=/permission|рухсат|403/i.test(m)?'Ёзишга рухсат йўқ (фақат муҳаррир ёки катта ҳамшира).':m};
function sdRender(){const b=$('#sd_body');if(!b)return;const dis=SD_W?'':' disabled';
  b.innerHTML=SD.length?SD.map(d=>`<tr${d.faol===false?' class="g"':''}><td><b>${esc(d.inn)}</b><div class="g">${esc(d.guruh||'')}${d.qarshi?' · қарши: '+esc(d.qarshi):''}${d.eritma_mos?' · '+esc(d.eritma_mos):''}</div></td><td>${esc(d.savdo||'')}</td><td>${esc((d.shakl||'')+' '+(d.kuch||''))}</td><td class="g">${esc((d.yol||[]).join(', '))}</td><td>${esc(d.dalil||'')}</td>
    <td><input type="number" min="0" data-sdq="${esc(d.id)}" value="${d.qoldiq??''}" style="width:72px;padding:3px 6px"${dis}></td>
    <td><button type="button" data-sdt="${esc(d.id)}"${dis}>${d.faol===false?'нофаол':'фаол'}</button></td>
    <td class="whitespace-nowrap"><button type="button" data-sde="${esc(d.id)}" title="Таҳрирлаш"${dis}>✏️</button> <button type="button" class="ctplDanger" data-sdd="${esc(d.id)}" title="Ўчириш"${dis}>🗑</button></td></tr>`).join('')
    :'<tr><td colspan="8" class="g">База бўш — стационар режаси тузилмайди. Дориларни қўшинг ёки файлдан юкланг.</td></tr>'}
const sdYol=s=>String(s||'').split(/[,;]/).map(x=>x.trim()).filter(Boolean);
const SD_FORM=['#sd_inn','#sd_savdo','#sd_kuch','#sd_yol','#sd_guruh','#sd_qarshi','#sd_mos','#sd_narx','#sd_qoldiq'];
function sdFormData(){const q=$('#sd_qoldiq').value.trim();
  return {inn:$('#sd_inn').value.trim(),savdo:$('#sd_savdo').value.trim(),shakl:$('#sd_shakl').value,kuch:$('#sd_kuch').value.trim(),yol:sdYol($('#sd_yol').value),guruh:$('#sd_guruh').value.trim(),
    dalil:$('#sd_dalil').value,qarshi:$('#sd_qarshi').value.trim(),eritma_mos:$('#sd_mos').value.trim(),narx:+$('#sd_narx').value||0,qoldiq:q===''?null:+q}}
function sdFormReset(){SD_EDIT=null;SD_FORM.forEach(q=>$(q).value='');$('#sd_shakl').value='ампула';$('#sd_dalil').value='B';$('#sd_add').textContent='Қўшиш';const c=$('#sd_cancel');if(c)c.remove()}
function sdFormEdit(d){SD_EDIT=d.id;$('#sd_inn').value=d.inn||'';$('#sd_savdo').value=d.savdo||'';
  {const s=$('#sd_shakl'),v=d.shakl||'ампула';if(![...s.options].some(o=>o.value===v)){const o=document.createElement('option');o.textContent=v;s.appendChild(o)}s.value=v}$('#sd_kuch').value=d.kuch||'';$('#sd_yol').value=(d.yol||[]).join(', ');
  $('#sd_guruh').value=d.guruh||'';$('#sd_dalil').value=d.dalil||'B';$('#sd_qarshi').value=d.qarshi||'';$('#sd_mos').value=d.eritma_mos||'';$('#sd_narx').value=d.narx||'';$('#sd_qoldiq').value=d.qoldiq??'';
  $('#sd_add').textContent='Ўзгаришни сақлаш';if(!$('#sd_cancel')){const c=document.createElement('button');c.type='button';c.id='sd_cancel';c.textContent='Бекор қилиш';c.onclick=()=>{sdFormReset();$('#sd_msg').textContent=''};$('#sd_add').after(c)}
  $('#sd_msg').textContent='Таҳрирланмоқда: '+d.inn;$('#sd_inn').focus()}
$('#sd_add').onclick=async()=>{const api=sdApi();const o=sdFormData();if(!o.inn){$('#sd_inn').focus();return}if(!api){$('#sd_msg').textContent='Серверга уланмаган.';return}
  const btn=$('#sd_add');btn.disabled=true;
  try{if(SD_EDIT){const doc=await api.update(SD_EDIT,o);SD=SD.map(x=>x.id===doc.id?doc:x);$('#sd_msg').textContent='Сақланди: '+doc.inn}
    else{const doc=await api.add({...o,faol:true});SD.push(doc);$('#sd_msg').textContent='Қўшилди: '+doc.inn}
    sdFormReset();sdRender()}
  catch(e){sdErr(e)}finally{btn.disabled=!SD_W}};
$('#sd_body').addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;const api=sdApi();if(!api)return;
  try{
    if(b.dataset.sde){const d=SD.find(x=>x.id===b.dataset.sde);if(d)sdFormEdit(d);return}
    if(b.dataset.sdt){const d=SD.find(x=>x.id===b.dataset.sdt);if(!d)return;const doc=await api.update(d.id,{faol:d.faol===false});SD=SD.map(x=>x.id===doc.id?doc:x);sdRender();return}
    if(b.dataset.sdd){if(!armed(b,'Ростдан?'))return;await api.remove(b.dataset.sdd);SD=SD.filter(x=>x.id!==b.dataset.sdd);if(SD_EDIT===b.dataset.sdd)sdFormReset();$('#sd_msg').textContent='Ўчирилди.';sdRender()}}
  catch(err){sdErr(err)}});
$('#sd_body').addEventListener('change',async e=>{const id=e.target.dataset.sdq;if(!id)return;const api=sdApi();if(!api)return;const v=e.target.value.trim();
  try{const doc=await api.update(id,{qoldiq:v===''?null:+v});SD=SD.map(x=>x.id===doc.id?doc:x);$('#sd_msg').textContent=`Қолдиқ сақланди: ${doc.inn} — ${doc.qoldiq??'номаълум'}`}catch(err){sdErr(err);sdRender()}});
const PROMPT_SD=`Бу — стационар дорилари рўйхати (ампула, флакон, шприц-ручка, эритмалар). Ундан фақат инъекцион дори ва эритмаларни ажрат; таблетка, капсула ва тиббий буюмларни ташла. Ҳеч нарсани ўйлаб топма; ўқилмаган майдон — бўш қатор.
Ҳар бир қатор: "inn" — халқаро номи кирилл ёзувида; "savdo" — савдо номи; "shakl" — ампула|флакон|шприц-ручка|эритма; "kuch" — бир ампуладаги миқдор (масалан «600 мг / 24 мл», «NaCl 0,9% 250 мл»); "yol" — рухсат этилган йўллар массиви (в/и томчилаб, в/и оқимда, м/и, т/о); "guruh" — фармакологик гуруҳ; "qoldiq" — сони (бўлса), бўлмаса null.
Фақат JSON: {"items":[{"inn":"","savdo":"","shakl":"","kuch":"","yol":[""],"guruh":"","qoldiq":null}]}`;
let SD_REVIEW=[];
async function readAny(list,msg){let lines=[],imgs=[];
  for(const f of list.slice(0,6)){
    if(/\.(xlsx|xls|ods)$/i.test(f.name)){if(!window.XLSX)throw {code:'xlsx'};lines.push(...(await readTable(f)).split('\n'))}
    else if(/\.(csv|txt)$/i.test(f.name)||/^text\//.test(f.type))lines.push(...(await f.text()).split('\n'));
    else if(f.type==='application/pdf'||/\.pdf$/i.test(f.name)){const r=await readPdf(f);if(r.text)lines.push(...r.text.split(/\n|\s{3,}/));else imgs.push(...r.imgs)}
    else if(/\.docx$/i.test(f.name))lines.push(...(await readDocx(f)).split('\n'));
    else if(!/^image\//.test(f.type)&&!/\.(jpe?g|png|heic|heif|webp|gif|bmp)$/i.test(f.name))throw {code:'fmt',name:f.name};
    else imgs.push(await toJpeg(f))}
  lines=lines.map(l=>l.trim()).filter(l=>l.replace(/[;,\s]/g,'').length>1);
  if(msg)msg.textContent='Файл ўқилди.';return {lines,imgs}}
/* Файлдан юклаш икки босқичда: 1) файл ўқилади ва матни кўрсатилади (AI чақирилмайди);
   2) фойдаланувчи «Тасдиқлаш»ни босгандан кейингина дорилар ажратилади. «Бекор қилиш» — ҳеч нарса сақланмайди. */
let SD_PRE=null;
const sdF=()=>$('#sd_fmsg')||$('#sd_msg');
const sdFileErr=e=>e&&e.code==='xlsx'?'Excel ўқилмади — CSV қилиб сақланг.':e&&e.code==='fmt'?'Бу файл тури ўқилмайди: '+(e.name||''):e&&e.code==='pdf'?'PDF ўқиш кутубхонаси юкланмади — интернетни текшириб, саҳифани янгиланг.':(errText(e)||'Файлни ўқиб бўлмади.');
function sdPreClear(){if(SD_PRE)SD_PRE.urls.forEach(u=>{try{URL.revokeObjectURL(u)}catch(e){}});SD_PRE=null}
/* PDF: ҳамма саҳифа (60 тагача), қаторлар сақланади; матн қатлами бўлмаса (скан) — саҳифалар расмга айлантирилади. */
async function sdReadPdf(file){
  if(!window.pdfjsLib)throw {code:'pdf'};
  pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
  const doc=await pdfjsLib.getDocument({data:await file.arrayBuffer()}).promise;const n=Math.min(doc.numPages,60);let text='';
  for(let i=1;i<=n;i++){const tc=await (await doc.getPage(i)).getTextContent();let y=null,line='';
    for(const it of tc.items){const ty=Math.round(it.transform?it.transform[5]:0);if(y!==null&&Math.abs(ty-y)>3){text+=line.trim()+'\n';line=''}y=ty;line+=it.str+' '}
    text+=line.trim()+'\n'}
  if(text.replace(/\s/g,'').length>150)return {text,pages:doc.numPages,read:n};
  const imgs=[],m=Math.min(n,10);for(let i=1;i<=m;i++){const pg=await doc.getPage(i);const vp=pg.getViewport({scale:1.7});const c=document.createElement('canvas');c.width=vp.width;c.height=vp.height;
    await pg.render({canvasContext:c.getContext('2d'),viewport:vp}).promise;const b=await new Promise(r=>c.toBlob(r,'image/jpeg',0.88));if(b)imgs.push(b)}
  return {imgs,pages:doc.numPages,read:m}}
async function sdImport(list){const msg=sdF();if(!list.length)return;sdPreClear();SD_REVIEW=[];$('#sd_review').innerHTML='';
  try{msg.textContent='Файл ўқилмоқда…';let lines=[],imgs=[];const names=[],notes=[];
    for(const f of list.slice(0,6)){names.push(f.name);
      if(f.type==='application/pdf'||/\.pdf$/i.test(f.name)){const r=await sdReadPdf(f);if(r.text)lines.push(...r.text.split('\n'));else imgs.push(...r.imgs);
        if(r.read<r.pages)notes.push(f.name+': '+r.pages+' саҳифадан фақат биринчи '+r.read+' таси ўқилди')}
      else{const r=await readAny([f]);lines.push(...r.lines);imgs.push(...r.imgs)}}
    if(list.length>6)notes.push('фақат биринчи 6 та файл ўқилди');
    lines=lines.map(l=>l.trim()).filter(l=>l.replace(/[;,\s]/g,'').length>1);
    if(!lines.length&&!imgs.length){msg.textContent='Файлдан ҳеч нарса ўқилмади — бошқа файл юкланг.';return}
    SD_PRE={names,notes,text:lines.join('\n'),imgs,urls:imgs.map(b=>URL.createObjectURL(b))};
    msg.textContent='Файл ўқилди — қуйида текширинг, кейин «Тасдиқлаш» ёки «Бекор қилиш».';sdPreRender()}
  catch(e){msg.textContent=sdFileErr(e)}}
function sdPreRender(){const box=$('#sd_review');if(!SD_PRE){box.innerHTML='';return}const P=SD_PRE,n=P.text?P.text.split('\n').length:0;
  box.innerHTML=`<div class="note"><b>Юкланган файл:</b> ${esc(P.names.join(', '))} — ${n?n+' қатор матн':''}${n&&P.imgs.length?', ':''}${P.imgs.length?P.imgs.length+' та расм/скан саҳифа':''}.${P.notes.length?'<br>⚠ '+esc(P.notes.join('; '))+'.':''}<br>Тўғри файл бўлса — «Тасдиқлаш» (дорилар ажратилади, сақлашдан олдин яна текширасиз). Адашиб юкланган бўлса — «Бекор қилиш».</div>
  ${n?`<textarea id="sd_pretext" class="mt-2" style="min-height:280px;font-size:13px;white-space:pre;overflow:auto">${esc(P.text)}</textarea><div class="hint">Файлдан ўқилган матн. Ортиқча қаторларни шу ерда ўчириб ташлашингиз мумкин.</div>`:''}
  ${P.urls.length?`<div class="mt-2" style="display:flex;gap:8px;flex-wrap:wrap">${P.urls.map((u,i)=>`<img src="${u}" alt="${i+1}-саҳифа" style="max-height:260px;max-width:100%;border:1px solid #d0d5dd;border-radius:6px">`).join('')}</div><div class="hint">Матн қатлами йўқ (скан ёки расм) — «Тасдиқлаш»дан кейин дастур расмдан ўқийди.</div>`:''}
  <div class="actions"><button type="button" class="primary" id="sd_preok">Тасдиқлаш — дориларни ажратиш</button><button type="button" id="sd_preno">Бекор қилиш</button></div>`}
async function sdExtract(){const msg=sdF();if(!SD_PRE)return;
  if(!sample){msg.textContent='AI уланмаган — дориларни ажратиб бўлмайди. Серверда ANTHROPIC_API_KEY созланг.';return}
  const ta=$('#sd_pretext');const lines=(ta?ta.value:SD_PRE.text).split('\n').map(l=>l.trim()).filter(Boolean);const imgs=SD_PRE.imgs;
  const ok=$('#sd_preok'),no=$('#sd_preno');if(ok)ok.disabled=true;if(no)no.disabled=true;
  try{const chunks=[];for(let i=0;i<lines.length;i+=120)chunks.push(lines.slice(i,i+120).join('\n'));let items=[];
    for(let i=0;i<chunks.length;i++){msg.textContent=`Дорилар ажратилмоқда… ${i+1}/${chunks.length}`;const r=await sample.json(PROMPT_SD+'\n\nРЎЙХАТ:\n'+chunks[i],{modelTier:'default',cache:false});items.push(...((r&&r.items)||[]))}
    for(let i=0;i<imgs.length;i+=Math.max(1,maxImgs)){msg.textContent='Расмдаги дорилар ўқилмоқда…';const r=await sample.json(PROMPT_SD,{images:imgs.slice(i,i+maxImgs),modelTier:'default',cache:false});items.push(...((r&&r.items)||[]))}
    const found=items.filter(x=>x&&x.inn).map(x=>({id:uid(),inn:String(x.inn).trim(),savdo:x.savdo||'',shakl:x.shakl||'ампула',kuch:x.kuch||'',yol:Array.isArray(x.yol)?x.yol.filter(Boolean):sdYol(x.yol),guruh:x.guruh||'',dalil:'B',qarshi:'',eritma_mos:'',narx:0,qoldiq:x.qoldiq==null||x.qoldiq===''?null:+x.qoldiq,faol:true}));
    if(!found.length){msg.textContent='Файлда дори топилмади (таблетка ва капсулалар олинмайди).';if(ok)ok.disabled=false;if(no)no.disabled=false;return}
    SD_REVIEW=found;sdPreClear();msg.textContent=`${SD_REVIEW.length} та дори ажратилди — текширинг ва сақланг.`;sdReviewRender()}
  catch(e){if(ok)ok.disabled=false;if(no)no.disabled=false;msg.textContent=errText(e)||'Дориларни ажратиб бўлмади — қайта уриниб кўринг.'}}
function sdReviewRender(){const box=$('#sd_review');if(!SD_REVIEW.length){box.innerHTML='';return}
  box.innerHTML=`<div class="note"><b>Текшириш экрани</b> — қаторни таҳрирланг ёки ўчиринг, кейин «Базага сақлаш».</div>
  <div class="tw mt-2"><table class="t"><tr><th>Халқаро номи</th><th>Савдо</th><th>Шакл</th><th>Кучи</th><th>Йўл</th><th>Далил</th><th>Қолдиқ</th><th></th></tr>${SD_REVIEW.map((d,i)=>`<tr>
    <td><input data-sr="${i}" data-f="inn" value="${esc(d.inn)}"></td><td><input data-sr="${i}" data-f="savdo" value="${esc(d.savdo)}"></td><td><input data-sr="${i}" data-f="shakl" value="${esc(d.shakl)}" style="width:96px"></td>
    <td><input data-sr="${i}" data-f="kuch" value="${esc(d.kuch)}"></td><td><input data-sr="${i}" data-f="yol" value="${esc((d.yol||[]).join(', '))}"></td>
    <td><select data-sr="${i}" data-f="dalil">${['A','B','C'].map(x=>`<option${d.dalil===x?' selected':''}>${x}</option>`).join('')}</select></td>
    <td><input data-sr="${i}" data-f="qoldiq" type="number" min="0" value="${d.qoldiq??''}" style="width:72px"></td><td><button type="button" class="ctplDanger" data-srd="${i}">🗑</button></td></tr>`).join('')}</table></div>
  <div class="actions"><button type="button" class="primary" id="sd_rsave">Базага сақлаш (${SD_REVIEW.length})</button><button type="button" id="sd_rcancel">Бекор қилиш</button></div>`}
$('#sd_review').addEventListener('input',e=>{const i=e.target.dataset.sr;if(i===undefined)return;const d=SD_REVIEW[+i];const f=e.target.dataset.f;const v=e.target.value;
  d[f]=f==='yol'?sdYol(v):f==='qoldiq'?(v.trim()===''?null:+v):v});
$('#sd_review').addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;
  if(b.id==='sd_preno'){sdPreClear();sdPreRender();sdF().textContent='Бекор қилинди — ҳеч нарса сақланмади.';return}
  if(b.id==='sd_preok'){sdExtract();return}
  if(b.dataset.srd!==undefined){SD_REVIEW.splice(+b.dataset.srd,1);sdReviewRender();return}
  if(b.id==='sd_rcancel'){SD_REVIEW=[];sdReviewRender();$('#sd_msg').textContent='';sdF().textContent='Бекор қилинди — ҳеч нарса сақланмади.';return}
  if(b.id==='sd_rsave'){const api=sdApi();if(!api){$('#sd_msg').textContent='Серверга уланмаган.';return}const add=SD_REVIEW.filter(x=>x.inn.trim());b.disabled=true;
    try{const r=await api.importMany(add,$('#sd_replace').checked);SD=r.docs||SD;$('#sd_msg').textContent=`Базага сақланди: ${r.added} та янги, ${r.updated} та янгиланди.`;SD_REVIEW=[];sdReviewRender();sdRender();sdF().textContent=$('#sd_msg').textContent}
    catch(err){b.disabled=false;sdErr(err)}}});
$('#sd_file').onchange=e=>{const l=[...e.target.files];e.target.value='';sdImport(l)};
{const dz=$('#sd_drop');['dragover','dragenter'].forEach(t=>dz.addEventListener(t,e=>{e.preventDefault();dz.classList.add('over')}));
  ['dragleave','drop'].forEach(t=>dz.addEventListener(t,e=>{e.preventDefault();dz.classList.remove('over')}));dz.addEventListener('drop',e=>sdImport([...e.dataTransfer.files]))}
/* 2В. «Дорилар рўйхатидан танлаш» — амбулатор рўйхатдан стационар базасига НУСХА (амбулатор рўйхат ўзгармайди). */
const sdKey=s=>String(s||'').trim().toLowerCase();
const sdShaklOf=d=>{const t=[d.dose,d.trade,d.note].join(' ').toLowerCase();return /шприц-ручк|ручка/.test(t)?'шприц-ручка':/флакон/.test(t)?'флакон':/таблетк/.test(t)?'таблетка':/капсул/.test(t)?'капсула':/эритма|инфуз/.test(t)?'эритма':'ампула'};
function sdPickClose(){const box=$('#sd_pickbox');if(box)box.innerHTML=''}
function sdPickOpen(){const box=$('#sd_pickbox');if(!box)return;if(box.innerHTML){sdPickClose();return}
  if(!DRUGS.length){$('#sd_msg').textContent='Амбулатор «Дорилар рўйхати» бўш ёки ҳали юкланмаган.';return}
  const have=new Set(SD.map(x=>sdKey(x.inn)));
  box.innerHTML=`<div class="note"><b>Дорилар рўйхатидан танлаш</b> — белгиланган дорилар стационар базасига нусха кўчирилади; амбулатор «Дорилар рўйхати» ўзгармайди.</div>
  <input id="sd_pq" class="mt-2" placeholder="Қидириш: номи, савдо номи, гуруҳ">
  <div class="drugwrap mt-2"><table class="dlist"><thead><tr><th></th><th>Халқаро номи</th><th>Савдо</th><th>Дозаси</th><th>Гуруҳ</th></tr></thead><tbody>${DRUGS.map(d=>{const has=have.has(sdKey(d.inn));
    return `<tr data-pk="${esc([d.inn,d.trade,d.group].join(' ').toLowerCase())}"><td><input type="checkbox" data-pid="${esc(d.id)}"${has?' disabled':''}></td><td><b>${esc(d.inn)}</b>${has?' <span class="g">— базада бор</span>':''}</td><td>${esc(d.trade||'')}</td><td>${esc(d.dose||'')}</td><td class="g">${esc(d.group||'')}</td></tr>`}).join('')}</tbody></table></div>
  <div class="actions"><button type="button" class="primary" id="sd_pksave">Стационар базасига қўшиш</button><button type="button" id="sd_pkcancel">Бекор қилиш</button><span class="hint" id="sd_pkn"></span></div>`}
{const pk=$('#sd_pick');if(pk)pk.onclick=sdPickOpen;const box=$('#sd_pickbox');
  if(box){box.addEventListener('input',e=>{if(e.target.id!=='sd_pq')return;const q=e.target.value.trim().toLowerCase();box.querySelectorAll('tr[data-pk]').forEach(r=>r.hidden=!!q&&!r.dataset.pk.includes(q))});
    box.addEventListener('change',e=>{if(!e.target.dataset.pid)return;const n=box.querySelectorAll('input[data-pid]:checked').length;$('#sd_pkn').textContent=n?n+' та белгиланди':''});
    box.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;
      if(b.id==='sd_pkcancel'){sdPickClose();return}
      if(b.id!=='sd_pksave')return;const api=sdApi();if(!api){$('#sd_msg').textContent='Серверга уланмаган.';return}
      const ids=[...box.querySelectorAll('input[data-pid]:checked')].map(i=>i.dataset.pid);const seen=new Set();
      const items=DRUGS.filter(d=>ids.includes(d.id)&&d.inn&&!seen.has(sdKey(d.inn))&&seen.add(sdKey(d.inn)))
        .map(d=>({inn:String(d.inn).trim(),savdo:d.trade||'',shakl:sdShaklOf(d),kuch:d.dose||'',yol:[],guruh:d.group||'',dalil:'B',qarshi:'',eritma_mos:'',narx:0,qoldiq:null,faol:true}));
      if(!items.length){$('#sd_pkn').textContent='Дори белгиланмаган.';return}
      b.disabled=true;
      try{const r=await api.importMany(items,false);SD=r.docs||SD;sdPickClose();sdRender();$('#sd_msg').textContent=`Стационар базасига қўшилди: ${r.added} та. Йўл, қарши кўрсатма ва қолдиқни ✏️ орқали тўлдиринг.`}
      catch(err){b.disabled=false;sdErr(err)}})}}

/* ---------- 4. Физиотерапия аппаратлари реестри ---------- */
const FA_TYPES=['магнитотерапия','электрофорез','дарсонваль','лазер (фотобиомодуляция)','УВЧ','ультратовуш/фонофорез','ПНЭС/TENS','прессотерапия (пневмокомпрессия)','гальванизация','амплипульс','ЛФК (даволаш жисмоний тарбияси)','массаж','озокерит/парафин','гидротерапия','бошқа'];
let FA=[];
$('#fa_turi').innerHTML=FA_TYPES.map(t=>`<option>${esc(t)}</option>`).join('');
const faActive=()=>FA.filter(a=>a.faol!==false);
const faLine=a=>`${a.nomi} | ${a.turi} | хона: ${a.xona||'—'} | сони: ${a.soni||1} | сеанс: ${a.seans_daqiqa||15} дақ | ${a.ish_vaqti||'09:00–17:00'} | кўрсатма: ${a.kursatma||'—'} | қарши: ${a.qarshi||'—'} | далил: ${a.dalil||'C'}`;
function faRender(){const b=$('#fa_body');if(!b)return;
  b.innerHTML=FA.length?FA.map(a=>`<tr><td><b>${esc(a.nomi)}</b><div class="g">${esc(a.kursatma||'')}</div></td><td>${esc(a.turi)}</td><td>${esc(a.xona||'')}</td><td>${esc(a.soni||1)}</td><td>${esc(a.seans_daqiqa||15)} дақ</td><td>${esc(a.ish_vaqti||'')}</td><td>${esc(a.dalil||'')}</td>
    <td><button type="button" data-fat="${esc(a.id)}">${a.faol===false?'нофаол':'фаол'}</button></td><td><button type="button" class="ctplDanger" data-fad="${esc(a.id)}">🗑</button></td></tr>`).join('')
    :'<tr><td colspan="9" class="g">Реестр бўш — режага физиотерапия тушмайди.</td></tr>'}
async function faSave(msg){try{await setDoc('fizio_apparat',FA);if(msg)$('#fa_msg').textContent=msg;return true}catch(e){$('#fa_msg').textContent='Сақлашга рухсат йўқ (фақат муҳаррир).';return false}}
$('#fa_add').onclick=async()=>{const nomi=$('#fa_nomi').value.trim();if(!nomi){$('#fa_nomi').focus();return}
  FA.push({id:uid(),nomi,turi:$('#fa_turi').value,xona:$('#fa_xona').value.trim(),soni:Math.max(1,+$('#fa_soni').value||1),seans_daqiqa:Math.max(1,+$('#fa_seans').value||15),ish_vaqti:$('#fa_vaqt').value.trim()||'09:00–17:00',
    kursatma:$('#fa_kursatma').value.trim(),qarshi:$('#fa_qarshi').value.trim(),dalil:$('#fa_dalil').value,faol:true});
  if(await faSave('Қўшилди: '+nomi)){['#fa_nomi','#fa_xona','#fa_kursatma','#fa_qarshi'].forEach(s=>$(s).value='');faRender()}else FA.pop()};
$('#fa_body').addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.fat){const a=FA.find(x=>x.id===b.dataset.fat);if(!a)return;a.faol=a.faol===false;if(await faSave())faRender();return}
  if(b.dataset.fad){if(!armed(b,'Ростдан?'))return;const keep=FA;FA=FA.filter(x=>x.id!==b.dataset.fad);if(await faSave('Ўчирилди.'))faRender();else FA=keep}});
const fzFlag=id=>{const e=$('#'+id);return !!(e&&e.checked)};
function stBpHigh(){const m=String($('#st_bp').value||'').match(/(\d{2,3})\s*\/\s*(\d{2,3})/);return !!(m&&(+m[1]>=180||+m[2]>=110))}
/* 4.4 — турга боғланган қатъий қарши кўрсатмалар; бўш массив — мумкин */
function fzContra(turi,soha){const t=nrmS(turi),s=nrmS(soha),R=[];const add=x=>{if(!R.includes(x))R.push(x)};
  const preg=!!$('#st_preg').value,fever=fzFlag('fz_fever')||(sv('st_t')!=null&&sv('st_t')>37.5);
  const EM=/магнит|электрофорез|дарсонвал|увч|tens|пнэс|гальван|амплипульс|диатерм/.test(t),ELEC=/электрофорез|дарсонвал|tens|пнэс|гальван|амплипульс/.test(t);
  const PRESS=/прессотерап|пневмокомпрес/.test(t),MASS=/массаж/.test(t),HEAT=/парафин|озокерит/.test(t),LASER=/лазер|фотобиомод/.test(t),LFK=/лфк|жисмоний/.test(t);
  if(EM){if(fzFlag('fz_pacer'))add('кардиостимулятор/электрон имплант');if(fzFlag('fz_tumor'))add('фаол ўсма');if(preg)add('ҳомиладорлик');if(fever)add('иситма');
    if(ELEC&&fzFlag('fz_epi'))add('эпилепсия');if(/увч|диатерм/.test(t)&&fzFlag('fz_metal'))add('соҳада металл имплант')}
  if(PRESS||MASS){if(fzFlag('fz_dvt'))add('тромбоз/тромбофлебит');if(fzFlag('fz_hf'))add('декомпенсацияли юрак етишмовчилиги');if(fzFlag('fz_infect'))add('соҳада ўткир инфекция');
    if(MASS&&(fzFlag('fz_skin')||fzFlag('fz_ulcer')))add('очиқ яра / тери зарарланиши')}
  if(HEAT){if(fzFlag('fz_sens'))add('сезувчанлик кескин пасайган — КУЙИШ ХАВФИ');if(fzFlag('fz_ischemia'))add('ишемия — куйиш хавфи');if(fzFlag('fz_acute'))add('ўткир яллиғланиш')}
  if(LASER){if(/куз|кўз/.test(s))add('кўз соҳаси');if(fzFlag('fz_tumor'))add('фаол ўсма');if(preg&&/корин|қорин/.test(s))add('ҳомиладорлик (қорин соҳаси)')}
  if(LFK){if(fzFlag('fz_unstable'))add('нотурғун ҳолат');if(fzFlag('fz_hypo'))add('оғир гипогликемия хавфи');if(fzFlag('fz_ulcer'))add('фаол яра оёқда — юклама йўқ')}
  if(!LFK){if(fzFlag('fz_bleed'))add('қон кетишга мойиллик');if(fzFlag('fz_ag')||stBpHigh())add('назоратсиз АГ (≥180/110)');if(fzFlag('fz_skin')&&!MASS&&!HEAT)add('соҳада тери зарарланиши')}
  return R}
function faFind(name,turi){const n=nrmS(name);const act=faActive();
  return act.find(a=>nrmS(a.nomi)===n)||(n?act.find(a=>nrmS(a.nomi).includes(n)||n.includes(nrmS(a.nomi))):null)||(turi?act.find(a=>nrmS(a.turi).split(' ')[0]===nrmS(turi).split(' ')[0]):null)||null}

/* ---------- 7. fizio_band — аппарат банд вақтлари ---------- */
let FB=[];
const fbPid=()=>String((stPatient()&&stPatient().id)||KU_ID||stName()||'bemor');

/* ---------- таклиф қилинган дорилар статистикаси (2А.7) ---------- */
let TK=[];
async function tkAdd(list){if(!list.length||!db)return;TK=await getDoc('st_taklif');const now=new Date().toISOString();
  for(const x of list){const k=firstW(x.dori);if(!k)continue;const ex=TK.find(t=>firstW(t.dori)===k);if(ex){ex.n=(ex.n||0)+1;ex.last=now}else TK.push({dori:String(x.dori).replace(/\s*—.*$/,'').trim(),n:1,last:now})}
  TK.sort((a,b)=>(b.n||0)-(a.n||0));TK=TK.slice(0,200);try{await setDoc('st_taklif',TK)}catch(e){}tkRender()}
function tkRender(){const b=$('#r_taklif');if(!b)return;
  b.innerHTML=TK.length?TK.slice(0,30).map(t=>`<tr><td><b>${esc(t.dori)}</b></td><td>${esc(t.n||0)}</td><td class="g">${t.last?esc(new Date(t.last).toLocaleDateString('ru-RU')):''}</td></tr>`).join(''):'<tr><td colspan="3" class="g">Ҳали таклиф йўқ.</td></tr>'}
document.querySelector('[data-tab="rev"]')?.addEventListener('click',async()=>{if(db){TK=await getDoc('st_taklif');tkRender()}});

/* ---------- 3. Клиника шаблонлари ---------- */
let TPL=[],TP_REVIEW=[],TP_EDIT=null;
const PROMPT_TP=`Бу — клиника бош шифокорининг тайёр стационар курс шаблон(лар)и. Ҳар бир шаблонни қуйидаги тузилмага ўгир. ҲЕЧ НАРСАНИ ЎЙЛАБ ТОПМА: файлда йўқ ёки ўқилмаган майдонга «аниқланмади» деб ёз (сон майдонларида null).
"tur" — томчи|укол|таблетка|физио; "tartib" — кун ичидаги кетма-кетлик (1 — биринчи); "kun_dan"/"kun_gacha" — курснинг қайси кунлари.
Фақат JSON: {"items":[{"nomi":"","kasalliklar":[""],"mkb":[""],"kunlar":10,"dorilar":[{"tur":"томчи","dori":"","doza":"","eritma":"","yol":"","tezlik":"","kun_dan":1,"kun_gacha":10,"tartib":1}],"fizio":[{"protsedura":"","apparat_turi":"","soha":"","daqiqa":15,"seans":10,"kun_dan":2,"kun_gacha":10,"tartib":2}],"izoh":""}]}`;
const tpNorm=t=>({id:t.id||uid(),nomi:String(t.nomi||'Номсиз шаблон').trim(),kasalliklar:(Array.isArray(t.kasalliklar)?t.kasalliklar:String(t.kasalliklar||'').split(/[,;]/)).map(x=>String(x).trim()).filter(Boolean),
  mkb:(Array.isArray(t.mkb)?t.mkb:String(t.mkb||'').split(/[,;]/)).map(x=>String(x).trim().toUpperCase()).filter(Boolean),kunlar:+t.kunlar||null,
  dorilar:(t.dorilar||[]).filter(x=>x&&x.dori).map(x=>({tur:x.tur||'томчи',dori:x.dori,doza:x.doza||'',eritma:x.eritma||'',yol:x.yol||'',tezlik:x.tezlik||'',kun_dan:+x.kun_dan||1,kun_gacha:+x.kun_gacha||+t.kunlar||1,tartib:+x.tartib||1})),
  fizio:(t.fizio||[]).filter(x=>x&&(x.protsedura||x.apparat_turi)).map(x=>({protsedura:x.protsedura||x.apparat_turi,apparat_turi:x.apparat_turi||x.protsedura||'',soha:x.soha||'',daqiqa:+x.daqiqa||15,seans:+x.seans||null,kun_dan:+x.kun_dan||1,kun_gacha:+x.kun_gacha||+t.kunlar||1,tartib:+x.tartib||9})),
  izoh:t.izoh||'',faol:t.faol!==false,versiya:+t.versiya||1,muallif:t.muallif||val('doctor')||'',sana:t.sana||new Date().toISOString(),used:+t.used||0});
const pharmHas=name=>{const k=firstW(name);return !!(k&&DRUGS.some(d=>d.pharmacy&&firstW(d.inn)===k))};
function tpFlags(x,isFz){if(isFz){const a=faFind('',x.apparat_turi||x.protsedura);return a?`<span class="pill">аппарат: ${esc(a.nomi)}</span>`:'<span class="pill warn">мос аппарат реестрда йўқ</span>'}
  const f=[];if(isOral(x))f.push('<span class="pill warn">стационар шаблонида таблетка — уй дориларига ўтказилсинми?</span>');
  const s=sdFind(x.dori);f.push(s?(sdAvail(s)?'<span class="pill">стационар базасида бор</span>':'<span class="pill warn">базада нофаол / қолдиқ 0</span>'):'<span class="pill warn">базада йўқ</span>');
  f.push(pharmHas(x.dori)?'<span class="pill">аптекада бор</span>':'<span class="pill">аптекада йўқ</span>');return f.join(' ')}
function tpReviewRender(){const box=$('#tp_review');if(!TP_REVIEW.length){box.innerHTML='';return}
  box.innerHTML=`<div class="note"><b>Текшириш экрани</b> — ажратилган шаблонларни таҳрирланг, кераксиз қаторни ўчиринг, кейин «Сақлаш».</div>`+TP_REVIEW.map((t,ti)=>`<div class="gt-card mt-2">
   <div class="gt-grid"><label>Номи<input data-tp="${ti}" data-f="nomi" value="${esc(t.nomi)}"></label><label>Касалликлар (теглар, вергул)<input data-tp="${ti}" data-f="kasalliklar" value="${esc(t.kasalliklar.join(', '))}"></label>
   <label>МКБ<input data-tp="${ti}" data-f="mkb" value="${esc(t.mkb.join(', '))}"></label><label>Кунлар<input data-tp="${ti}" data-f="kunlar" type="number" min="1" value="${t.kunlar??''}"></label></div>
   <div class="tw mt-2"><table class="t"><tr><th>Тур</th><th>Дори</th><th>Доза</th><th>Эритма</th><th>Йўл</th><th>Кун</th><th>Тартиб</th><th>Текширув</th><th></th></tr>${t.dorilar.map((x,i)=>`<tr>
     <td><input data-tp="${ti}" data-d="${i}" data-f="tur" value="${esc(x.tur)}" style="width:80px"></td><td><input data-tp="${ti}" data-d="${i}" data-f="dori" value="${esc(x.dori)}"></td><td><input data-tp="${ti}" data-d="${i}" data-f="doza" value="${esc(x.doza)}" style="width:90px"></td>
     <td><input data-tp="${ti}" data-d="${i}" data-f="eritma" value="${esc(x.eritma)}"></td><td><input data-tp="${ti}" data-d="${i}" data-f="yol" value="${esc(x.yol)}" style="width:110px"></td>
     <td class="g">${x.kun_dan}–${x.kun_gacha}</td><td class="g">${x.tartib}</td><td>${tpFlags(x,false)}</td><td><button type="button" class="ctplDanger" data-tpdel="${ti}:d:${i}">🗑</button></td></tr>`).join('')}
     ${t.fizio.map((x,i)=>`<tr><td>физио</td><td><input data-tp="${ti}" data-z="${i}" data-f="protsedura" value="${esc(x.protsedura)}"></td><td>${esc(x.daqiqa)} дақ</td><td>${esc(x.soha)}</td><td>${esc(x.apparat_turi)}</td><td class="g">${x.kun_dan}–${x.kun_gacha}</td><td class="g">${x.tartib}</td><td>${tpFlags(x,true)}</td><td><button type="button" class="ctplDanger" data-tpdel="${ti}:z:${i}">🗑</button></td></tr>`).join('')}</table></div>
   ${t.izoh?`<p class="hint">${esc(t.izoh)}</p>`:''}<div class="actions"><button type="button" class="ctplDanger" data-tprm="${ti}">Шаблонни олиб ташлаш</button></div></div>`).join('')+
  `<div class="actions"><button type="button" class="primary" id="tp_save">Сақлаш (${TP_REVIEW.length})</button><button type="button" id="tp_cancel">Бекор қилиш</button></div>`}
$('#tp_review').addEventListener('input',e=>{const t=TP_REVIEW[+e.target.dataset.tp];if(!t)return;const f=e.target.dataset.f,v=e.target.value;
  if(e.target.dataset.d!==undefined){t.dorilar[+e.target.dataset.d][f]=v;return}if(e.target.dataset.z!==undefined){t.fizio[+e.target.dataset.z][f]=v;return}
  t[f]=f==='kunlar'?(+v||null):(f==='kasalliklar'||f==='mkb')?v.split(/[,;]/).map(x=>x.trim()).filter(Boolean):v});
$('#tp_review').addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.tpdel){const [ti,k,i]=b.dataset.tpdel.split(':');(k==='d'?TP_REVIEW[+ti].dorilar:TP_REVIEW[+ti].fizio).splice(+i,1);tpReviewRender();return}
  if(b.dataset.tprm!==undefined){TP_REVIEW.splice(+b.dataset.tprm,1);tpReviewRender();return}
  if(b.id==='tp_cancel'){TP_REVIEW=[];TP_EDIT=null;tpReviewRender();$('#tp_msg').textContent='';return}
  if(b.id==='tp_save'){const keep=TPL.slice();
    for(const t of TP_REVIEW){const n=tpNorm(t);const ex=TPL.findIndex(x=>x.id===n.id);if(ex>=0){n.versiya=(TPL[ex].versiya||1)+1;n.used=TPL[ex].used||0;n.sana=new Date().toISOString();TPL[ex]=n}else TPL.push(n)}
    try{await setDoc('kurs_shablon',TPL);$('#tp_msg').textContent=`Сақланди: ${TP_REVIEW.length} та шаблон.`;TP_REVIEW=[];TP_EDIT=null;tpReviewRender();tpLibRender()}
    catch(err){TPL=keep;$('#tp_msg').textContent='Сақлашга рухсат йўқ (фақат муҳаррир).'}}});
async function tpImport(list){const msg=$('#tp_msg');if(!list.length)return;
  if(!sample){msg.textContent='AI уланмаган — серверда ANTHROPIC_API_KEY созланг.';return}
  try{msg.textContent='Файл ўқилмоқда…';const {lines,imgs}=await readAny(list,msg);let items=[];
    const text=lines.join('\n');const chunks=[];for(let i=0;i<text.length;i+=14000)chunks.push(text.slice(i,i+14000));
    for(let i=0;i<chunks.length;i++){msg.textContent=`Шаблонлар ажратилмоқда… ${i+1}/${chunks.length}`;const r=await sample.json(PROMPT_TP+'\n\nФАЙЛ МАТНИ:\n'+chunks[i],{modelTier:'complex',cache:false});items.push(...((r&&r.items)||[]))}
    for(let i=0;i<imgs.length;i+=Math.max(1,maxImgs)){msg.textContent='Расмдаги шаблон ўқилмоқда…';const r=await sample.json(PROMPT_TP,{images:imgs.slice(i,i+maxImgs),modelTier:'complex',cache:false});items.push(...((r&&r.items)||[]))}
    TP_REVIEW=items.filter(x=>x&&(x.nomi||(x.dorilar||[]).length)).map(tpNorm);
    msg.textContent=TP_REVIEW.length?`${TP_REVIEW.length} та шаблон ажратилди — текширинг ва сақланг.`:'Файлда шаблон топилмади.';tpReviewRender()}
  catch(e){msg.textContent=e&&e.code==='xlsx'?'Excel ўқилмади — CSV қилиб сақланг.':e&&e.code==='fmt'?'Бу файл тури ўқилмайди: '+(e.name||''):errText(e)}}
$('#tp_file').onchange=e=>{const l=[...e.target.files];e.target.value='';tpImport(l)};
{const dz=$('#tp_drop');['dragover','dragenter'].forEach(t=>dz.addEventListener(t,e=>{e.preventDefault();dz.classList.add('over')}));
  ['dragleave','drop'].forEach(t=>dz.addEventListener(t,e=>{e.preventDefault();dz.classList.remove('over')}));dz.addEventListener('drop',e=>tpImport([...e.dataTransfer.files]))}
function tpLibRender(){const box=$('#tp_lib');if(!box)return;
  box.innerHTML=`<h3 class="mt-0 mb-1.5">Кутубхона (${TPL.length})</h3>`+(TPL.length?`<div class="tw"><table class="t"><tr><th>Номи</th><th>Касалликлар</th><th>Кунлар</th><th>Ишлатилган</th><th>Ҳолат</th><th></th></tr>${TPL.map(t=>`<tr>
    <td><b>${esc(t.nomi)}</b><div class="g">в${esc(t.versiya||1)} · ${esc(t.muallif||'')} · ${t.dorilar.length} дори, ${t.fizio.length} физио</div></td><td class="g">${esc(t.kasalliklar.join(', '))}</td><td>${esc(t.kunlar??'—')}</td><td>${esc(t.used||0)}</td>
    <td><button type="button" data-tpt="${esc(t.id)}">${t.faol===false?'нофаол':'фаол'}</button></td>
    <td><button type="button" data-tpe="${esc(t.id)}" title="Таҳрирлаш">✏️</button> <button type="button" data-tpc="${esc(t.id)}" title="Нусха олиш">⧉</button> <button type="button" class="ctplDanger" data-tpd="${esc(t.id)}" title="Ўчириш">🗑</button></td></tr>`).join('')}</table></div>`
    :'<div class="hint">Ҳали шаблон йўқ — файлни юкланг.</div>')}
$('#tp_lib').addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;const keep=TPL.slice();const save=async m=>{try{await setDoc('kurs_shablon',TPL);$('#tp_msg').textContent=m||'Сақланди.';tpLibRender()}catch(err){TPL=keep;$('#tp_msg').textContent='Сақлашга рухсат йўқ (фақат муҳаррир).'}};
  if(b.dataset.tpt){const t=TPL.find(x=>x.id===b.dataset.tpt);if(t){t.faol=t.faol===false;await save()}return}
  if(b.dataset.tpe){const t=TPL.find(x=>x.id===b.dataset.tpe);if(t){TP_REVIEW=[clone(t)];TP_EDIT=t.id;tpReviewRender();$('#tp_review').scrollIntoView({behavior:'smooth',block:'start'})}return}
  if(b.dataset.tpc){const t=TPL.find(x=>x.id===b.dataset.tpc);if(t){const c=tpNorm({...clone(t),id:uid(),nomi:t.nomi+' (нусха)',versiya:1,used:0,sana:''});TPL.push(c);await save('Нусха олинди.')}return}
  if(b.dataset.tpd){if(!armed(b,'Ростдан?'))return;TPL=TPL.filter(x=>x.id!==b.dataset.tpd);await save('Ўчирилди.')}});

/* ---------- 5.2 мос шаблонни топиш ---------- */
const stem=w=>w.slice(0,6);
function tagEq(a,b){const x=nrmS(a),y=nrmS(b);if(!x||!y)return false;if(x.includes(y)||y.includes(x))return true;
  const wx=x.split(' ').filter(w=>w.length>=5).map(stem),wy=y.split(' ').filter(w=>w.length>=5).map(stem);return wx.some(w=>wy.includes(w)&&!['диабет','касалл','етишмо'].includes(w))}
const kuDx=()=>[...KU_SEL].map(i=>KU_DX[i]);
function tplMatch(){const dx=kuDx();if(!dx.length)return [];
  return TPL.filter(t=>t.faol!==false).map(t=>{const m=dx.filter(d=>t.kasalliklar.some(g=>tagEq(d,g))||t.mkb.some(c=>d.toUpperCase().includes(c)));return {t,pct:Math.round(m.length/dx.length*100),m}})
    .filter(x=>x.pct>0).sort((a,b)=>b.pct-a.pct||(b.t.used||0)-(a.t.used||0)).slice(0,3)}
let TP_SEL=new Set(),TP_CHECK=null;
function kuSrcSync(){const tpl=$('#ku_src_tpl').checked;$('#ku_tplBox').hidden=!tpl;$('#ku_go').hidden=tpl}
$('#ku_src_tpl').onchange=kuSrcSync;$('#ku_src_ai').onchange=kuSrcSync;
$('#ku_tpl_find').onclick=()=>{const msg=$('#ku_tpl_msg');TP_CHECK=null;$('#ku_tpl_check').innerHTML='';
  if(!KU_SEL.size){msg.textContent='Аввал касалликни белгиланг.';$('#ku_tpl_match').innerHTML='';return}
  if(!TPL.length){msg.textContent='Шаблон йўқ — «Созламалар → Стационар курс шаблонлари» дан юкланг ёки «Шаблонсиз» режимини танланг.';$('#ku_tpl_match').innerHTML='';return}
  const M=tplMatch();if(!M.length){msg.textContent='Белгиланган касалликларга мос шаблон топилмади — «Шаблонсиз» режимини танланг.';$('#ku_tpl_match').innerHTML='';return}
  TP_SEL=new Set([M[0].t.id]);msg.textContent='Энг мос шаблонлар (бир беморда 2 касаллик бўлса — бир нечтасини белгиланг):';
  $('#ku_tpl_match').innerHTML=`<div class="stHist">${M.map(x=>`<div class="stHistItem${TP_SEL.has(x.t.id)?' on':''}"><button type="button" class="stHistOpen" data-tpm="${esc(x.t.id)}"><b>${TP_SEL.has(x.t.id)?'☑':'☐'} ${esc(x.t.nomi)} — мослик ${x.pct}%</b><span>${esc(x.t.kunlar||'?')} кун · мос: ${esc(x.m.join(', '))}</span></button></div>`).join('')}</div>
    <div class="actions"><button type="button" class="primary" id="ku_tpl_chk">Шаблонни беморга текшириш</button></div>`};
$('#ku_tpl_match').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.tpm){const id=b.dataset.tpm;TP_SEL.has(id)?TP_SEL.delete(id):TP_SEL.add(id);const it=b.closest('.stHistItem');it.classList.toggle('on',TP_SEL.has(id));b.querySelector('b').textContent=b.querySelector('b').textContent.replace(/^[☑☐]/,TP_SEL.has(id)?'☑':'☐');return}
  if(b.id==='ku_tpl_chk')tplCheckRun()});

/* ---------- 5.3 шаблоннинг ҳар бир бандини беморга текшириш ---------- */
const RENAL_CUT=[[/золедрон/,35,'КФТ <35 — золедрон кислота мумкин эмас'],[/метформин|глюкофаж|сиофор/,30,'КФТ <30 — метформин мумкин эмас'],[/диклофенак|кеторол|ибупрофен|нимесулид|мелоксикам/,30,'КФТ <30 — НЯҚП мумкин эмас']];
function tplCheckItem(x,dayVol){const tx=nrmS(x.dori+' '+(x.eritma||'')),e=stEgfr(),k=sv('st_k'),alg=nrmS($('#ku_alg').value);
  const no=s=>({holat:'no',sabab:s,taklif:'режадан ўчирилади, имкони бўлса аналог'}),fix=(s,t)=>({holat:'fix',sabab:s,taklif:t});
  if(isOral(x))return no('таблетка (стационарда йўқ) — уй дориларига ўтказилади');
  const w=firstW(x.dori);if(w&&alg&&alg.split(' ').some(a=>a.length>=4&&(a.startsWith(w.slice(0,5))||w.startsWith(a.slice(0,5)))))return no('аллергия');
  if(/калий хлорид|kcl|панангин|аспаркам/.test(tx)&&k!=null&&k>5)return no(`K ${k} >5,0 — калий мумкин эмас`);
  for(const [re,cut,t] of RENAL_CUT)if(re.test(tx)&&e!=null&&e<cut)return no(t);
  if($('#st_preg').value){const s=sdFind(x.dori);if(s&&/ҳомиладор|homilador/i.test(s.qarshi||''))return no('ҳомиладорлик (базадаги қарши кўрсатма)')}
  for(const o of (x._pair||[]))return o.lvl==='red'?no('ўзаро таъсир: '+o.t):fix('ўзаро таъсир: '+o.t,'текширинг');
  const FX=[];const s=sdFind(x.dori);if(!s||!sdAvail(s))FX.push([s?'базада нофаол / қолдиқ 0':'стационар базасида йўқ','аналог (фақат стационар базасидан) ёки таклиф']);
  if(/тиоктик|берлитион|тиогамма|эспа-липон/.test(tx)&&/глюкоза|рингер/.test(tx))FX.push(['тиоктик кислота глюкоза/Рингер билан аралаштирилмайди','эритувчи — NaCl 0,9%']);
  if((stEgfr()!=null&&stEgfr()<30||kuRisk())&&dayVol>500&&x.tur==='томчи'&&mlOf(x.eritma))FX.push([`кунлик томчи ҳажми ${dayVol} мл — юрак/буйрак етишмовчилигида кўп`,'суюқлик ҳажми ≤500 мл/кун гача камайтирилади']);
  const dm=String(x.doza||'').match(/([\d.,]+)\s*(мкг|мг|ме|ед|ммоль|г)(?![а-яёa-z])/i),km=s?String(s.kuch||'').match(/([\d.,]+)\s*(мкг|мг|ме|ед|ммоль|г)(?![а-яёa-z])/i):null;
  if(dm&&km&&dm[2].toLowerCase()===km[2].toLowerCase()){const dv=parseFloat(dm[1].replace(',','.')),kv=parseFloat(km[1].replace(',','.'));if(kv&&Math.abs(dv/kv-Math.round(dv/kv))>0.01)FX.push([`${kv} ${km[2]} ампулада ${dv} ${dm[2]}`,`мавжуд ампула кучига яхлитланади (${Math.max(1,Math.round(dv/kv))*kv} ${km[2]})`])}
  if(e!=null&&e<30&&/эноксапарин|клексан/.test(tx))FX.push([`КФТ ${Math.round(e)} — эноксапарин дозаси`,'кунига 1 марта, доза камайтирилади']);
  if(FX.length)return fix(FX.map(f=>f[0]).join('; '),FX.map(f=>f[1]).join('; '));
  return {holat:'ok',sabab:'',taklif:''}}
function tplCheckRun(){const tpls=TPL.filter(t=>TP_SEL.has(t.id));if(!tpls.length){$('#ku_tpl_msg').textContent='Камида битта шаблонни белгиланг.';return}
  const rows=[];
  for(const t of tpls){const allTxt=t.dorilar.map(x=>nrmS(x.dori+' '+x.eritma)).join(' | ');
    const maxD=Math.max(1,...t.dorilar.map(x=>+x.kun_gacha||1));
    for(const x of t.dorilar){x._pair=[];for(const [a,b,lvl,txt] of IX){const me=nrmS(x.dori+' '+x.eritma);if((a.test(me)&&b.test(allTxt))||(b.test(me)&&a.test(allTxt)))if(!(a.test(me)&&b.test(me)))x._pair.push({lvl,t:txt})}
      let dayVol=0;for(let d=1;d<=maxD;d++){const v=t.dorilar.filter(y=>y.tur==='томчи'&&d>=y.kun_dan&&d<=y.kun_gacha).reduce((s,y)=>s+mlOf(y.eritma),0);dayVol=Math.max(dayVol,v)}
      rows.push({tpl:t.nomi,kind:'dori',band:`${x.dori} ${x.doza||''}${x.eritma?' + '+x.eritma:''}`.trim(),...tplCheckItem(x,dayVol)});delete x._pair}
    for(const f of t.fizio){const c=fzContra(f.apparat_turi||f.protsedura,f.soha),a=faFind('',f.apparat_turi||f.protsedura);
      rows.push({tpl:t.nomi,kind:'fizio',band:`${f.protsedura}${f.soha?' — '+f.soha:''}, ${f.daqiqa} дақ`,...(c.length?{holat:'no',sabab:'физио қарши кўрсатмаси: '+c.join(', '),taklif:'режага тушмайди'}:!a?{holat:'no',sabab:'реестрда мос фаол аппарат йўқ',taklif:'режага тушмайди'}:{holat:'ok',sabab:'',taklif:'аппарат: '+a.nomi})})}}
  const ok=rows.filter(r=>r.holat==='ok').length;TP_CHECK={tpls:tpls.map(t=>t.id),rows,ok,n:rows.length};
  const ic={ok:'✓ мос',fix:'⚠ тузатиш керак',no:'✗ мумкин эмас'};
  $('#ku_tpl_check').innerHTML=`<div class="al ${ok===rows.length?'amber':'amber'}">• <span>Шаблон беморга ${rows.length?Math.round(ok/rows.length*100):0}% мос (${ok}/${rows.length} банд)</span></div>
   <div class="tw mt-2"><table class="t"><tr><th>Шаблон банди</th><th>Ҳолат</th><th>Сабаб</th><th>Таклиф</th></tr>${rows.map(r=>`<tr><td>${esc(r.band)}${tpls.length>1?`<div class="g">${esc(r.tpl)}</div>`:''}</td><td class="${r.holat==='no'?'stNo':r.holat==='fix'?'stFix':'stOk'}"><b>${ic[r.holat]}</b></td><td class="g">${esc(r.sabab)}</td><td class="g">${esc(r.taklif)}</td></tr>`).join('')}</table></div>
   <div class="actions"><button type="button" class="primary" id="ku_tpl_go">Шахсий режани тузиш</button></div>`;
  $('#ku_tpl_go').onclick=()=>kuGenerate(null,{tpl:true})}

/* ---------- реж а: JS қатъий қайта ишлаш (2.3, 2А.6, 4.4) ---------- */
function kuPost(r,D){const post=[];
  r.kurs=Array.isArray(r.kurs)?r.kurs:[];
  r._olib=r.kurs.filter(isOral).map(i=>i.dori);r.kurs=r.kurs.filter(i=>!isOral(i));
  r.taklif=(Array.isArray(r.taklif)?r.taklif:[]).filter(x=>x&&x.dori&&String(x.dalil||'').toUpperCase()!=='C');
  const keep=[];
  for(const it of r.kurs){it.kun_dan=Math.max(1,+it.kun_dan||1);it.kun_gacha=Math.min(+D,Math.max(it.kun_dan,+it.kun_gacha||+D));
    const s=sdFind(it.dori);
    if(!s||!sdAvail(s)){r.taklif.push({dori:it.dori,nima_uchun:(it.maqsad?it.maqsad+' — ':'')+(s?'базада нофаол / қолдиқ 0 — режадан олинди':'базада йўқ — режадан олинди'),dalil:it.dalil||'',orniga:'—'});
      post.push({lvl:'amber',t:`${it.dori}: ${s?'стационар базасида нофаол ёки қолдиқ 0':'стационар базасида йўқ'} — режадан олинди, «Таклиф»га ўтказилди.`});continue}
    const dm=String(it.doza||'').match(/([\d.,]+)\s*(мкг|мг|ме|ед|ммоль|г)(?![а-яёa-z])/i),km=String(s.kuch||'').match(/([\d.,]+)\s*(мкг|мг|ме|ед|ммоль|г)(?![а-яёa-z])/i);
    if(dm&&km&&dm[2].toLowerCase()===km[2].toLowerCase()){const dv=parseFloat(dm[1].replace(',','.')),kv=parseFloat(km[1].replace(',','.'));if(kv&&Math.abs(dv/kv-Math.round(dv/kv))>0.01)post.push({lvl:'amber',t:`${it.dori}: ${kv} ${km[2]} ампулада ${dv} ${dm[2]} — текширинг.`})}
    const by=(s.yol||[]).map(nrmS).filter(Boolean),iy=nrmS(it.yol);
    if(by.length&&iy&&!by.some(y=>y.startsWith(iy)||iy.startsWith(y)))post.push({lvl:'red',t:`${it.dori}: йўл «${it.yol}» базада рухсат этилмаган (${(s.yol||[]).join(', ')}).`});
    keep.push(it)}
  r.kurs=keep;
  /* физиотерапия: реестр + қарши кўрсатмалар */
  r.fizio=Array.isArray(r.fizio)?r.fizio:[];r._fzOlib=[];r.ozgarish=Array.isArray(r.ozgarish)?r.ozgarish:[];const fz=[];
  for(const f of r.fizio){const a=faFind(f.apparat,f.protsedura);
    if(!a){r._fzOlib.push({p:f.protsedura||f.apparat,s:'реестрда йўқ ёки нофаол аппарат'});continue}
    const c=fzContra(a.turi,f.soha);if(c.length){r._fzOlib.push({p:f.protsedura||a.turi,s:'қарши кўрсатма: '+c.join(', ')});continue}
    f.apparat=a.nomi;f._turi=a.turi;f.daqiqa=+f.daqiqa||+a.seans_daqiqa||15;f.kun_dan=Math.max(1,+f.kun_dan||1);f.kun_gacha=Math.min(+D,Math.max(f.kun_dan,+f.kun_gacha||+D));fz.push(f)}
  r.fizio=fz;for(const o of r._fzOlib)r.ozgarish.push({band:o.p,nima:'ўчирилди',sabab:o.s});
  r._post=post;return r}

/* ---------- 5.5 кун бўйича соатлик жадвал ва аппарат юкламаси ---------- */
function dropMin(it){const t=String(it.tezlik||'');const m=t.match(/(\d+)\s*дақ/);if(m)return +m[1];const h=t.match(/(\d+(?:[.,]\d+)?)\s*соат/);if(h&&!/мл/.test(t))return Math.round(parseFloat(h[1].replace(',','.'))*60);
  const dr=kuDrops(it),v=mlOf(it.eritma);return dr&&v?Math.max(15,Math.round(v/dr.mlh*60)):60}
function kuSchedule(){if(!KU)return {days:[],warn:[]};const D=+$('#ku_days').value,start=$('#ku_start').value||today(),pid=fbPid();const warn=[];const days=[];const booked=[];
  const other=FB.filter(b=>b.bemor_id!==pid);
  for(let d=1;d<=D;d++){const sana=addDays(start,d-1),L=[];const busy=[];const put=(s,e)=>busy.push([s,e]);const free=(s,e)=>!busy.some(([a,b])=>s<b&&e>a);
    L.push({s:420,e:450,n:'Оч қоринга таҳлил, қанд ўлчаш',joy:'палата',kim:'ҳамшира'});L.push({s:480,e:510,n:'Нонушта',joy:'',kim:''});put(420,450);
    const inj=(KU.kurs||[]).filter(i=>inDay(i,d)&&i.tur!=='томчи');
    for(const i of inj){let s=toMin(i.vaqt);if(s==null||s<480)s=510;while(!free(s,s+10))s+=10;put(s,s+10);L.push({s,e:s+10,n:`${i.dori} ${i.doza||''} ${i.yol||''}`.trim(),joy:'палата',kim:'ҳамшира'})}
    let lastDrop=0;const drops=(KU.kurs||[]).filter(i=>inDay(i,d)&&i.tur==='томчи').sort((a,b)=>(toMin(a.vaqt)??600)-(toMin(b.vaqt)??600));
    for(const i of drops){let s=Math.max(toMin(i.vaqt)??540,540,lastDrop?lastDrop+60:0);const dur=dropMin(i);while(!free(s,s+dur))s+=15;put(s,s+dur);lastDrop=s+dur;
      L.push({s,e:s+dur,n:`Томчи: ${i.dori} ${i.doza||''}${i.eritma?' + '+i.eritma:''}`,joy:'муолажа хонаси',kim:'ҳамшира'})}
    const fz=(KU.fizio||[]).filter(f=>inDay(f,d)).sort((a,b)=>(+a.tartib||9)-(+b.tartib||9)).slice(0,3);
    if((KU.fizio||[]).filter(f=>inDay(f,d)).length>3)warn.push(`${d}-кун: физио муолажалари 3 тадан кўп — фақат 3 таси жадвалга қўйилди.`);
    for(const f of fz){const a=faFind(f.apparat,f._turi||f.protsedura);const late=/лфк|массаж|жисмоний/.test(nrmS(f._turi||f.protsedura));
      const [w0,w1]=String(a?.ish_vaqti||'09:00–17:00').split(/[–-]/).map(toMin);const cap=Math.max(1,Math.floor((+a?.soni||1)*60/(+a?.seans_daqiqa||15)));
      let s=Math.max(toMin(f.vaqt)??0,w0??540,lastDrop?lastDrop+30:0,late?Math.max(900,lastDrop?lastDrop+60:0):0);const dur=+f.daqiqa||15;let shifted=false;
      const load=(m)=>{const h=Math.floor(m/60);return other.filter(b=>b.sana===sana&&b.apparat===a?.nomi&&Math.floor(toMin(b.vaqt)/60)===h).length+booked.filter(b=>b.sana===sana&&b.apparat===a?.nomi&&Math.floor(toMin(b.vaqt)/60)===h).length};
      while((!free(s,s+dur)||load(s)>=cap)&&s<(w1??1020)){if(load(s)>=cap)shifted=true;s+=15}
      if(s+dur>(w1??1020)){warn.push(`${d}-кун: «${a?.nomi||f.protsedura}» аппаратида бўш вақт топилмади — шифокор вақтни белгиласин.`);continue}
      if(shifted)warn.push(`${d}-кун: «${a.nomi}» шу соатда банд (сиғим ${cap} бемор/соат) — ${fromMin(s)} га сурилди.`);
      put(s,s+dur);booked.push({sana,vaqt:fromMin(s),apparat:a?.nomi||f.apparat,bemor_id:pid});
      L.push({s,e:s+dur,n:`Физио: ${f.protsedura}${f.soha?' ('+f.soha+')':''}, ${dur} дақ`,joy:`${a?.xona||''} · ${a?.nomi||f.apparat}`,kim:'физиотерапевт'})}
    L.push({s:1260,e:1270,n:'Кечки қанд ўлчаш',joy:'палата',kim:'ҳамшира'});
    L.sort((a,b)=>a.s-b.s);days.push({d,sana,L})}
  return {days,warn,booked}}
async function fbSave(booked){if(!db)return;try{FB=await getDoc('fizio_band');const pid=fbPid(),old=addDays(today(),-1);
  FB=FB.filter(b=>b.bemor_id!==pid&&b.sana>=old).concat(booked||[]);await setDoc('fizio_band',FB)}catch(e){}}

const KU_RULES=KU_RULES_BASE;
const mlOf=s=>parseFloat((String(s||'').match(/(\d+(?:[.,]\d+)?)\s*мл/)||[])[1]?.replace(',','.'))||0;
function kuDrops(it){const t=String(it.tezlik||'');const vol=mlOf(it.eritma);let mlh=null;
  const m1=t.match(/([\d.,]+)\s*мл\s*\/\s*соат/);if(m1)mlh=parseFloat(m1[1].replace(',','.'));
  const m2=t.match(/(\d+)\s*дақ/);if(!mlh&&m2&&vol)mlh=vol*60/parseFloat(m2[1]);
  const m3=t.match(/(\d+(?:[.,]\d+)?)\s*соат/);if(!mlh&&m3&&vol&&!m1)mlh=vol/parseFloat(m3[1].replace(',','.'));
  return mlh&&Number.isFinite(mlh)?{mlh:Math.round(mlh),drops:Math.round(mlh*20/60)}:null}
const inDay=(it,d)=>d>=it.kun_dan&&d<=it.kun_gacha;
const dalilOf=x=>{const v=String(x||'').trim().toUpperCase();return /^[ABC]$/.test(v)?v:/ИСБОТ/i.test(x)?'A':/ЎРТА|УРТА/i.test(x)?'B':/ЧЕКЛ/i.test(x)?'C':v};
/* 2.4 — қатъий текширувлар */
function kuChecks(){const A=[];if(!KU)return A;const e=stEgfr(),k=sv('st_k'),w=sv('st_w');
  if(!w)A.push({lvl:'red',t:'Вазн киритилмаган — дозалар текширилмади.'});
  if(KU._olib?.length)A.push({lvl:'amber',t:'Таблеткалар олиб ташланди: '+KU._olib.join(', ')+' — стационар курсида фақат томчи ва уколлар.'});
  for(const a of (KU._post||[]))A.push(a);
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
  for(let d=1;d<=maxDay;d++){const n=ivn.filter(i=>inDay(i,d));const vol=n.reduce((s,i)=>s+mlOf(i.eritma),0);
    if((kuRisk()||(e!=null&&e<30))&&vol>500){A.push({lvl:'amber',t:`${d}-кун: томчилар жами ${vol} мл — юрак/буйрак етишмовчилигида ≤500 мл.`});break}
    if(n.length>3){A.push({lvl:'amber',t:`${d}-кун: ${n.length} та томчи — кунига 3 тадан ошмасин.`});break}}
  const saveR=R;
  try{R={dori:kurs.map(i=>({inn:String(i.dori||'').replace(/\s*\(.*\)/,''),doza:i.doza,qanday:i.tezlik||''}))};
    strengthAlerts().forEach(t=>A.push({lvl:'amber',t}));
    for(const [a,b,lvl,t] of IX){if(a.test(txt)&&b.test(txt))A.push({lvl,t})}}
  catch(err){}finally{R=saveR}
  const dl=kurs.map(i=>dalilOf(i.dalil));
  if(kurs.length&&!dl.some(x=>x==='A'||x==='B'))A.push({lvl:'amber',t:'Режада A ёки B даражали дори йўқ — асосий давони текширинг.'});
  if(dl.filter(x=>x==='C').length>2)A.push({lvl:'amber',t:`C даражали (далили чекланган) дорилар ${dl.filter(x=>x==='C').length} та — 2 тадан кўп бўлмасин.`});
  for(const o of (KU._fzOlib||[]))A.push({lvl:'amber',t:`Физиотерапия «${o.p}» режага тушмади — ${o.s}.`});
  for(const x of (KU._sched?.warn||[]))A.push({lvl:'amber',t:x});
  return A}
const DAY_PICK={v:1};
function kuRender(){if(!KU)return;const D=+$('#ku_days').value;KU._sched=kuSchedule();
  $('#ku_alerts').innerHTML=kuChecks().map(a=>`<div class="al ${a.lvl}">${a.lvl==='red'?'⚠':'•'} <span>${esc(a.t)}</span></div>`).join('');
  const rows=(KU.kurs||[]).map((it,i)=>{const dr=kuDrops(it);const dlv=dalilOf(it.dalil);
    const cells=Array.from({length:D},(_,d)=>inDay(it,d+1)?'<td class="stOn">●</td>':'<td class="stDay"></td>').join('');
    return `<tr><td>${i+1}</td><td><b>${esc(it.dori)} ${esc(it.doza)}</b>${it.eritma?` + ${esc(it.eritma)}`:''}<div class="g">${esc(it.yol)}${it.tezlik?', '+esc(it.tezlik):''}${dr?` (${dr.mlh} мл/соат ≈ ${dr.drops} томчи/дақ)`:''}${it.vaqt?' · '+esc(it.vaqt):''} · ${esc(it.maqsad||'')}</div></td><td class="g"${dlv==='C'?' data-weak="1"':''}>${esc(dlv)}</td>${cells}</tr>`}).join('');
  const n0=(KU.kurs||[]).length;
  const frows=(KU.fizio||[]).map((f,i)=>{const cells=Array.from({length:D},(_,d)=>inDay(f,d+1)?'<td class="stOn">◆</td>':'<td class="stDay"></td>').join('');
    return `<tr><td>${n0+i+1}</td><td><b>Физио: ${esc(f.protsedura)}</b><div class="g">${esc(f.apparat)}${f.soha?' · '+esc(f.soha):''} · ${esc(f.daqiqa)} дақ</div></td><td class="g">${esc(dalilOf(f.dalil))}</td>${cells}</tr>`}).join('');
  const S=KU._sched;const dsel=Math.min(DAY_PICK.v,D);const day=S.days[dsel-1];
  const sec=(t,h)=>h?`<div class="sec mt-2.5"><h3>${t}</h3>${h}</div>`:'';
  $('#ku_out').innerHTML=`${KU.shablon?`<div class="mode">Асос шаблон: ${esc(KU.shablon)}</div>`:''}
   <div class="tw"><table class="t"><tr><th>№</th><th>Тайинлаш</th><th>Далил</th>${Array.from({length:D},(_,d)=>`<th class="stDay">${d+1}</th>`).join('')}</tr>${rows}${frows}</table></div>
   ${sec('Шаблондан фарқи',KU.ozgarish?.length?`<div class="tw"><table class="t"><tr><th>Банд</th><th>Нима</th><th>Сабаб</th></tr>${KU.ozgarish.map(o=>`<tr><td>${esc(o.band)}</td><td><b>${esc(o.nima)}</b></td><td class="g">${esc(o.sabab)}</td></tr>`).join('')}</table></div>`:'')}
   ${KU.taklif?.length?`<div class="sec mt-2.5 stTaklif"><h3>💡 Стационар базасида йўқ — киритиш тавсия этилади</h3><div class="tw"><table class="t"><tr><th>Дори</th><th>Нима учун керак</th><th>Далил</th><th>Ҳозирча муқобили</th></tr>${KU.taklif.map(x=>`<tr><td><b>${esc(x.dori)}</b></td><td class="g">${esc(x.nima_uchun||'')}</td><td>${esc(dalilOf(x.dalil))}</td><td class="g">${esc(x.orniga||'')}</td></tr>`).join('')}</table></div><p class="hint">Даволаш варақаси ва кун тартибига таклифлар тушмайди.</p></div>`:''}
   ${sec('Уй дорилари',KU.uy_dorilari?.length?`<ul class="plain">${KU.uy_dorilari.map(u=>`<li><b>${esc(u.dori)}</b> — ${esc(u.holat||'')}${u.izoh?' · '+esc(u.izoh):''}</li>`).join('')}</ul>`:'')}
   ${sec('Чиқишда (уйда давом этадиган даво)',KU.chiqish?.length?`<ul class="plain">${KU.chiqish.map(c=>`<li><b>${esc(c.dori)} ${esc(c.doza||'')}</b> — ${esc(c.qanday||'')}${c.muddat?' · '+esc(c.muddat):''}</li>`).join('')}</ul>`:'')}
   ${sec('Назорат',KU.nazorat?.length?`<ul class="plain">${KU.nazorat.map(n=>`<li><b>${esc(n.kun)}-кун:</b> ${esc(n.tahlil)}</li>`).join('')}</ul>`:'')}
   ${sec('Курс самарасини ўлчаш',KU.olchov?.filter(Boolean).length?`<ul class="plain">${KU.olchov.filter(Boolean).map(o=>`<li>${esc(o)}</li>`).join('')}</ul>`:'')}
   ${day?sec(`Кун тартиби — <select id="ku_dayPick" class="w-auto">${S.days.map(x=>`<option value="${x.d}"${x.d===dsel?' selected':''}>${x.d}-кун (${new Date(x.sana+'T00:00:00').toLocaleDateString('ru-RU')})</option>`).join('')}</select>`,`<div class="tw"><table class="t"><tr><th>Вақт</th><th>Муолажа</th><th>Хона / аппарат</th><th>Ким бажаради</th></tr>${day.L.map(x=>`<tr><td><b>${fromMin(x.s)}</b>–${fromMin(x.e)}</td><td>${esc(x.n)}</td><td class="g">${esc(x.joy)}</td><td class="g">${esc(x.kim)}</td></tr>`).join('')}</table></div>`):''}
   ${KU.ogoh?.filter(Boolean).length?`<div class="sec"><h3>Эслатма</h3>${KU.ogoh.filter(Boolean).map(x=>`<div class="al amber mb-1">• <span>${esc(x)}</span></div>`).join('')}</div>`:''}${KU.izoh?`<div class="note">${esc(KU.izoh)}</div>`:''}`;
  const dp=$('#ku_dayPick');if(dp)dp.onchange=()=>{DAY_PICK.v=+dp.value;kuRender()};
  $('#ku_act').hidden=false;$('#ku_fz_word').hidden=!(KU.fizio||[]).length}
async function kuSave(status){const api=stDb();if(!KU||!api)return null;const pt=stPatient();const dx=[...KU_SEL].map(i=>KU_DX[i]);
  const plan=clone(KU);delete plan._sched;
  const body={kind:'course',days:+$('#ku_days').value,status:status||'draft',title:dx.join('; '),patientName:stName(),data:{inputs:stInputs(),dx,plan,kr:KR}};
  if(!KU_ID&&pt)body.patientId=pt.id;
  const doc=KU_ID?await api.update(KU_ID,body):await api.create(body);KU_ID=doc.id;stHistLoad();
  if(KU._sched)fbSave(KU._sched.booked);return doc}
function kuFzFlagsText(){return [...document.querySelectorAll('#fz_flags input:checked')].map(i=>i.parentElement.textContent.trim())}
async function kuGenerate(fix,opt={}){
  if(!sample){$('#ku_msg').textContent='AI уланмаган — серверда ANTHROPIC_API_KEY созланг.';return}
  if(busy)return;if(!KU_SEL.size){$('#ku_msg').textContent='Касалликни белгиланг.';return}
  if(!sv('st_w')){$('#ku_msg').textContent='Вазнни киритинг (Бемор блокида).';$('#st_w').focus();return}
  /* «База бўш» текшируви: аввал базадан қайта ўқилади, фақат шундан кейин ҳам 0 бўлса — хабар. */
  if(!SD.filter(sdAvail).length){$('#ku_msg').textContent='Стационар дорилари базаси текширилмоқда…';const ok=await sdLoad();
    if(!SD.filter(sdAvail).length){$('#ku_msg').textContent=!ok?'Стационар дорилари базасини ўқиб бўлмади ('+SD_ERR+'). Интернетни текшириб, қайта уриниб кўринг.'
      :SD.length?'Стационар дорилари базасидаги ҳамма дори нофаол ёки қолдиғи 0 — «Созламалар → Стационар дорилари»да фаоллаштиринг ёки қолдиқни тузатинг.'
      :'Стационар дорилари базаси бўш — режа фақат шу базадан тузилади. «Созламалар → Стационар дорилари»ни тўлдиринг.';return}}
  const tplMode=opt.tpl||(fix&&KU&&KU.shablon&&TP_CHECK);
  const pat=kuPatient();const fzf=kuFzFlagsText();if(fzf.length)pat.push('Физиотерапия учун белгилар: '+fzf.join('; '));
  const D=$('#ku_days').value;setBusy(true);$('#ku_go').disabled=true;$('#ku_redo').disabled=true;
  $('#ku_msg').textContent=fix?'Тузатилмоқда…':'Режа тузилмоқда… (30–60 сония)';
  let p=`${KU_RULES}${PROTO?`\n\nКЛИНИКА ПРОТОКОЛЛАРИ:\n${PROTO}`:''}\n\nКАСАЛЛИКЛАР:\n${kuDx().map(x=>'- '+x).join('\n')}\n\nКУРС: ${D} кун\n\nБЕМОР:\n${pat.join('\n')||'—'}\n\nШИФОКОР КЎРСАТМАСИ: ${$('#ku_note').value||'—'}\n\nСТАЦИОНАР ДОРИЛАРИ (халқаро номи | савдо | шакл ва кучи | йўллар | далил | қарши | мослик):\n${sdListText()}\n\nФИЗИОТЕРАПИЯ АППАРАТЛАРИ (фақат шулар, фаол):\n${faActive().map(faLine).join('\n')||'— реестр бўш: физиотерапия берма'}`;
  if(tplMode&&TP_CHECK){const tpls=TPL.filter(t=>TP_CHECK.tpls.includes(t.id)).map(t=>{const c=clone(t);delete c.used;return c});
    p+=`\n\nШАБЛОН (асос):\n${JSON.stringify(tpls)}\n\nШАБЛОН ТЕКШИРУВИ (қатъий ҳисоб — ✓ сақла, ⚠ тузат, ✗ ўчир/аналог):\n${TP_CHECK.rows.map(r=>`${r.holat==='ok'?'✓':r.holat==='fix'?'⚠':'✗'} ${r.band}${r.sabab?' — '+r.sabab:''}${r.taklif?' → '+r.taklif:''}`).join('\n')}`}
  if(fix&&KU){const prev=clone(KU);delete prev._sched;p+=`\n\nОЛДИНГИ РЕЖА (JSON):\n${JSON.stringify(prev)}\n\nШИФОКОР ТУЗАТИШИ (устун туради, бутун режани қайта туз):\n${fix}`}
  try{const r=await sample.json(p,{modelTier:'complex',cache:false})||{};
    if(!Array.isArray(r.kurs)||!r.kurs.length)throw Object.assign(new Error('Режа бўш қайтди — қайта уриниб кўринг.'),{code:'empty'});
    if(tplMode&&TP_CHECK&&!r.shablon)r.shablon=TPL.filter(t=>TP_CHECK.tpls.includes(t.id)).map(t=>t.nomi).join(' + ');
    KU=kuPost(r,D);DAY_PICK.v=1;kuRender();krFromPlan();$('#ku_fix').value='';$('#ku_msg').textContent='Режа тайёр.';
    if(KU.taklif?.length)tkAdd(KU.taklif);
    if(tplMode&&TP_CHECK&&!fix&&isEd()){let ch=false;for(const t of TPL)if(TP_CHECK.tpls.includes(t.id)){t.used=(t.used||0)+1;ch=true}if(ch)try{await setDoc('kurs_shablon',TPL);tpLibRender()}catch(e){}}
    try{await kuSave('draft');$('#ku_msg').textContent='Режа тайёр ва сақланди.'}catch(e){$('#ku_msg').textContent='Режа тайёр, лекин сақланмади: '+errText(e)}}
  catch(e){$('#ku_msg').textContent=e&&e.code==='empty'?e.message:errText(e)}
  finally{setBusy(false);$('#ku_go').disabled=false;$('#ku_redo').disabled=false}}
$('#ku_go').onclick=()=>kuGenerate();
$('#ku_redo').onclick=()=>{const f=$('#ku_fix').value.trim();if(f)kuGenerate(f);else $('#ku_fix').focus()};
$('#ku_days').onchange=()=>kuRender();
$('#ku_start').onchange=()=>{if(KU)kuRender()};
if(!$('#ku_start').value)$('#ku_start').value=today();
const wordKit=()=>{const D=window.docx;const run=(t,o={})=>new D.TextRun({text:String(t??''),font:'Calibri',size:Math.round((o.size||10)*2),bold:!!o.b,color:o.c,italics:!!o.i});
  const P=(r,o={})=>new D.Paragraph({children:r,spacing:{before:(o.before||0)*20,after:(o.after??1)*20},alignment:o.al});
  const LB={style:D.BorderStyle.SINGLE,size:4,color:'999999'};const lb={top:LB,bottom:LB,left:LB,right:LB,insideHorizontal:LB,insideVertical:LB};
  const cell=(c,w,o={})=>new D.TableCell({width:{size:w,type:D.WidthType.DXA},shading:o.fill?{type:D.ShadingType.CLEAR,fill:o.fill,color:'auto'}:undefined,margins:{top:30,bottom:30,left:50,right:50},children:Array.isArray(c)?c:[P([run(c,{b:o.b,size:o.size})],{after:0,al:o.al})]});
  return {D,run,P,lb,cell}};
async function wordOut(btn,doc,name,label){btn.disabled=true;try{const blob=await window.docx.Packer.toBlob(doc);await dl.save({filename:name,data:blob});btn.textContent='Юклаб олинди'}catch(e){btn.textContent='Юклаб бўлмади'}
  setTimeout(()=>{btn.textContent=label;btn.disabled=false},2000)}
$('#ku_word').onclick=async()=>{if(!KU||!window.docx)return;
  const {D,run,P,lb,cell}=wordKit();const {Document,Packer,Table,TableRow,AlignmentType,WidthType,PageOrientation}=D;
  const N=+$('#ku_days').value;
  const W=15700,w0=450,w1=6400,w2=900,wd=Math.floor((W-w0-w1-w2)/N);const ws=[w0,w1,w2,...Array(N).fill(wd)];
  const head=new TableRow({tableHeader:true,children:[cell('№',w0,{b:true,fill:'DDEEE4'}),cell('Тайинлаш',w1,{b:true,fill:'DDEEE4'}),cell('Далил',w2,{b:true,fill:'DDEEE4'}),...Array.from({length:N},(_,d)=>cell(String(d+1),wd,{b:true,fill:'DDEEE4',al:AlignmentType.CENTER}))]});
  const rows=(KU.kurs||[]).map((it,i)=>{const dr=kuDrops(it);return new TableRow({children:[cell(String(i+1),w0),
    cell([P([run(`${it.dori} ${it.doza}`,{b:true}),run(it.eritma?' + '+it.eritma:'')],{after:0}),P([run(`${it.yol||''}${it.tezlik?', '+it.tezlik:''}${dr?` (${dr.mlh} мл/соат ≈ ${dr.drops} томчи/дақ)`:''}${it.vaqt?' · '+it.vaqt:''}`,{size:9,c:'444444'})],{after:0})],w1),
    cell(dalilOf(it.dalil),w2,{size:8.5,al:AlignmentType.CENTER}),...Array.from({length:N},(_,d)=>cell('',wd,{fill:inDay(it,d+1)?'FFFFFF':'D9D9D9'}))]})});
  const n0=(KU.kurs||[]).length;
  const frows=(KU.fizio||[]).map((f,i)=>new TableRow({children:[cell(String(n0+i+1),w0),cell([P([run('Физио: '+f.protsedura,{b:true})],{after:0}),P([run(`${f.apparat}${f.soha?' · '+f.soha:''} · ${f.daqiqa} дақ`,{size:9,c:'444444'})],{after:0})],w1),
    cell(dalilOf(f.dalil),w2,{size:8.5,al:AlignmentType.CENTER}),...Array.from({length:N},(_,d)=>cell('',wd,{fill:inDay(f,d+1)?'FFFFFF':'D9D9D9'}))]}));
  const e=stEgfr();
  const K=[...hdrParas(560,123),P([run('СТАЦИОНАР ДАВОЛАШ ВАРАҚАСИ',{b:true,size:14,c:'00523A'})],{al:AlignmentType.CENTER,after:2}),
    P([run('Бемор: ',{b:true}),run(stName()||'________________'),run('      Вазн: ',{b:true}),run((sv('st_w')||'___')+' кг'),run('      КФТ: ',{b:true}),run(e?e+' мл/дақ':'—'),run('      Аллергия: ',{b:true}),run($('#ku_alg').value||'йўқ'),run('      Сана: ',{b:true}),run(new Date().toLocaleDateString('ru-RU'))],{after:1}),
    P([run('Ташхис/муаммолар: ',{b:true}),run(kuDx().join('; '))],{after:4}),
    new Table({width:{size:W,type:WidthType.DXA},columnWidths:ws,borders:lb,rows:[head,...rows,...frows]}),
    P([run('Оқ катак — шу куни бажарилади (ҳамшира имзо/вақт қўяди); кулранг — тайинланмаган.',{size:8.5,c:'555555'})],{after:3})];
  if(KU.uy_dorilari?.length)K.push(P([run('Уй дорилари: ',{b:true}),run(KU.uy_dorilari.map(u=>`${u.dori} — ${u.holat||''}${u.izoh?' ('+u.izoh+')':''}`).join('; '))],{after:2}));
  if(KU.chiqish?.length)K.push(P([run('Чиқишда (уйда давом этади): ',{b:true}),run(KU.chiqish.map(c=>`${c.dori} ${c.doza||''} — ${c.qanday||''}${c.muddat?', '+c.muddat:''}`).join('; '))],{after:2}));
  if(KU.nazorat?.length)K.push(P([run('Назорат: ',{b:true}),run(KU.nazorat.map(n=>`${n.kun}-кун: ${n.tahlil}`).join('; '))],{after:2}));
  if(KU.ogoh?.filter(Boolean).length)K.push(P([run('Эслатма: ',{b:true}),run(KU.ogoh.filter(Boolean).join('; '))],{after:2}));
  K.push(P([run('Даволовчи шифокор: '+(val('doctor')||'____________________')+'         Бўлим мудири: ____________________         Катта ҳамшира: ____________________',{b:true,size:10})],{before:8}));
  const doc=new Document({sections:[{properties:{page:{size:{width:11906,height:16838,orientation:PageOrientation.LANDSCAPE},margin:{top:450,bottom:450,left:450,right:450}}},children:K}]});
  const btn=$('#ku_word');await wordOut(btn,doc,`davolash_varaqasi_${fileSafe(stName())}.docx`,'Даволаш варақаси (Word)');
  try{await kuSave('issued');$('#ku_msg').textContent='Варақа сақланди.'}catch(err){$('#ku_msg').textContent='Word тайёр, лекин сақланмади: '+errText(err)}};
$('#ku_day_word').onclick=async()=>{if(!KU||!window.docx)return;const S=KU._sched||kuSchedule();const day=S.days[Math.min(DAY_PICK.v,S.days.length)-1];if(!day)return;
  const {D,run,P,lb,cell}=wordKit();const {Document,Table,TableRow,AlignmentType,WidthType}=D;const ws=[1500,4600,2300,1700,900];
  const head=new TableRow({tableHeader:true,children:['Вақт','Муолажа','Хона / аппарат','Ким бажаради','✓'].map((h,i)=>cell(h,ws[i],{b:true,fill:'DDEEE4'}))});
  const rows=day.L.map(x=>new TableRow({children:[cell(`${fromMin(x.s)}–${fromMin(x.e)}`,ws[0],{b:true}),cell(x.n,ws[1]),cell(x.joy,ws[2],{size:9}),cell(x.kim,ws[3],{size:9}),cell('☐',ws[4],{al:AlignmentType.CENTER})]}));
  const K=[...hdrParas(560,123),P([run('КУН ТАРТИБИ',{b:true,size:14,c:'00523A'})],{al:AlignmentType.CENTER,after:1}),
    P([run(`${stName()||'Бемор'} · ${day.d}-кун · ${new Date(day.sana+'T00:00:00').toLocaleDateString('ru-RU')}`,{size:10,c:'555555'})],{al:AlignmentType.CENTER,after:4}),
    new Table({width:{size:11000,type:WidthType.DXA},columnWidths:ws,borders:lb,rows:[head,...rows]}),
    P([run('Томчидан кейин ≥30 дақиқа ўтгач физиотерапия; бир вақтда икки муолажа йўқ. Ҳамшира бажарилганини белгилайди.',{size:8.5,c:'555555'})],{before:3})];
  const doc=new Document({sections:[{properties:{page:{size:{width:11906,height:16838},margin:{top:567,bottom:567,left:700,right:700}}},children:K}]});
  await wordOut($('#ku_day_word'),doc,`kun_tartibi_${fileSafe(stName())}_${day.d}.docx`,'Кун тартиби (Word)')};
$('#ku_fz_word').onclick=async()=>{if(!KU?.fizio?.length||!window.docx)return;const {D,run,P,lb,cell}=wordKit();const {Document,Table,TableRow,AlignmentType,WidthType}=D;
  const K=[...hdrParas(560,123),P([run('ФИЗИОТЕРАПИЯ ЙЎЛЛАНМАСИ',{b:true,size:14,c:'00523A'})],{al:AlignmentType.CENTER,after:1}),
    P([run('Бемор: ',{b:true}),run(stName()||'________________'),run('      Ташхис: ',{b:true}),run(kuDx().join('; '))],{after:4})];
  for(const f of KU.fizio){const a=faFind(f.apparat,f._turi||f.protsedura);const n=f.seans||(f.kun_gacha-f.kun_dan+1);
    K.push(P([run(`${f.protsedura}`,{b:true,size:11}),run(`   аппарат: ${f.apparat}${a?.xona?' ('+a.xona+')':''} · соҳа: ${f.soha||'—'} · ${f.daqiqa} дақ · ${n} сеанс (${f.kun_dan}–${f.kun_gacha}-кун)`,{size:10})],{before:4,after:1}));
    const per=10,ws=Array(per).fill(1000);for(let i=0;i<n;i+=per){const k=Math.min(per,n-i);
      K.push(new Table({width:{size:k*1000,type:WidthType.DXA},columnWidths:ws.slice(0,k),borders:lb,rows:[new TableRow({children:Array.from({length:k},(_,j)=>cell(String(i+j+1),1000,{b:true,fill:'DDEEE4',al:AlignmentType.CENTER}))}),new TableRow({children:Array.from({length:k},()=>cell('☐',1000,{al:AlignmentType.CENTER,size:12}))})]}))}}
  K.push(P([run('Даволовчи шифокор: '+(val('doctor')||'____________________')+'         Физиотерапевт: ____________________',{b:true,size:10})],{before:10}));
  const doc=new Document({sections:[{properties:{page:{size:{width:11906,height:16838},margin:{top:567,bottom:567,left:700,right:700}}},children:K}]});
  await wordOut($('#ku_fz_word'),doc,`fizio_yollanma_${fileSafe(stName())}.docx`,'Физиотерапия йўлланмаси (Word)')};

/* ---------- 6. Курс натижаси (Илова Б) ---------- */
const KR_BASE=[['Оғриқ (0–10)','down'],['Увишиш, DN4 (0–10)','down'],['Ўртача қанд, ммоль/л','down'],['Қон босими','text'],['Вазн, кг','down'],['Гемоглобин, г/л','up'],['Умумий ҳолат (0–10)','up']];
let KR=KR_BASE.map(([k,d])=>({k,d,a:'',b:''}));
function krDelta(r){const a=parseFloat(String(r.a).replace(',','.')),b=parseFloat(String(r.b).replace(',','.'));if(isNaN(a)||isNaN(b)||r.d==='text')return {t:'',c:''};
  const d=Math.round((b-a)*10)/10;const good=r.d==='down'?d<0:d>0;return {t:(d>0?'+':'')+String(d).replace('.',','),c:d===0?'':good?'var(--brand)':'var(--warn)',good}}
function krRender(){$('#kr_tbl').innerHTML='<tr><th>Кўрсаткич</th><th>1-кун</th><th>Охирги кун</th><th>Ўзгариш</th></tr>'+KR.map((r,i)=>{const x=krDelta(r);return `<tr><td>${esc(r.k)}</td><td><input data-kr="${i}" data-f="a" value="${esc(r.a)}" style="width:90px;padding:3px 6px"></td><td><input data-kr="${i}" data-f="b" value="${esc(r.b)}" style="width:90px;padding:3px 6px"></td><td style="color:${x.c};font-weight:600">${x.t}</td></tr>`}).join('')}
$('#kr_tbl').addEventListener('change',e=>{const i=e.target.dataset.kr;if(i===undefined)return;KR[i][e.target.dataset.f]=e.target.value.trim();krRender()});
$('#kr_add').onclick=()=>{const k=$('#kr_new').value.trim();if(!k)return;KR.push({k,d:/шиш|оғриқ|қанд|вазн|увиш/i.test(k)?'down':'up',a:'',b:''});$('#kr_new').value='';krRender()};
function krFromPlan(){if(!KU?.olchov?.length)return;for(const o of KU.olchov){if(!o)continue;if(!KR.some(r=>r.k.toLowerCase().startsWith(String(o).toLowerCase().slice(0,6))))KR.push({k:o,d:/шиш|оғриқ|қанд|вазн|увиш|босим/i.test(o)?'down':'up',a:'',b:''})}krRender()}
krRender();
$('#kr_word').onclick=async()=>{
  const rows=KR.filter(r=>r.a||r.b);if(!rows.length){$('#kr_msg').textContent='Камида битта кўрсаткични тўлдиринг.';return}
  if(!window.docx)return;const {Document,Paragraph,TextRun,Table,TableRow,TableCell,WidthType,ShadingType,AlignmentType,BorderStyle}=window.docx;
  const run=(t,o={})=>new TextRun({text:String(t??''),font:'Calibri',size:Math.round((o.size||12)*2),bold:!!o.b,color:o.c||'000000',italics:!!o.i});
  const P=(r,o={})=>new Paragraph({children:r,spacing:{before:(o.before||0)*20,after:(o.after??2)*20},alignment:o.al});
  const LB={style:BorderStyle.SINGLE,size:4,color:'BBBBBB'};const lb={top:LB,bottom:LB,left:LB,right:LB,insideHorizontal:LB,insideVertical:LB};
  const ws=[4200,1900,1900,2080];const cell=(t,w,o={})=>new TableCell({width:{size:w,type:WidthType.DXA},shading:o.fill?{type:ShadingType.CLEAR,fill:o.fill,color:'auto'}:undefined,margins:{top:60,bottom:60,left:90,right:90},children:[P([run(t,{b:o.b,c:o.c,size:o.size||12})],{after:0,al:o.al})]});
  const nm=stName();
  const K=[...hdrParas(672,148),P([run('ДАВОЛАШ КУРСИ НАТИЖАСИ',{b:true,size:17,c:'00523A'})],{al:AlignmentType.CENTER,after:2}),
    P([run(`${nm} · ${$('#ku_days').value} кунлик курс · ${new Date().toLocaleDateString('ru-RU')}`,{c:'555555',size:11})],{al:AlignmentType.CENTER,after:8}),
    new Table({width:{size:10080,type:WidthType.DXA},columnWidths:ws,borders:lb,rows:[new TableRow({children:['Кўрсаткич','Келганда','Кетишда','Ўзгариш'].map((h,i)=>cell(h,ws[i],{b:true,fill:'DDEEE4'}))}),
      ...rows.map(r=>{const x=krDelta(r);const good=!!x.good;return new TableRow({children:[cell(r.k,ws[0]),cell(r.a||'—',ws[1],{al:AlignmentType.CENTER}),cell(r.b||'—',ws[2],{al:AlignmentType.CENTER,b:true}),cell(x.t?(x.t+(good?'  ✓':'')):'',ws[3],{al:AlignmentType.CENTER,b:true,c:good?'00523A':x.t?'B42318':'000000'})]})})]})];
  if(KU?.kurs?.length||KU?.fizio?.length){K.push(P([run('Ўтказилган даво:',{b:true,c:'00523A'})],{before:8,after:1}));(KU.kurs||[]).forEach(i=>K.push(P([run(`• ${i.dori} ${i.doza||''} — ${i.yol||''}, ${i.kun_gacha-i.kun_dan+1} кун`,{size:11})],{after:0})));
    (KU.fizio||[]).forEach(f=>K.push(P([run(`• Физио: ${f.protsedura}${f.soha?' ('+f.soha+')':''} — ${f.kun_gacha-f.kun_dan+1} сеанс`,{size:11})],{after:0})))}
  if(KU?.chiqish?.length){K.push(P([run('Уйда давом эттиринг:',{b:true,c:'00523A'})],{before:8,after:1}));KU.chiqish.forEach(i=>K.push(P([run(`• ${i.dori} ${i.doza||''} — ${i.qanday||''}${i.muddat?' — '+i.muddat:''}`,{size:11.5})],{after:0})))}
  K.push(P([run('Натижани сақлаш учун уйдаги даво ва «Соғлиқ режаси»га амал қилинг. Кейинги кўрик — 1 ойдан кейин.',{i:true,size:11,c:'555555'})],{before:8}));
  K.push(P([run('Даволовчи шифокор: '+(val('doctor')||'____________________'),{b:true,size:11})],{before:10}));
  const doc=new Document({sections:[{properties:{page:{size:{width:11906,height:16838},margin:{top:567,bottom:567,left:907,right:907}}},children:K}]});
  await wordOut($('#kr_word'),doc,`kurs_natijasi_${fileSafe(nm)}.docx`,'Курс натижаси (Word)');
  if(KU)try{await kuSave()}catch(e){}};

/* ---------- созламаларни юклаш ---------- */
(async()=>{if(!await waitDb())return;
  const sdOk=await sdLoad();
  [TPL,FA,FB]=await Promise.all([getDoc('kurs_shablon'),getDoc('fizio_apparat'),getDoc('fizio_band')]);TPL=TPL.map(tpNorm);
  sdRender();tpLibRender();faRender();
  if(!SD_W){$('#sd_box').querySelectorAll('input,select,button').forEach(x=>x.disabled=true);const z=$('#sd_drop');if(z)z.hidden=true;
    $('#sd_msg').textContent=sdOk?'Сизда ёзиш ҳуқуқи йўқ — базани муҳаррир (бош шифокор) ёки катта ҳамшира тўлдиради.':'Базани ўқиб бўлмади: '+SD_ERR}
  const ed=isEd();for(const id of ['#tp_box','#fa_box']){const b=$(id);if(!b)continue;b.querySelectorAll('input,select,button').forEach(x=>{if(!ed&&!x.closest('#tp_lib'))x.disabled=true})}
  if(!ed){const z=$('#tp_drop');if(z)z.hidden=true}
  if(ed){TK=await getDoc('st_taklif');tkRender()}})();
kuSrcSync();


/* ---------- асосий формадан олиш, янги варақа ---------- */
$('#st_fill').onclick=()=>{const map=[['st_hb','hb'],['st_name','name'],['st_w','weight'],['st_glu','glu'],['st_ket','ket'],['st_k','k'],['st_na','na'],['st_cr','cr'],['st_ca','ca'],['st_bp','bp'],['st_hr','pulse'],['st_t','temp'],['ku_alg','allergy'],['ku_home','chronic']];let n=0;
  for(const [a,b] of map){const v=val(b);if(v){$('#'+a).value=v;n++}}
  const age=ageNow();if(age){$('#st_age').value=age;n++}
  const sx=val('sex');if(sx){$('#st_sex').value=sx==='аёл'?'f':'m';n++}
  if(val('preg')==='ҳа')$('#st_preg').value='1';
  if(!$('#st_name').value&&stPatient())$('#st_name').value=stPatient().name;
  stInput();$('#st_fillmsg').textContent=n?n+' та майдон асосий формадан олинди.':'Асосий формада маълумот йўқ.'};
function stReset(){ST_RESTORING=true;try{
  for(const id of [...ST_FIELDS,...KU_FIELDS,...FZ_IDS()]){const e=$('#'+id);if(!e)continue;if(e.type==='checkbox'){e.checked=false;continue}e.value=e.tagName==='SELECT'?(e.querySelector('option[selected]')||e.options[0]).value:''}
  $('#ku_start').value=today();KR=KR_BASE.map(([k,d])=>({k,d,a:'',b:''}));krRender();TP_CHECK=null;TP_SEL=new Set();['#ku_tpl_match','#ku_tpl_check'].forEach(q=>$(q).innerHTML='');$('#ku_tpl_msg').textContent='';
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
    if(d.kind==='course'){KU_SEL=new Set((data.dx||[]).map(x=>KU_DX.indexOf(x)).filter(i=>i>=0));kuChips();KU=data.plan||null;KU_ID=d.id;if(Array.isArray(data.kr)){KR=data.kr;krRender()}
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

/* ---------- Ўзгаришлар журнали (Xavfsiz_joriy_qilish_qollanmasi, 7-бўлим) ----------
   Бош шифокор «Назорат» да ёзади; барча шифокорлар охирги хабарни модул тепасида кўради. */
{
let CL=[],CL_CHECKS={},CL_W=false;
const clApi=()=>db&&db.changelog?db.changelog:null;
const clLocalDate=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const clFmt=iso=>{try{return new Date(iso+'T00:00:00').toLocaleDateString('ru-RU')}catch(e){return iso}};
function clBanner(){try{const b=$('#cl_banner');if(!b)return;const last=CL.find(x=>x.doctorNote);
    let seen='';try{seen=localStorage.getItem('gp_cl_seen')||''}catch(e){}
    if(!last||seen===last.id){b.hidden=true;b.innerHTML='';return}
    b.className='clBanner';b.hidden=false;
    b.innerHTML=`<div><b>Янгилик ${esc(clFmt(last.releasedOn))}${last.version?' · '+esc(last.version):''}</b><p>${esc(last.doctorNote)}</p></div><button type="button" id="cl_seen">Тушунарли</button>`;
    $('#cl_seen').onclick=()=>{try{localStorage.setItem('gp_cl_seen',last.id)}catch(e){}b.hidden=true}}catch(e){}}
function clRender(){try{const L=$('#cl_list');if(!L)return;
    L.innerHTML=CL.length?CL.map(x=>`<tr><td>${esc(clFmt(x.releasedOn))}</td><td>${esc(x.version||'—')}</td><td>${esc(x.summary)}${x.doctorNote?`<div class="g">Шифокорларга: ${esc(x.doctorNote)}</div>`:''}</td>
      <td class="${x.patientsOk===5&&x.checksOk===x.checksTotal?'stOk':'stFix'}"><b>${x.patientsOk}/5</b>${x.patientsOk===5?' ✓':''}<div class="g">текширув ${x.checksOk}/${x.checksTotal}</div></td><td class="g">${esc(x.releasedBy||'')}</td>
      <td>${CL_W?`<button type="button" class="ctplDanger" data-cldel="${esc(x.id)}" title="Ўчириш">🗑</button>`:''}</td></tr>`).join('')
      :'<tr><td colspan="6" class="g">Журнал бўш — биринчи чиқаришни ёзинг.</td></tr>'}catch(e){}}
function clChecksRender(){const box=$('#cl_checks');if(!box)return;
  box.innerHTML=Object.entries(CL_CHECKS).map(([k,t])=>`<label><input type="checkbox" data-clc="${esc(k)}"> ${esc(t)}</label>`).join('')}
async function clLoad(){const api=clApi();if(!api)return;
  try{const r=await api.list();CL=r.docs||[];CL_CHECKS=r.checks||{};CL_W=!!r.canWrite}catch(e){return}
  clChecksRender();clRender();clBanner();
  if(!CL_W){const b=$('#cl_box');if(b)b.querySelectorAll('input,select,textarea,#cl_save').forEach(x=>x.disabled=true)}}
$('#cl_date').value=clLocalDate();
$('#cl_save').onclick=async()=>{const api=clApi(),msg=$('#cl_msg');const summary=$('#cl_sum').value.trim();
  if(!summary){msg.textContent='Нима ўзгарганини ёзинг.';$('#cl_sum').focus();return}if(!api){msg.textContent='Серверга уланмаган.';return}
  const checks={};document.querySelectorAll('#cl_checks [data-clc]').forEach(c=>{checks[c.dataset.clc]=c.checked});
  const btn=$('#cl_save');btn.disabled=true;
  try{const doc=await api.add({releasedOn:$('#cl_date').value,version:$('#cl_ver').value.trim(),releasedBy:$('#cl_by').value.trim(),patientsOk:+$('#cl_pat').value,summary,doctorNote:$('#cl_note').value.trim(),checks});
    CL.unshift(doc);CL.sort((a,b)=>b.releasedOn.localeCompare(a.releasedOn));clRender();clBanner();
    ['#cl_ver','#cl_sum','#cl_note'].forEach(q=>$(q).value='');document.querySelectorAll('#cl_checks [data-clc]').forEach(c=>c.checked=false);
    const bad=doc.checksOk<doc.checksTotal||doc.patientsOk<5;
    msg.textContent='Журналга ёзилди.'+(bad?' ⚠ Текширув тўлиқ ўтмаган — қўлланма бўйича кейинги қадамга ўтилмайди.':'')}
  catch(e){msg.textContent=/permission|рухсат|403/i.test(errText(e))?'Ёзишга рухсат йўқ (фақат муҳаррир).':errText(e)}
  finally{btn.disabled=!CL_W}};
$('#cl_list').addEventListener('click',async e=>{const b=e.target.closest('[data-cldel]');if(!b)return;if(!armed(b,'Ростдан?'))return;const api=clApi();if(!api)return;
  try{await api.remove(b.dataset.cldel);CL=CL.filter(x=>x.id!==b.dataset.cldel);clRender();clBanner()}catch(err){$('#cl_msg').textContent=errText(err)}});
(async()=>{for(let i=0;i<40&&!db;i++)await new Promise(r=>setTimeout(r,250));if(db)clLoad()})();
}

/* =====================================================================
   ⚡ ТЕЗКОР — Гормоник протокол (Tezkor_dasturchi: tezkor_ui.js, memo.js)
   - ҳисоблаш модули: public/gormonik-tashxis/tezkor/tezkor_engine.js (ўзгартирилмаган, window.Tezkor);
   - протокол ва дорилар: /api/doctor/gormonik-tashxis/tezkor/config (protocols.json, drugs.json);
   - журнал: /api/doctor/gormonik-tashxis/tezkor/journal (бланка тузилганда, исмсиз).
   2-версия (18.11.2026): tezkor_ui.js ва memo.js шу ерга асл ҳолида қўйилган; фақат toBlank охирида
   tezMeta(...) (журнал + автоматик сақлаш). window.TEZ_P/TEZ_D — tezLoad() API дан тўлдиради.
   Янгиланишда: икки файлни шу блокда алмаштиринг, tezMeta қаторини қайта қўшинг.
   ===================================================================== */
const TEZ_SRC='/gormonik-tashxis/tezkor/tezkor_engine.js';
let TEZ_P=null,TEZ_D=null,TEZ_ERR='',TEZ_LOADING=null;
function tezLoad(){if(TEZ_P&&TEZ_D&&window.Tezkor)return Promise.resolve(true);if(TEZ_LOADING)return TEZ_LOADING;
  TEZ_LOADING=(async()=>{try{
      const eng=window.Tezkor?null:new Promise(res=>{const d=window.document;let s=d.querySelector('script[data-tezkor]');
        if(!s){s=d.createElement('script');s.src=TEZ_SRC;s.async=true;s.dataset.tezkor='1';d.head.appendChild(s)}
        s.onload=()=>res();s.onerror=()=>{s.remove();res()};setTimeout(res,15000)});
      const r=await fetch('/api/doctor/gormonik-tashxis/tezkor/config',{credentials:'include'});
      if(!r.ok)throw new Error(r.status===403?'рухсат йўқ — шифокор сифатида қайта киринг':'сервер хатоси ('+r.status+')');
      const j=await r.json();await eng;
      if(!window.Tezkor)throw new Error('ҳисоблаш модули юкланмади — интернетни текширинг');
      if(!j||!j.protocols||!j.drugs)throw new Error('протокол файллари бўш');
      TEZ_P=j.protocols;TEZ_D=j.drugs;window.TEZ_P=TEZ_P;window.TEZ_D=TEZ_D;TEZ_ERR='';return true}
    catch(e){TEZ_ERR=(e&&e.message)||'юкланмади';return false}
    finally{TEZ_LOADING=null}})();
  return TEZ_LOADING}
let tezkorCheckAI=r=>{if(typeof window.tezkorCheckAI!=='function')return r;const n0=(r&&r.ogoh||[]).length;const o=window.tezkorCheckAI(r);
  if(o&&!o.tezkor){const add=(o.ogoh||[]).slice(0,Math.max(0,(o.ogoh||[]).length-n0));o.tz_qizil=add.filter(x=>/^⛔/.test(x)).length;o.tz_sariq=add.length-o.tz_qizil}return o};
function tezMeta(TZ,p,TP,DR){try{const nm=id=>(DR[id]&&DR[id].nomi)||id;
  R.tezkor_meta={protokollar:[...TZ.sel],qoshilgan:[...TZ.extra.map(nm),...Object.keys(TZ.on).map(nm),...TZ.tomchi.map(t=>(TP.tomchi_shablonlari.find(x=>x.id===t)||{}).tugma||t),...TZ.dx.map(x=>x.t)],
    olingan:Object.keys(TZ.off).map(nm),qizil:p.W.filter(w=>w.daraja==='red').length,sariq:p.W.filter(w=>w.daraja!=='red').length,versiya:TP.versiya||''}}catch(e){}
  changed('plan')}
/* ===== ТЕЗКОР — Гормоник протокол (v2, 18.11.2026) =====
   v2: беморга йўриқнома (вақт, овқатга нисбатан) дори базасидан; жинс фильтри;
       ташхис етишмаса — қайси таҳлил етишмаслиги ва «Ташхис асоси» саволлари;
       қўшимча ташхис; томчилар тўлиқ ёзилади; ҳар бир қаторни шифокор таҳрирлайди. */
window.TEZKOR_VERSIYA='2 (18.11.2026)';
(function(){
let TP,TD,T,DR;
function init(){if(DR)return true;TP=window.TEZ_P;TD=window.TEZ_D;T=window.Tezkor;if(!TP||!TD||!T)return false;DR=Object.fromEntries(TD.dorilar.map(d=>[d.id,d]));return true}
const MAP={hba1c:'hba1c',glucose:'glu',insulin:'ins',tsh:'tsh',ft4:'ft4',anti_tpo:'tpo',ferritin:'ferr',hb:'hb',mcv:'mcv',b12:'b12',k:'k',na:'na',
  acr:'acr',ldl:'ldl',alt:'alt',ast:'ast',plt:'plt',testosterone:'testo',prolactin:'prl',hct:'hct',vitd:'vitd',weight:'weight',height:'height'};
const ONLY_F=['coc','estradiol_mht','progesterone','mastodynon','primrose_oil'],ONLY_M=['nebido','testosterone','tadalafil','dapoxetine','tongkat_ali','hcg','clomiphene'];
const ORD=['diabetes_t2','thyrotox','thyroid_hypo','addison','male_hypogonadism','pcos','obesity','insulin_resistance','anemia','lipid_liver','menopause','vegetative','vitd'];
let TZ;const reset=()=>{TZ={sel:[],belgi:{},qolda:{},off:{},on:{},extra:[],tomchi:[],ack:{},lab:{},edit:{},dx:[],plan:null}};reset();
const A=s=>String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const f=x=>String(x).replace('.',',');

function ctx(){
  const lab={};for(const[k,fl]of Object.entries(MAP)){const v=num(fl);if(v!=null&&!isNaN(v))lab[k]=v}
  for(const[k,v]of Object.entries(TZ.lab))if(v!==''&&v!=null&&!isNaN(+v))lab[k]=+v;
  const e=egfr();if(e)lab.egfr=Math.round(e);
  const sx=val('sex');return {lab,belgi:TZ.belgi,qolda:TZ.qolda,jins:sx==='аёл'?'ayol':sx==='эркак'?'erkak':null,yosh:ageNow()||null,protokollar:TZ.sel};
}
const protoOk=(p,c)=>!p.jins||!c.jins||p.jins===c.jins;
function suggest(c){const l=c.lab,s=new Set();
  if(l.tsh>4||l.anti_tpo>34)s.add('thyroid_hypo');if(l.tsh!=null&&l.tsh<0.1)s.add('thyrotox');
  if(l.hba1c>=6.5||l.glucose>=7)s.add('diabetes_t2');else if(l.hba1c>=5.7||(l.glucose&&l.insulin&&l.glucose*l.insulin/22.5>2.7))s.add('insulin_resistance');
  const bmi=l.weight&&l.height?l.weight/Math.pow(l.height/100,2):null;if(bmi>=25)s.add('obesity');
  if(l.vitd<30)s.add('vitd');if(l.ferritin<30||(l.hb&&l.hb<(c.jins==='erkak'?130:120)))s.add('anemia');
  if(l.ldl>3)s.add('lipid_liver');if(c.jins==='erkak'&&l.testosterone<12)s.add('male_hypogonadism');return s}
const walkQ=(c,b,q)=>{if(!c||typeof c!=='object')return;if(Array.isArray(c))return c.forEach(x=>walkQ(x,b,q));if(c.belgi)b.add(c.belgi);if(c.qolda)q.add(c.qolda);Object.values(c).forEach(v=>typeof v==='object'&&walkQ(v,b,q))};
// 2-бўлим: фақат дори шартларидаги саволлар (ташхис саволлари — 3-бўлимда, протокол ичида)
function questions(){const b=new Set(),q=new Set();
  TP.protokollar.filter(p=>TZ.sel.includes(p.id)).forEach(p=>walkQ(p.dorilar,b,q));
  TZ.tomchi.forEach(id=>{const t=TP.tomchi_shablonlari.find(x=>x.id===id);if(t)walkQ(t.shart,b,q)});
  TP.protokollar.filter(p=>TZ.sel.includes(p.id)).forEach(p=>{const tb=new Set(),tq=new Set();walkQ(p.tashxislar.map(t=>t.shart),tb,tq);tq.forEach(x=>q.delete(x))});
  return {b:[...b],q:[...q]}}
function dxQuestions(p){const b=new Set(),q=new Set();walkQ(p.tashxislar.map(t=>t.shart),b,q);return {b:[...b],q:[...q]}}

// ---------- беморга йўриқнома ----------
function card(id,c,dxt,ids){const b=(DR[id]||{}).bemor;if(!b)return null;
  const ok=x=>(!x.dx||new RegExp(x.dx,'i').test(dxt))&&(!x.jins||x.jins===c.jins)&&(!x.dori||[...ids].some(i=>new RegExp('^('+x.dori+')$').test(i)))&&(!x.yosh_min||(c.yosh||0)>=x.yosh_min);
  let y=b.y,m=b.m;const al=(b.alt||[]).filter(ok);const ay=al.find(x=>x.y),am=al.find(x=>x.m);if(ay)y=ay.y;if(am)m=am.m;
  return {inn:b.inn,savdo:b.savdo??'',nega:((b.nega||[]).find(ok)||{}).t||'',y,m}}
function special(id,c,k){const l=c.lab;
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

function compute(){
  const c=ctx();const p=T.buildPlan(TP,TD,c);
  const dxs=[...p.tashxislar,...TZ.dx.map(x=>({matn:x.t,mkb:x.icd,qolda:true}))];
  const dxt=dxs.map(t=>t.matn+' '+(t.mkb||'')).join(' | ');
  let rows=p.dorilar.filter(d=>!TZ.off[d.dori]);
  p.ochiq.filter(d=>TZ.on[d.dori]).forEach(d=>rows.push({...d,qolda:true}));
  TZ.extra.forEach(id=>{if(!rows.some(r=>r.dori===id))rows.push({dori:id,nomi:DR[id].nomi,sxema:DR[id].odatiy_sxema,qolda:true,extra:true})});
  const ids=new Set(rows.map(r=>r.dori));
  rows=rows.map(r=>{const key=r.dori;let k=card(r.dori,c,dxt,ids);const d=DR[r.dori]||{};
    if(!k)k={inn:(d.nomi||r.nomi).replace(/\s*\(.*\)$/,''),savdo:((d.savdo_nomlari||[])[0]||''),nega:'',y:r.sxema||d.odatiy_sxema||'',m:'',nocard:true};
    k=special(r.dori,c,k);const e=TZ.edit[key]||{};return {...r,key,...k,y:e.y??k.y,m:e.m??k.m,edited:!!(e.y||e.m)}});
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
    if(r.noft4)W.push({daraja:'amber',matn:'Тиамазол: эркин Т4 киритилмаган — доза 10 мг деб олинди'});
  });
  T.checkGlobal({tashxislar:dxs,dorilar:rows.filter(r=>!r.tomchi)},c,DR).filter(w=>['R7','R8'].includes(w.kod)).forEach(w=>W.push(w));
  const seen=new Set();const W2=W.filter(w=>!seen.has(w.matn)&&seen.add(w.matn));
  TZ.plan={...p,dxs,dxt,rows,W:W2,c};return TZ.plan}

function draw(){
  if(!init()){$('#out').innerHTML='<div class="al amber">Тезкор маълумотлари юкланмади</div>';return}
  const c=ctx();const sug=suggest(c);const o=[];
  o.push(`<span class="mode">⚡ Тезкор — Гормоник протокол</span> <span class="hint">версия ${esc(window.TEZKOR_VERSIYA||'')} · база ${esc(TP.versiya||'')}</span>`);
  o.push(`<div class="sec"><h3>1. Ташхисни танланг</h3><div style="display:flex;flex-wrap:wrap;gap:6px">${TP.protokollar.filter(p=>protoOk(p,c)).map(p=>{const on=TZ.sel.includes(p.id);
    return `<button type="button" data-tzp="${p.id}" style="${on?'background:var(--brand);color:#fff;border-color:var(--brand)':sug.has(p.id)?'border-color:var(--brand);color:var(--brand)':''}">${on?'✓ ':sug.has(p.id)?'● ':''}${esc(p.nomi)}</button>`}).join('')}</div>
    <div class="hint" style="margin-top:6px">● — таҳлилларга қараб мос келиши мумкин. ${c.jins?'':'Жинс киритилмаган — аёл/эркак протоколлари иккаласи кўрсатилди. '}Протокол бўлмаса: «Ташхис ва давони тузиш» (сунъий интеллект).</div></div>`);
  if(!TZ.sel.length){$('#out').innerHTML=o.join('');bind();return}
  const qs=questions();
  if(qs.b.length||qs.q.length)o.push(`<div class="sec"><h3>2. Даво учун саволлар</h3><div style="display:flex;flex-wrap:wrap;gap:6px 14px">${qs.b.map(k=>`<label style="flex-direction:row;align-items:center;gap:6px;min-width:0"><input type="checkbox" data-tzb="${k}" ${TZ.belgi[k]?'checked':''} style="width:auto">${esc(TP.belgilar[k]||k)}</label>`).join('')}</div>
    ${qs.q.map(k=>yn(k)).join('')}</div>`);
  const p=compute();
  // 3. Ташхис
  const sel=TP.protokollar.filter(q=>TZ.sel.includes(q.id));
  o.push(`<div class="sec main-dx"><h3>3. Ташхис</h3>${p.tashxislar.map(t=>`<div class="item"><span class="t">${esc(t.matn)}${isAsos(t)?' <span class="pill">шифокор асоси</span>':''}</span><span class="icd">${esc(t.mkb)}</span></div>`).join('')}
    ${TZ.dx.map((x,i)=>`<div class="item"><span class="t">${esc(x.t)} <span class="pill">қўлда</span> <button type="button" data-tzdxdel="${i}" style="padding:0 6px">✕</button></span><span class="icd">${esc(x.icd)}</span></div>`).join('')}
    ${sel.map(q=>{const no=(p.tashxis_yoq||[]).find(x=>x.protokol===q.id);const dq=dxQuestions(q);
      if(!no&&!dq.q.length&&!dq.b.length)return '';
      const labs=no?T.missingLabs(q.tashxislar.map(t=>t.shart),c):[];
      const tag=no?'div':'details';
      return `<${tag} style="margin-top:8px;padding:8px 10px;border-radius:8px;${no?'background:#FFF7E6;border:1px solid #F5C26B':'border:1px dashed var(--line)'}">
        ${no?`<b>${esc(q.nomi)}</b> — <span style="color:#9A5B00">ташхис қўйилмади</span>${q.mezon?`<div class="hint">Мезон: ${esc(q.mezon)}${labs.length?'':' — киритилган таҳлиллар мезонга тўғри келмади'}</div>`:''}`:`<summary><b>${esc(q.nomi)}</b> — аниқлаштириш</summary>`}
        ${labs.length?`<div style="margin-top:4px">Етишмайди — шу ерга киритинг:</div><div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:4px">${labs.map(k=>`<label style="min-width:150px;flex:1">${esc(TP.laboratoriya[k]||k)}<input type="number" step="any" data-tzlab="${k}" value="${A(TZ.lab[k]??'')}"></label>`).join('')}</div>`:''}
        ${dq.b.map(k=>`<label style="flex-direction:row;align-items:center;gap:6px;margin-top:4px"><input type="checkbox" data-tzb="${k}" ${TZ.belgi[k]?'checked':''} style="width:auto">${esc(TP.belgilar[k]||k)}</label>`).join('')}
        ${dq.q.length?`<div style="margin-top:6px;font-weight:600">${no?'Ёки ташхис асоси (шифокор хулосаси):':'Ташхис асоси:'}</div>${dq.q.map(k=>yn(k)).join('')}`:''}
      </${tag}>`}).join('')}
    <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:10px;align-items:flex-end">
      <label style="flex:3;min-width:200px">+ Бошқа ташхис (қўлда)<input id="tzDxT" placeholder="масалан: Диабетик дистал полинейропатия"></label>
      <label style="flex:1;min-width:90px">МКБ<input id="tzDxI" placeholder="E11.4"></label>
      <button type="button" id="tzDxAdd">Қўшиш</button></div></div>`);
  // 4. Даволаш
  o.push(`<div class="sec"><h3>4. Даволаш</h3><div class="hint">Ҳар бир қатор бланкага шундай чиқади. Ўзгартириш мумкин: биринчи майдон — қандай ичилади, иккинчиси — муддат.</div>${p.rows.map(r=>{const d=DR[r.dori]||{};const tag=r.tomchi?'томчи/укол':r.asosiy?'асосий':r.qolda?'шифокор':'протокол';
      return `<div class="drug" style="display:flex;gap:10px;align-items:flex-start"><input type="checkbox" checked data-tzoff="${A(r.key)}" style="width:auto;margin-top:4px"><div style="flex:1;min-width:0">
        <b>${esc(r.inn)}${r.savdo?' ('+esc(r.savdo)+')':''}</b>${d.bad?'<span class="bad">БАД</span>':''}${r.nega?` <i style="color:var(--muted)">— ${esc(r.nega)}</i>`:''}
        <div style="display:flex;gap:6px;margin-top:4px;flex-wrap:wrap"><textarea data-tzey="${A(r.key)}" rows="${Math.min(4,Math.max(2,Math.ceil((r.y||'').length/70)+((r.y||'').split('\n').length-1)))}" style="flex:3;min-width:220px">${esc(r.y)}</textarea><input data-tzem="${A(r.key)}" value="${A(r.m)}" placeholder="муддат" style="flex:1;min-width:110px"></div>
      </div><span class="pill" style="white-space:nowrap">${esc(tag)}</span></div>`}).join('')}
    ${p.ochiq.filter(d=>!TZ.on[d.dori]&&!p.rows.some(r=>r.dori===d.dori)).map(r=>`<div class="drug" style="display:flex;gap:10px;align-items:flex-start;opacity:.55"><input type="checkbox" data-tzon="${r.dori}" style="width:auto;margin-top:4px"><div style="flex:1">${esc(r.nomi)}<div class="how">${esc(r.holat)}${r.holat==='маълумот етишмайди'?' — таҳлил киритилмаган':''}</div></div><span class="pill">ёзилмайди</span></div>`).join('')}
    <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:10px">
      <select id="tzTom" style="width:auto"><option value="">+ Томчи / укол</option>${TP.tomchi_shablonlari.map(t=>`<option value="${t.id}">${esc(t.nomi||t.tugma)}</option>`).join('')}</select>
      <select id="tzBad" style="width:auto"><option value="">+ БАД</option>${TP.bad_bloki.filter(id=>sexOk(id,c)).map(id=>`<option value="${id}">${esc(DR[id]?.nomi||id)}</option>`).join('')}</select>
      <select id="tzAny" style="width:auto;max-width:260px"><option value="">+ Базадан дори</option>${TD.dorilar.filter(d=>!d.bad&&sexOk(d.id,c)).map(d=>`<option value="${d.id}">${esc(d.nomi)}</option>`).join('')}</select>
    </div></div>`);
  const red=p.W.filter(w=>w.daraja==='red'),amb=p.W.filter(w=>w.daraja!=='red');
  o.push(`<div class="sec"><h3>5. Текширув</h3>${!p.W.length?'<div class="al" style="background:var(--brand-soft);color:var(--brand)">✓ Хато топилмади</div>':''}
    ${red.map(w=>`<div class="al red">⚠ <span>${esc(w.matn)}</span></div>`).join('')}
    ${amb.map(w=>`<div class="al amber">• <span>${esc(w.matn)}</span> ${TZ.ack[w.matn]?'<b>✓ кўрилди</b>':`<button type="button" data-tzack="${A(w.matn)}" style="margin-left:6px">Кўрдим</button>`}</div>`).join('')}</div>`);
  const block=!p.tashxislar.length&&!TZ.dx.length?'камида битта ташхис керак':red.length?'қизил огоҳлантиришни ҳал қилинг':amb.some(w=>!TZ.ack[w.matn])?'сариқ огоҳлантиришларга «Кўрдим» босинг':'';
  o.push(`<div class="actions"><button type="button" class="primary" id="tzGo" ${block?'disabled':''}>Бланкага ўтказиш</button><button type="button" id="tzAi">Сунъий интеллект билан излаш</button><span class="hint">${block?'Бланка учун: '+block:''}</span></div>`);
  $('#out').innerHTML=o.join('');bind();
}
const isAsos=t=>TP.protokollar.some(q=>q.id===t.protokol&&q.tashxislar.some(x=>x.shifokor_asosi&&x.matn===t.matn&&TZ.qolda[x.shart.qolda]));
const sexOk=(id,c)=>!(c.jins==='erkak'&&ONLY_F.includes(id))&&!(c.jins==='ayol'&&ONLY_M.includes(id))&&!(c.jins==='erkak'&&/Аёллар/.test((DR[id]||{}).guruh||'')&&id!=='spironolactone'&&id!=='dhea'&&id!=='myo_inositol')&&!(c.jins==='ayol'&&/Эркаклар/.test((DR[id]||{}).guruh||'')&&id!=='l_arginine');
function yn(k){return `<div style="display:flex;align-items:center;gap:6px;margin-top:6px"><span style="flex:1">${esc(k)}</span><button type="button" data-tzq="${A(k)}" data-v="1" style="${TZ.qolda[k]===true?'background:var(--brand);color:#fff':''}">Ҳа</button><button type="button" data-tzq="${A(k)}" data-v="0" style="${TZ.qolda[k]===false?'background:var(--line)':''}">Йўқ</button></div>`}
function bind(){
  const q=s=>document.querySelectorAll(s);
  q('[data-tzp]').forEach(b=>b.onclick=()=>{const id=b.dataset.tzp;TZ.sel=TZ.sel.includes(id)?TZ.sel.filter(x=>x!==id):[...TZ.sel,id];draw()});
  q('[data-tzb]').forEach(b=>b.onchange=()=>{TZ.belgi[b.dataset.tzb]=b.checked;draw()});
  q('[data-tzq]').forEach(b=>b.onclick=()=>{TZ.qolda[b.dataset.tzq]=b.dataset.v==='1';draw()});
  q('[data-tzlab]').forEach(b=>b.onchange=()=>{TZ.lab[b.dataset.tzlab]=b.value;draw()});
  q('[data-tzey]').forEach(b=>b.onchange=()=>{const k=b.dataset.tzey;TZ.edit[k]={...(TZ.edit[k]||{}),y:b.value};draw()});
  q('[data-tzem]').forEach(b=>b.onchange=()=>{const k=b.dataset.tzem;TZ.edit[k]={...(TZ.edit[k]||{}),m:b.value};draw()});
  q('[data-tzdxdel]').forEach(b=>b.onclick=()=>{TZ.dx.splice(+b.dataset.tzdxdel,1);draw()});
  q('[data-tzoff]').forEach(b=>b.onchange=()=>{const k=b.dataset.tzoff;
    if(k.startsWith('t:'))TZ.tomchi=TZ.tomchi.filter(x=>x!==k.slice(2));
    else if(TZ.extra.includes(k))TZ.extra=TZ.extra.filter(x=>x!==k);else if(TZ.on[k])delete TZ.on[k];else TZ.off[k]=true;draw()});
  q('[data-tzon]').forEach(b=>b.onchange=()=>{TZ.on[b.dataset.tzon]=true;draw()});
  q('[data-tzack]').forEach(b=>b.onclick=()=>{TZ.ack[b.dataset.tzack]=true;draw()});
  const s=(id,fn)=>{const e=$('#'+id);if(e)e.onchange=()=>{if(e.value)fn(e.value);draw()}};
  s('tzTom',v=>{if(!TZ.tomchi.includes(v))TZ.tomchi.push(v)});s('tzBad',v=>{if(!TZ.extra.includes(v))TZ.extra.push(v)});s('tzAny',v=>{delete TZ.off[v];if(!TZ.extra.includes(v))TZ.extra.push(v)});
  const da=$('#tzDxAdd');if(da)da.onclick=()=>{const t=$('#tzDxT').value.trim(),i=$('#tzDxI').value.trim();if(t){TZ.dx.push({t,icd:i});draw()}};
  const g=$('#tzGo');if(g)g.onclick=toBlank;const a=$('#tzAi');if(a)a.onclick=()=>generate();
}
function missingForDrugs(p,c){const out=new Set();
  TP.protokollar.filter(q=>TZ.sel.includes(q.id)).forEach(q=>q.dorilar.forEach(d=>{if(p.ochiq.some(o=>o.dori===d.dori&&o.holat==='маълумот етишмайди'))T.missingLabs([d.shart],c).forEach(k=>out.add(TP.laboratoriya[k]||k))}));
  return [...out].filter(x=>!/ҳисобланади/.test(x))}
function toBlank(){
  const p=TZ.plan;if(!p)return;const c=p.c;
  const dx=[...p.tashxislar].sort((a,b)=>ORD.indexOf(a.protokol)-ORD.indexOf(b.protokol)).map(t=>({t:t.matn,icd:t.mkb}));
  const extra=TZ.dx.map(x=>({t:x.t,icd:x.icd}));const all=[...dx,...extra];
  const self=/semaglutide|tirzepatide|insulin|nebido|testosterone|hcg/;
  R={rejim:'Тезкор — Гормоник протокол',asosiy:all[0]||{t:'',icd:''},asorat:[],yondosh:all.slice(1),
    dori:p.rows.map(r=>{const d=DR[r.dori]||{};
      return {tur:r.tomchi?(/вена|томчи/i.test(r.y)?'томчи':'укол'):self.test(r.dori)?'уйда (тери остига/м/о)':'',
        inn:r.inn,savdo:r.savdo||'',doza:'',qanday:r.y,muddat:r.m,nima:r.nega||'',bad:!!d.bad}}),
    ogoh:p.W.filter(w=>w.daraja!=='red').map(w=>w.matn),nazorat:'',
    korik:(()=>{const d=new Date();d.setMonth(d.getMonth()+(parseInt(val('period'))||2));return d.toLocaleDateString('ru-RU')})(),xavf:[],
    kerak:missingForDrugs(p,c).map(x=>x+' — натижаси йўқ, шартли дори учун керак'),tezkor:true};
  try{if(window.buildNazorat)R.nazorat=window.buildNazorat(R)}catch(e){}
  render();$('#out').insertAdjacentHTML('afterbegin','<div class="note">⚡ Тезкор протоколи бўйича тузилди. Word бланка тугмаси фаол.</div>');
  tezMeta(TZ,p,TP,DR);
}
window.tezkorOpen=function(){reset();if(!init()){draw();return}const c=ctx();TZ.sel=[...suggest(c)].filter(id=>protoOk(TP.protokollar.find(p=>p.id===id),c));draw();$('#out').scrollIntoView({behavior:'smooth',block:'start'})};
// Сунъий интеллект режимига умумий текширув (қўпол хатолар)
window.tezkorCheckAI=function(r){try{if(!r||r.tezkor||!init())return r;const dx=[r.asosiy,...(r.asorat||[]),...(r.yondosh||[])].filter(x=>x&&x.t).map(x=>({matn:x.t,mkb:x.icd||''}));
  const W=T.checkGlobal({tashxislar:dx,dorilar:(r.dori||[]).map(d=>({nomi:(d.inn||'')+' '+(d.savdo||'')}))},ctx(),{});
  if(W.length)r.ogoh=[...W.map(w=>(w.daraja==='red'?'⛔ ':'')+w.matn),...(r.ogoh||[])];}catch(e){}return r};
})();

$('#tez').onclick=async()=>{if(!(await tezLoad())){$('#out').innerHTML=`<div class="err">Тезкор файллари юкланмади: ${esc(TEZ_ERR||'номаълум сабаб')}. Бир неча сониядан кейин қайта босинг.</div>`;return}window.tezkorOpen()};
tezLoad();
/* ===== ЭСЛАТМА v2 — тасдиқланган жумлалардан (сунъий интеллект ёзмайди) =====
   Бланкадаги дори қаторида ёзилган нарса (доза, вақт, овқатга нисбатан) бу ерда ТАКРОРЛАНМАЙДИ.
   Эслатма — беморга дорилар ўртасидаги хавфсизлик, ўзини назорат, овқат, ҳаракат, хавф белгилари ва кўрик. */
(function(){
const N=k=>{try{return typeof num==='function'?num(k):null}catch(e){return null}};
const V=k=>{try{return typeof val==='function'?(val(k)||''):''}catch(e){return ''}};
const f=x=>String(x).replace('.',',');

// ---------- 1. Касаллик оддий тилда (энг кўпи 2 та) ----------
const TUSH=[
 {re:/E1[01]|қандли диабет/i,t:'2-тур диабет — организм инсулинни яхши ишлата олмайди ва қонда қанд ошади. Қанд мақсадда турса, кўз, буйрак, оёқ ва юрак асоратларининг олди олинади.'},
 {re:/E27|Аддисон|буйрак усти етишм/i,t:'Буйрак усти бези кортизол гормонини ишлаб чиқармаяпти. Таблетка шу гормонни ўрнини босади — у ҳаётий зарур, бир кун ҳам қолдириб бўлмайди.'},
 {re:/E05|тиреотокс|Грейвс/i,t:'Қалқонсимон без гормони ортиқча — шунинг учун юрак тез уради, вазн тушади, асабийлик бўлади. Дори гормонни нормага туширади; давони ўзингизча тўхтатманг.'},
 {re:/E06|E03|E89\.0|гипотиреоз|АИТ|тиреоидит/i,t:'Қалқонсимон без етарли гормон ишлаб чиқармаяпти (кўпинча иммунитет таъсирида). Етишмаган гормон таблетка билан тўлдирилади ва ҳолсизлик, семириш, шиш аста ўтади.'},
 {re:/E28\.2|ПКОС|поликистоз/i,t:'ПКОС — тухумдон ва гормонлар мувозанати бузилган ҳолат. Вазн ва инсулинни назорат қилиш ҳайзни ва тухум ҳужайра етилишини тиклайди.'},
 {re:/E29|E23\.0|гипогонад/i,t:'Тестостерон етишмаяпти — бу куч, кайфият, жинсий фаолият ва суякка таъсир қилади. Даво вақтида қон таҳлиллари билан мунтазам назорат шарт.'},
 {re:/N95|E89\.4|E28\.3|климак|менопауз/i,t:'Тухумдон гормонлари табиий равишда камайган. Қизиб кетиш, уйқусизлик даволанади; энди суяк ва юракни ҳимоя қилиш муҳим.'},
 {re:/E88|R73|инсулинорез|предиабет|метаболик синдром/i,t:'Ҳужайралар инсулинни ёмон сезяпти — бу диабетдан олдинги босқич. Вазн, овқат тартиби ва ҳаракат билан тўлиқ ортга қайтади.'},
 {re:/E66|семизлик|ортиқча вазн/i,t:'Ортиқча ёғ қанд, босим, жигар ва бўғимларга юк беради. Вазннинг 5–10 фоизини ташлаш бу хавфни сезиларли камайтиради.'},
 {re:/E78|K76|дислипид|холестерин|жигар стеатоз/i,t:'Қонда ёғ (холестерин) юқори ва жигарда ёғ йиғилган. Овқат ва дори билан туширилса, инфаркт ва инсульт хавфи камаяди, жигар тикланади.'},
 {re:/D50|E61|D64|анемия|темир танқ/i,t:'Организмда темир заҳираси кам — шундан ҳолсизлик, соч тўкилиши, бош айланиши. Заҳира 3–6 ойда тўлади, шунинг учун давони эрта тўхтатманг.'},
 {re:/F45|F41|вегетатив|хавотир/i,t:'Асаб тизими ортиқча таранг ишлаяпти — юрак уриши, терлаш, хавотир шундан. Режим, уйқу ва дори билан белгилар аста камаяди.'},
 {re:/E55|D витамин/i,t:'D витамин кам — бу суяк, мушак ва иммунитетга таъсир қилади. 3 ойда тўлдирилади.'},
];

// ---------- 2. Дори хавфсизлиги (бланкада ёзилмаган нарсалар) ----------
// t(nomlar) — мос келган дорилар номи билан. Бир қоида бир неча дорини бирлаштиради.
const DORI=[
 {re:/дапаглифлоз|эмпаглифлоз|форсига|дапига|джардинс|метформин|глюкофаж|сиофор/i,t:n=>`Қусиш, ич кетиш ёки иситма бўлиб овқат ея олмасангиз — ${n}ни ўша кунлари ичманг, сувни кўп ичинг ва қўнғироқ қилинг.`},
 {re:/инсулин|лантус|туджео|тресиба|новорапид|соликва|гликлазид|диабетон|глимепирид|амарил/i,t:()=>`Тер босиб, қўл қалтираса ва бош айланса — бу қанд тушиши: дарҳол 2 қошиқ шакар ёки бир стакан ширин шарбат ичинг, 15 дақиқадан кейин қандни ўлчанг.`},
 {re:/гидрокортизон|кортеф|преднизолон/i,t:()=>`Иситма ёки оғир шамоллашда гидрокортизон дозасини 2 баравар оширинг (3 кунгача). Қуссангиз ёки ич кетса — дарҳол шифохонага боринг.`},
 {re:/гидрокортизон|кортеф|преднизолон|флудрокорт/i,t:()=>`Ёнингизда «Менда буйрак усти етишмовчилиги бор, гидрокортизон ичаман» деган ёзувни олиб юринг.`},
 {re:/тиамазол|тирозол|мерказолил/i,t:()=>`Иситма ва томоқ оғриғи бўлса — Тирозолни тўхтатинг ва шу куни умумий қон таҳлили топширинг.`},
 {re:/семаглут|оземпик|орсема|семавик|велгия|квинсента|тирзепатид|мунджаро/i,when:c=>c.ayol&&c.yosh>=16&&c.yosh<=48,t:()=>`Укол даврида ҳомиладор бўлмаслик чорасини кўринг. Фарзанд режаси бўлса, 2 ой олдин айтинг.`},
 {re:/спиронолактон|верошпирон/i,when:c=>c.ayol&&c.yosh<=48,t:()=>`Верошпирон ичаётганда ҳомиладор бўлиш мумкин эмас — ишончли ҳимоя керак.`},
 {re:/левотирокс|эутирокс|тироксин/i,need:/мальтофер|сорбифер|темир|тотема|ферлатум|кальций|магне|магний|рух|цинк/i,t:()=>`Темир, кальций, магний ва рухни Эутироксдан камида 4 соат кейин ичинг — бирга ичилса Эутирокс сўрилмайди.`},
 {re:/дапаглифлоз|эмпаглифлоз|форсига|дапига|джардинс/i,t:n=>`${n} ичаётганда кунига 1,5–2 литр сув ичинг ва ҳар куни жинсий аъзо гигиенасига эътибор беринг.`},
 {re:/семаглут|оземпик|орсема|семавик|велгия|квинсента|тирзепатид|мунджаро/i,t:()=>`Кўнгил айниса — кам-кам ва секин овқатланинг, ёғли овқатни камайтиринг, тўйгач тўхтанг. Одатда 2–3 ҳафтада ўтади.`},
 {re:/дулоксетин|друаликс|габапентин|прегабалин/i,t:n=>`${n}ни бирдан тўхтатманг ва у билан алкоголь ичманг.`},
 {re:/статин|аторва|розува|торвакард|крестор/i,need:/./,t:()=>`Статин ичаётганда грейпфрут ва унинг шарбатини истеъмол қилманг.`},
 {re:/лизиноприл|диротон|эналаприл|лозартан|валсартан|телмисартан|периндоприл|спиронолактон|верошпирон/i,t:()=>`Калийли туз ўрнини босувчи ва калий БАДларини ичманг. Оғриққа диклофенак ва ибупрофен эмас, парацетамол ичинг.`},
 {re:/ацетилсалицил|аспирин|тромбопол|кардиомагнил/i,t:()=>`Аспирин ичаётганда оғриққа ибупрофен ва диклофенак ичманг — ошқозондан қон кетиш хавфи ошади.`},
 {re:/тадалафил|сиалис|силденафил/i,t:()=>`Тадалафил ичган куни нитроглицерин ва нитрат дори ичманг — босим кескин тушади.`},
 {re:/тофизопам|грандаксин|гидроксизин|атаракс|флувоксамин|феварин|эсциталопрам|медалопрам|пароксетин|рексетин/i,t:()=>`Бу дорилар билан алкоголь ичманг. Биринчи ҳафтада машина ҳайдашда эҳтиёт бўлинг.`},
 {re:/мальтофер|сорбифер|темир|тотема|ферлатум/i,t:()=>`Темир ахлатни қора рангга бўяйди — бу хавфсиз.`},
 {re:/эстрадиол|ланцетто|дивигель|фемостон|прогестерон|утрожестан/i,t:()=>`Узоқ сафар ва операция олдидан гормон ичаётганингизни айтинг — тромб хавфи бор.`},
 {low:true,re:/семаглут|оземпик|орсема|семавик|инсулин|лантус|соликва|тирзепатид|мунджаро/i,t:()=>`Ишлатилмаган ручкани музлатгичда (+2…+8 °C) сақланг, музлатманг. Укол кунини телефонга эслатма қилиб қўйинг.`},
 {low:true,re:/небидо|омнадрен|тестостерон/i,t:()=>`Укол кунини телефонга эслатма қилиб қўйинг — кечиктирманг.`},
];
const TASHXIS=[
 {re:/E11\.[4-7]|нейропат|товон|ангиопат/i,t:()=>`Ҳар куни кечқурун оёғингизни кўздан кечиринг. Ялангоёқ юрманг, иссиқ сув ва грелка ишлатманг.`},
 {re:/E28\.2|ПКОС/i,t:()=>`Ҳайз кунларини телефон календарига белгиланг — кейинги кўрикда керак.`},
 {re:/E06|E05|АИТ|тиреоидит|тиреотокс/i,t:()=>`Йодли дори, йодли БАД ва денгиз карами ичманг.`},
 {re:/E05\.0|Грейвс/i,t:()=>`Чекманг — чекиш кўз асоратини кучайтиради.`},
 {re:/N18|ХБК|буйрак етишмовч|нефропат/i,t:()=>`Оғриқ учун диклофенак ва ибупрофен ичманг — парацетамол мумкин. Ҳар қандай янги дорини шифокордан сўранг.`},
 {re:/E23\.0|E29|гипогонад/i,t:()=>`Уйқуда хуррак ва нафас тўхташи бўлса, айтинг — даволашга таъсир қилади.`},
 {re:/N95|E89\.4|E28\.3|климак|менопауз/i,t:()=>`Йилда 1 марта сут бези УЗИ (40 ёшдан кейин маммография) ва гинеколог кўриги.`},
 {re:/F45|F41|вегетатив|хавотир/i,t:()=>`Хуруж пайтида секин нафас олинг: 4 сонияда олиб, 6 сонияда чиқаринг — 2–3 дақиқада тинчланади.`},
 {re:/F45|F41|вегетатив|хавотир/i,t:()=>`Ҳар куни бир вақтда ётиб, бир вақтда туринг; ётишдан 1 соат олдин телефонни қўйинг.`},
];
const UMUMIY=[`Дориларни ўзингизча тўхтатманг ва дозасини ўзгартирманг — савол бўлса қўнғироқ қилинг.`];

// ---------- 3. Хавф белгилари — дарҳол қўнғироқ ----------
const XAVF=[
 {dori:/семаглут|оземпик|орсема|семавик|тирзепатид|мунджаро/i,t:'қорин кучли оғриб белга урса ва қусиш бўлса (уколни тўхтатинг)'},
 {dori:/дапаглифлоз|эмпаглифлоз|форсига|дапига|джардинс/i,t:'қусиш, қорин оғриғи, кучли ҳолсизлик ва тез нафас (қанд нормал бўлса ҳам)'},
 {dx:/E1[01]|қандли диабет/i,t:'қанд 16 дан юқори ёки 4 дан паст бўлиб тушмаса'},
 {dx:/E11\.[4-7]|нейропат|товон|ангиопат/i,t:'оёқда яра, ёриқ, қизариш ёки қорайиш'},
 {dori:/тиамазол|тирозол/i,t:'иситма ва томоқ оғриғи, кўз ёки тери сарғайиши'},
 {dx:/E05|тиреотокс/i,t:'юрак тинч ҳолатда 120 дан тез урса'},
 {dx:/E27|Аддисон|буйрак усти етишм/i,t:'қусиш, ич кетиш, кучли ҳолсизлик, бош айланиши — шифохонага'},
 {dori:/небидо|омнадрен|тестостерон|эстрадиол|ланцетто|фемостон/i,t:'бир оёқ шишиб оғриса ёки нафас қисилса'},
 {dori:/статин|аторва|розува/i,t:'сабабсиз кучли мушак оғриғи ва сийдик қорайиши'},
 {dori:/лизиноприл|диротон|эналаприл|периндоприл/i,t:'лаб, тил ёки юз шишиши'},
 {dori:/ацетилсалицил|аспирин|тромбопол/i,t:'қора ахлат ёки қонли қусиш'},
 {dx:/I1[0-5]|гипертен/i,t:'босим 180/110 дан юқори, кучли бош оғриғи ёки кўкрак оғриғи'},
 {dx:/N95|климак|менопауз/i,t:'менопаузадан кейин кутилмаган қон келиши'},
 {dx:/D50|D64|анемия/i,t:'ҳушдан кетиш ёки ахлатда қон'},
];

// ---------- 4. Овқат: кўпроқ / камроқ / мумкин эмас ----------
const OVQAT=[
 {re:/E1[01]|E88|R73|инсулинорез|предиабет|ПКОС|E28\.2/i,k:['ҳар овқатда ярим ликопча сабзавот','ловия, мош, нўхат','тухум, балиқ, товуқ'],m:['нон кунига 2 бўлак (қора нон)','гуруч, макарон, картошка — ярим коса','мева кунига 2 та (олма, нок)'],y:['шакар, ширинлик, шарбат, газли ичимлик','оқ нон билан ширин чой','қовун-тарвуз оч қоринга']},
 {re:/E66|семизлик|ортиқча вазн/i,k:['сабзавот ва кўкат','оқсил ҳар овқатда (гўшт, балиқ, тухум, творог)','сув кунига 1,5–2 литр'],m:['ёғ (овқатга 1 ош қошиқдан кўп эмас)','порция — 1 ликопча, қўшимчасиз'],y:['20:00 дан кейин овқат','фаст-фуд, чипс, газли ичимлик']},
 {re:/E03|E06|E89\.0|гипотиреоз|АИТ|тиреоидит/i,k:['балиқ, тухум, мол гўшти ҳафтада 3–4 марта'],m:['соя маҳсулотлари'],y:['йодли БАД ва денгиз карами']},
 {re:/E05|тиреотокс/i,k:['сут, қатиқ, творог ҳар куни','вазн тушаётган бўлса — тўйимли овқат 4–5 маҳал'],m:['кофе ва кучли чой'],y:['энергетик ичимлик','йодли туз кўп, денгиз маҳсулотлари']},
 {re:/D50|D64|E61|анемия|темир танқ/i,k:['мол гўшти ва жигар ҳафтада 3 марта','гўштли овқат билан помидор, қалампир, лимон'],m:['чой ва кофе — овқатдан 1 соат кейин'],y:[]},
 {re:/E78|K76|дислипид|холестерин|жигар/i,k:['балиқ ҳафтада 2 марта','зайтун ёки пахта ёғи (оз миқдорда)','сули бўтқаси, сабзавот'],m:['қизил гўшт, ёғли гўшт'],y:['думба ёғи, сариёғ, қовурилган овқат','алкоголь']},
 {re:/N18|ХБК/i,k:[],m:['туз — кунига ярим чой қошиқ','гўшт — кунига бир кафт'],y:['тузлама, консерва, кола']},
 {re:/E27|Аддисон|буйрак усти етишм/i,k:['туз — чекламанг, иссиқ кунда сув ва туз кўпроқ'],m:[],y:['нонуштани қолдириш','узоқ оч юриш']},
 {re:/N95|E89\.4|E28\.3|климак|менопауз/i,k:['сут, қатиқ, творог ҳар куни — суяк учун'],m:['кофе ва аччиқ овқат — қизиб кетишни кучайтиради'],y:['алкоголь']},
 {re:/F45|F41|вегетатив|хавотир/i,k:[],m:['кофе ва кучли чой — кунига 1 пиёла'],y:['энергетик ичимлик']},
 {re:/E29|E23\.0|гипогонад/i,k:['оқсил: гўшт, тухум, ёнғоқ'],m:[],y:['алкоголь ва пиво']},
 {re:/E55|D витамин/i,k:['балиқ ва тухум сариғи'],m:[],y:[]},
];

// ---------- 5. Назорат таҳлиллари (бланкадаги «Назорат» ва кўрик учун) ----------
// p — ойда (0 = ҳар кўрикда, 1.5 = 6–8 ҳафта, 12 = йилда)
const NAZ=[
 {dx:/E1[01]|қандли диабет/i,t:'HbA1c',p:3},
 {dx:/E1[01]|қандли диабет/i,t:'креатинин ва сийдикда альбумин/креатинин',p:12},
 {dx:/E1[01]|қандли диабет/i,t:'кўз туби (окулист)',p:12},
 {dx:/E1[01]|қандли диабет/i,t:'липидлар',p:12},
 {dx:/E1[01]|қандли диабет/i,t:'оёқ кўриги',p:0},
 {dori:/метформин|глюкофаж/i,t:'B12',p:12},
 {dx:/E88|R73|инсулинорез|предиабет|E28\.2|ПКОС/i,t:'HbA1c, қанд ва инсулин',p:3},
 {dx:/E66|семизлик|ортиқча вазн/i,t:'вазн ва бел айланаси',p:0},
 {dori:/лизиноприл|диротон|эналаприл|лозартан|валсартан|периндоприл|спиронолактон|верошпирон/i,t:'калий ва креатинин',p:1},
 {dori:/статин|аторва|розува/i,t:'липидлар ва АЛТ',p:1.5},
 {dx:/E78|K76|дислипид|холестерин/i,t:'липидлар, АЛТ, АСТ',p:1.5},
 {dx:/K76|жигар стеатоз/i,t:'жигар УЗИ',p:6},
 {dori:/левотирокс|эутирокс/i,t:'ТТГ',p:1.5},
 {dx:/E06|АИТ|тиреоидит/i,nodori:/левотирокс|эутирокс/i,t:'ТТГ',p:6},
 {dori:/тиамазол|тирозол/i,t:'ТТГ, эркин Т4, умумий қон таҳлили',p:1},
 {dori:/холекальциф|D3|витамин D/i,t:'D витамин (25-OH-D)',p:3},
 {dx:/D50|D64|E61|анемия|темир танқ/i,t:'умумий қон таҳлили ва ферритин',p:2},
 {dori:/небидо|омнадрен|тестостерон/i,t:'тестостерон, гематокрит, ПСА',p:3},
 {dori:/эстрадиол|ланцетто|фемостон/i,t:'сут бези УЗИ ва гинеколог',p:12},
 {dx:/E27|Аддисон/i,t:'калий, натрий, босим',p:0},
 {dx:/E28\.2|ПКОС/i,t:'ЛГ, ФСГ, тестостерон, кичик тос УЗИ',p:6},
];
const PER={0:'Ҳар кўрикда',1:'1 ойда',1.5:'6–8 ҳафтада',2:'2 ойда',3:'3 ойда',6:'6 ойда',12:'Йилда 1 марта'};

function ctx(r){
  const all=[r.asosiy,...(r.asorat||[]),...(r.yondosh||[])].filter(x=>x&&x.t);
  const dx=all.map(x=>x.t+' '+(x.icd||'')).join(' | ');
  const sx=V('sex');const dori=(r.dori||[]).filter(d=>!d.bad);
  return {dx,all,ayol:sx==='аёл',erkak:sx==='эркак',yosh:(typeof ageNow==='function'?ageNow():null)||0,dori,
    dtext:dori.map(d=>(d.inn||'')+' '+(d.savdo||'')).join(' | ')};
}
const short=d=>((d.savdo||d.inn||'').split(/[,(]/)[0].replace(/\s+(ХР|XR|MR|форте|Лонг)(?=\s|$).*$/i,'').replace(/\s*\d[\d,.\s]*(мг|мкг|МЕ|ЕД)?\s*$/i,'').trim());
const joinN=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' ва '+a[a.length-1];
function test(q,c){if(q.dx&&!q.dx.test(c.dx))return false;if(q.dori&&!q.dori.test(c.dtext))return false;if(q.nodori&&q.nodori.test(c.dtext))return false;return true}

function about(c){const out=[];const first=c.all[0]?c.all[0].t+' '+(c.all[0].icd||''):'';
  const m1=TUSH.find(q=>q.re.test(first));if(m1)out.push(m1.t);
  for(const q of TUSH){if(out.length>=2)break;if(!out.includes(q.t)&&q.re.test(c.dx))out.push(q.t)}return out}
function goals(c){const g=[];
  const a=N('hba1c'),tgt=(c.yosh>=70?7.5:7);if(a&&/E1[01]|диабет|E88|R73|инсулинорез/i.test(c.dx)&&a>(/E1[01]|диабет/i.test(c.dx)?tgt:5.7))g.push(`HbA1c ${f(a)}% → ${/E1[01]|диабет/i.test(c.dx)?f(tgt)+'% дан паст':'5,7% дан паст'}`);
  const w=N('weight'),h=N('height');if(w&&h&&w/Math.pow(h/100,2)>=27)g.push(`вазн ${f(w)} → ${Math.round(w*0.95)} кг (3 ойда)`);
  const bp=V('bp').match(/(\d{2,3})\s*\/\s*(\d{2,3})/);if(bp&&(+bp[1]>=135||+bp[2]>=85))g.push(`босим ${bp[1]}/${bp[2]} → 130/80 дан паст`);
  const hb=N('hb'),hn=c.ayol?120:130;if(hb&&hb<hn)g.push(`гемоглобин ${f(hb)} → ${hn} дан юқори`);
  const t=N('tsh');if(t&&(t>4||t<0.3)&&/E0[0-7]|E89\.0|тиреоид|гипотиреоз|тиреотокс/i.test(c.dx))g.push(`ТТГ ${f(t)} → 0,5–2,5`);
  const l=N('ldl'),lt=/E1[01]|диабет/i.test(c.dx)?1.8:3;if(l&&l>lt&&/E78|K76|E1[01]|холестерин|диабет/i.test(c.dx))g.push(`ЛПНП ${f(l)} → ${f(lt)} дан паст`);
  const v=N('vitd');if(v&&v<30)g.push(`D витамин ${f(v)} → 30–70`);
  return g.slice(0,4)}
function selfcheck(c){const s=[];
  if(/E1[01]|қандли диабет/i.test(c.dx)){
    if(/инсулин|лантус|туджео|тресиба|соликва/i.test(c.dtext))s.push('қанд — ҳар куни эрталаб оч қоринга ва кечки овқатдан олдин');
    else if(/гликлазид|диабетон|глимепирид|амарил/i.test(c.dtext))s.push('қанд — ҳафтада 3 марта эрталаб оч қоринга ва ўзингизни ёмон ҳис қилганда');
    else s.push('қанд — ҳафтада 2 марта: эрталаб оч қоринга ва овқатдан 2 соат кейин');
    s.push('мақсад: оч қоринга 4,4–7,0, овқатдан 2 соат кейин 10 дан паст')}
  if(/E66|семизлик|ортиқча вазн/i.test(c.dx)||/семаглут|тирзепатид|мунджаро|оземпик|орсема/i.test(c.dtext))s.push('вазн — ҳафтада 1 марта, эрталаб оч қоринга, бир хил тарозида');
  if(/I1[0-5]|гипертен|E27|Аддисон/i.test(c.dx)||/лизиноприл|диротон|эналаприл|лозартан|периндоприл|амлодипин|пропранолол|анаприлин/i.test(c.dtext))s.push('босим ва пульс — ҳар куни эрталаб');
  else if(/E05|тиреотокс/i.test(c.dx))s.push('пульс — ҳар куни эрталаб (мақсад 60–90)');
  return s}
function rules(c){
  const out=[];
  const pick=low=>{for(const q of DORI){if(!!q.low!==low)continue;const ds=c.dori.filter(x=>q.re.test((x.inn||'')+' '+(x.savdo||'')));
    if(!ds.length)continue;if(q.when&&!q.when(c))continue;if(q.need&&!q.need.test(c.dtext))continue;
    const s=q.t(joinN([...new Set(ds.map(short))]));if(!out.includes(s))out.push(s)}};
  pick(false);
  for(const q of TASHXIS)if(q.re.test(c.dx)){const s=q.t();if(!out.includes(s))out.push(s)}
  pick(true);
  for(const x of UMUMIY)if(out.length<5&&!out.includes(x))out.push(x);
  return out.slice(0,6)}
function danger(c){const o=[];for(const q of XAVF)if(test(q,c)&&!o.includes(q.t))o.push(q.t);
  if(!o.length)o.push('кўкрак оғриғи, ҳушдан кетиш, қўл-оёқ кучсизланиши');return o.slice(0,5)}
function food(c){const first=c.all[0]?c.all[0].t+' '+(c.all[0].icd||''):'';
  const hit=[...OVQAT.filter(q=>q.re.test(first)),...OVQAT.filter(q=>!q.re.test(first)&&q.re.test(c.dx))];
  const KW=['сабзавот','нон','сув','гўшт','балиқ','тухум','сут','кофе','чой','алкоголь','ширинлик','туз','ёғ','мева','шакар'];
  const same=(a,b)=>KW.some(w=>a.includes(w)&&b.includes(w))||a.split(/[ ,(]/)[0]===b.split(/[ ,(]/)[0];
  const used=[];const take=(key,max)=>{const u=[];hit.forEach(q=>q[key].forEach(x=>{if(u.length<max&&!u.some(y=>same(y,x))&&!used.some(y=>same(y,x)))u.push(x)}));used.push(...u);return u};
  if(!hit.length)return {k:['ҳар овқатда ярим ликопча сабзавот','сув кунига 1,5–2 литр'],m:['ширинлик ва нон'],y:['газли ичимлик']};
  return {k:take('k',4),m:take('m',3),y:take('y',3)}}
function move(c){const ins=/инсулин|лантус|соликва|гликлазид|диабетон|глимепирид/i.test(c.dtext)?' Машқдан олдин қандни ўлчанг, ёнингизда ширинлик бўлсин.':'';
  if(/товон|E11\.5/i.test(c.dx))return 'Оёқдаги яра битгунча юриш ўрнига ўтириб қўл ва елка машқлари.';
  if(/E05|тиреотокс/i.test(c.dx))return 'Гормон нормага келгунча оғир спорт ва югуриш йўқ — фақат секин юриш.';
  if(/E27|Аддисон/i.test(c.dx))return 'Юриш ва енгил машқ мумкин; иссиқда ва оғир юкламада сув ва туз кўпроқ.';
  if((c.yosh||0)>=65)return 'Ҳар куни овқатдан кейин 15–20 дақиқа юринг; ҳафтада 2 марта стулдан ўтириб-туриш машқи.'+ins;
  if(/E1[01]|E66|E88|R73|инсулинорез|семизлик|ПКОС|E28\.2/i.test(c.dx))return 'Ҳар куни 7–10 минг қадам (тахминан 1 соат юриш), ҳафтада 2–3 марта уйда мушак машқи (ўтириб-туриш, девордан итарилиш). Овқатдан кейин 10–15 дақиқа юриш қандни туширади.'+ins;
  return 'Ҳар куни 30 дақиқа тез юринг, ҳафтада 2 марта енгил мушак машқи.'}
function nazItems(c){const o=[];for(const q of NAZ)if(test(q,c)&&!o.some(x=>x.t===q.t))o.push(q);return o}
function months(){return parseInt(V('period')||'2')||2}
function visit(c){const m=months();const d=new Date();d.setMonth(d.getMonth()+m);const date=d.toLocaleDateString('ru-RU');
  const t=nazItems(c).filter(q=>q.p>0&&q.p<=m).map(q=>q.t);
  const prep=[t.length?'таҳлилга оч қоринга (8–12 соат овқатсиз)':'оч қоринга келинг'];
  if(/левотирокс|эутирокс/i.test(c.dtext)&&t.some(x=>/ТТГ/.test(x)))prep.push('ўша куни Эутироксни таҳлилдан кейин ичинг');
  if(t.some(x=>/25-OH-D/.test(x)))prep.push('D витамин таҳлилидан олдин 2 кун D3 ичманг');
  return `${date}.${t.length?' Келишдан олдин топширинг: '+[...new Set(t)].join(', ')+'.':''} ${prep.join('; ').replace(/^./,x=>x.toUpperCase())}. Дафтар ва дори қутиларини олиб келинг.`}

window.buildNazorat=function(r){try{const c=ctx(r||{});const by={};nazItems(c).forEach(q=>{(by[q.p]=by[q.p]||[]).push(q.t)});
  return Object.keys(by).map(Number).sort((a,b)=>(a||99)-(b||99)).map(p=>`${PER[p]||p+' ойда'}: ${[...new Set(by[p])].join(', ')}`).join('. ')+(Object.keys(by).length?'.':'')}catch(e){return ''}};
window.buildMemo=function(r){const c=ctx(r||{});if(!c.all.length)return null;
  return {haqida:about(c),maqsad:goals(c),olchov:selfcheck(c),qoida:rules(c),ovqat:food(c),harakat:move(c),xavf:danger(c),korik:visit(c)}};
window.memoHtml=function(m){if(!m)return '';const e=esc,o=m.ovqat;
  return `<div class="sec" style="border:1.5px solid var(--brand);border-radius:10px;padding:10px 12px;background:var(--brand-soft)"><h3>ЭСЛАТМА — бемор учун (бланкада имзодан кейин)</h3>
  ${m.haqida.length?`<div><b>Касаллигингиз ҳақида:</b> ${e(m.haqida.join(' '))}</div>`:''}
  ${m.maqsad.length?`<div><b>Мақсад:</b> ${e(m.maqsad.join('; '))}</div>`:''}
  ${m.olchov.length?`<div><b>Уйда ўлчанг:</b> ${e(m.olchov.join('; '))}. Натижаларни дафтарга ёзинг.</div>`:''}
  ${m.qoida.length?`<div><b>Муҳим қоидалар:</b></div><ol style="margin:2px 0 4px 18px;padding:0">${m.qoida.map(x=>`<li>${e(x)}</li>`).join('')}</ol>`:''}
  <div><b>Овқат.</b> ${o.k.length?`<b>Кўпроқ:</b> ${e(o.k.join(', '))}. `:''}${o.m.length?`<b>Камроқ:</b> ${e(o.m.join(', '))}. `:''}${o.y.length?`<b>Мумкин эмас:</b> ${e(o.y.join(', '))}.`:''}</div>
  <div><b>Ҳаракат:</b> ${e(m.harakat)}</div>
  <div style="color:#b42318"><b>Дарҳол қўнғироқ қилинг, агар:</b> ${e(m.xavf.join('; '))}.</div>
  <div><b>Кейинги кўрик:</b> ${e(m.korik)}</div></div>`};
window.memoWord=function(m,run,P,W){if(!m)return [];const {Table,TableRow,TableCell,WidthType,ShadingType,BorderStyle}=docx;
  const S=11.5,G={style:BorderStyle.SINGLE,size:12,color:'0B6B4A'},o=m.ovqat;
  const L=(lab,txt,opt={})=>P([run(lab,{b:true,size:S,c:opt.c}),run(txt,{size:S,c:opt.c})],{after:opt.after??2});
  const kids=[P([run('ЭСЛАТМА — сиз учун',{b:true,c:'0B6B4A',size:13})],{after:3})];
  if(m.haqida.length)kids.push(L('Касаллигингиз ҳақида: ',m.haqida.join(' ')));
  if(m.maqsad.length)kids.push(L('Мақсад: ',m.maqsad.join('; ')+'.'));
  if(m.olchov.length)kids.push(L('Уйда ўлчанг: ',m.olchov.join('; ')+'. Натижаларни дафтарга ёзинг.'));
  if(m.qoida.length){kids.push(P([run('Муҳим қоидалар:',{b:true,size:S})],{after:1}));m.qoida.forEach((x,i)=>kids.push(P([run(`${i+1}. `,{b:true,size:S}),run(x,{size:S})],{after:1,ind:160})))}
  const ov=[run('Овқат. ',{b:true,size:S})];
  if(o.k.length)ov.push(run('Кўпроқ: ',{b:true,size:S}),run(o.k.join(', ')+'. ',{size:S}));
  if(o.m.length)ov.push(run('Камроқ: ',{b:true,size:S}),run(o.m.join(', ')+'. ',{size:S}));
  if(o.y.length)ov.push(run('Мумкин эмас: ',{b:true,size:S}),run(o.y.join(', ')+'.',{size:S}));
  kids.push(P(ov,{before:2,after:2}));
  kids.push(L('Ҳаракат: ',m.harakat));
  kids.push(L('Дарҳол қўнғироқ қилинг, агар: ',m.xavf.join('; ')+'.',{c:'B42318'}));
  kids.push(L('Кейинги кўрик: ',m.korik,{after:0}));
  return [new Table({width:{size:W,type:WidthType.DXA},columnWidths:[W],rows:[new TableRow({cantSplit:true,children:[new TableCell({width:{size:W,type:WidthType.DXA},
    shading:{type:ShadingType.CLEAR,fill:'F3FAF6',color:'auto'},margins:{top:100,bottom:100,left:160,right:160},borders:{top:G,bottom:G,left:G,right:G},children:kids})]})]}),P([],{after:2})]};
// экранда кўрсатиш: render() дан кейин қўшилади
const _r=render;render=function(){_r.apply(this,arguments);try{const m=buildMemo(R);if(m)$('#out').insertAdjacentHTML('beforeend',memoHtml(m))}catch(e){}};
})();

/* ---------- Тезкор журнали (7-бўлим): бланка тузилганда бир қатор, исмсиз ---------- */
async function tezJournal(){try{const r=R;if(!r||!r.asosiy?.t)return;const m=r.tezkor_meta||{};
    const mkb=[r.asosiy,...(r.asorat||[]),...(r.yondosh||[])].filter(x=>x&&x.icd).flatMap(x=>String(x.icd).split(/[,;]\s*/)).map(s=>s.trim()).filter(Boolean);
    const body=r.tezkor?{rejim:'tezkor',protokollar:m.protokollar||[],mkb,qoshilgan_dorilar:m.qoshilgan||[],olingan_dorilar:m.olingan||[],qizil_soni:m.qizil||0,sariq_soni:m.sariq||0,versiya:m.versiya||''}
      :{rejim:'ai',protokollar:[],mkb,qoshilgan_dorilar:[],olingan_dorilar:[],qizil_soni:r.tz_qizil||0,sariq_soni:r.tz_sariq||0,versiya:(TEZ_P&&TEZ_P.versiya)||''};
    await fetch('/api/doctor/gormonik-tashxis/tezkor/journal',{method:'POST',credentials:'include',headers:{'content-type':'application/json'},body:JSON.stringify(body)})}catch(e){}}
{const f=$('#tzj_from'),t=$('#tzj_to');if(f&&t){const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  const d=new Date();t.value=iso(d);d.setDate(1);f.value=iso(d)}}
{const b=$('#tzj_xlsx');if(b)b.onclick=async()=>{const msg=$('#tzj_msg');
  if(!window.XLSX){msg.textContent='Excel кутубхонаси юкланмади — саҳифани янгиланг.';return}
  b.disabled=true;msg.textContent='Юкланмоқда…';
  try{const q=new URLSearchParams({from:$('#tzj_from').value||'',to:$('#tzj_to').value||''});
    const r=await fetch('/api/doctor/gormonik-tashxis/tezkor/journal?'+q,{credentials:'include'});
    if(!r.ok)throw new Error(r.status===403?'Фақат муҳаррир (бош шифокор) учун.':'Сервер хатоси ('+r.status+')');
    const docs=(await r.json()).docs||[];if(!docs.length){msg.textContent='Бу даврда ёзув йўқ.';return}
    await tezLoad();const pn=id=>((TEZ_P&&TEZ_P.protokollar)||[]).find(p=>p.id===id)?.nomi||id;
    const rows=docs.map(d=>({'Сана':new Date(d.sana).toLocaleString('ru-RU'),'Режим':d.rejim==='tezkor'?'Тезкор':'Сунъий интеллект','Протоколлар':d.protokollar.map(pn).join('; '),'МКБ':d.mkb.join('; '),
      'Шифокор қўшган дорилар':d.qoshilgan_dorilar.join('; '),'Олиб ташланган дорилар':d.olingan_dorilar.join('; '),'Қизил':d.qizil_soni,'Сариқ':d.sariq_soni,'Версия':d.versiya}));
    const tally=(arr)=>{const m=new Map();arr.forEach(x=>m.set(x,(m.get(x)||0)+1));return [...m].sort((a,b)=>b[1]-a[1])};
    const sum=[{'Кўрсаткич':'Жами бланка','Қиймат':docs.length},{'Кўрсаткич':'Тезкор','Қиймат':docs.filter(d=>d.rejim==='tezkor').length},{'Кўрсаткич':'Сунъий интеллект','Қиймат':docs.filter(d=>d.rejim==='ai').length},
      {'Кўрсаткич':'Қизил огоҳлантиришли','Қиймат':docs.filter(d=>d.qizil_soni>0).length},{},
      ...tally(docs.flatMap(d=>d.qoshilgan_dorilar)).slice(0,30).map(([k,v])=>({'Кўрсаткич':'Қўшилган: '+k,'Қиймат':v})),{},
      ...tally(docs.flatMap(d=>d.olingan_dorilar)).slice(0,30).map(([k,v])=>({'Кўрсаткич':'Олиб ташланган: '+k,'Қиймат':v})),{},
      ...tally(docs.filter(d=>d.rejim==='ai').flatMap(d=>d.mkb)).slice(0,30).map(([k,v])=>({'Кўрсаткич':'Сунъий интеллект режими, МКБ: '+k,'Қиймат':v}))];
    const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(rows),'Журнал');XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(sum),'Хулоса');
    const out=XLSX.write(wb,{bookType:'xlsx',type:'array'});const blob=new Blob([out],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
    const fn=`tezkor_jurnal_${$('#tzj_from').value||'boshi'}_${$('#tzj_to').value||'bugun'}.xlsx`;
    if(!dl)throw new Error('Юклаб олиш хизмати уланмаган.');await dl.save({filename:fn,data:blob});msg.textContent=`${docs.length} та ёзув Excel га юкланди.`}
  catch(e){msg.textContent=(e&&e.message)||'Юклаб бўлмади.'}finally{b.disabled=false}}}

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
    EXAMS=clone(s.EXAMS)||[];renderExams();try{tmRender()}catch(e){}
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
