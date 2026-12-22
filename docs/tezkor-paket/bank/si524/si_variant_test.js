// 5.24: «✨ СИ варианти» — сохта СИ жавоби билан. node bank/si524/si_variant_test.js
const {chromium}=require('playwright');const path=require('path');
const HTML='file://'+path.resolve(__dirname,'../../namuna_ishlaydigan_tashxis.html');
const ANS={tashxis:{asosiy:{t:'Поликистоз тухумдон синдроми (фенотип B), клиник гиперандрогения (гирсутизм)',icd:'E28.2'},asorat:[],yondosh:[{t:'Семизлик I даража (ТМИ 30,1)',icd:'E66.0'}]},
 dori:[{inn:'Ципротерон ацетат + этинилэстрадиол',savdo:'Диане-35',qanday:'1 таблетка кунига 1 марта, бир вақтда, 21 кун, 7 кун танаффус',muddat:'6 ой',nima:'гирсутизм ва ҳайз циклини тартибга солади',holat:'yangi',sabab:'ПКОС 2023: гиперандрогения учун биринчи қатор'},
       {inn:'Метформин',savdo:'Глюкофаж XR 500',qanday:'1–10 кун: 1 таблетка, кейин 2 таблетка кечқурун овқат билан',muddat:'6 ой',nima:'инсулинга сезувчанлик',holat:'bor'}],
 olib_tashlandi:[{inn:'Семаглутид',sabab:'фарзанд режаси аниқланмаган, ТМИ 30 — аввал КОК + метформин'}],tekshiruv:['17-ОН прогестерон (циклнинг 3–5 куни)'],izoh:[{daraja:'amber',matn:'Клиник гиперандрогения — таҳлил норма бўлса ҳам ташхис қўйилади'}]};
async function open(b,F,ans){const p=await b.newPage();p.on('pageerror',e=>console.log('  pageerror',e.message));await p.route(/fonts|cdnjs|jsdelivr/,x=>x.abort());await p.goto(HTML);await p.waitForTimeout(250);
 await p.evaluate(([F,ans])=>{window.TEZ_AI=async(pr)=>{window.__P=pr;return JSON.stringify(ans)};const E=document.querySelector('#f').elements;E.name.value='Синов';for(const[k,v]of Object.entries(F))if(E[k])E[k].value=v},[F,ans]);
 await p.click('#tez');await p.waitForTimeout(350);return p}
