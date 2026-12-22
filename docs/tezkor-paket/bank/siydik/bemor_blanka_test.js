// 2.4: бемор бланкасида анализатор/формула бўлимлари йўқ; натижа ва хулоса бор. Ишга тушириш: node bank/siydik/bemor_blanka_test.js <docx iife>
const {chromium}=require('playwright');const path=require('path');const fs=require('fs');
(async()=>{const b=await chromium.launch();const p=await b.newPage();await p.route(/fonts|cdnjs|jsdelivr/,x=>x.abort());await p.goto('file://'+path.resolve(__dirname,'../../namuna_ishlaydigan_tashxis.html'));await p.waitForTimeout(300);
if(process.argv[2])await p.addScriptTag({content:fs.readFileSync(process.argv[2],'utf8')});
const D={ubg:13.4,bil:0,ket:0,ucr:8.8,ery:0,prot:0,malb:10,nit:0,leu:15,glu:28,sg:1.025,ph:5,asc:0.6,acr_lab:3.4};
const L=await p.evaluate(D=>{const a=SiydikBuyrak.hisob(D,{erkak:true},'ru');const D2=Object.assign({},D,{nech_leu:3500});const b=SiydikBuyrak.hisob(D2,{erkak:true},'ru');const D3=Object.assign({},D);delete D3.asc;D3.malb=12;const c=SiydikBuyrak.hisob(D3,{erkak:true},'ru');
 return {tr:a.rows.find(r=>r.k==='leu'),trDx:a.dx.some(d=>/Лейкоцитурия/.test(d.t)),nDx:b.dx.some(d=>/Лейкоцитурия/.test(d.t)),old:c.rows.find(r=>r.k==='leu')}},D);
const r=await p.evaluate(async D=>{const R=SiydikBuyrak.hisob(D,{},'uz');R.ru=SiydikBuyrak.hisob(D,{},'ru');R.bemor={};const h=SiydikBuyrak.blankHtml(R,{});
 let w='';if(window.docx){const bl=await SiydikBuyrak.word(R);const z=await bl.arrayBuffer();w=String(z.byteLength)}
 return {h,dr:R.topilma.length,fr:R.formula.length,w}},D);
const T=[['анализатор бўлими йўқ',!/Что показал анализатор/.test(r.h)],['формула бўлими йўқ',!/Расч[её]ты/.test(r.h)&&!/÷/.test(r.h)],['«Достоверность» йўқ',!/Достоверность/.test(r.h)&&!/недостовер/.test(r.h)],
 ['«стерильная» йўқ',!/Стерильн/i.test(r.h)],['ACR 1,1 ва изоҳ бор',/1,1/.test(r.h)&&/рассчитан по альбумину/.test(r.h)],['битта қатор «предварительный» + сана',/Результат предварительный: на показатели/.test(r.h)&&/пересдать анализ до \d/.test(r.h)],
 ['шифокор учун маълумот сақланган',r.dr>0&&r.fr>0],['полоска 15 = «следы», меъёр <15/мкл',/Следы/.test(L.tr.izoh)&&/<15\/мкл/.test(L.tr.norma)],['фақат излар — лейкоцитурия ташхиси йўқ',!L.trDx],['Нечипоренко 3500 — лейкоцитурия бор',L.nDx],['эритроцит 0 полоска — <10/мкл',/(<|&lt;)10\/мкл/.test(r.h)],['полоска бўлмаса — эски мантиқ',/муж\. ≤3/.test(L.old.norma)],['«Врач-эндокринолог» йўқ',!/эндокринолог/.test(r.h)&&/Врач:/.test(r.h)],
 ['Word тузилди',!process.argv[2]||+r.w>3000]];
let bad=0;for(const[n,ok]of T){console.log((ok?'✅ ':'❌ ')+n);if(!ok)bad++}
fs.writeFileSync('/tmp/bemor_blanka.html',r.h);await b.close();console.log(bad?'БЕМОР БЛАНКАСИ: ХАТО '+bad:'БЕМОР БЛАНКАСИ: ҲАММАСИ ЎТДИ')})()
