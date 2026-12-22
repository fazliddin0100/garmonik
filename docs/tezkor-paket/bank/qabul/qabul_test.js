// Қабул листи (qabul.js): ўрнатилиши, хулоса қоидалари, асосий формага таъсир қилмаслиги, Word
const {chromium}=require('playwright');const path=require('path');
const HTML='file://'+path.resolve(__dirname,'../../namuna_ishlaydigan_tashxis.html');const DOCX=process.argv[2]||'';
(async()=>{const b=await chromium.launch();const p=await b.newPage();const err=[];p.on('pageerror',e=>err.push(e.message));await p.route(/fonts|cdnjs|jsdelivr/,x=>x.abort());await p.goto(HTML);await p.waitForTimeout(300);
 if(DOCX)await p.addScriptTag({path:DOCX});let bad=0;const T=(n,ok)=>{console.log((ok?'✅ ':'❌ ')+n);if(!ok)bad++};
 const before=await p.evaluate(()=>[...document.querySelectorAll('#f input,#f textarea,#f select')].map(e=>e.name+'='+e.value).join('|'));
 T('Стационар бўлимида тугма бор',await p.evaluate(()=>!!document.querySelector('#stat #qlBtn')));
 await p.evaluate(()=>{QabulListi.open();const S=QabulListi.state;Object.assign(S.v,{name:'Синов Бемор',byear:'1943',sex:'аёл',bp:'120/85',glu:'5.6',davom:'10',tur:'2-тур'});
   ['chanqash','ogiz','kop_siy','tun_siy','holsiz','koz_hira0','oyoq_ogriq','sezgi_kam','issiq_sovuq','yurish','forma','yurak_ogriq','nafas','yurak_tez','b_kop','hira','ag','ibs','tabletka'].forEach(k=>S.c[k]=true);document.getElementById('qlXul')&&0});
 await p.evaluate(()=>QabulListi.open());await p.waitForTimeout(100);
 const d=await p.evaluate(()=>QabulListi.data());const ks=d.xulosa.map(x=>x.k);
 T('Хулоса: нейропатия, товон (IWGDF ≥2), юрак, кўз',['ney','tovon','yurak','koz'].every(k=>ks.includes(k))&&d.iwgdf>=2);
 T('Шошилинч: юрак оғриғи + ҳансираш → ЭКГ',d.shoshilinch.some(q=>/ЭКГ/.test(q)));
 T('Текширувларда монофиламент ва окулист',d.tekshiruv.some(t=>/монофиламент/.test(t))&&d.tekshiruv.some(t=>/Окулист/.test(t)));
 const after=await p.evaluate(()=>[...document.querySelectorAll('#f input,#f textarea,#f select')].map(e=>e.name+'='+e.value).join('|'));
 T('Асосий формага тегмайди (тугма босилмагунча)',before===after);
 await p.evaluate(()=>document.getElementById('qlToForm').click());const comp=await p.evaluate(()=>document.querySelector('#f [name=complaint]').value);
 T('Тугма босилса — шикоят қўшилади',/Шикоятлари: .*чанқаш/.test(comp));
 await p.evaluate(()=>document.getElementById('qlToForm').click());const comp2=await p.evaluate(()=>document.querySelector('#f [name=complaint]').value);T('Иккинчи марта такрорламайди',comp2===comp);
 const h=await p.evaluate(()=>QabulListi.blankHtml());T('Бланка 1.2: сарлавҳа, фақат белгиланганлар (☐/☒ йўқ, белгиланмаган банд йўқ)',/ҚАНДЛИ ДИАБЕТЛИ БЕМОР УЧУН ҚАБУЛ ЛИСТИ/.test(h)&&!/[☐☒]/.test(h)&&/Чанқаш, оғиз қуриши/.test(h)&&!/Тери қичишиши/.test(h)&&!/Паспорт/.test(h)&&/Артериал гипертония, Ишемик юрак касаллиги/.test(h));
 if(DOCX){const n=await p.evaluate(async()=>{const bl=await QabulListi.word();return bl.size});T('Word тузилди ('+n+' байт)',n>5000)}
 // стационар курсига ўтказиш
 const k0=await p.evaluate(()=>({n:document.getElementById('st_name').value,note:document.getElementById('ku_note').value}));
 await p.evaluate(()=>{document.getElementById('st_name').value='Бошқа Исм'});
 await p.evaluate(()=>document.getElementById('qlKu').click());
 const k1=await p.evaluate(()=>({n:document.getElementById('st_name').value,age:document.getElementById('st_age').value,bp:document.getElementById('st_bp').value,note:document.getElementById('ku_note').value,sel:[...document.querySelectorAll('#ku_dx button[data-ku]')].filter(b=>/var\(--brand\)/.test(b.getAttribute('style')||'')).map(b=>b.textContent)}));
 T('Стационарга: касалликлар белгиланди (полинейропатия, гипертензия, ретинопатия)',['Диабетик полинейропатия','Артериал гипертензия','Диабетик ретинопатия'].every(x=>k1.sel.includes(x)));
 T('Стационарга: бор ёзув ўчирилмади, бўш майдонлар тўлди',k1.n==='Бошқа Исм'&&k1.age==='83'&&k1.bp==='120/85');
 T('Стационарга: шифокор кўрсатмасига шикоят ва хулоса қўшилди',/Қабул листидан:.*шикоятлар.*хулоса/.test(k1.note));
 await p.evaluate(()=>document.getElementById('qlKu').click());const k2=await p.evaluate(()=>({note:document.getElementById('ku_note').value,sel:[...document.querySelectorAll('#ku_dx button[data-ku]')].filter(b=>/var\(--brand\)/.test(b.getAttribute('style')||'')).length}));
 T('Иккинчи босишда такрорламайди ва белгини олиб ташламайди',k2.note===k1.note&&k2.sel===k1.sel.length);
 // қоралама
 await p.reload();await p.waitForTimeout(300);await p.evaluate(()=>document.getElementById('qlBtn').click());const dr=await p.evaluate(()=>QabulListi.state.v.name);
 T('Саҳифа янгиланса — варақ тикланади',dr==='Синов Бемор');
 T('Саҳифада JS хато йўқ',err.length===0);if(err.length)console.log(err);
 await b.close();console.log(bad?'ҚАБУЛ ЛИСТИ: ХАТО '+bad:'ҚАБУЛ ЛИСТИ: ҲАММАСИ ЎТДИ')})()
