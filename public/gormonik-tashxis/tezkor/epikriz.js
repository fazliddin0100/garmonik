/* ===== ЭПИКРИЗ — БАРЧА КЎРИКЛАР БЎЙИЧА (v1, 23.11.2026) =====
   «📄 Эпикриз» тугмаси: архивдаги ҳамма ташрифлар (HIST) + бугунги кўрик (форма ва R) асосида
   Word ҳужжат тузади. Сунъий интеллект ишлатилмайди — фақат киритилган рақамлар ва ёзилган давосидан.
   Ичида: бемор ва кузатув даври; ташхис (биринчи ва охирги); кўрсаткичлар динамикаси жадвали;
   даво тарихи (қачон бошланган, дозалар, ҳозир давом этяптими); натижа; ҳозирги тавсиялар.
   Созлаш: window.EPI_BTN — қайси тугма ёнига (одатий '#word'); window.EPI_SAVE(blob,fn) — серверда сақлаш усули. */
(function(){
const M=[['weight','Вазн','кг',-1],['bmi','ТМИ','кг/м²',-1],['waist','Бел айланаси','см',-1],['bp','Қон босими','мм с.у.',-1],['hba1c','HbA1c','%',-1],['glu','Қанд (оч қоринга)','ммоль/л',-1],
 ['pbf','Ёғ %','%',-1],['vfl','Висцерал ёғ','',-1],['smm','Мушак массаси','кг',1],['ldl','ЛПНП','ммоль/л',-1],['alt','АЛТ','Б/л',-1],['ast','АСТ','Б/л',-1],['cr','Креатинин','мкмоль/л',0],
 ['acr','Альбумин/креатинин','мг/ммоль',-1],['tsh','ТТГ','мМЕ/л',0],['ft4','Эркин Т4','пмоль/л',0],['tpo','Анти-ТПО','МЕ/мл',-1],['hb','Гемоглобин','г/л',1],['ferr','Ферритин','нг/мл',1],
 ['vitd','D витамин','нг/мл',1],['b12','B12','пг/мл',1],['testo','Тестостерон','нмоль/л',1],['prl','Пролактин','мМЕ/л',0]];
const num=x=>{const v=parseFloat(String(x??'').replace(',','.'));return isNaN(v)?null:v};
const F=x=>x==null?'—':String(Math.round(x*100)/100).replace('.',',');const F1=x=>String(Math.round(x*10)/10).replace('.',',');
const dstr=d=>{const t=new Date(d);return isNaN(t)?String(d||''):t.toLocaleDateString('ru-RU')};
const V=k=>{const e=document.querySelector(`[name="${k}"]`);return e?String(e.value||'').trim():''};
function visits(){const H=(typeof HIST!=='undefined'&&Array.isArray(HIST)?HIST:[]).filter(v=>v&&v.f&&!v.pending).slice().sort((a,b)=>new Date(a.at)-new Date(b.at));
  const f={};document.querySelectorAll('#f [name]').forEach(e=>{if(e.name&&e.value)f[e.name]=e.value});
  const cur=(typeof R!=='undefined'&&R)?R:null;const has=Object.keys(f).some(k=>M.some(m=>m[0]===k));
  const all=[...H];if(has||cur)all.push({at:new Date().toISOString(),f,r:cur,cur:true});return all}
function val(v,k){const f=v.f||{};if(k==='bmi'){const w=num(f.weight),h=num(f.height);return w&&h?w/((h/100)**2):null}
  if(k==='bp'){const m=String(f.bp||'').match(/(\d{2,3})\s*\/\s*(\d{2,3})/);return m?{s:+m[1],d:+m[2]}:null}return num(f[k])}
const show=(x,k)=>k==='bp'?(x?`${x.s}/${x.d}`:'—'):F(x);
function pickCols(n){if(n<=6)return [...Array(n).keys()];const o=[0];for(let i=1;i<5;i++)o.push(Math.round(i*(n-1)/5));o.push(n-1);return [...new Set(o)]}
const key=d=>String(d.inn||d.savdo||'').toLowerCase().replace(/\s*\(.*\)/,'').replace(/[^а-яёўқғҳa-z0-9 +]/g,' ').trim().split(/\s+/).slice(0,2).join(' ');
const dose=d=>{const s=[d.doza,d.savdo,d.qanday].filter(Boolean).join(' ');const m=[...s.matchAll(/(\d+(?:[.,]\d+)?(?:\/\d+(?:[.,]\d+)?)*)\s*(мг|мкг|МЕ|бирлик)/g)].map(x=>x[1]+' '+x[2]);return m.length?m[m.length-1]:''};
function build(){const vs=visits();if(!vs.length)return null;const first=vs[0],last=vs[vs.length-1];const cols=pickCols(vs.length);
  const rows=M.map(([k,nm,u,dir])=>{const xs=vs.map(v=>val(v,k));const have=xs.map((x,i)=>x!=null?i:-1).filter(i=>i>=0);if(have.length<1)return null;
    const a=xs[have[0]],b=xs[have[have.length-1]];let ch='';
    if(have.length>1){if(k==='bp')ch=`${b.s-a.s>=0?'+':''}${b.s-a.s}/${b.d-a.d>=0?'+':''}${b.d-a.d}`;else{const d=b-a;ch=(d>=0?'+':'−')+F(Math.abs(d))+(a?` (${d>=0?'+':'−'}${F1(Math.abs(d/a*100))}%)`:'')}}
    return {nm:nm+(u?', '+u:''),cells:cols.map(i=>show(xs[i],k)),ch,k,a,b,n:have.length}}).filter(Boolean);
  // даво тарихи
  const D={};vs.forEach((v,vi)=>((v.r&&v.r.dori)||[]).forEach(d=>{const k=key(d);if(!k)return;const x=D[k]||(D[k]={nom:(d.inn||'')+(d.savdo?' ('+d.savdo+')':''),from:v.at,to:v.at,doz:[],last:vi});x.to=v.at;x.last=vi;x.nom=(d.inn||'')+(d.savdo?' ('+d.savdo+')':'');const z=dose(d);if(z&&!x.doz.includes(z))x.doz.push(z)}));
  const tarix=Object.values(D).map(x=>({...x,holat:x.last===vs.length-1?'давом этмоқда':'тўхтатилган ('+dstr(x.to)+' дан кейин)'})).sort((a,b)=>new Date(a.from)-new Date(b.from));
  // натижа
  const nat=[];const R_=k=>rows.find(r=>r.k===k&&r.n>1);
  const w=R_('weight');if(w){const p=(w.a-w.b)/w.a*100;nat.push(`Вазн ${F(w.a)} → ${F(w.b)} кг (${p>=0?'−':'+'}${F1(Math.abs(p))}%)${p>=10?' — жуда яхши натижа':p>=5?' — клиник аҳамиятли камайиш (≥5%)':''}.`)}
  const dxAll=vs.map(v=>v.r?JSON.stringify([v.r.asosiy,v.r.yondosh,v.r.asorat]):'').join(' '),dm=/E1[01]/.test(dxAll);
  const a1=R_('hba1c');if(a1)nat.push(`HbA1c ${F(a1.a)} → ${F(a1.b)}%${dm?(a1.b<7?' — мақсадга эришилди (<7%)':a1.b<a1.a?' — яхшиланди, мақсад <7%':' — мақсадга етмади'):(a1.b<5.7?' — нормага келди (<5,7%)':a1.b<a1.a?' — яхшиланди (норма <5,7%)':'')}.`);
  const bp=R_('bp');if(bp)nat.push(`Қон босими ${bp.a.s}/${bp.a.d} → ${bp.b.s}/${bp.b.d}${bp.b.s<130&&bp.b.d<80?' — мақсадда':''}.`);
  const l=R_('ldl');if(l)nat.push(`ЛПНП ${F(l.a)} → ${F(l.b)} ммоль/л.`);const t=R_('tsh');if(t)nat.push(`ТТГ ${F(t.a)} → ${F(t.b)}${t.b>=0.4&&t.b<=4?' — нормада':''}.`);
  const vd=R_('vitd');if(vd)nat.push(`D витамин ${F(vd.a)} → ${F(vd.b)}${vd.b>=30?' — нормага келди':''}.`);
  const dx=v=>{const r=v&&v.r;if(!r)return [];return [r.asosiy,...(r.asorat||[]),...(r.yondosh||[])].filter(x=>x&&x.t).map(x=>x.t+(x.icd?` (${x.icd})`:''))};
  const lastR=[...vs].reverse().find(v=>v.r&&v.r.asosiy);
  return {vs,first,last,cols,rows,tarix,nat,dxFirst:dx(first),dxLast:dx(lastR),lastR:lastR&&lastR.r}}
async function save(blob,fn){if(window.EPI_SAVE)return window.EPI_SAVE(blob,fn);
  if(typeof dl!=='undefined'&&dl&&dl.save)return dl.save({filename:fn,data:blob});
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=fn;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500)}
async function word(){const E=build();const msg=t=>{const s=document.getElementById('epiMsg');if(s)s.textContent=t};
  if(!E){msg('Бемор маълумоти йўқ');return}if(!window.docx){msg('Word кутубхонаси юкланмаган');return}
  const {Document,Packer,Paragraph,TextRun,Table,TableRow,TableCell,WidthType,AlignmentType,ShadingType}=window.docx;
  const run=(t,o={})=>new TextRun({text:String(t??''),font:'Calibri',size:Math.round((o.size||11)*2),bold:!!o.b,color:o.c||'000000',italics:!!o.i});
  const P=(r,o={})=>new Paragraph({children:Array.isArray(r)?r:[run(r)],spacing:{before:(o.before||0)*20,after:(o.after??3)*20},alignment:o.center?AlignmentType.CENTER:undefined});
  const HD=t=>P([run(t,{b:true,c:'00523A',size:12.5})],{before:8,after:3});
  const cell=(t,o={})=>new TableCell({children:[P([run(t,{b:o.b,size:9.5})],{after:0})],shading:o.h?{type:ShadingType.CLEAR,fill:'E6F2EC',color:'auto'}:undefined});
  /* 5.37: iPhone/Telegram да устунлар йиғилмаслиги учун — устун кенглиги twip да */const tbl=rs=>{const n=Math.max(1,...rs.map(r=>r.length)),W=10100,cw=Array.from({length:n},()=>Math.floor(W/n));return new Table({width:{size:W,type:WidthType.DXA},columnWidths:cw,rows:rs.map((r,i)=>new TableRow({children:r.map(c=>cell(c,{b:i===0,h:i===0}))}))})};
  const K=[];const nm=V('name'),by=V('byear');
  K.push(P([run('ЭПИКРИЗ',{b:true,size:16})],{center:true,after:2}),P([run('амбулатор кузатув бўйича',{i:true,size:11})],{center:true,after:8}));
  K.push(P([run('Бемор: ',{b:true}),run(nm||'—'),run(by?`   Туғилган йили: ${by}`:'')]));
  K.push(P([run('Кузатув даври: ',{b:true}),run(`${dstr(E.first.at)} — ${dstr(E.last.at)} (${E.vs.length} та кўрик)`)]));
  if(E.dxLast.length){K.push(HD('ТАШХИС (охирги кўрик)'));E.dxLast.forEach((x,i)=>K.push(P([run((i?'• ':'Асосий: ')+x,{b:!i})],{after:1})))}
  if(E.dxFirst.length&&E.vs.length>1&&E.dxFirst.join('|')!==E.dxLast.join('|')){K.push(P([run('Биринчи кўрикда: ',{b:true,size:10}),run(E.dxFirst.join('; '),{size:10,i:true})],{before:3}))}
  if(E.rows.length){K.push(HD('КЎРСАТКИЧЛАР ДИНАМИКАСИ'));
    K.push(tbl([['Кўрсаткич',...E.cols.map(i=>dstr(E.vs[i].at)+(E.vs[i].cur?' (бугун)':'')),...(E.vs.length>1?['Ўзгариш']:[])],...E.rows.map(r=>[r.nm,...r.cells,...(E.vs.length>1?[r.ch||'—']:[])])]))}
  if(E.tarix.length){K.push(HD('ДАВО ТАРИХИ'));K.push(tbl([['Дори','Бошланган','Дозалар','Ҳолати'],...E.tarix.map(x=>[x.nom,dstr(x.from),x.doz.join(' → ')||'—',x.holat])]))}
  if(E.nat.length){K.push(HD('НАТИЖА'));E.nat.forEach(x=>K.push(P([run('• '+x)],{after:1})))}
  const r=E.lastR;if(r&&r.dori&&r.dori.length){K.push(HD('ҲОЗИРГИ ДАВО ВА ТАВСИЯЛАР'));r.dori.forEach((d,i)=>K.push(P([run(`${i+1}. ${d.inn||''}${d.savdo?' ('+d.savdo+')':''}`,{b:true}),run(d.qanday?' — '+String(d.qanday).replace(/\n/g,'; '):''),run(d.muddat?' — '+d.muddat:'',{i:true})],{after:1})))
    if(r.korik)K.push(P([run('Кейинги кўрик: ',{b:true}),run(r.korik)],{before:4}))}
  K.push(P([run(`Шифокор: ${V('doctor')||'____________'}      Имзо: ____________      Сана: ${new Date().toLocaleDateString('ru-RU')}`,{size:10.5})],{before:12}));
  const doc=new Document({sections:[{properties:{page:{margin:{top:850,bottom:850,left:900,right:900}}},children:K}]});
  try{const blob=await Packer.toBlob(doc);await save(blob,`epikriz_${(nm||'bemor').replace(/[\\/:*?"<>|]/g,'').trim()}.docx`);msg(`Тайёр: ${E.vs.length} та кўрик, ${E.rows.length} та кўрсаткич, ${E.tarix.length} та дори`)}catch(e){msg('Юклаб бўлмади: '+(e.message||e))}}
function mount(){const w=document.querySelector(window.EPI_BTN||'#word');if(!w||document.getElementById('epiBtn'))return;
  const b=document.createElement('button');b.type='button';b.id='epiBtn';b.textContent='Эпикриз (ҳамма кўриклар)';b.title='Архивдаги барча кўриклар бўйича эпикриз — Word';
  const sp=document.createElement('span');sp.id='epiMsg';sp.className='hint';sp.style.marginLeft='6px';
  const after=document.getElementById('ruMsg')||w;after.insertAdjacentElement('afterend',b);b.insertAdjacentElement('afterend',sp);b.onclick=word}
window.Epikriz={build,word,visits};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);else mount();setTimeout(mount,1800);
})();
