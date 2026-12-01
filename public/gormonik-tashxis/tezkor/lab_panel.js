/* 5.15.1: React/Next.js бошқарадиган майдонларга ёзиш — оддий .value= React ҳолатини янгиламайди */
window.tzSetVal=window.tzSetVal||function(el,v){if(!el)return;const pr=el.tagName==='TEXTAREA'?HTMLTextAreaElement.prototype:el.tagName==='SELECT'?HTMLSelectElement.prototype:HTMLInputElement.prototype;const d=Object.getOwnPropertyDescriptor(pr,'value');if(d&&d.set)d.set.call(el,v);else el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}))};
/* ===== «БОШҚА ТАҲЛИЛЛАР» — ГУРУҲЛАНГАН ВА ҚИДИРУВЛИ (v1, 22.11.2026) =====
   • Мавжуд майдонлар (ft4, tpo, ca, vitd …) кўп ишлатилишига қараб гуруҳларга кўчирилади.
     Майдон номлари, база, сервер коди ЎЗГАРМАЙДИ — фақат экрандаги жойи.
   • Қўшимча таҳлиллар (ЛПВП, ТГ, ЛГ, ФСГ, кортизол, ПТГ …) — алоҳида катак. Ёзилган қиймат
     «Бошқа натижалар» матнига «Номи: қиймат бирлик» қатори бўлиб тушади (янги база майдони керак эмас);
     Тезкор ва лаборатория PDF и шу қатордан ўқийди, PDF дан келган қиймат катакка ҳам чиқади.
   • Тепада «🔎 таҳлилни топинг» — ёзсангиз фақат мос катаклар қолади.
   Созлаш: window.LABP_MORE (гуруҳлар қўйиладиган блок, одатий '#more'),
           window.LABP_OTHER (матн майдони, одатий 'textarea[name="other"]'). */
