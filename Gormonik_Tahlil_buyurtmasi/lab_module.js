/* =====================================================================
   Гормоник Плюс — «Таҳлил буюртмаси» модули
   Лаборатория нархномаси → керакли таҳлилларни танлаш → йўлланма ва чек (Word)
   → «Таҳлил кутилмоқда» сифатида шифрланган архивга сақлаш
   → натижа файли ташланганда ташхис ва давони автоматик тузиш.
   ===================================================================== */

/* ---------- лаборатория нархномаси ---------- */
let LABS=[],LABSEL=[],ORDER=[],PENDING_ID=null;
const fmt=n=>Number(n||0).toLocaleString('ru-RU').replace(/,/g,' ');
(async()=>{for(let i=0;i<40&&!db;i++)await new Promise(r=>setTimeout(r,250));if(!db)return;
  db.collection('labs').onSnapshot(s=>{LABS=s.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>(a.group||'').localeCompare(b.group||'')||(a.name||'').localeCompare(b.name||''));renderLabs()},()=>{})})();
function renderLabs(){const q=nrm($('#l_q').value);const L=LABS.filter(l=>!q||nrm(l.name+' '+l.group).includes(q));$('#l_count').textContent=`${L.length} та таҳлил`;
  $('#labNames').innerHTML=LABS.map(l=>`<option value="${esc(l.name)}">${fmt(l.price)} сўм</option>`).join('');
  $('#l_body').innerHTML=L.map(l=>`<tr><td><b>${esc(l.name)}</b></td><td>${fmt(l.price)}</td><td class="g">${esc(l.group||'')}</td><td class="g">${esc(l.prep||'')}</td><td><button data-ldel="${esc(l.id)}">Ўчириш</button></td></tr>`).join('')||'<tr><td colspan="5">Нархнома ҳали юкланмаган.</td></tr>'}
$('#l_q').oninput=renderLabs;
$('#l_body').onclick=async e=>{const id=e.target.dataset.ldel;if(!id)return;try{await db.collection('labs').doc(id).delete()}catch(err){$('#l_msg').textContent='Ўчиришга рухсат йўқ (фақат муҳаррир).'}};
$('#l_add').onclick=async()=>{const o={name:$('#l_name').value.trim(),price:Number($('#l_price').value)||0,group:$('#l_group').value.trim(),prep:$('#l_prep').value.trim()};if(!o.name)return;
  try{await db.collection('labs').add(o);['#l_name','#l_price','#l_prep'].forEach(x=>$(x).value='');$('#l_msg').textContent='Қўшилди: '+o.name}catch(e){$('#l_msg').textContent='Қўшишга рухсат йўқ (фақат муҳаррир).'}};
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
      const o={name:it.name,price:Number(it.price)||0,group:it.group||'Бошқа',prep:it.prep||''};
      try{if(ex){await db.collection('labs').doc(ex.id).update(o);upd++}else{await db.collection('labs').add(o);byName.set(nrm(it.name),o);add++}}catch(e){msg.textContent='Ёзишга рухсат йўқ (фақат муҳаррир).';return}}
    msg.textContent=`Тайёр: ${add} та янги таҳлил, ${upd} та нарх янгиланди.`}
  catch(e){msg.textContent=e&&e.code==='xlsx'?'Excel ўқилмади — CSV қилиб сақланг.':errText(e)}
}

