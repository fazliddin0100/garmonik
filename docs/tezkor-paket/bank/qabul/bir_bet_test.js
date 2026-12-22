// qabul 1.4: оғир ҳолат ҳам 1 бетга сиғади (чоп)
const {chromium}=require('playwright');const path=require('path');
(async()=>{const b=await chromium.launch();const p=await b.newPage();await p.route(/fonts|cdnjs|jsdelivr/,x=>x.abort());await p.goto('file://'+path.resolve(__dirname,'../../namuna_ishlaydigan_tashxis.html'));await p.waitForTimeout(300);
const h=await p.evaluate(()=>{QabulListi.open();const S=QabulListi.state;Object.assign(S.v,{name:'Синов Узунисмли Беморхон',byear:'1950',sex:'эркак',manzil:'Тошкент шаҳри, Юнусобод тумани',tel:'901234567',nech:'Такрорий',muammo:'Оёқда оғриқ, кўз хиралашиши, қанд юқори, уйқусизлик ва ҳолсизлик',height:'170',weight:'95',w1:'100',bel:'110',bp:'150/95',pulse:'88',temp:'36.8',glu:'14.2',hba1c:'10.1',tur:'2-тур',davom:'15',gipo_son:'2',dka:'2024 йил',alg:'пенициллин',berildi:'Натрий хлор 0,9% 200,0 + магнезий 5,0 в/в томчи; Тиоктик кислота 600 мг в/в; гларгин 14 Б 22:00 да'});
QabulListi.SH.forEach(g=>g[2].forEach(([k],i)=>{if(i%2===0)S.c[k]=true}));QabulListi.DN.forEach(([k],i)=>{if(i<5)S.c[k]=true});['ekg','qon','siydik','tabletka','insulin','glukometr'].forEach(k=>S.c[k]=true);
S.dori=[['Глюкофаж (метформин)','1000 мг','2 марта'],['Диабетон MR (гликлазид)','60 мг','эрталаб'],['Лантус (гларгин)','14 Б','22:00 да'],['Лозартан','100 мг','эрталаб'],['Амлодипин','10 мг','кечқурун'],['Розувастатин','20 мг','кечқурун'],['Тромбопол / Кардиомагнил (аспирин)','75 мг','кечқурун'],['Эутирокс (левотироксин)','75 мкг','эрталаб']];
Object.keys(S.xul||{});return QabulListi.blankHtml()});
const q=await b.newPage();await q.setContent(h);await q.pdf({path:'/tmp/qq/bir_bet.pdf',format:'A4',printBackground:true});
const {execSync}=require('child_process');const n=+execSync('pdfinfo /tmp/qq/bir_bet.pdf').toString().match(/Pages:\s+(\d+)/)[1];
console.log((n===1?'✅':'❌')+' оғир ҳолат: '+n+' бет');console.log(n===1?'БИР БЕТ: ҲАММАСИ ЎТДИ':'БИР БЕТ: ХАТО');await b.close()})()
