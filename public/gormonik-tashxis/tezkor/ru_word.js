/* ===== WORD БЛАНКА — РУС ТИЛИДА (v1, 23.11.2026) =====
   «🇷🇺 Word — русча» тугмаси: одатий Word бланка тузилади, кейин ичидаги ҳар бир матн рус тилига ўгирилади.
   • Сервер коди ўзгармайди: window.docx.Packer.toBlob «ўраб» олинади (фақат шу тугма босилганда ишлайди).
   • Сарлавҳалар — тайёр луғатдан; қолган матн — сунъий интеллект (sample.json), бир марта ўгирилган жумла
     шу браузерда сақланади (кейинги сафар тез ва бир хил).
   • ХАВФСИЗЛИК: ҳар жумладаги рақамлар (доза, сана, МКБ коди) ўгиришдан кейин айнан бир хил бўлиши шарт —
     бир хил бўлмаса, ўша жумла ўзбекча қолади ва огоҳлантирилади.
   • Интернет керак (таржима). JSZip: window.JSZIP_URL (одатий cdnjs 3.10.1).
   Созлаш: window.RU_WORD_BTN — қайси тугма ёнига қўйилади (одатий '#word'). */
(function(){
const FIX={'ТАШХИС':'ДИАГНОЗ','ДАВОЛАШ':'ЛЕЧЕНИЕ','ДИНАМИКА':'ДИНАМИКА','НАЗОРАТ ВА ҚАЙТА КЎРИК':'КОНТРОЛЬ И ПОВТОРНЫЙ ПРИЁМ',
 '🔴 ДАРҲОЛ ШИФОКОРГА МУРОЖААТ ҚИЛИНГ, АГАР:':'🔴 НЕМЕДЛЕННО ОБРАТИТЕСЬ К ВРАЧУ, ЕСЛИ:','Ф.И.Ш.: ':'Ф.И.О.: ','Туғилган йили / ёши: ':'Год рождения / возраст: ',
 'Вазн / бўй: ':'Вес / рост: ','Қон босими: ':'Артериальное давление: ','Аллергия: ':'Аллергия: ','Сана: ':'Дата: ','Асосий: ':'Основной: ','Асорати: ':'Осложнения: ',
 'Йўлдош: ':'Сопутствующие: ','Шифокор: ':'Врач: ','Қайта кўрик: ':'Повторный приём: ','Кейинги кўрик: ':'Следующий приём: ','Ҳозирги босқич: ':'Текущий этап: ',
 'Кўрсаткич':'Показатель','Олдин':'Было','Ҳозир':'Сейчас','Баҳо':'Оценка','Мақсад':'Цель','йўқ':'нет','Дорилар':'Препараты','Нонушта':'Завтрак','Тушлик':'Обед','Кечки':'Ужин',
 'Укол ва томчилар (муолажа хонасида):':'Инъекции и капельницы (в процедурном кабинете):','Қўшимча восита (БАД — дори эмас, ёрдамчи):':'Дополнительное средство (БАД — не лекарство, вспомогательное):',
 'Ташхисингиз ҳақида шифокорнинг видеоси':'Видео врача о вашем диагнозе','Телефон камерасини QR-кодга қаратинг.':'Наведите камеру телефона на QR-код.',
 '🎯 МАҚСАДЛАРИНГИЗ':'🎯 ВАШИ ЦЕЛИ','СИЗНИНГ СОҒЛИҚ РЕЖАНГИЗ':'ВАШ ПЛАН ЗДОРОВЬЯ','Ҳар овқатда: ':'В каждый приём пищи: ',' мм с.у.':' мм рт.ст.'};
/* garmonik: таржималар браузерда эмас — PostgreSQL да (window.RU_CACHE_URL API). Брузерда ҳеч нарса сақланмайди. */
let CACHE={},PEND={},LOADED=null;
const loadCache=()=>LOADED||(LOADED=(async()=>{const u=window.RU_CACHE_URL;if(!u)return;try{const r=await fetch(u,{credentials:'include',cache:'no-store'});if(r.ok){const j=await r.json();if(j&&j.items)Object.assign(CACHE,j.items)}}catch(e){}})());
const save=async()=>{const u=window.RU_CACHE_URL;const body=PEND;PEND={};const k=Object.keys(body);if(!u||!k.length)return;
  for(let i=0;i<k.length;i+=200){const part={};k.slice(i,i+200).forEach(x=>part[x]=body[x]);
    try{await fetch(u,{method:'POST',credentials:'include',headers:{'content-type':'application/json'},body:JSON.stringify({items:part})})}catch(e){}}};
const CYR=/[А-Яа-яЁёЎўҚқҒғҲҳ]/,LATUZ=/[oʻgʻ]|ch|sh|\b(va|uchun|kuniga|marta)\b/i;
const nums=s=>(String(s).match(/\d+(?:[.,]\d+)?/g)||[]).map(x=>x.replace(',','.')).sort().join('|');
const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const unesc=s=>s.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&amp;/g,'&');
let ON=false,STARTED=false,stat=null;
function loadZip(){if(window.JSZip)return Promise.resolve(window.JSZip);return new Promise((ok,no)=>{const s=document.createElement('script');s.src=window.JSZIP_URL||'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js';s.onload=()=>ok(window.JSZip);s.onerror=()=>no(new Error('JSZip юкланмади'));document.head.appendChild(s)})}
async function ai(list){if(typeof sample==='undefined'||!sample||!sample.json)throw new Error('Сунъий интеллект уланмаган — русча учун интернет керак');
  const prompt=`Переведи медицинские фразы с узбекского языка (кириллица или латиница) на русский язык для бланка эндокринологической клиники.
ПРАВИЛА: 1) Каждую фразу переводи отдельно, в том же порядке; количество элементов ответа = количеству входных. 2) Все числа, дозы, даты, коды МКБ (E11.9 и т.п.), единицы измерения и торговые названия препаратов сохраняй точно. 3) Медицинская терминология — как в российских клинических рекомендациях; обращение к пациенту — на «Вы», просто и понятно. 4) Знаки «•», «—», «→», эмодзи и начальные/конечные пробелы сохраняй. 5) Ничего не добавляй и не сокращай.
Ответ строго JSON: {"t":["...","..."]}
ФРАЗЫ:
${JSON.stringify(list)}`;
  const r=await sample.json(prompt,{modelTier:'default',cache:false});return (r&&Array.isArray(r.t))?r.t:[]}
async function translate(texts){await loadCache();const out={},need=[];stat={jami:texts.length,ai:0,qoldi:0};
  const keep=new Set();try{['name','doctor','fio'].forEach(k=>{const e=document.querySelector(`[name="${k}"]`);if(e&&e.value.trim())keep.add(e.value.trim())})}catch(e){}
  for(const t of texts){if(keep.has(t.trim())){out[t]=t;continue}if(FIX[t]!=null)out[t]=FIX[t];else if(CACHE[t]!=null)out[t]=CACHE[t];else need.push(t)}
  for(let i=0;i<need.length;i+=100){const part=need.slice(i,i+100);let res=[];try{res=await ai(part)}catch(e){throw e}
    part.forEach((t,j)=>{const r=res[j];if(typeof r==='string'&&r.trim()&&nums(r)===nums(t)){out[t]=r;CACHE[t]=r;PEND[t]=r;stat.ai++}else{out[t]=t;stat.qoldi++}})}
  await save();return out}
async function toRu(blob){const Z=await loadZip();const zip=await Z.loadAsync(blob);
  const files=Object.keys(zip.files).filter(n=>/^word\/(document|header\d*|footer\d*)\.xml$/.test(n));const xml={};const set=new Set();
  for(const n of files){xml[n]=await zip.file(n).async('string');for(const m of xml[n].matchAll(/<w:t(?:\s[^>]*)?>([^<]*)<\/w:t>/g)){const t=unesc(m[1]);if(t.trim()&&(CYR.test(t)||LATUZ.test(t)))set.add(t)}}
  const map=await translate([...set]);
  for(const n of files){const x=xml[n].replace(/<w:t((?:\s[^>]*)?)>([^<]*)<\/w:t>/g,(all,a,b)=>{const t=unesc(b);const r=map[t];return r!=null?`<w:t xml:space="preserve">${esc(r)}</w:t>`:all});zip.file(n,x)}
  return await zip.generateAsync({type:'blob',mimeType:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'})}
function patch(){const D=window.docx;if(!D||!D.Packer||D.Packer.__ru)return !!(D&&D.Packer&&D.Packer.__ru);const orig=D.Packer.toBlob.bind(D.Packer);
  D.Packer.toBlob=async function(doc){if(ON)STARTED=true;const b=await orig(doc);if(!ON)return b;try{return await toRu(b)}catch(e){msg('⚠ Русча бўлмади: '+(e.message||e)+' — ўзбекча бланка юкланди');return b}finally{ON=false}};D.Packer.__ru=true;return true}
function msg(t){const s=document.getElementById('ruMsg');if(s)s.textContent=t}
function mount(){const w=document.querySelector(window.RU_WORD_BTN||'#word');if(!w||document.getElementById('ruWord'))return;
  const b=document.createElement('button');b.type='button';b.id='ruWord';b.textContent='Word — русча';b.title='Бланка ва эслатма рус тилида (қўшни давлатлар беморлари учун)';
  const sp=document.createElement('span');sp.id='ruMsg';sp.className='hint';sp.style.marginLeft='6px';
  w.insertAdjacentElement('afterend',b);b.insertAdjacentElement('afterend',sp);
  const sync=()=>{b.disabled=w.disabled};sync();new MutationObserver(sync).observe(w,{attributes:true,attributeFilter:['disabled']});
  b.onclick=async()=>{if(w.disabled)return;if(!patch()){msg('Word кутубхонаси ҳали юкланмаган — бир оздан кейин босинг');return}
    ON=true;STARTED=false;stat=null;b.disabled=true;msg('Таржима қилинмоқда…');w.click();
    const t0=Date.now();const wait=()=>new Promise(r=>setTimeout(r,400));while(ON&&Date.now()-t0<120000){await wait();if(!STARTED&&Date.now()-t0>10000)break}ON=false;
    b.disabled=w.disabled;if(stat)msg(stat.qoldi?`Тайёр. ${stat.qoldi} та жумла ўзбекча қолди (рақамлар мос келмади) — текширинг`:'Тайёр — рус тилида');}}
window.RuWord={toRu,translate,patch,FIX,stat:()=>stat};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);else mount();
setTimeout(mount,1500);
})();
