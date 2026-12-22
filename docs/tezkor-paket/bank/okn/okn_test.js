const {chromium}=require('playwright');
const C=[
 ['ОКН A2 (оқсил 0,3 г/л, креатинин 10)',{hba1c:'8.5',other:'Сийдикда оқсил: 0.3 г/л\nСийдик креатинини: 10 ммоль/л'},/A2 \(протеинурия: оқсил\/креатинин 30/],
 ['ОКН A3 (0,8 г/л, кр 8)',{hba1c:'8.5',other:'Сийдикда оқсил: 0,8\nСийдик креатинини: 8'},/A3 \(протеинурия: оқсил\/креатинин 100/],
 ['Суткалик 600 мг → A3',{hba1c:'8.5',other:'Суткалик оқсил: 0,6 г'},/A3 \(протеинурия: суткалик оқсил 600/],
 ['Фақат концентрация → даража йўқ',{hba1c:'8.5',other:'Сийдикда оқсил: 0.3 г/л'},null,/концентрация.*A даражаси қўйилмайди/],
 ['Суюлган сийдик → А/К йўқ',{hba1c:'8.5',other:'Микроальбумин (сийдик): 10 мг/л\nСийдик креатинини: 0.9 ммоль/л'},null,/Сийдик суюлган/],
 ['А/К устун (MALB 150/кр 8,8 = 17)',{hba1c:'8.5',other:'Микроальбумин (сийдик): 150 мг/л\nСийдик креатинини: 8.8 ммоль/л\nСийдикда оқсил: 0.3 г/л'},/A2 \(альбуминурия А\/К 17/],

 ['2-тур + кетон 3: 1-турга ўтмайди, метформин кечиктирилади',{hba1c:'11.2',ket:'3',other:'Микроальбумин (сийдик): 150 мг/л\nСийдик креатинини: 8.8 ммоль/л'},/2-тур қандли диабет \(HbA1c/,/Метформин ҳозир ёзилмади/]
];
(async()=>{const b=await chromium.launch();let bad=0;for(const [nm,F,re,reP] of C){const p=await b.newPage();await p.route(/fonts|cdnjs|jsdelivr/,x=>x.abort());await p.goto('file://'+require('path').resolve(__dirname,'../../namuna_ishlaydigan_tashxis.html'));await p.waitForTimeout(300);
 await p.evaluate(F=>{const E=document.querySelector('#f').elements;E.name.value='Синов';E.byear.value='1970';E.sex.value='эркак';E.complaint.value='2-тур диабет 5 йил';for(const[k,v]of Object.entries(F))E[k].value=v},F);
 await p.click('#tez');await p.waitForTimeout(300);const panel=await p.evaluate(()=>document.querySelector('#out').innerText);
 let ok=true;if(re&&!re.test(panel))ok=false;if(reP&&!reP.test(panel))ok=false;if(!re&&/A[23] \(/.test(panel)&&/протеинурия/.test(panel))ok=false;
 console.log((ok?'✅ ':'❌ ')+nm);if(!ok){bad++;const m=panel.match(/Диабетик нефропатия[^\n]*/);console.log('   ',m?m[0]:'нефропатия йўқ')}await p.close()}
await b.close();console.log(bad?'ХАТО '+bad:'ОКН: ҲАММАСИ ЎТДИ')})()
