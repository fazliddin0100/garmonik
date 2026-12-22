/* ===== КЛИНИКА ЛАБОРАТОРИЯСИ PDF — СУНЪИЙ ИНТЕЛЛЕКТСИЗ ЎҚИШ (v1, 19.11.2026) =====
   Гормоник Плюс лабораторияси бланкаси (устунлар: Tahlil · Natija · Meyori · O`lchov birligi).
   PDF ташланса — қийматлар қоида бўйича ўқилади: тез, бепул, интернетсиз.
   Бошқа лаборатория, расм ёки ўқилмаган PDF — олдингидек сунъий интеллектга ўтади.
   Талаб: window.pdfjsLib (саҳифада бор), глобал processFiles, F (форма), renderCalc, renderAlerts.
   Офлайн учун: pdf.min.js ва pdf.worker.min.js сервернинг ўзида турсин (window.PDF_WORKER = '/static/pdf.worker.min.js'). */
(function(){
const N=s=>{const m=String(s).replace(/(\d)[ \u00a0\u202f](?=\d{3}(?:\D|$))/g,'$1').match(/^[<>˂˃]?\s*(\d+(?:[.,]\d+)?)/);return m?+m[1].replace(',','.'):null};/* 5.8: «1 247,40» — минг ажратгич */
// [майдон, қатор боши (regex), бўлим чеклови]
const MAP=[
 ['hb',/^Гемоглобин\s*\(HGB\)/i],['hct',/^Гематокрит/i],['mcv',/\(MCV\)/],['plt',/^Тромбоцитлар\s*\(PLT\)/i],
 ['hba1c',/HbA1c/i],['glu',/^Глюкоза(?!\.)/i,'qon'],['cr',/^Креатинин/i,'qon'],['alt',/^АЛТ/],['ast',/^АСТ/],
 ['k',/^Калий/i],['na',/^Натрий/i],['ca',/^Кальций/i],['p',/^Фосфор/i],['ldl',/ЛПНП/],
 ['tsh',/^ТТГ/],['ft4',/(эркин|свободный)\s*(Т4|тироксин)|f\s*T4/i],['tpo',/^Анти[\s-]*ТПО|АТ-ТПО|анти-ТПО/i],['ferr',/^Ферритин/i],['b12',/[BВ]12|Цианокобал[ао]мин/i],
 ['testo',/^Тестостерон(?!\s*эркин)/i],['prl',/^Пролактин/i],['ins',/^Инсулин/i],['cpep',/^С[-–]?пептид/i],['vitd',/25\s*OH|25-OH/i],['acr',/\(ACR\)/],
];
// «Бошқа натижалар» га (Тезкор шу матндан ТГ, ГГТ, эстрадиол ва б. ни олади)
const OTH=[[/^Лейкоцит/i,'Сийдикда лейкоцит','siydik'],[/^Қон\s*\(эритроцит/i,'Сийдикда эритроцит','siydik'],[/^Креатинин/i,'Сийдик креатинини','siydik'],[/^Микроальбумин/i,'Микроальбумин (сийдик)','siydik'],[/^Триглицерид/i,'Триглицеридлар'],[/^ГГТ/,'ГГТ'],[/^Холестерин\s*ЛПВП/i,'ЛПВП'],[/^Холестерин(?!\s*ЛП)/i,'Умумий холестерин'],
 [/^С[-–]?реактив/i,'СРБ'],[/^Кортизол/i,'Кортизол'],[/Антител\w*\s*к\s*тиреоглобулин|АТ-ТГ|anti-?TG/i,'Анти-ТГ'],[/Трийодтиронин\s*свобод/i,'Эркин Т3'],[/Холестерол-?\s*ЛПВП|ЛПВП|HDL/i,'ЛПВП'],[/Фосфатаза\s*щелочн/i,'Ишқорий фосфатаза'],[/^Эстрадиол/i,'Эстрадиол'],[/^Умумий билирубин/i,'Умумий билирубин'],
 [/^Ишқорий фосфатаза/i,'Ишқорий фосфатаза'],[/^Мочевина/i,'Мочевина'],[/^Сийдик кислота/i,'Сийдик кислотаси'],[/^Магний/i,'Магний'],[/^Темир/i,'Темир (зардоб)'],
 [/\(ЭЧТ|СОЭ/,'СОЭ'],[/^Лейкоцитлар\s*\(WBC\)/i,'Лейкоцитлар'],[/^Анти[\s-]*ТГ/i,'Анти-ТГ'],[/^ЛГ\b|лютеин/i,'ЛГ'],[/^ФСГ/i,'ФСГ'],[/^Микроальбумин/i,'Микроальбумин (сийдик)','siydik'],
 [/^f\s*T3|эркин\s*трийод/i,'Эркин Т3'],[/^T3\s*\(/i,'Т3 умумий'],[/^T4\s*\(/i,'Т4 умумий'],[/рТТГ|рецептор/i,'Анти-рТТГ'],[/^ТГ\s*\(Тиреоглоб/i,'Тиреоглобулин'],[/^Кальцитонин/i,'Кальцитонин'],[/^Паратгормон|ПТГ/i,'Паратгормон'],
 [/^Эркин Тестостерон/i,'Эркин тестостерон'],[/^Прогестерон/i,'Прогестерон'],[/ХГЧ/i,'ХГЧ'],[/DHEA|ДГЕА/i,'DHEA-S'],[/^АМГ/i,'АМГ'],[/^Ренин/i,'Ренин'],[/^Альдостерон/i,'Альдостерон'],[/^ИФР/i,'ИФР-1'],
 [/^ГСПГ|SHBG/i,'ГСПГ'],[/^17-OH/i,'17-OH прогестерон'],[/^Соматотропин/i,'Соматотропин'],[/^АКТГ/i,'АКТГ'],[/^Андростендион/i,'Андростендион'],[/^Дигидротестостерон/i,'Дигидротестостерон'],[/^Anti-GAD/i,'Anti-GAD'],
 [/NT-proBNP/i,'NT-proBNP'],[/^Метанефрин қон/i,'Метанефрин (плазма)'],[/Глюкоза\s*2\s*соат/i,'ОГТТ 2 соат'],[/^1\.Глюкоза/i,'ОГТТ 0 соат'],[/^Липаза/i,'Липаза'],[/^α-амилаза|^Амилаза/i,'Амилаза'],
 [/^CK\s+Креатининкиназа/i,'КФК'],[/^ОЖСС/i,'ОЖСС'],[/^Трансферрин/i,'Трансферрин'],[/Фоли кислотаси\)/i,'Фолий кислотаси'],[/^ГОМОЦИСТЕИН/i,'Гомоцистеин'],[/^Умумий ПСА/i,'ПСА умумий'],[/^Эркин ПСА \(/i,'ПСА эркин'],
 /* 5.12.2: умумий қон, коагулограмма, биохимия — олдин тушиб қоларди */
 [/^Эритроцитлар\s*\(RBC\)/i,'Эритроцитлар (RBC)'],[/\(MCH\)|^Эритроцитларда ўртача гемоглобин$/,'MCH'],[/\(MCHC\)|^Эритроцитларда ўртача гемоглобин$/,'MCHC'],[/RDW-CV|^Эритроцитларнинг анизацитоз$/i,'RDW-CV'],[/\(Neu#\)/,'Нейтрофиллар'],[/\(Lym#\)/,'Лимфоцитлар'],[/\(Mon#\)/,'Моноцитлар'],[/\(Eos#\)/,'Эозинофиллар'],[/\(Bas#\)/,'Базофиллар'],
 [/^Протромбин вақти/i,'Протромбин вақти'],[/^Протромбин индекси/i,'Протромбин индекси'],[/ҚФТВ|АЧТВ|АПТВ/i,'АЧТВ'],[/^Бевосита\s*билирубин/i,'Бевосита билирубин'],[/^Умумий оқсил/i,'Умумий оқсил'],
 [/^Оқсил/i,'Сийдикда оқсил','siydik'],[/^Глюкоза/i,'Сийдикда глюкоза','siydik'],[/^Кетон/i,'Сийдикда кетон','siydik'],[/^Солиштирма оғирлиги/i,'Сийдик солиштирма оғирлиги','siydik'],
 [/^Цистатин/i,'Цистатин С'],[/^Альбумин(?!.*креатинин)/i,'Альбумин (қон)'],[/^Ревматоид/i,'Ревматоид омили'],[/^Фибриноген/i,'Фибриноген'],[/^МНО/i,'МНО'],[/^D-\s*димер/i,'D-димер']];
const UNIT=/(мг\/дл|нг\/дл|г\/дл|мкг\/дл|мкг\/л|ммоль\/моль|мг\/г|pg\/ml|ng\/ml|nmol\/l|pmol\/l|mg\/dl|мМЕ\/мл|мМЕ\/л|мкМЕ\/мл|ммоль\/л|мкмоль\/л|нмоль\/л|пмоль\/л|мг\/л|г\/л|пг\/мл|нг\/мл|мкМЕ\/мл|мкЕд\/мл|МЕ\/мл|МЕ\/л|ед\/л|мм\/соат|10ˆ9\/L|%|мг\/ммоль)\s*$/i;
async function lines(file){
  const L=window.pdfjsLib;if(!L)throw new Error('pdf');
  L.GlobalWorkerOptions.workerSrc=window.PDF_WORKER||'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
  const doc=await L.getDocument({data:await file.arrayBuffer()}).promise;const out=[];
  for(let i=1;i<=Math.min(doc.numPages,10);i++){const tc=await (await doc.getPage(i)).getTextContent();const rows=[];
    for(const it of tc.items){if(!it.str.trim())continue;const y=it.transform[5],x=it.transform[4];let r=rows.find(r=>Math.abs(r.y-y)<3);if(!r)rows.push(r={y,c:[]});r.c.push({x,s:it.str.trim()})}
    rows.sort((a,b)=>b.y-a.y).forEach(r=>out.push(r.c.sort((a,b)=>a.x-b.x)))}
  return out}
function parse(rows){
  const all=rows.map(c=>c.map(z=>z.s).join(' '));const txt=all.join('\n');
  if(!/Natija/i.test(txt)||!/Meyori/i.test(txt))return null;                // бизнинг бланка эмас
  const f={},oth=[],SY=[];let sec='qon',MX=1e9,NECH=false;
  const hd=txt.match(/Ф\.И\.О:?\s*([^\d\n]+?)\s+(\d{4})\s*йил/);if(hd){f.name=hd[1].trim().replace(/\s+/g,' ');f.byear=hd[2]}
  for(const cc of rows){const c=cc.map(z=>z.s),line=c.join(' ');
    {const ni=cc.find(z=>/^Natija$/i.test(z.s));if(ni){MX=ni.x+45;continue}}   // натижа «Natija» устуни остида; ундан ўнгдаги рақам — норма
    if(/СИЙДИК ТАҲЛИЛИ|СИЙДИК ЧЎКМАСИ|СИЙДИК МИКРОСКОП|НЕЧИПОРЕНКО/i.test(line)){sec='siydik';NECH=/НЕЧИПОРЕНКО/i.test(line);continue}
    if(/ТАҲЛИЛ|ТАҲЛИЛЛАР|ЭЛЕКТРОЛИТ|ЛИПИД|РЕВМО|ГОРМОН|ВИТАМИН|КОАГУЛО/i.test(line)&&c.length<=3&&!/\d/.test(line)){sec=/КОАГУЛО/i.test(line)?'koag':'qon';NECH=false;continue}
    /* 5.19.4: сийдик бўлими — ҳамма қаторлар («-», «манфий», «+» ҳам) СийдикБуйрак модули учун */
    if(sec==='siydik'&&cc[0]&&cc[0].x<120&&c.length>=2&&!/^\*/.test(c[0])){const vc=cc.findIndex((z,i)=>i>0&&z.x>=200&&z.x<MX);if(vc>0){SY.push({nm:c.slice(0,vc).join(' '),raw:cc[vc].s,norm:cc.filter((z,i)=>i>vc&&z.x<495).map(z=>z.s).join(' '),unit:(cc.find((z,i)=>i>vc&&z.x>=495)||{}).s||'',nech:NECH})}}
    // қийматли устун: номдан кейинги биринчи «рақам» катаги
    const vi=c.findIndex((s,i)=>i>0&&cc[i].x<MX&&/^[<>˂˃]?\s*\d{1,3}(?:[ \u00a0\u202f]\d{3})*(?:[.,]\d+)?$|^[<>˂˃]?\s*\d+(?:[.,]\d+)?$/.test(s));if(vi<1)continue;
    let raw=c[vi];if(/^\d{1,3}$/.test(raw)&&/^\d{3}(?:[.,]\d+)?$/.test(c[vi+1]||'')&&cc[vi+1]&&cc[vi+1].x-cc[vi].x<40)raw=raw+c[vi+1];/* «1» + «247,40» бўлиниб келса */
    const nm=c.slice(0,vi).join(' '),v=N(raw);if(v==null)continue;
    const u=(line.match(UNIT)||[])[1]||'';
    const m=MAP.find(([k,re,s])=>re.test(nm)&&(!s||s===sec));
    if(m&&(sec!=='siydik'||m[0]==='acr')){if(f[m[0]]==null){let vv=v;const B=window.BIRLIK;const fk={ferritin:'ferr',testosterone:'testo'}[m[0]]||m[0];const cvt=B&&B.form(fk,v,u);if(cvt){vv=cvt.v;if(cvt.v!==v)oth.push(`(бирлик айлантирилди: ${fk} ${raw} ${u} → ${String(cvt.v).replace('.',',')} ${cvt.to})`)}else if(m[0]==='ft4'&&/пг\/мл|pg\/ml/i.test(line))vv=Math.round(v*1.287*10)/10;f[m[0]]=m[0]==='vitd'?Math.round(vv*10)/10:vv;if(/^[<˂]/.test(raw))f['_'+m[0]]='<'}continue}
    const o=NECH&&/^(Лейкоцит|Эритроцит)/i.test(nm)?[null,/^Лейкоцит/i.test(nm)?'Нечипоренко: лейкоцит (1 мл да)':'Нечипоренко: эритроцит (1 мл да)','siydik']:OTH.find(([re,lb,s])=>re.test(nm)&&(!s||s===sec)&&!oth.some(x=>x.startsWith(lb+':')));if(o){/* 5.12.2: бир хил номли қаторлар (MCH/MCHC, RDW-CV/SD) — навбатдагисига */const B=window.BIRLIK,cvt=B&&B.label(o[1],v,u);oth.push(cvt?`${o[1]}: ${String(cvt.v).replace('.',',')} ${cvt.to} (${raw} ${u})`:`${o[1]}: ${raw.replace(/[˂]/,'<')} ${u}`.trim())}}
  if(/^(.+?)(ов|ев|ёв)\s/i.test((f.name||'')+' '))f.sex='эркак';else if(/^(.+?)(ова|ева|ёва)\s/i.test((f.name||'')+' '))f.sex='аёл';
  if(SY.length){f._siydik=SY;try{window.SIYDIK_PDF={rows:SY,name:f.name||'',byear:f.byear||'',at:Date.now()};document.dispatchEvent(new CustomEvent('siydik-pdf',{detail:window.SIYDIK_PDF}))}catch(e){}}
  return {f,oth}}
async function tryLocal(list){
  const res=[];for(const fl of list){const r=parse(await lines(fl));if(!r)return null;res.push(r)}
  const f={},oth=[];res.forEach(r=>{Object.assign(f,r.f);r.oth.forEach(x=>{if(!oth.includes(x))oth.push(x)})});
  const keys=Object.keys(f).filter(k=>!k.startsWith('_')&&!['name','byear','sex'].includes(k));if(keys.length<3)return null;return {f,oth,keys}}
// 1) Асосий дастурдаги readPdf фақат 4 бетни ўқир эди — 5-бетдаги D витамин йўқолар эди. Энди 15 бетгача, қаторлар тартиби сақланади.
if(typeof window.readPdf==='function')window.readPdf=readPdf=async function(file){
  const L=window.pdfjsLib;if(!L)throw {code:'pdf'};L.GlobalWorkerOptions.workerSrc=window.PDF_WORKER||'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
  const doc=await L.getDocument({data:await file.arrayBuffer()}).promise;const n=Math.min(doc.numPages,15);let text='';
  for(let i=1;i<=n;i++){const tc=await (await doc.getPage(i)).getTextContent();const rows=[];
    for(const it of tc.items){if(!it.str.trim())continue;const y=it.transform[5];let r=rows.find(r=>Math.abs(r.y-y)<3);if(!r)rows.push(r={y,c:[]});r.c.push({x:it.transform[4],s:it.str.trim()})}
    text+=rows.sort((a,b)=>b.y-a.y).map(r=>r.c.sort((a,b)=>a.x-b.x).map(z=>z.s).join('  ')).join('\n')+'\n'}
  if(text.replace(/\s/g,'').length>150)return {text};
  const mx=typeof maxImgs==='number'?maxImgs:5;const imgs=[];for(let i=1;i<=Math.min(n,mx);i++){const pg=await doc.getPage(i);const vp=pg.getViewport({scale:1.7});const c=document.createElement('canvas');c.width=vp.width;c.height=vp.height;
    await pg.render({canvasContext:c.getContext('2d'),viewport:vp}).promise;imgs.push(await new Promise(r=>c.toBlob(r,'image/jpeg',0.88)))}
  return {imgs}};
// 2) Сунъий интеллект ўқигандан кейин назорат: файлда бор, лекин формага тушмаган кўрсаткичлар — сариқ огоҳлантириш
const BOR={vitd:[/витамин\s*D|25\s*-?\s*OH|кальцифер/i,'D витамин'],hba1c:[/HbA1c|гликирл|гликозил/i,'HbA1c'],tsh:[/ТТГ|TSH/,'ТТГ'],ft4:[/(эркин|свобод\S*)\s*Т4|FT4/i,'Эркин Т4'],tpo:[/ТПО|TPO/i,'Анти-ТПО'],
 testo:[/тестостерон|testosteron/i,'Тестостерон'],prl:[/пролактин|prolactin/i,'Пролактин'],ldl:[/ЛПНП|LDL/i,'ЛПНП'],ferr:[/ферритин|ferritin/i,'Ферритин'],b12:[/B12|цианокобал/i,'B12'],
 ins:[/инсулин(?!орез)|insulin/i,'Инсулин'],cpep:[/пептид|peptide/i,'С-пептид'],hb:[/\(HGB\)|\bHGB\b|^\s*Гемоглобин\b/im,'Гемоглобин'],alt:[/\bАЛТ\b|\bALT\b|аланин/i,'АЛТ'],ast:[/\bАСТ\b|\bAST\b|аспартат/i,'АСТ'],
 cr:[/креатинин|creatinin/i,'Креатинин'],glu:[/глюкоза|glucose/i,'Глюкоза'],k:[/калий|\bK\+/i,'Калий'],na:[/натрий|\bNa\+/i,'Натрий'],plt:[/\(PLT\)|тромбоцитлар/i,'Тромбоцит'],acr:[/\(ACR\)|альбумин.{0,4}креатинин/i,'Альбумин/креатинин']};
async function missedAfterAI(list){let t='';try{for(const f of list.filter(x=>x.type==='application/pdf'||/\.pdf$/i.test(x.name)))t+=(await readPdf(f)).text||''}catch(e){}
  if(!t)return;const E=F.elements;const miss=Object.entries(BOR).filter(([k,[re]])=>E[k]&&!String(E[k].value||'').trim()&&re.test(t)).map(([k,[,nm]])=>nm);
  if(!miss.length)return;const box=document.getElementById('extractOut');if(box)box.insertAdjacentHTML('beforeend',`<div class="al amber" style="margin-top:6px">⚠ Файлда бор, лекин формага тушмаган: <b>${esc(miss.join(', '))}</b> — қўлда киритинг ёки файлни қайта юкланг.</div>`)}
const orig=window.processFiles;if(typeof orig!=='function')return;
window.processFiles=processFiles=async function(list){
  const pdf=list.length&&list.every(x=>x.type==='application/pdf'||/\.pdf$/i.test(x.name));
  if(pdf){let r=null;try{r=await tryLocal(list.slice(0,6))}catch(e){r=null}
    if(r){const box=document.getElementById('extractOut'),E=F.elements;let n=0;
      document.getElementById('fileList').innerHTML=list.slice(0,6).map(x=>`<span>${esc(x.name)}</span>`).join('');
      for(const[k,v]of Object.entries(r.f)){if(k.startsWith('_'))continue;const el=E[k];if(!el)continue;
        if(['name','byear','sex'].includes(k)&&el.value)continue;               // қўлда ёзилганини алмаштирмаймиз
        el.value=String(v);el.classList.add('ff');n++;if(k==='cpep'&&E.cpepu)E.cpepu.value='ng';if(typeof MORE!=='undefined'&&MORE.includes(k)){const m=document.getElementById('more');if(m)m.open=true}}
      if(r.oth.length&&E.other){const o=E.other;const old=o.value.split('\n').filter(l=>!r.oth.some(x=>l.startsWith(x.split(':')[0]+':')));o.value=[...old.filter(Boolean),...r.oth].join('\n');o.classList.add('ff')}
      try{renderCalc();renderAlerts()}catch(e){}
      const sx=r.f.sex?' Жинс фамилиядан аниқланди — текширинг.':' <b>Жинсни танланг.</b>';
      const no=r.oth.filter(x=>!/^\(/.test(x)).length;/* 5.12.2: «Бошқа таҳлиллар»га тушганлари ҳам саналади */
      box.innerHTML=`<div class="note"><b>${n+no} та кўрсаткич киритилди</b> (${n} — асосий майдонларга, ${no} — «Бошқа таҳлиллар»га) — клиника лабораторияси бланкаси, сунъий интеллектсиз ўқилди (интернет шарт эмас).${sx} Сариқ майдонларни текширинг.${r.oth.length?`<br><span class="hint">«Бошқа натижалар»га: ${esc(r.oth.join('; '))}</span>`:''}</div>`;
      window.LAB_PDF_LAST=r;return}}
  const res=await orig(list);try{await missedAfterAI(list)}catch(e){}return res};
window.LabPDF={parse,lines,tryLocal,ver:'5.19.4'};
})();
