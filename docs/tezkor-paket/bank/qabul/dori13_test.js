// qabul 1.3: тайёр дорилар — чип, ғилдирак, бошқа, эркин матн
const {chromium}=require('playwright');const path=require('path');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1300,height:900}});const er=[];p.on('pageerror',e=>er.push(e.message));await p.route(/fonts|cdnjs|jsdelivr/,x=>x.abort());await p.goto('file://'+path.resolve(__dirname,'../../namuna_ishlaydigan_tashxis.html'));await p.waitForTimeout(300);
await p.evaluate(()=>{try{localStorage.clear()}catch(e){};let e=document.getElementById('qlBox');while(e){if(getComputedStyle(e).display==='none')e.style.display='block';e=e.parentElement}window.QabulListi.open();let x=document.getElementById('qlBox');while(x){if(getComputedStyle(x).display==='none')x.style.display='block';x=x.parentElement}});await p.waitForTimeout(200);
const clk=async n=>{await p.click(`[data-qadd="${n}"]`);await p.waitForTimeout(60)};
for(const n of ['Эутирокс (левотироксин)','Амарил (глимепирид)','Тромбопол / Кардиомагнил (аспирин)','Индап (индапамид)','Глюкофаж (метформин)'])await clk(n);
await clk('Глюкофаж (метформин)');// иккинчи босиш — олиб ташлайди
const sel=await p.$('[data-qds="1,1"]');const bx=await sel.boundingBox();await p.mouse.move(bx.x+20,bx.y+8);await p.mouse.wheel(0,100);await p.waitForTimeout(80);
await p.selectOption('[data-qds="2,1"]','150 мг');
await p.click('#qlAddDori');await p.waitForTimeout(80);await p.fill('[data-qd="4,0"]','Кавинтон');await p.fill('[data-qd="4,1"]','5 мг');await p.fill('[data-qd="4,2"]','3 марта');
await p.selectOption('[data-qds="0,1"]','✎ бошқа…');await p.waitForTimeout(80);await p.fill('[data-qd="0,1"]','62,5 мкг');
const D=await p.evaluate(()=>window.QabulListi.data().dorilar);const H=await p.evaluate(()=>window.QabulListi.blankHtml());
await p.screenshot({path:'/tmp/qq/dori13.png',clip:await (async()=>{const e=await p.$('.qdt');const r=await e.boundingBox();return {x:0,y:Math.max(0,r.y-560),width:1300,height:r.height+640}})()});
console.log(JSON.stringify(D));
const T=[['5 та дори, метформин олиб ташланган',D.length===5&&!D.some(r=>/Глюкофаж/.test(r[0]))],['стандарт доза: Эутирокс 50 → бошқа 62,5',D[0][1]==='62,5 мкг'&&/нонуштадан 30/.test(D[0][2])],['ғилдирак: Амарил 2→3 мг',D[1][1]==='3 мг'],['танлов: аспирин 150',D[2][1]==='150 мг'],['эркин матн: Кавинтон',D[4].join('|')==='Кавинтон|5 мг|3 марта'],['бланкада дорилар',/Амарил \(глимепирид\)/.test(H)&&/Кавинтон/.test(H)&&!/✎/.test(H)],['хато йўқ',!er.length]];
let bad=0;for(const[n,ok]of T){console.log((ok?'✅ ':'❌ ')+n);if(!ok)bad++}if(er.length)console.log(er);console.log(bad?'ДОРИ 1.3: ХАТО '+bad:'ДОРИ 1.3: ҲАММАСИ ЎТДИ');await b.close()})()
