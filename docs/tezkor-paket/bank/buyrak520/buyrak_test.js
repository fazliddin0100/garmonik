// 5.20: Тезкор + сийдик модули — ягона манба, сийдик ташхислари, eGFR дозаси, буйрак даво босқичлари
const {chromium}=require('playwright');const path=require('path');
const HTML='file://'+path.resolve(__dirname,'../../namuna_ishlaydigan_tashxis.html');
const U=(o)=>Object.entries(o).map(([k,v])=>k+': '+v).join('\n');
const C=[
 ['2-тур + A2 G1: иАПФ, иНГЛТ2, статин, босқичлар',{sex:'аёл',byear:'1971',complaint:'2-тур қандли диабет 6 йил',hba1c:'8.1',cr:'70',k:'4.5',bp:'140/85',other:U({'Микроальбумин (сийдик)':'150 мг/л','Сийдик креатинини':'8.8 ммоль/л'})},
   d=>d.rows.some(r=>/^(acei_arb|perindopril|losartan|amlessa|noliprel|vamloset|lortenza|ekvator|co_amlessa|co_vamloset|ekvapress|valodip|co_valodip)$/.test(r))&&d.rows.some(r=>/sglt2|empagliflozin|met_dapa|met_empa/.test(r))&&d.rows.includes('statin')&&d.bq&&d.bq.A==='A2'&&d.bq.s3.some(x=>/финеренон/.test(x))&&d.dxs.some(x=>/нефропат/i.test(x))],
 ['Кетон 3+: иНГЛТ2 ва метформин йўқ, 0-босқич',{sex:'аёл',byear:'1974',complaint:'2-тур қандли диабет',hba1c:'11.2',cr:'71',k:'3.8',bp:'130/80',ket:'8',other:U({'Микроальбумин (сийдик)':'150 мг/л','Сийдик креатинини':'8.8 ммоль/л','Сийдикда кетон':'8'})},
   d=>!d.rows.some(r=>/^(sglt2|empagliflozin|met_dapa|met_empa|metformin)$/.test(r))&&d.bq&&d.bq.s0.some(x=>/Кетоз/.test(x))&&d.dxs.some(x=>/ишончсиз/.test(x))],
 ['eGFR ~36: метформин ≤1000, комбинация йўқ',{sex:'эркак',byear:'1960',complaint:'2-тур қандли диабет',hba1c:'8.0',cr:'170',k:'4.6',bp:'135/80',other:U({'Микроальбумин (сийдик)':'80 мг/л','Сийдик креатинини':'8.8 ммоль/л'})},
   d=>{const r=d.rows.find(x=>x==='metformin');return (!r||/1000 мг/.test(d.y.metformin))&&!d.rows.some(x=>/^met_(dapa|empa|sita|vilda)$/.test(x))&&d.bq&&/G3b/.test(d.bq.G)}],
 ['eGFR ~24: метформин йўқ, финеренон йўқ',{sex:'эркак',byear:'1955',complaint:'2-тур қандли диабет',hba1c:'8.0',cr:'250',k:'4.8',bp:'135/80',other:U({'Микроальбумин (сийдик)':'150 мг/л','Сийдик креатинини':'4.4 ммоль/л'})},
   d=>!d.rows.includes('metformin')&&!d.rows.includes('finerenone')&&d.bq&&d.bq.s3.some(x=>/eGFR <25/.test(x))&&(!d.rows.includes('sglt2')||/суст/.test(d.y.sglt2))],
 ['Цистит: ёндош ташхис N30.0',{sex:'аёл',byear:'1980',complaint:'2-тур қандли диабет. Сийганда ачишиш, тез-тез сийиш',hba1c:'7.5',cr:'65',k:'4.2',bp:'125/80',other:U({'Нитрит':'мусбат','Сийдикда лейкоцит':'125','Микроальбумин (сийдик)':'10 мг/л','Сийдик креатинини':'8.8 ммоль/л'})},
   d=>d.sbDx.some(x=>x.icd==='N30.0')||d.dxs.some(x=>/N30\.0/.test(x))],
 ['Анализатор А/К 33,9 → ҳақиқий 3,4 (A3 эмас)',{sex:'аёл',byear:'1980',complaint:'2-тур қандли диабет',hba1c:'7.5',cr:'65',k:'4.2',bp:'125/80',acr:'33.9',other:U({'Микроальбумин (сийдик)':'30 мг/л','Сийдик креатинини':'8.8 ммоль/л'})},
   d=>Math.abs(d.lab.acr-3.4)<0.05&&d.lab.a_kat===2],
 ['Калий 5,8: иАПФ йўқ, 0-босқич',{sex:'эркак',byear:'1965',complaint:'2-тур қандли диабет',hba1c:'7.8',cr:'110',k:'5.8',bp:'140/85',other:U({'Микроальбумин (сийдик)':'150 мг/л','Сийдик креатинини':'8.8 ммоль/л'})},
   d=>!d.rows.includes('acei_arb')&&d.bq&&d.bq.s0.some(x=>/Калий/.test(x))],
 ['Диабет йўқ, A1 G1: босқичлар йўқ',{sex:'аёл',byear:'1985',complaint:'Ҳолсизлик',cr:'60',k:'4.2',bp:'120/80',tsh:'2.1',other:U({'Микроальбумин (сийдик)':'10 мг/л','Сийдик креатинини':'8.8 ммоль/л'})},
   d=>!d.bq],
 ['Асимптоматик бактериурия: R82.7 ёндош',{sex:'аёл',byear:'1960',complaint:'2-тур қандли диабет',hba1c:'7.2',cr:'70',k:'4.2',bp:'125/80',other:U({'Нитрит':'мусбат','Сийдикда лейкоцит':'70','Микроальбумин (сийдик)':'10 мг/л','Сийдик креатинини':'8.8 ммоль/л'})},
   d=>d.sbDx.some(x=>x.icd==='R82.7')],
 ['eGFR <30 + ҳозир метформин ичяпти → қизил огоҳлантириш',{sex:'эркак',byear:'1950',complaint:'2-тур қандли диабет. Глюкофаж 1000 мг кунига 2 марта ичади',hba1c:'7.8',cr:'260',k:'4.8',bp:'135/80',other:U({'Микроальбумин (сийдик)':'80 мг/л','Сийдик креатинини':'8.8 ммоль/л'})},
   d=>!d.rows.includes('metformin')||d.W.some(w=>/метформин мумкин эмас/.test(w))],
 ['5.21: калий 4,9 — финеренон йўқ',{sex:'эркак',byear:'1965',complaint:'2-тур қандли диабет. Диротон 10 мг ичади',hba1c:'7.8',cr:'90',k:'4.9',bp:'135/80',other:U({'Микроальбумин (сийдик)':'150 мг/л','Сийдик креатинини':'8.8 ммоль/л'})},
   d=>!d.rows.includes('finerenone')&&d.bq&&d.bq.s3.some(x=>/4,8/.test(x))],
 ['5.21: иРАС янги — финеренон 4–8 ҳафтадан кейин',{sex:'эркак',byear:'1965',complaint:'2-тур қандли диабет',hba1c:'7.8',cr:'90',k:'4.4',bp:'145/85',other:U({'Микроальбумин (сийдик)':'150 мг/л','Сийдик креатинини':'8.8 ммоль/л'})},
   d=>!d.rows.includes('finerenone')&&(d.ochiq.some(o=>/^finerenone:.*4–8 ҳафта/.test(o))||d.bq.s3.some(x=>/максимал дозага етгач/.test(x)))],
 ['5.21: иРАС аллақачон бор — финеренон + иНГЛТ2 бирга',{sex:'эркак',byear:'1965',complaint:'2-тур қандли диабет. Диротон 20 мг ичади',hba1c:'7.8',cr:'90',k:'4.4',bp:'135/80',other:U({'Микроальбумин (сийдик)':'150 мг/л','Сийдик креатинини':'8.8 ммоль/л'})},
   d=>d.rasOld&&d.rows.includes('finerenone')&&d.rows.some(r=>/sglt2|empagliflozin|met_dapa|met_empa/.test(r))&&d.bq.s1.some(x=>/финеренон/.test(x))],
];
(async()=>{const b=await chromium.launch();let bad=0;
 for(const[nm,F,ok]of C){const p=await b.newPage();p.on('pageerror',e=>console.log('  pageerror',e.message));await p.route(/fonts|cdnjs|jsdelivr/,x=>x.abort());await p.goto(HTML);await p.waitForTimeout(250);
  await p.evaluate(F=>{const E=document.querySelector('#f').elements;E.name.value='Синов';for(const[k,v]of Object.entries(F))if(E[k])E[k].value=v},F);
  await p.click('#tez');await p.waitForTimeout(350);const d=await p.evaluate(()=>window.__tzDbg());const panel=await p.evaluate(()=>document.querySelector('#out').innerText);
  let g=false;try{g=typeof d==='object'&&ok(d)}catch(e){}
  if(g&&d.bq&&!/Буйрак даво босқичлари/.test(panel))g=false;
  console.log((g?'✅ ':'❌ ')+nm);if(!g){bad++;console.log('   rows',JSON.stringify(d.rows),'ochiq',JSON.stringify(d.ochiq),'\n   bq',JSON.stringify(d.bq),'\n   sbDx',JSON.stringify(d.sbDx),'lab.acr',d.lab&&d.lab.acr,'egfr',d.lab&&d.lab.egfr,'\n   dxs',JSON.stringify(d.dxs))}await p.close()}
 await b.close();console.log(bad?'БУЙРАК 5.20–5.21: ХАТО '+bad:'БУЙРАК 5.20–5.21: ҲАММАСИ ЎТДИ')})()