(async()=>{const b=await chromium.launch();const T=[];
 const F={sex:'аёл',byear:'2002',complaint:'Ҳайз 2–3 ойда келади, юзда ва иякда тук, вазн ортиши',objective:'Гирсутизм (Ферримен-Галлвей 14), акне',weight:'85',height:'168',bp:'120/80'};
 let p=await open(b,F,ANS);const before=await p.evaluate(()=>window.__tzDbg().rows);
 await p.click('#tzAiV');await p.waitForTimeout(400);
 let h=await p.evaluate(()=>document.querySelector('#tzAivOut').innerText);
 T.push(['панел чиқди (Диане-35, янги)',/Диане-35/.test(h)&&/янги/.test(h)],['промптда шикоят ва объектив',await p.evaluate(()=>/Гирсутизм/.test(window.__P)&&/80% тўғри/.test(window.__P))],['олиб ташланган кўринади',/Семаглутид/.test(h)]);
 await p.click('[data-aiv="apply"]');await p.waitForTimeout(250);
 T.push(['Тезкор режаси ўзгармади',JSON.stringify(await p.evaluate(()=>window.__tzDbg().rows))===JSON.stringify(before)]);
 await p.click('#tzGo');await p.waitForTimeout(400);
 let R=await p.evaluate(()=>({a:R.asosiy,d:R.dori.map(x=>x.inn+'|'+x.savdo),k:R.kerak,si:R.si_varianti,note:document.querySelector('#out').innerText.slice(0,200)}));
 T.push(['бланка: асосий ташхис СИ дан',/клиник гиперандрогения/.test(R.a.t)&&R.a.icd==='E28.2'],['бланка: Диане-35 ва метформин',R.d.some(x=>/Диане-35/.test(x))&&R.d.some(x=>/Метформин/.test(x))&&!R.d.some(x=>/Семаглутид|Оземпик/.test(x))],['бланка: текширув қўшилди',(R.k||[]).some(x=>/17-ОН/.test(x))],['бланкада «СИ варианти қўлланди»',/СИ варианти қўлланди/.test(R.note)]);
 await p.close();
 // қайтариш
 p=await open(b,F,ANS);await p.click('#tzAiV');await p.waitForTimeout(400);await p.click('[data-aiv="apply"]');await p.waitForTimeout(200);await p.click('[data-aiv="undo"]');await p.waitForTimeout(200);await p.click('#tzGo');await p.waitForTimeout(400);
 R=await p.evaluate(()=>({si:!!R.si_varianti,d:R.dori.map(x=>x.inn)}));T.push(['↩ қайтарилганда — Тезкор варианти',!R.si&&!R.d.some(x=>/Ципротерон/.test(x))]);await p.close();
 // банд белгисини олиш
 p=await open(b,F,ANS);await p.click('#tzAiV');await p.waitForTimeout(400);await p.evaluate(()=>{const e=document.querySelector('[data-aivx="r1"]');e.checked=false;e.dispatchEvent(new Event('change'))});await p.click('[data-aiv="apply"]');await p.waitForTimeout(200);await p.click('#tzGo');await p.waitForTimeout(400);
 R=await p.evaluate(()=>R.dori.map(x=>x.inn));T.push(['белгиси олинган дори бланкага кирмайди',!R.some(x=>/Метформин/.test(x))&&R.some(x=>/Ципротерон/.test(x))]);await p.close();
 // хавфсизлик: фарзанд режаси + Диане, eGFR<30 + метформин
 p=await open(b,{...F,complaint:F.complaint+'. Фарзанд режаси бор',cr:'260'},ANS);await p.click('#tzAiV');await p.waitForTimeout(400);h=await p.evaluate(()=>document.querySelector('#tzAivOut').innerText);
 const ck=await p.evaluate(()=>[document.querySelector('[data-aivx="r0"]').checked,document.querySelector('[data-aivx="r1"]').checked]);
 T.push(['⛔ фарзанд режаси + Диане',/ҳомиладорлик\/фарзанд режасида мумкин эмас/.test(h)&&!ck[0]],['⛔ eGFR<30 + метформин',/метформин мумкин эмас/.test(h)&&!ck[1]]);await p.close();
 // эскирган вариант қўлланмайди
 p=await open(b,F,ANS);await p.click('#tzAiV');await p.waitForTimeout(400);await p.click('[data-aiv="apply"]');await p.waitForTimeout(200);
 await p.evaluate(()=>{const e=document.querySelector('[data-tzoff="metformin"]')||document.querySelector('[data-tzoff]');e.checked=false;e.dispatchEvent(new Event('change'))});await p.waitForTimeout(250);
 h=await p.evaluate(()=>document.querySelector('#tzAivOut').innerText);await p.click('#tzGo');await p.waitForTimeout(400);R=await p.evaluate(()=>!!R.si_varianti);
 T.push(['режа ўзгарса — эскирди, қўлланмайди',/эскирди/.test(h)&&!R]);await p.close();
 // СИ йўқ — хато матни, бланка ишлайди
 p=await open(b,F,ANS);await p.evaluate(()=>{window.TEZ_AI=async()=>{throw new Error('тармоқ')}});await p.click('#tzAiV');await p.waitForTimeout(300);h=await p.evaluate(()=>document.querySelector('#tzAivOut').innerText);await p.click('#tzGo');await p.waitForTimeout(400);
 T.push(['СИ хато берса — бланка Тезкор билан ишлайди',/тармоқ/.test(h)&&await p.evaluate(()=>!!R&&!R.si_varianti&&R.dori.length>0)]);await p.close();
 let bad=0;for(const[n,ok]of T){console.log((ok?'✅ ':'❌ ')+n);if(!ok)bad++}console.log(bad?'СИ ВАРИАНТИ: ХАТО '+bad:'СИ ВАРИАНТИ: ҲАММАСИ ЎТДИ');await b.close()})()
