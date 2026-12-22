// Сийдик ва буйрак модули (siydik.js) — клиник ҳолатлар + 2 реал бемор PDF (исмлари яширилган)
// Ишга тушириш: NODE_PATH=$(npm root -g) node bank/siydik/siydik_test.js
const {chromium}=require('playwright');const path=require('path');
const HTML='file://'+path.resolve(__dirname,'../../namuna_ishlaydigan_tashxis.html');
const ROWS=require('../real4/rows.json');const PTS=require('../real4/pts.js');
const C=[
 ['Нормал',{prot:0,glu:0,ket:0,nit:0,leu:0,ery:0,malb:10,ucr:8.8,sg:1.018,ph:6},{ayol:true,yosh:40,cr:70},R=>R.A==='A1'&&R.G==='G1'&&/сақланган/.test(R.qisqa)&&!R.nefro.length&&!R.dx.some(d=>/СБК\) G/.test(d.t))&&!/Назорат/.test(R.qisqa)],
 ['Цистит',{nit:1,leu:125,ery:10,prot:0.1},{ayol:true,yosh:30,cr:65,dysur:true},R=>R.dx.some(d=>d.mkb==='N30.0')&&R.tekshir.some(t=>/экма/.test(t))&&R.tavsiya.some(t=>/нитрофурантоин/.test(t))],
 ['Пиелонефрит',{nit:1,leu:500},{ayol:true,yosh:35,cr:80,fever:true,flank:true},R=>R.dx.some(d=>d.mkb==='N10'&&d.d==='шошилинч')],
 ['Асимптоматик бактериурия',{nit:1,leu:70},{ayol:true,yosh:60,cr:70},R=>R.dx.some(d=>/симптоматик/.test(d.t))&&!R.tavsiya.some(t=>/нитрофурантоин/.test(t))],
 ['Гломерулонефрит',{ery:200,m_ery:30,cyl_er:1,prot:1,ucr:10},{erkak:true,yosh:28,cr:110},R=>R.dx.some(d=>d.mkb==='N05.9')&&R.nefro.some(n=>/цилиндр/.test(n))],
 ['Нефротик',{prot:3,ucr:8},{ayol:true,yosh:45,cr:75,alb:24,edema:true},R=>R.nefrotik&&R.dx.some(d=>d.mkb==='N04.9')&&R.nefro.length>0&&R.A==='A3'],
 ['ДБК G3b A3 + KFRE',{malb:150,ucr:4.4,prot:0.3,glu:0,ket:0},{erkak:true,yosh:65,cr:160,dm:true,met:true,ras:true},R=>R.G==='G3b'&&R.A==='A3'&&R.risk==='r'&&R.kfre&&R.kfre.y5>0&&R.tavsiya.some(t=>/1000 мг/.test(t))&&R.dx.some(d=>/E11\.2/.test(d.mkb))],
 ['Суюлган сийдик',{malb:10,ucr:0.9,sg:1.003},{ayol:true,yosh:30,cr:60},R=>R.acr==null&&R.ish.some(t=>/суюлган/.test(t))],
 ['Микрогематурия, 55 ёш, чекади',{m_ery:8,prot:0},{erkak:true,yosh:55,cr:90,smoke:true},R=>R.dx.some(d=>d.mkb==='R31'&&/уролог/.test(d.t))],
 ['иНГЛТ2 глюкозурияси',{glu:55,ket:0,malb:10,ucr:8.8},{erkak:true,yosh:60,cr:90,dm:true,sglt:true},R=>R.rows.find(r=>r.k==='glu').baho==='info'&&!R.dx.some(d=>d.mkb==='R81')],
 ['Ҳомиладор + A2',{malb:80,ucr:8.8},{ayol:true,yosh:30,cr:60,dm:true,preg:true},R=>R.tavsiya.some(t=>/ҲОМИЛАДОРЛИКДА МУМКИН ЭМАС/.test(t))&&!R.tavsiya.some(t=>/иНГЛТ2 \(эмпа/.test(t))],
 ['Кетон 3+ (2-тур)',{ket:8,glu:28,malb:150,ucr:8.8},{ayol:true,yosh:52,cr:71,dm:true},R=>R.tavsiya.some(t=>/иНГЛТ2 — ҲОЗИР ЁЗИЛМАЙДИ/.test(t))&&R.dx.some(d=>d.mkb==='R82.4'&&d.d==='шошилинч')&&R.ish.length>0],
 ['Анализатор А/К чегараси',{malb:30,ucr:8.8,acr_lab:33.9},{ayol:true,yosh:46,cr:70,dm:true},R=>Math.abs(R.acr-3.4)<0.1&&R.ogoh.some(o=>/категорияси/.test(o.t))],
 ['«+» ва «манфий» матн',null,null,null],
 ['RU: ХБП С3б А3 + формулалар',{malb:150,ucr:4.4},{erkak:true,yosh:65,cr:160,dm:true,lang:'ru'},R=>R.dx.some(d=>/ХБП С3б А3/.test(d.t))&&R.formula.some(f=>/CKD-EPI/.test(f.n))&&R.nazorat.length>0&&R.bemorga.length>0&&!/[ўқғҳ]/.test(JSON.stringify([R.dx,R.tavsiya,R.tekshir,R.rows,R.bemorga,R.qisqa]))],
 ['RU: анализатор → аслида',{malb:30,ucr:8.8,acr_lab:33.9,prot:1,glu:0},{ayol:true,yosh:46,cr:70,dm:true,lang:'ru'},R=>R.topilma.length>=2&&/ACR 3,4/.test(JSON.stringify(R.topilma))],
];
(async()=>{const b=await chromium.launch();const p=await b.newPage();await p.route(/fonts|cdnjs|jsdelivr/,x=>x.abort());await p.goto(HTML);await p.waitForTimeout(300);let bad=0;
 for(const[nm,D,c,ok]of C){if(!D){const r=await p.evaluate(()=>{const q=SiydikBuyrak.qv;return [q('ket','3+'),q('prot','манфий'),q('leu','10-15'),q('sg','1025'),q('nit','+'),q('ery','кўп'),q('glu','-')].join('|')});const good=r==='8|0|15|1.025|1|100|0';console.log((good?'✅ ':'❌ ')+nm+(good?'':' → '+r));if(!good)bad++;continue}
  const R=await p.evaluate(([D,c])=>SiydikBuyrak.hisob(D,c,c.lang),[D,c]);const g=ok(R);console.log((g?'✅ ':'❌ ')+nm);if(!g){bad++;console.log('   ',R.qisqa,'|',JSON.stringify(R.dx.map(d=>d.mkb+' '+d.d)),R.G,R.A)}}
 // реал PDF: бемор2 (оқсил 1,0 г/л; А/К анализатор чегараси 33,9)
 for(const k of PTS.filter(x=>x.id==='bemor1'||x.id==='bemor2')){const q=await p.evaluate(([F,R])=>{const E=document.querySelector('#f').elements;for(const e of E){if(e.type!=='button'&&e.type!=='file'&&e.tagName!=='SELECT'&&e.type!=='checkbox')e.value=''}
    const x=LabPDF.parse(R);for(const[k,v]of Object.entries(x.f)){if(!k.startsWith('_')&&E[k])E[k].value=String(v)}E.other.value=x.oth.join('\n');for(const[k,v]of Object.entries(F))if(E[k])E[k].value=v;
    SiydikBuyrak.reset();SiydikBuyrak.open();const S=window.SIYDIK_BUYRAK;return {n:S.rows.length,A:S.A,G:S.G,og:S.ogoh.length,box:!!document.querySelector('#sbRes table')}},[k.f,ROWS[k.id]]);
  const g=q.n>=12&&q.A==='A2'&&q.og>0&&q.box&&(k.id==='bemor2'?q.G==='G1':true);console.log((g?'✅ ':'❌ ')+'Реал PDF '+k.id+' → '+JSON.stringify(q));if(!g)bad++}
 // бланка ва Word
 const bl=await p.evaluate(()=>{const R=window.SIYDIK_BUYRAK;const h=SiydikBuyrak.blankHtml(R,R.bemor);return /КОМПЛЕКСНАЯ ОЦЕНКА ФУНКЦИИ ПОЧЕК/.test(h)&&/KDIGO 2024/.test(h)&&h.length>3000});console.log((bl?'✅ ':'❌ ')+'Бланка HTML');if(!bl)bad++;
 await b.close();console.log(bad?'СИЙДИК: ХАТО '+bad:'СИЙДИК: ҲАММАСИ ЎТДИ')})()