/* ---------- таҳлил буюртмаси ---------- */
async function pickLabs(redo){
  if(!sample||busy)return;const data=collect();
  if(!val('complaint')&&!val('objective')){$('#labMsg').textContent='Аввал шикоят ёки объектив кўрикни ёзинг.';return}
  const cat=LABS.length?LABS.map(l=>`${l.id} | ${l.name} | ${l.price||0} | ${l.group||''}`).join('\n'):'';
  setBusy(true);$('#labMsg').textContent='Таҳлиллар танланмоқда…';
  const recent=HIST.length?`\nОХИРГИ ТАШРИФДАГИ КЎРСАТКИЧЛАР (${new Date(HIST[HIST.length-1].at).toLocaleDateString('ru-RU')}): ${Object.entries(HIST[HIST.length-1].f).filter(([k])=>!['name','byear','doctor','complaint','plan','goal','other','objective','script','allergy'].includes(k)).map(([k,v])=>k+'='+v).join(', ')}`:'';
  const keepOn=LABSEL.filter(t=>t.on).map(t=>t.name),keepOff=LABSEL.filter(t=>!t.on).map(t=>t.name);
  const redoTxt=redo?`\nШИФОКОР ТАНЛАГАН (албатта қолдир): ${keepOn.join('; ')||'—'}\nШИФОКОР ОЛИБ ТАШЛАГАН (қайта қўшма): ${keepOff.join('; ')||'—'}\nШИФОКОР ИЗОҲИ: ${$('#labNote').value||'—'}\n`:'';
  const prompt=`Сен тажрибали эндокринологсан. Бемор шикояти, анамнези ва объектив кўригига қараб ташхис учун ЭНГ КЕРАКЛИ лаборатория таҳлилларини танла.${redoTxt}
Қоидалар: аввал ташхисни аниқлаш ва хавфли ҳолатни истисно қилиш учун зарурлари ("zarur": true), кейин қўшимчалари ("zarur": false). Ортиқча таҳлил буюрма — бемор пулини ҳисобга ол. Яқинда (3 ойдан кам) қилинган ва натижаси бор таҳлилни қайта буюрма, агар клиник зарурат бўлмаса.
${cat?'Фақат шу НАРХНОМАДАН танла ("id" — нархномадаги id). Керакли таҳлил нархномада бўлмаса, "id" бўш қолдириб "name" ини ёз.\nНАРХНОМА (id | номи | нархи | гуруҳи):\n'+cat:'Нархнома йўқ — таҳлил номларини ёз.'}
"tayyorlov" — беморга тайёргарлик бўйича 1–3 жумла (оч қоринга, эрталаб 08–10, биотин 72 соат олдин тўхтатилсин, аёлда циклнинг куни ва б., фақат танланган таҳлилларга мос).
Фақат JSON: {"tests":[{"id":"","name":"","why":"3–6 сўз","zarur":true}],"tayyorlov":"","yonalish":"дастлабки фикр — 1 жумла"}

БЕМОР:
${data.join('\n')}${recent}`;
  try{const r=await sample.json(prompt,{modelTier:'default',cache:false})||{};
    const offSet=new Set(redo?keepOff.map(nrm):[]);const prevOn=redo?LABSEL.filter(t=>t.on):[];
    LABSEL=(r.tests||[]).filter(t=>!offSet.has(nrm(t.name))).map(t=>{const l=LABS.find(x=>x.id===t.id)||LABS.find(x=>nrm(x.name)===nrm(t.name));return {id:l?.id||'',name:l?.name||t.name,price:l?.price||0,prep:l?.prep||'',why:t.why||'',zarur:!!t.zarur,on:!!t.zarur,missing:!l&&LABS.length>0}});
    for(const t of prevOn)if(!LABSEL.some(x=>nrm(x.name)===nrm(t.name)))LABSEL.push({...t,on:true});
    LABSEL.tayyorlov=r.tayyorlov||'';LABSEL.yonalish=r.yonalish||'';renderOrder(true);$('#labMsg').textContent=r.yonalish?'Дастлабки фикр: '+r.yonalish:''}
  catch(e){$('#labMsg').textContent=errText(e)}finally{setBusy(false)}
}
$('#labPick').onclick=()=>pickLabs(false);$('#labRedo').onclick=()=>pickLabs(true);
$('#labAdd').addEventListener('change',()=>{const v=nrm($('#labAdd').value);const l=LABS.find(x=>nrm(x.name)===v)||LABS.find(x=>nrm(x.name).includes(v));
  if(!l){$('#labMsg').textContent='Нархномада топилмади.';return}const ex=LABSEL.find(t=>t.id===l.id);if(ex)ex.on=true;else{const tp=LABSEL.tayyorlov,yo=LABSEL.yonalish;LABSEL.push({id:l.id,name:l.name,price:l.price||0,prep:l.prep||'',why:'шифокор қўшди',zarur:true,on:true});LABSEL.tayyorlov=tp;LABSEL.yonalish=yo}
  $('#labAdd').value='';renderOrder(true)});