(function(){
// [сарлавҳа, [майдон номи ёки [қўшимча: ном, бирлик]] …] — тартиб: кўп ишлатилгани олдин
const G=[
 ['Умумий',['preg','hair']],
 ['Қалқонсимон без',['ft4','tpo',['Эркин Т3','пг/мл'],['Анти-рТТГ','МЕ/мл'],['Анти-ТГ','МЕ/мл'],['Тиреоглобулин','нг/мл'],['Кальцитонин','пг/мл']]],
 ['Липидлар ва жигар',['ldl',['Умумий холестерин','ммоль/л'],['ЛПВП','ммоль/л'],['Триглицеридлар','ммоль/л'],'alt','ast',['ГГТ','Б/л'],['Умумий билирубин','мкмоль/л'],['Бевосита билирубин','мкмоль/л'],['Ишқорий фосфатаза','Б/л'],['Умумий оқсил','г/л']]],
 ['Витаминлар ва анемия',['vitd','ferr','b12','mcv',['Фолий кислотаси','нг/мл'],['Темир (зардоб)','мкмоль/л'],'hct','plt']],
 ['Умумий қон ва коагулограмма',[['Лейкоцитлар','10⁹/л'],['Нейтрофиллар','10⁹/л'],['Лимфоцитлар','10⁹/л'],['Моноцитлар','10⁹/л'],['Эозинофиллар','10⁹/л'],['Базофиллар','10⁹/л'],['Эритроцитлар (RBC)','10¹²/л'],['MCH','пг'],['MCHC','г/л'],['RDW-CV','%'],['Протромбин вақти','сек'],['Протромбин индекси','%'],['МНО',''],['АЧТВ','сек'],['Фибриноген','г/л'],['D-димер','']]],/* 5.12.2 */
 ['Электролитлар ва суяк',['ca','p','k','na',['Магний','ммоль/л'],['Паратгормон','пг/мл']]],
 ['Буйрак ва подагра',['acr',['Сийдик кислотаси','мг/дл'],['Мочевина','ммоль/л'],['Микроальбумин (сийдик)','мг/л'],['Сийдик креатинини','ммоль/л'],['Сийдикда лейкоцит','дона'],['Сийдикда эритроцит','дона'],['Сийдикда оқсил','г/л'],['Сийдикда глюкоза','ммоль/л'],['Сийдикда кетон','ммоль/л'],['Сийдик солиштирма оғирлиги','']]],
 ['Жинсий гормонлар',['testo','prl',['ЛГ','мМЕ/мл'],['ФСГ','мМЕ/мл'],['Эстрадиол','пг/мл'],['Прогестерон','нмоль/л'],['ГСПГ','нмоль/л'],['Эркин тестостерон','пг/мл'],['АМГ','нг/мл'],['DHEA-S','мкг/дл'],['17-OH прогестерон','нг/мл'],['ПСА умумий','нг/мл']]],
 ['Буйрак усти ва гипофиз',[['Кортизол','нмоль/л'],['АКТГ','пг/мл'],['Ренин','мкМЕ/мл'],['Альдостерон','пг/мл'],['ИФР-1','нг/мл'],['Метанефрин (плазма)','пг/мл']]],
 ['Диабет — қўшимча',['gad','ket',['ОГТТ 0 соат','ммоль/л'],['ОГТТ 2 соат','ммоль/л'],['Липаза','Б/л'],['Амилаза','Б/л']]],
 ['Яллиғланиш ва юрак',[['СРБ','мг/л'],['СОЭ','мм/соат'],['NT-proBNP','пг/мл']]],
 ['Паратиреоид ва кальций',[['Паратгормон','пг/мл'],['Ионлашган кальций','ммоль/л'],['Альбумин','г/л'],['Магний','ммоль/л']]],
 ['КЩС (қон газлари)',[['pH',''],['pCO2','мм сим. уст.'],['pO2','мм сим. уст.'],['HCO3','ммоль/л'],['BE','ммоль/л'],['Лактат','ммоль/л'],['Хлор','ммоль/л'],['sO2','%'],['Намуна тури (веноз ёки артериал)','']]],
 ['НМГ (Либре) — 14 кун',[['TIR мақсадли диапазонда','%'],['3,9 дан паст','%'],['3,0 дан паст','%'],['10 дан юқори','%'],['13,9 дан юқори','%'],['GMI','%'],['CV вариабеллик','%'],['Ўртача глюкоза','ммоль/л'],['Сенсор фаол вақти','%']]],
 ['Мушак ва саркопения',[['Қўл кучи (динамометр)','кг'],['5 марта стулдан туриш','сония'],['Юриш тезлиги','м/с'],['Болдир айланаси','см'],['SARC-F','балл'],['КФК','Б/л'],['ASM (InBody)','кг']]],
 ['InBody',['pbf','smm','vfl']],
];
const A=s=>String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const RX=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const OT=()=>document.querySelector(window.LABP_OTHER||'textarea[name="other"]');
const lineRe=n=>new RegExp('^\\s*'+RX(n)+'\\s*[:：]?\\s*([<>˂˃]?\\s*\\d+(?:[.,]\\d+)?)','im');
let last=null;
function toText(n,u,v){const o=OT();if(!o)return;const rest=o.value.split('\n').filter(l=>!lineRe(n).test(l)&&!new RegExp('^\\s*'+RX(n)+'\\s*[:：]\\s*$','i').test(l));
  v=String(v||'').trim();if(v)rest.push(`${n}: ${v.replace('.',',')} ${u}`.trim());tzSetVal(o,rest.filter((l,i,a)=>l.trim()||i<a.length-1).join('\n').replace(/^\n+/,''));last=o.value;
  o.dispatchEvent(new Event('input',{bubbles:true}))}
function normU(o){const B=window.BIRLIK;if(!B)return;let ch=false;const L=o.value.split('\n').map(l=>{const m=l.match(/^\s*([^:\n]{2,40}?)\s*[:：]\s*([<>]?\s*\d+(?:[.,]\d+)?)\s*([^\s(][^(\n]*?)?\s*$/);if(!m||!m[3])return l;const n=m[1].trim(),v=+m[2].replace(/[<>\s]/g,'').replace(',','.');const c=B.label(n,v,m[3]);if(!c)return l;ch=true;return `${n}: ${String(c.v).replace('.',',')} ${c.to} (${m[2].trim()} ${m[3].trim()})`});
  if(ch){tzSetVal(o,L.join('\n'))}}
function fromText(){const o=OT();if(!o)return;normU(o);if(o.value===last)return;last=o.value;
  let skip=false;document.querySelectorAll('[data-lx]').forEach(e=>{if(document.activeElement===e){skip=true;return}const re=lineRe(e.dataset.lx),ms=o.value.split('\n').map(l=>l.match(re)).filter(Boolean),m=ms[ms.length-1];const v=m?m[1].replace(/\s/g,'').replace('.',','):'';if(e.value!==v){e.value=v;e.classList.toggle('ff',!!v)}});if(skip)last=null}
function mount(){const more=document.querySelector(window.LABP_MORE||'#more');if(!more||more.dataset.lp)return;more.dataset.lp='1';
  const F=more.closest('form')||document;const grid=more.querySelector('.grid')||more;const used=new Set();
  if(!document.getElementById('lpCss')){const st=document.createElement('style');st.id='lpCss';st.textContent='#lpWrap .grid label{display:flex;flex-direction:column;justify-content:flex-end}';document.head.appendChild(st)}
  const wrap=document.createElement('div');wrap.id='lpWrap';
  wrap.innerHTML=`<input id="lpFind" placeholder="Таҳлилни топинг: кальций, ЛГ, D витамин…" aria-label="Таҳлилни топиш" style="margin:8px 0 4px;width:100%">`;
  for(const[t,list]of G){const g=document.createElement('div');g.className='lp-g';g.innerHTML=`<div class="lp-h" style="font-weight:700;color:var(--brand,#0B6B4A);margin:10px 0 4px;font-size:13px;text-transform:uppercase;letter-spacing:.03em">${A(t)}</div><div class="grid"></div>`;
    const gg=g.querySelector('.grid');
    for(const it of list){if(typeof it==='string'){const el=F.querySelector(`[name="${it}"]`);const lb=el&&(el.closest('label'));if(lb){gg.appendChild(lb);used.add(lb)}}
      else{const[n,u]=it;const lb=document.createElement('label');lb.className='lp-x';lb.innerHTML=`${A(n)}, ${A(u)}<input data-lx="${A(n)}" data-lu="${A(u)}" type="text" inputmode="decimal">`;gg.appendChild(lb)}}
    if(gg.children.length)wrap.appendChild(g)}
  // гуруҳга кирмаган эски майдонлар — йўқолмасин
  const rest=[...grid.querySelectorAll(':scope > label')].filter(l=>!used.has(l));
  if(rest.length){const g=document.createElement('div');g.className='lp-g';g.innerHTML=`<div class="lp-h" style="font-weight:700;margin:10px 0 4px;font-size:13px">БОШҚА</div><div class="grid"></div>`;rest.forEach(l=>g.querySelector('.grid').appendChild(l));wrap.appendChild(g)}
  grid.parentNode.insertBefore(wrap,grid);if(grid!==more&&!grid.children.length)grid.remove();
  wrap.querySelectorAll('[data-lx]').forEach(e=>e.addEventListener('change',()=>{toText(e.dataset.lx,e.dataset.lu,e.value);e.classList.toggle('ff',!!e.value)}));
  const fd=wrap.querySelector('#lpFind');fd.addEventListener('input',()=>{const q=fd.value.trim().toLowerCase();
    wrap.querySelectorAll('.lp-g').forEach(g=>{let any=false;g.querySelectorAll('label').forEach(l=>{const ok=!q||l.textContent.toLowerCase().includes(q)||(g.querySelector('.lp-h').textContent.toLowerCase().includes(q));l.style.display=ok?'':'none';if(ok)any=true});g.style.display=any?'':'none'})});
  const o=OT();if(o)o.addEventListener('input',()=>{if(o.value!==last)fromText()});
  last=null;fromText();setInterval(fromText,1200)}           // PDF/AI матнни ёзганда катаклар ўзи тўлади
window.LabPanel={mount,groups:G,sync:fromText,set:(n,u,v)=>{toText(n,u,v);last=null;fromText()}};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);else mount();
})();
/* ===== 5.15: ҚЎЛДА КИРИТИШДА БИРЛИК ТАНЛАШ =====
   Асосий майдонлар ёнида кичик рўйхат: лаборатория бошқа бирликда берса (масалан эркин Т4 — пг/мл), шуни танланг —
   қиймат дастур бирлигига ўзи айлантирилади ва остида «19,8 пг/мл → 25,5 пмоль/л» деб кўрсатилади. window.BIRLIK дан фойдаланади. */
(function(){const ALT={ft4:['пмоль/л','пг/мл','нг/дл'],prl:['мМЕ/л','нг/мл'],testo:['нмоль/л','нг/мл','нг/дл'],vitd:['нг/мл','нмоль/л'],b12:['пг/мл','пмоль/л'],
  glu:['ммоль/л','мг/дл'],hba1c:['%','ммоль/моль'],cr:['мкмоль/л','мг/дл'],ins:['мкМЕ/мл','пмоль/л'],ldl:['ммоль/л','мг/дл'],hb:['г/л','г/дл']};
 const fmt=x=>String(x).replace('.',',');
 function attach(){if(!window.BIRLIK)return;Object.keys(ALT).forEach(k=>{const inp=document.querySelector(`#f [name="${k}"]`)||document.querySelector(`[name="${k}"]`);if(!inp||inp.dataset.unitOk)return;inp.dataset.unitOk='1';
   const sel=document.createElement('select');sel.className='unitSel';sel.title='Лаборатория бирлиги бошқа бўлса — танланг, қиймат ўзи айлантирилади';sel.style.cssText='width:auto;font-size:11px;padding:0 2px;margin-top:2px';
   sel.innerHTML=ALT[k].map((u,i)=>`<option value="${u}">${i?u:u+' ✓'}</option>`).join('');const hint=document.createElement('div');hint.className='hint';hint.style.fontSize='11px';
   inp.insertAdjacentElement('afterend',sel);sel.insertAdjacentElement('afterend',hint);
   /* garmonik: (1) айлантирилган қиймат қайта айлантирилмайди; (2) бирлик аввал танланса — қиймат ёзилгач (майдондан чиқишда) айлантирилади */
   let pend=false;
   const conv=()=>{const u=sel.value,def=ALT[k][0];if(u===def){pend=false;hint.textContent='';return}
     const raw=parseFloat(String(inp.value).replace(',','.'));
     if(isNaN(raw)){pend=true;hint.textContent=`Қийматни ${u} да ёзинг — ${def} га ўзи айлантирилади`;return}
     if(inp.dataset.conv!=null&&inp.dataset.conv===String(inp.value)){sel.value=def;pend=false;hint.textContent=`Қиймат аллақачон ${def} да. Асл (${u}) қийматни қайта ёзинг`;return}
     const r=window.BIRLIK.form(k,raw,u);if(!r){sel.value=def;pend=false;hint.textContent=`${u} дан айлантириб бўлмади`;return}
     pend=false;sel.value=def;tzSetVal(inp,String(r.v));inp.dataset.conv=String(inp.value);hint.textContent=`${fmt(raw)} ${u} → ${fmt(r.v)} ${def}`};
   sel.onchange=conv;inp.addEventListener('input',e=>{if(!e.isTrusted)return;delete inp.dataset.conv;if(!pend)hint.textContent=''});inp.addEventListener('change',e=>{if(e.isTrusted&&pend)conv()})})}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',attach);else attach();setTimeout(attach,1500);window.LabUnits={attach,ALT}})();
