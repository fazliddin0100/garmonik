// 5.24.1: Назорат — битта қайта кўрик, ташхис + бузуқ таҳлил бўйича
const {chromium}=require('playwright');const path=require('path');
const HTML='file://'+path.resolve(__dirname,'../../namuna_ishlaydigan_tashxis.html');
const C=[
 ['Раҳмонова: АИТ эутиреоз+семизлик+ДЛП+D',{sex:'аёл',period:'2 ой',tsh:'2.1',tpo:'250',ldl:'3.73',vitd:'13.7'},{asosiy:{t:'Аутоиммун тиреоидит, эутиреоз',icd:'E06.3'},yondosh:[{t:'Семизлик II даража',icd:'E66.0'},{t:'Дислипидемия',icd:'E78.0'},{t:'D витамин танқислиги',icd:'E55.9'}],dori:[{inn:'Холекальциферол'},{inn:'Тирзепатид'}]},
  s=>/2 ойдан кейин/.test(s)&&/липидлар/.test(s)&&/АЛТ/.test(s)&&/D витамин/.test(s)&&/ТТГ/.test(s)&&/Кўрикда: вазн/.test(s)&&!/6 ойда|Йилда|ҳафтада/.test(s)&&!/окулист/.test(s)],
 ['Пролактин+ИР+гипотиреоз',{sex:'аёл',period:'2 ой',tsh:'7.8',prl:'48',glu:'5.6',ins:'22'},{asosiy:{t:'Гипотиреоз',icd:'E03.9'},yondosh:[{t:'Инсулинорезистентлик',icd:'E88.8'},{t:'Гиперпролактинемия',icd:'E22.1'}],dori:[{inn:'Левотироксин'},{inn:'Метформин'}]},
  s=>/ТТГ/.test(s)&&/эркин Т4/.test(s)&&/пролактин/.test(s)&&/инсулин/.test(s)&&/қанд/.test(s)&&!/Йилда/.test(s)],
 ['Тиамазол: 1 ойда хавфсизлик, 3 ойда кўрик',{sex:'аёл',period:'3 ой',tsh:'0.01'},{asosiy:{t:'Диффуз токсик буқоқ',icd:'E05.0'},dori:[{inn:'Тиамазол'}]},
  s=>/3 ойдан кейин/.test(s)&&/олдинроқ: 1 ойда — ТТГ, эркин Т4, умумий қон таҳлили/.test(s)],
 ['Бузуқ таҳлил йўқ, ташхиссиз — бўш эмас хато йўқ',{sex:'эркак',period:'2 ой'},{asosiy:{t:'Соғлом',icd:'Z00.0'},dori:[]},s=>typeof s==='string'],
];
(async()=>{const b=await chromium.launch();const p=await b.newPage();p.on('pageerror',e=>console.log('pageerror',e.message));await p.route(/fonts|cdnjs|jsdelivr/,x=>x.abort());await p.goto(HTML);await p.waitForTimeout(300);let bad=0;
for(const [n,f,R,ok] of C){const s=await p.evaluate(([f,R])=>{const E=document.querySelector('#f').elements;[...document.querySelectorAll('#f [name]')].forEach(e=>{if(e.type!=='radio'&&e.type!=='checkbox'&&e.tagName!=='SELECT')e.value=''});for(const k in f){const e=E[k];if(e&&e.length&&e[0]&&e[0].type==='radio'){[...e].forEach(x=>x.checked=x.value===f[k])}else if(e)e.value=f[k]}return window.buildNazorat(R)},[f,R]);
 const g=ok(s);if(!g)bad++;console.log((g?'✅ ':'❌ ')+n+'\n   '+s)}
console.log(bad?'НАЗОРАТ: ХАТО '+bad:'НАЗОРАТ: ҲАММАСИ ЎТДИ');await b.close()})()