function renderOrder(fromPick){
  const L=fromPick?LABSEL:(ORDER.length?ORDER.map(t=>({...t,on:true})):LABSEL);if(!fromPick&&ORDER.length)LABSEL=L;
  if(!L.length){$('#labList').innerHTML='';$('#labAct').hidden=true;$('#labEdit').hidden=true;return}
  $('#labList').innerHTML=`<div class="tw"><table class="t"><tr><th></th><th>Таҳлил</th><th>Нима учун</th><th style="text-align:right">Нархи</th></tr>${L.map((t,i)=>`<tr${t.zarur?'':' style="opacity:.85"'}><td><input type="checkbox" data-li="${i}" ${t.on?'checked':''} style="width:auto"></td><td><b>${esc(t.name)}</b>${t.zarur?'':' <span class="bad">қўшимча</span>'}${t.missing?' <span class="bad" style="color:var(--warn)">нархномада йўқ</span>':''}</td><td class="g">${esc(t.why)}</td><td style="text-align:right;white-space:nowrap">${t.price?fmt(t.price):'—'}</td></tr>`).join('')}</table></div>${LABSEL.tayyorlov?`<div class="note" style="margin-top:8px"><b>Тайёргарлик:</b> ${esc(LABSEL.tayyorlov)}</div>`:''}`;
  $('#labAct').hidden=false;$('#labEdit').hidden=false;updTotal()}
function updTotal(){const sel=LABSEL.filter(t=>t.on);$('#labTotal').textContent=`${sel.length} та таҳлил — жами ${fmt(sel.reduce((s,t)=>s+(t.price||0),0))} сўм`}
$('#labList').addEventListener('change',e=>{const i=e.target.dataset.li;if(i===undefined)return;LABSEL[i].on=e.target.checked;updTotal()});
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
  const K=[new Paragraph({children:[new ImageRun({type:'jpg',data:b64bytes(HDR),transformation:{width:672,height:148}})],spacing:{after:60}}),
    P([run('ТАҲЛИЛЛАРГА ЙЎЛЛАНМА',{b:true,size:15,c:'00523A'})],{al:AlignmentType.CENTER,after:4}),
    P([run('Бемор: ',{b:true}),run(val('name')||'________________'),run('   Туғилган йили: ',{b:true}),run(val('byear')||'____'),run('   Сана: ',{b:true}),run(new Date().toLocaleDateString('ru-RU'))],{after:6}),
    new Table({width:{size:10080,type:WidthType.DXA},columnWidths:ws,borders:lb,rows})];
  const preps=[LABSEL.tayyorlov,...new Set(sel.map(t=>t.prep).filter(Boolean))].filter(Boolean);
  if(preps.length){K.push(P([run('Тайёргарлик:',{b:true,c:'00523A'})],{before:8,after:2}));preps.forEach(p=>K.push(P([run('• '+p,{size:11.5})],{after:1})))}
  K.push(P([run('Натижалар тайёр бўлгач, шифокорга қайта келинг — даво режаси натижага қараб тузилади.',{size:11.5,c:'555555'})],{before:6}));
  K.push(P([run('Шифокор: '+(val('doctor')||'________________________'),{b:true,size:11.5}),run('   Имзо: __________',{size:11.5})],{before:10}));
  const doc=new Document({styles:{default:{document:{run:{font:'Calibri',size:24}}}},sections:[{properties:{page:{size:{width:11906,height:16838},margin:{top:567,bottom:567,left:907,right:907}}},children:K}]});
  const btn=$('#labWord');btn.disabled=true;
  try{const blob=await Packer.toBlob(doc);await dl.save({filename:`tahlil_${(val('name')||'bemor').replace(/[\\/:*?"<>|]/g,'')}.docx`,data:blob});btn.textContent='Юклаб олинди';
    ORDER=sel.map(({id,name,price,prep,why,zarur})=>({id,name,price,prep,why,zarur}));await savePending()}
  catch(e){btn.textContent='Юклаб бўлмади'}
  setTimeout(()=>{btn.textContent='Йўлланма ва чек (Word)';btn.disabled=false},2200)};
