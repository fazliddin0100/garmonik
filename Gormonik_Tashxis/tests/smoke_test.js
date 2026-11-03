const {JSDOM}=require('jsdom');const fs=require('fs');
let html=fs.readFileSync('/mnt/user-data/outputs/tashxis.html','utf8').replace(/<script src=[^>]+><\/script>/g,'').replace(/<link[^>]+>/g,'');
const docxSrc=fs.readFileSync('/tmp/dx/package/dist/index.iife.js','utf8');html=html.replace('<script>','<script>'+docxSrc.replace(/<\/script/g,'<\\/script')+'</script><script>');
const errs=[],saved=[];
const store={};const mkCol=(name)=>{store[name]=store[name]||{};const c=store[name];
 const snap=()=>({docs:Object.entries(c).map(([id,d])=>({id,data:()=>d,exists:true})),empty:!Object.keys(c).length});
 return {onSnapshot:(f)=>{setTimeout(()=>f(snap()),0);return()=>{}},get:async()=>snap(),add:async(d)=>{const id='id'+Math.random().toString(36).slice(2,8);c[id]=d;return {id}},
  doc:(id)=>mkDoc(name,id)}};
const mkDoc=(name,id)=>{store[name]=store[name]||{};const c=store[name];return {get:async()=>({exists:!!c[id],data:()=>c[id]}),set:async(d)=>{c[id]=d},update:async(d)=>{c[id]={...c[id],...d}},delete:async()=>{delete c[id]}}};
const db={collection:mkCol,doc:(p)=>{const [n,id]=p.split('/');return mkDoc(n,id)}};
store.drugs={met:{inn:'Метформин',trade:'Глюкофаж',dose:'таб. 500/850/1000 мг',group:'Диабет',pharmacy:true,maxd:3000}};
store.labs={l1:{name:'HbA1c',price_tash:80000,price_bux:60000,group:'Диабет'},l2:{name:'ТТГ',price_tash:70000,price_bux:50000,group:'Гормонлар'}};
const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,beforeParse(w){
 w.setImmediate=setImmediate;w.clearImmediate=clearImmediate;w.TextEncoder=require('util').TextEncoder;w.TextDecoder=require('util').TextDecoder;try{Object.defineProperty(w,'crypto',{value:require('crypto').webcrypto})}catch(e){}
 const sample=async()=>({text:'Шикоятлар: ҳолсизлик'});sample.limits=async()=>({images:{maxCount:5}});
 sample.json=async(p)=>{
  if(p.includes('ЭНГ КЕРАКЛИ лаборатория'))return {tests:[{name:'HbA1c',why:'компенсация',zarur:true},{name:'ТТГ',why:'скрининг',zarur:false}],tayyorlov:'оч қоринга'};
  if(p.includes('инструментал текширув хулосаси'))return {tur:'УТТ жигар',topilmalar:[{t:'Стеатоз',holat:'ўзгариш'}],xulosa:'Жигар стеатози'};
  return {rejim:'Фаол клиник',asosiy:{t:'2-тур қандли диабет, субкомпенсация',icd:'E11.6'},asorat:[],yondosh:[{t:'Жигар ёғли гепатози',icd:'K76.0'}],
   maqsad:[{k:'HbA1c',hozir:'7,7%',target:'<6,5%',foyda:'асорат камаяди'}],dori:[{tur:'таблетка',inn:'Метформин',savdo:'Глюкофаж',doza:'500 мг',qanday:'кунига 2 маҳал',muddat:'доимий',nima:'қанд'},{tur:'томчи',inn:'Натрий хлорид 0,9%',doza:'200 мл',qanday:'вена ичига',muddat:'5 кун',nima:'эритувчи'}],
   nazorat:'1 ой: HbA1c',korik:'2 ой',xavf:['Қусиш'],eslatma:{qand:['Наҳорга 4,4–7'],mumkin_emas:'шакар',haftada:'палов',harkun:'сабзавот',minmax:'',harakat:['5000 қадам'],uyqu:['23:00']},natija:{holat:'Даволаш бошланди'},kerak:['HBsAg']}};
 w.claude={use:async(n)=>({sample,db,downloads:{save:async(o)=>{saved.push(o.filename+' '+(o.data.size||o.data.length));{const n=saved.length;const fr=new w.FileReader();fr.onload=()=>require('fs').writeFileSync('/tmp/jt/f_'+n+'.docx',Buffer.from(fr.result));fr.readAsArrayBuffer(o.data)}if(o.data.buf)require('fs').writeFileSync('/tmp/jt/out_'+saved.length+'.docx',o.data.buf)}},user:{id:async()=>'u1',canEdit:()=>true}})[n]};
 w.confirm=()=>true;w.alert=()=>{};
 w.addEventListener('error',e=>errs.push(e.message));w.console.error=(...a)=>errs.push(a.join(' '));
}});
const w=dom.window,$=s=>w.document.querySelector(s),sleep=t=>new Promise(r=>setTimeout(r,t));
const set=(n,v)=>{const e=w.document.querySelector(`[name="${n}"]`);e.value=v;e.dispatchEvent(new w.Event('input',{bubbles:true}))};
const ok=(n,c)=>console.log((c?'✅':'❌')+' '+n);
(async()=>{await sleep(1500);const D=require('/tmp/dx/package/dist/index.umd.cjs');try{
 for(const t of ['drugs','sets','exam','lab','arch','pat']){$(`header .tabs button[data-tab="${t}"]`).click();ok('tab '+t,!$('#'+t).hidden&&[...w.document.querySelectorAll('main > section')].filter(x=>!x.hidden).length===1)}
 ok('drugs list rendered',$('#d_body').textContent.includes('Метформин'));
 ok('labs both prices',$('#l_body').innerHTML.includes('80000')&&$('#l_body').innerHTML.includes('60000'));
 // archive unlock
 $('#a_pass').value='test123';await w.eval('unlock')('test123');ok('archive unlock',!$('#a_main').hidden);
 set('doctor','Умуров Бобир');set('name','Тестов Тест');set('byear','1980');set('sex','эркак');set('weight','95');set('height','175');set('bp','135/85');set('dmtype','2-тур');set('hba1c','7.7');set('complaint','ҳолсизлик');
 ok('calc BMI',$('#calc').textContent.includes('ТМИ'));
 await w.eval('pickLabs')(false);ok('lab suggestion',$('#labList').textContent.includes('ТТГ'));
 $('#branch').value='bux';$('#branch').dispatchEvent(new w.Event('change'));ok('branch price switch',/60\s?000/.test($('#labTotal').textContent+$('#labList').textContent));
 $('#labWord').click();await sleep(1500);ok('lab receipt docx',saved.some(x=>x.startsWith('tahlil')||x.includes('yo')||x.includes('.docx')));
 await w.eval('readExam')([new w.File([new Uint8Array([1])],'u.jpg',{type:'image/jpeg'})]);ok('exam attached',$('#exAttached').textContent.includes('УТТ жигар'));
 await w.eval('generate')();console.log('OUT:',$('#out').textContent.slice(0,200),'| docx:',typeof w.docx,'| word disabled:',$('#word').disabled);ok('diagnosis with HbA1c',$('#out').textContent.includes('мақсадли HbA1c <6,5% (HbA1c 7,7%)'));
 ok('nurse button enabled',!$('#nurse').disabled);
  $('#branch').value='tash';$('#branch').dispatchEvent(new w.Event('change'));const n0=saved.length;w.addEventListener('unhandledrejection',e=>console.log('UNHANDLED',e.reason&&e.reason.stack));$('#word').click();for(let i=0;i<8;i++){await sleep(300);console.log('word btn:',$('#word').textContent)}ok('word blank docx',saved.length>n0);
 await sleep(500);ok('archived',Object.keys(store.archive||{}).length>=1);
 $('#nurse').click();await sleep(1500);ok('nurse sheet docx',saved.some(x=>x.startsWith('muolaja')));
 $('#exWord')&&$('#exWord').click();await sleep(1500);
 console.log('saved files:',saved);
}catch(e){console.log('TEST ERR',e.stack)}
 console.log('page errors:',errs.slice(0,8));setTimeout(()=>process.exit(0),3000)})();
