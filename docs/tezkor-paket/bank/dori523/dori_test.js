// 5.23: дори белгисини олиш ва вазн йўли. node bank/dori523/dori_test.js
const {chromium}=require('playwright');const path=require('path');
const HTML='file://'+path.resolve(__dirname,'../../namuna_ishlaydigan_tashxis.html');
const U=(o)=>Object.entries(o).map(([k,v])=>k+': '+v).join('\n');
async function run(b,F,steps){const p=await b.newPage();p.on('pageerror',e=>console.log('  pageerror',e.message));await p.route(/fonts|cdnjs|jsdelivr/,x=>x.abort());await p.goto(HTML);await p.waitForTimeout(250);
 await p.evaluate(F=>{const E=document.querySelector('#f').elements;E.name.value='Синов';for(const[k,v]of Object.entries(F))if(E[k])E[k].value=v},F);
 await p.click('#tez');await p.waitForTimeout(350);const out=[await p.evaluate(()=>window.__tzDbg())];
 for(const s of steps){await p.evaluate(s=>{if(s.oz)document.querySelector(`[data-tzoz="${s.oz}"]`).click();if(s.off){const e=document.querySelector(`[data-tzoff="${s.off}"]`);if(e){e.checked=false;e.dispatchEvent(new Event('change'))}}},s);await p.waitForTimeout(250);out.push(await p.evaluate(()=>window.__tzDbg()))}
 await p.close();return out}
(async()=>{const b=await chromium.launch();const T=[];
 let o=await run(b,{sex:'аёл',byear:'1994',complaint:'Вазн ортиши',weight:'87',height:'155',bp:'110/80',tsh:'2.3'},[{oz:'tabletka'},{off:'psyllium'},{off:'berberine'},{oz:'tirz'},{off:'tirzepatide'}]);
 T.push(['уколсиз: псиллиум олинди',!o[2].rows.includes('psyllium')],['уколсиз: берберин олинди',!o[3].rows.includes('berberine')],['тирзепатид белгиси олинди',!o[5].rows.includes('tirzepatide')]);
 o=await run(b,{sex:'аёл',byear:'1975',complaint:'2-тур қандли диабет. Оземпик 0,5 мг ҳафтада, Глюкофаж 1000 мг',weight:'98',height:'160',hba1c:'7.9',bp:'130/80',ldl:'4.46'},[{oz:'tirz'},{off:'tirzepatide'}]);
 T.push(['диабет: тирзепатид танланса семаглутид йўқ',o[1].rows.includes('tirzepatide')&&!o[1].rows.includes('semaglutide')],['Оземпик тўхтатилади огоҳлантириши',o[1].W.some(w=>/Семаглутид|Оземпик/i.test(w)&&/ТЎХТАТИЛАДИ/.test(w))],['диабет: тирзепатид белгиси олинди',!o[2].rows.includes('tirzepatide')]);
 o=await run(b,{sex:'аёл',byear:'1990',complaint:'Вазн ортиши',weight:'95',height:'160',bp:'120/80',other:U({'Инсулин':'25','HOMA-IR':'5.6'})},[{oz:'tirz'},{off:'metformin'},{oz:'turmush'}]);
 T.push(['тирзепатид йўлида метформин олинди',!o[2].rows.includes('metformin')],['турмуш: ГПП-1 йўқ',!o[3].rows.some(r=>/semaglutide|tirzepatide/.test(r))]);
 let bad=0;for(const[n,ok]of T){console.log((ok?'✅ ':'❌ ')+n);if(!ok)bad++}
 if(bad)console.log(JSON.stringify(o.map(x=>x.rows)));console.log(bad?'ДОРИ 5.23: ХАТО '+bad:'ДОРИ 5.23: ҲАММАСИ ЎТДИ');await b.close()})()