async function savePending(){
  if(!db||!AK){$('#labMsg').textContent='Архив қулфланган — бемор «кутилмоқда» сифатида сақланмади (Архив бўлимида паролни киритинг).';return}
  try{const f={};for(const el of F.elements){if(el.name&&el.type!=='file'&&el.type!=='checkbox'&&el.value)f[el.name]=el.value}
    const pk=await hm((val('name')||'')+'|'+(val('byear')||''));const sk=await hm((val('name')||'').split(' ')[0]);const at=new Date().toISOString();
    const c=await encJ({f,r:{},order:ORDER});
    if(PENDING_ID){try{await db.collection('archive').doc(PENDING_ID).delete()}catch(e){}ARCH=ARCH.filter(v=>v.id!==PENDING_ID)}
    const ref=await db.collection('archive').add({at,cat:'Таҳлил кутилмоқда',pk,sk,pending:true,...c});PENDING_ID=ref.id;
    ARCH.push({id:ref.id,at,cat:'Таҳлил кутилмоқда',pk,pending:true,f,r:{},order:ORDER});renderArchive();
    $('#labMsg').textContent='Бемор архивда «Таҳлил кутилмоқда» папкасида сақланди. Натижа келганда: Архив → бемор → «Давом эттириш» → натижа файлини ташланг.'}
  catch(e){$('#labMsg').textContent='Архивга сақлаб бўлмади.'}
}


/* =====================================================================
   АСОСИЙ ДАСТУР БИЛАН БОҒЛАНИШ ЖОЙЛАРИ (index.html даги мавжуд функциялар)
   ===================================================================== */

/* --- Навбатлар алмашинуви: рўйхатга 'lab' қўшилган --- */
// ['pat','drugs','sets','lab','exam','arch','rev'].forEach(t=>$('#'+t).hidden=b.dataset.tab!==t);

/* --- Архивдан «Давом эттириш»: кутилаётган бемор очилади --- */
function continuePatient(pk){const p=patients().find(x=>x.pk===pk);if(!p)return;const last=p.last;const doc=F.elements.doctor.value;
  if(last.pending){F.reset();F.elements.doctor.value=doc;fillForm(last.f);ORDER=last.order||[];PENDING_ID=last.id;HIST=p.visits.filter(v=>!v.pending);R=null;
    $('#out').innerHTML='<div class="empty"><b>Таҳлил натижаларини кутаётган бемор</b>Натижа файлини юқоридаги майдонга ташланг — кўрсаткичлар тўлади ва даво режаси ўзи тузилади.</div>';
    renderOrder();showHist();renderAlerts();tab('pat');$('#extractOut').innerHTML='<div class="note"><b>Буюртма қилинган таҳлиллар:</b> '+esc((ORDER||[]).map(t=>t.name).join(', '))+'</div>';return}
  F.reset();F.elements.doctor.value=doc;fillForm(last.f,['name','byear','sex','height','allergy','dmtype','preg','script']);
  F.elements.goal.value=last.f.goal||'';F.elements.plan.value='Олдинги даво: '+(last.r.dori||[]).map(d=>`${d.inn} ${d.doza||''}`.trim()).join('; ');
  HIST=p.visits;R=null;$('#out').innerHTML=EMPTY;showHist();renderAlerts();tab('pat')}

/* --- Архивга сақлаш: даво тузилгач «кутилмоқда» ёзуви ўчирилади --- */
async function archiveSave(){
  if(!db||!AK||!R||!R.asosiy)return;
  try{const f={};for(const el of F.elements){if(el.name&&el.type!=='file'&&el.type!=='checkbox'&&el.value)f[el.name]=el.value}
    const pk=await hm((val('name')||'')+'|'+(val('byear')||''));const sk=await hm((val('name')||'').split(' ')[0]);
    const at=new Date().toISOString();const c=await encJ({f,r:R,order:ORDER});
    const ref=await db.collection('archive').add({at,cat:catOf(R.asosiy.icd),pk,sk,...c});
    ARCH.push({id:ref.id,at,cat:catOf(R.asosiy.icd),pk,f,r:R,order:ORDER});
    if(PENDING_ID){try{await db.collection('archive').doc(PENDING_ID).delete()}catch(e){}ARCH=ARCH.filter(v=>v.id!==PENDING_ID);PENDING_ID=null}
    renderArchive();
    $('#status').textContent='Архивга сақланди: '+catOf(R.asosiy.icd)}
  catch(e){$('#status').textContent='Архивга сақлаб бўлмади.'}
}

/* --- processFiles() ичида: натижа файли ўқилгач, кутилаётган бемор бўлса ташхис ўзи тузилади --- */
// if(PENDING_ID&&(n||r.other)){box.innerHTML=`<div class="note"><b>${n} та кўрсаткич киритилди.</b> ${esc(r.xulosa||'')} Даво режаси тузилмоқда…</div>`;setBusy(false);generate();return}
