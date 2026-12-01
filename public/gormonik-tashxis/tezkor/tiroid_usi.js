/* ===== ҚАЛҚОНСИМОН БЕЗ — УЗИ КЎРИК (v2, соддалаштирилган, 19.11.2026) =====
   Шифокор: 6–7 та ўлчам + тугун ўлчами + бир неча белги. Қолганини дастур ўзи ёзади.
   Бу УЗИ хулосаси эмас — даво бланкасида битта қатор.
   Созлаш (tezkor_adapter.js): window.USI_MOUNT — тугма қаерда; window.USI_TARGET — қатор ёзиладиган textarea.
   Натижа: window.TIROID_USI = {qisqa, tirads, tugun_mm, kop_tugun, hajm, ait, tab, otkir}
   Word: window.usiWord(run,P,HD) — битта қатор. */
(function(){
const S={on:false,o:['','',''],c:['','',''],b:'',ait:{exo:0,soxta:0,qon:0},otkir:0,tug:[]};
const AIT=[['exo','эхогенлик пасайган'],['soxta','сохта тугунлар (псевдотугун)'],['qon','қон оқими кучайган']];
const f=x=>String(Math.round(x*10)/10).replace('.',',');
const A=s=>String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const num=s=>{const v=+String(s||'').replace(',','.');return v>0?v:null};
// тугун ўлчами: «см»/«мм» ёзилса — шу; 6 дан катта сон бор (13,8) — мм; ўнлик сон бор (1,3) — см; бутун сонлар 1–3 — см; бошқа бутун сонлар (7, 10, 13) — мм
const dims=s=>{const t=String(s||'').toLowerCase().replace(/,/g,'.');const n=t.match(/\d+(\.\d+)?/g);if(!n)return null;let v=n.slice(0,3).map(Number);
  const cm=/см|cm/.test(t)?true:/мм|mm/.test(t)?false:(Math.max(...v)<=6&&(v.some(x=>!Number.isInteger(x))||Math.max(...v)<=3))/* 5.12.2: 13,8×16,1 — 6 дан катта бўлса мм */;if(cm)v=v.map(x=>Math.round(x*100)/10);return v};
const jins=()=>{try{return (typeof val==='function'?val('sex'):'')==='эркак'?'erkak':'ayol'}catch(e){return 'ayol'}};
// ACR TI-RADS — қисқартирилган: таркиб + эхогенлик + шубҳали белгилар
const TAR=[['кистоз',0],['аралаш',1],['солид',2]],EXO=[['изо/гипер',1],['гипо',2],['кескин гипо',3]],SH=[['баланд>кенг',3],['нотекис чегара',2],['микрокальцинат',3],['макрокальцинат',1]];
const newT=()=>({o:'',bolak:'ўнг',tar:2,exo:0,sh:[],avval:''});
function tirads(t){if(t.tar===0)return {b:0,tr:1};const b=TAR[t.tar][1]+EXO[t.exo][1]+t.sh.reduce((a,i)=>a+SH[i][1],0);return {b,tr:b<=2?2:b===3?3:b<=6?4:5}}
function tav(tr,m){const R={3:[25,15],4:[15,10],5:[10,5]}[tr];if(!R||!m)return '';if(m>=R[0])return 'ТАБ тавсия';if(m>=R[1])return 'УЗИ назорати';return ''}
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
  if(ap.length)Q.push(ap.join(', ')+(ait>=2?' — АИТ га хос':''));
  else Q.push('тузилиши бир хил');
  Q.push(S.otkir?'⚠ оғриқли ноаниқ гипоэхоген ўчоқлар — ярим ўткир тиреоидит шубҳаси':'ўткир тиреоидит белгилари йўқ');
  T.forEach(t=>Q.push(`${t.bolak} бўлакда тугун ${t.d.map(v=>f(v/10)).join('×')} см${t.avval==='ha'?' (олдин ҳам бор)':t.avval==='yoq'?' (янги)':''}, ${TAR[t.tar][0]}${t.tar?', '+EXO[t.exo][0]+'эхоген':''}${t.sh.length?', '+t.sh.map(i=>SH[i][0]).join(', '):''} — TI-RADS ${t.tr}${t.tv?', '+t.tv:''}`));
  if(!T.length)Q.push('тугун йўқ');
  const mx=T.reduce((a,t)=>!a||t.tr>a.tr||(t.tr===a.tr&&t.m>a.m)?t:a,null);
  return {qisqa:Q.join('; ').replace(/^./,x=>x.toUpperCase())+'.',hajm:o&&c?Math.round(h*10)/10:null,tirads:mx?mx.tr:null,tugun_mm:mx?Math.round(mx.m):null,
    kop_tugun:T.length>1,ait:ait>=2,tab:T.some(t=>t.tv==='ТАБ тавсия'),otkir:!!S.otkir,T}}
const MK='[УЗИ]';
function sync(){const has=S.on&&(S.o.some(Boolean)||S.c.some(Boolean)||S.tug.some(t=>dims(t.o))||Object.values(S.ait).some(Boolean)||S.otkir);const r=calc();window.TIROID_USI=has?r:null;
  const ta=document.querySelector(window.USI_TARGET||'textarea[name="other"]');
  if(ta){const line=`${MK} Қалқонсимон без: ${r.qisqa}`;
    if(ta.tagName==='INPUT'){const base=ta.value.replace(/\s*\|?\s*\[УЗИ\].*$/,'').trim();ta.value=has?(base?base+' | ':'')+line:base}   // бир қаторли майдон (масалан «Объектив»)
    else{const rest=ta.value.split('\n').filter(l=>!l.startsWith(MK)).join('\n').trim();ta.value=(has?line+'\n':'')+rest}
    ta.dispatchEvent(new Event('input',{bubbles:true}))}
  const pv=document.getElementById('usiPrev');if(pv)pv.innerHTML=has?`<b>Бланкага:</b> ${A(r.qisqa)}`:'<span style="color:#888">Ўлчамларни ёзинг — бланка қатори ўзи тузилади</span>';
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
   ${S.tug.map((t,k)=>{const r=tirads(t),d=dims(t.o);return `<div style="border:1px solid #ddd;border-radius:10px;padding:6px 8px;margin-top:8px">
     <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center"><b>Тугун ${k+1}</b><input data-ust="${k}" value="${A(t.o)}" placeholder="2×2 ёки 20×18" style="width:120px">
      ${['ўнг','чап','бўйинча'].map(b=>chip(t.bolak===b,b,`data-usn="${k}" data-f="bolak" data-v="${b}"`)).join('')}
      ${d?`<b style="color:${r.tr>=4?'#b42318':'inherit'}">TI-RADS ${r.tr}</b> ${A(tav(r.tr,Math.max(...d)))}`:''}<button type="button" data-usd="${k}" style="margin-left:auto">✕</button></div>
     <div>${TAR.map((x,i)=>chip(t.tar===i,x[0],`data-usn="${k}" data-f="tar" data-v="${i}"`)).join('')} · ${EXO.map((x,i)=>chip(t.exo===i,x[0],`data-usn="${k}" data-f="exo" data-v="${i}"`)).join('')}</div>
     <div><span class="hint">Шубҳали:</span> ${SH.map((x,i)=>chip(t.sh.includes(i),x[0],`data-usn="${k}" data-f="sh" data-v="${i}"`)).join('')} · <span class="hint">Олдин бормиди:</span> ${chip(t.avval==='ha','ҳа',`data-usn="${k}" data-f="avval" data-v="ha"`)}${chip(t.avval==='yoq','йўқ (янги)',`data-usn="${k}" data-f="avval" data-v="yoq"`)}</div></div>`}).join('')}
   <div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap"><button type="button" id="usiAdd">+ Тугун</button><button type="button" id="usiOff">Олиб ташлаш</button></div>
   <div id="usiPrev" style="margin-top:8px;padding:8px;background:#F3FAF6;border-radius:8px;font-size:13px"></div></div>`;
  bind();sync()}
function bind(){const box=document.getElementById('usiBox');const later=()=>setTimeout(draw,0);
  box.querySelectorAll('[data-usl]').forEach(e=>e.onchange=()=>{const k=e.dataset.usl;S[k[0]][+k[1]]=e.value.trim();later()});
  const bb=box.querySelector('[data-usb]');if(bb)bb.onchange=()=>{S.b=bb.value.trim();later()};
  box.querySelectorAll('[data-usa]').forEach(e=>e.onclick=()=>{const k=e.dataset.usa;S.ait[k]=S.ait[k]?0:1;draw()});
  box.querySelectorAll('[data-uso]').forEach(e=>e.onclick=()=>{S.otkir=+e.dataset.uso;draw()});
  box.querySelectorAll('[data-ust]').forEach(e=>e.onchange=()=>{S.tug[+e.dataset.ust].o=e.value.trim();later()});
  box.querySelectorAll('[data-usn]').forEach(e=>e.onclick=()=>{const t=S.tug[+e.dataset.usn],fld=e.dataset.f,v=e.dataset.v;
    if(fld==='sh'){const i=+v;t.sh=t.sh.includes(i)?t.sh.filter(x=>x!==i):[...t.sh,i]}else if(fld==='avval')t.avval=t.avval===v?'':v;else t[fld]=fld==='bolak'?v:+v;draw()});
  box.querySelectorAll('[data-usd]').forEach(e=>e.onclick=()=>{S.tug.splice(+e.dataset.usd,1);draw()});
  const a=document.getElementById('usiAdd');if(a)a.onclick=()=>{S.tug.push(newT());draw()};
  const o=document.getElementById('usiOff');if(o)o.onclick=()=>{S.on=false;S.o=['','',''];S.c=['','',''];S.b='';S.ait={exo:0,soxta:0,qon:0};S.otkir=0;S.tug=[];draw();sync()}}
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
  return {qisqa:line.replace(/^.*?Қалқонсимон без[^:]*:\s*/i,'').trim(),hajm:h?nm(h[1]):null,tirads:TR.length?Math.max(...TR):null,tugun_mm:tug.length?Math.round(Math.max(...tug)):null,
    kop_tugun:tug.length>1,ait:/АИТ га хос|аутоиммун тиреоидит/i.test(line),tab:/ТАБ тавсия/i.test(line),otkir:/ярим ўткир тиреоидит шубҳаси/i.test(line),matndan:true}}
window.TiroidUSI={fromText,mount,calc,draw,sync,state:S,reset(){S.on=false;S.o=['','',''];S.c=['','',''];S.b='';S.ait={exo:0,soxta:0,qon:0};S.otkir=0;S.tug=[];draw();sync()}};
function usiNow(){if(window.TIROID_USI)return window.TIROID_USI;try{const t=[...document.querySelectorAll('textarea,input[type=text],input:not([type])')].filter(e=>!e.closest('#out,#usiBox')).map(e=>e.value).join('\n');return fromText(t)}catch(e){return null}}
window.usiWord=function(run,P,HD){const r=usiNow();if(!r)return [];return [P([run('Қалқонсимон без (УЗИ кўрик): ',{b:true}),run(r.qisqa)],{before:2,after:4})]};
if(typeof render==='function'){const _r=render;render=function(){_r.apply(this,arguments);try{const r=usiNow();const o=document.getElementById('out');
  if(r&&o){const h=`<div style="margin:6px 0"><b>Қалқонсимон без (УЗИ кўрик):</b> ${A(r.qisqa)}</div>`;
    const dx=[...o.querySelectorAll('.sec')].find(x=>/Ташхис|ТАШХИС/.test((x.querySelector('h3')||{}).textContent||''))||o.querySelector('.main-dx');if(dx)dx.insertAdjacentHTML('beforebegin',h);else o.insertAdjacentHTML('afterbegin',h)}}catch(e){}}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);else mount();
})();
