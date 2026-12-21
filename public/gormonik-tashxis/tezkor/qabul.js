/* ===== ҚАНДЛИ ДИАБЕТЛИ БЕМОР УЧУН ҚАБУЛ ЛИСТИ (v1.1, 20.12.2026) =====
   Гормоник Плюс. «🏥 Стационар» бўлимида: бемор оғзидан шикоят ва маълумотлар белгиланади → архив учун Word / чоп этиш.
   Алоҳида модул: Тезкор, протоколлар, дорилар ва бошқа модулларга ТЕГМАЙДИ. Асосий формага фақат
   «Шикоятларни асосий формага қўшиш» тугмаси босилгандагина ёзади (қўшади, ўчирмайди).
   Хулоса қоидалари: ADA Standards of Care 2025 (комплекс тиббий баҳолаш), IWGDF 2023 (диабетик товон),
   ADA/EASD гипогликемия таснифи. Сунъий интеллект ишлатилмайди.
   Созлаш: window.QABUL_MOUNT — қаерга (одатий: '#stat' бўлимининг боши);
           window.QABUL_SAVE(blob, filename, data) — Word ва маълумотни серверда архивлаш (бўлмаса юклаб олинади);
           window.QabulListi.data() — тўлдирилган маълумот (JSON) — базада сақлаш учун. */
(function(){
'use strict';
const VER='1.1 (20.12.2026)';
const esc=s=>String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const nf=x=>{if(x==null||x==='')return null;const v=parseFloat(String(x).replace(',','.'));return isNaN(v)?null:v};
const F=(x,d=1)=>x==null||isNaN(x)?'':String(Math.round(x*10**d)/10**d).replace('.',',');

/* ---------- 1. Шикоятлар рўйхати (қоғоз варақдан кенгайтирилган) ---------- */
const SH=[
 ['umumiy','Асосий шикоятлар (юқори қанд)',[['chanqash','Чанқаш'],['ogiz','Оғиз қуриши'],['kop_siy','Кўп пешоб қилиш'],['tun_siy','Тунда кўп пешоб қилиш'],['holsiz','Чарчаш / ҳолсизлик'],['vazn_kam','Вазн камайиши'],['vazn_osh','Вазн ошиши'],['ishtaha','Иштаҳа ошиши'],['qichish','Тери қичишиши'],['yara_sekin','Яралар секин битиши'],['infeksiya','Тез-тез инфекция (тери, жинсий аъзо)'],['koz_hira0','Кўз хиралашиши']]],
 ['gipo','Гипогликемия (қанд тушиши) белгилари',[['titrash','Қалтираш, титраш'],['ter','Тер босиши'],['gipo_yurak','Юрак тез уриши (оч қолганда)'],['ochlik','Кучли очлик'],['bosh_ayl','Бош айланиши'],['tun_ter','Тунда терлаш, даҳшатли туш'],['hush','Ҳушдан кетиш / бировнинг ёрдами керак бўлган'],['sezmaydi','Қанд тушганини сезмайди']]],
 ['nerv','Оёқ ва нерв шикоятлари',[['oyoq_ogriq','Оёқда оғриқ'],['sanchish','Санчиш'],['kuyish','Куйиш, ачишиш'],['uvishish','Увишиш'],['sezgi_kam','Сезги камайиши'],['sezmaslik','Умуман сезмаслик'],['issiq_sovuq','Муздек / иссиқни сезмаслик'],['tunda_kuch','Кечаси кучаяди'],['yurish','Юриш қийинлашиши, гандираклаш'],['tirish','Тиришиш (судорога)'],['qol_uvish','Қўлларда увишиш']]],
 ['tovon','Оёқда хавфли белгилар (диабетик товон)',[['yara','Яра'],['mozol','Мозол / тери чатнаши'],['qizarish','Қизариш'],['shish_oyoq','Оёқ шиши (бир томонлама)'],['irik','Ириң (ажралма)'],['forma','Оёқ формаси ўзгарган (Шарко)'],['tirnoq','Тирноқ замбуруғи, ўсиб кирган тирноқ'],['sovuq_oyoq','Оёқ совуқ / рангпар'],['hromota','Юрганда болдир оғриғи, тўхтаб дам олади'],['amputatsiya','Ампутация / яра анамнезида бор']]],
 ['yurak','Юрак ва қон томир',[['yurak_ogriq','Юрак соҳасида оғриқ'],['nafas','Нафас қисиши'],['yurak_tez','Юрак тез ёки нотекис уриши'],['shish_ikki','Иккала оёқда шиш'],['bosh_ogriq','Бош оғриғи'],['orto','Ўрнидан турганда кўз қоронғилашиши, бош айланиши']]],
 ['buyrak','Буйрак ва пешоб',[['b_kop','Кўп пешоб'],['achish','Пешобда ачишиш'],['qon_siy','Пешобда қон'],['ushlay','Пешобни ушлаб туролмаслик'],['kopik','Пешоб кўпикланади'],['yuz_shish','Эрталаб юз, қовоқ шиши'],['bel','Бел соҳасида оғриқ']]],
 ['oshqozon','Ошқозон-ичак',[['kongil','Кўнгил айниши'],['qusish','Қусиш'],['qorin','Қорин оғриғи'],['toyish','Тез тўйиш, ошқозонда оғирлик'],['ich_qot','Ич қотиши'],['ich_ket','Ич кетиши (айниқса тунда)']]],
 ['koz','Кўз шикоятлари',[['hira','Хира кўриш'],['qorongi','Кўз олди қоронғилашиши, доғлар, «пашша»'],['koz_ogriq','Кўзда оғриқ'],['tusatdan','Тўсатдан кўриш пасайиши']]],
 ['jinsiy','Жинсий ва урологик',[['erek','Эрекция заифлиги'],['libido','Жинсий хоҳиш пасайиши'],['qin','Аёлларда қин қуриши, қичишиш'],['hayz','Ҳайз бузилиши']]],
 ['teri','Тери ва оғиз бўшлиғи',[['milk','Милк қонаши, тиш қимирлаши'],['teri_inf','Тери йирингли тошмалари'],['akantoz','Бўйин, қўлтиқ терисининг қорайиши'],['qurugi','Тери қуруқлиги, ёрилиши']]],
 ['ruhiy','Руҳий ҳолат ва уйқу',[['kayfiyat','Кайфият тушкунлиги'],['uyqu','Уйқу бузилиши'],['xotira','Хотира пасайиши'],['tashvish','Диабетдан доимий ташвиш, чарчоқ'],['xurrak','Хуррак, кечаси нафас тўхташи']]]];
const DN=[['ag','Артериал гипертония'],['ibs','Ишемик юрак касаллиги'],['infarkt','Инфаркт / инсульт / стент анамнезида'],['ye','Юрак етишмовчилиги'],['sbk','Сурункали буйрак касаллиги'],['gep','Гепатит B / C'],['jigar','Жигар ёғланиши'],['qalqon','Қалқонсимон без касаллиги'],['podagra','Подагра'],['anemiya','Анемия'],['sil','Сил'],['onko','Онкология']];
const XF=[['chekish','Чекади / носвой'],['alkogol','Алкоголь'],['kamharakat','Кам ҳаракат'],['oila','Оилада диабет'],['gdm','Ҳомиладорликда диабет бўлган'],['katta_bola','4 кг дан оғир бола туққан']];
const DAVO=[['insulin','Инсулин олади'],['tabletka','Таблетка олади'],['glp','ГПП-1 (Оземпик ва б.)'],['davosiz','Даво олмайди'],['glukometr','Глюкометри бор']];
const TUR=['','1-тур','2-тур','LADA','Ҳомиладорлик диабети','Бошқа тури','Аниқланмаган'];

/* ---------- 2. Ҳолат ---------- */
const S={on:false,v:{},c:{},dori:[['','','']],xul:{},xulTouched:{},sig:''};
/* garmonik: қоралама браузерда (localStorage) эмас — window.QABUL_DRAFT {get,set,del} орқали серверда (ҳар шифокорга алоҳида); hook бўлмаса қоралама сақланмайди */const QD=()=>window.QABUL_DRAFT&&typeof window.QABUL_DRAFT==='object'?window.QABUL_DRAFT:null;
  function dSave(){try{const q=QD();if(q&&q.set)q.set({v:S.v,c:S.c,dori:S.dori,xul:S.xul,xulTouched:S.xulTouched,at:Date.now()})}catch(e){}}
function dLoad(){try{const q=QD();const d=q&&q.get?q.get():null;if(d&&d.v&&Date.now()-d.at<7*864e5){Object.assign(S,{v:d.v,c:d.c||{},dori:d.dori&&d.dori.length?d.dori:[['','','']],xul:d.xul||{},xulTouched:d.xulTouched||{}});return true}}catch(e){}return false}
function dDel(){try{const q=QD();if(q&&q.del)q.del()}catch(e){}}
const VAL=id=>{const e=document.getElementById(id);return e?String(e.value||'').trim():''};
const FV=k=>{const e=document.querySelector(`#f [name="${k}"]`);return e?String(e.value||'').trim():''};
function prefill(){const v=S.v,set=(k,x)=>{if((v[k]==null||v[k]==='')&&x)v[k]=x};
  set('name',VAL('st_name')||FV('name'));set('byear',FV('byear'));const ag=nf(VAL('st_age'));if(!v.byear&&ag)v.byear=String(new Date().getFullYear()-ag);
  const sx=VAL('st_sex')||FV('sex');set('sex',/^f|аёл/i.test(sx)?'аёл':/^m|эркак/i.test(sx)?'эркак':'');
  set('weight',VAL('st_w')||FV('weight'));set('height',FV('height'));set('bp',VAL('st_bp')||FV('bp'));set('pulse',VAL('st_hr'));set('glu',VAL('st_glu')||FV('glu'));set('hba1c',FV('hba1c'));
  set('alg',VAL('ku_alg'));if(!S.dori.some(r=>r[0])&&VAL('ku_home'))S.dori=VAL('ku_home').split(/[;,]\s*/).filter(Boolean).map(x=>[x,'','']).concat([['','','']]);
  if(!v.sana)v.sana=new Date().toISOString().slice(0,10)}
function sigNow(){return [VAL('st_name')||FV('name'),FV('byear')].join('|')}

/* ---------- 3. Хулоса (автоматик таклиф — шифокор ўзгартиради) ---------- */
function hisob(){const c=S.c,v=S.v,on=k=>!!c[k];const yosh=nf(v.byear)?new Date().getFullYear()-nf(v.byear):null;
  const w=nf(v.weight),h=nf(v.height),w1=nf(v.w1),glu=nf(v.glu),hb=nf(v.hba1c);const bmi=w&&h?w/Math.pow(h/100,2):null;
  const bp=String(v.bp||'').match(/(\d{2,3})\s*\/\s*(\d{2,3})/);const sbp=bp?+bp[1]:null,dbp=bp?+bp[2]:null;
  const nerv=['oyoq_ogriq','sanchish','kuyish','uvishish','sezgi_kam','sezmaslik','issiq_sovuq','tunda_kuch','qol_uvish'].filter(on).length;
  const sezgisiz=on('sezgi_kam')||on('sezmaslik')||on('issiq_sovuq');
  const pad=on('hromota')||on('sovuq_oyoq');const def=on('forma')||on('mozol')||on('tirnoq');const tarix=on('amputatsiya');
  const tovonAkt=on('yara')&&(on('qizarish')||on('irik')||on('shish_oyoq'));
  // IWGDF 2023 хавф тоифаси (тахминий — монофиламент билан тасдиқланади)
  let iw=0;if(sezgisiz||pad)iw=1;if((sezgisiz&&pad)||((sezgisiz||pad)&&def))iw=2;if(tarix||on('yara'))iw=3;
  const X=[];const add=(k,t,why)=>X.push({k,t,why});
  if(nerv>=2||sezgisiz)add('ney','Полинейропатияга шубҳа','оёқда '+nerv+' та нейропатик белги'+(sezgisiz?', сезги камайган':''));
  if(iw>=1||on('yara')||on('forma'))add('tovon',`Диабетик товон хавфи — IWGDF ${iw}-тоифа${iw>=2?' (юқори)':''}`,['сезги камайиши','қон айланиши бузилиши','оёқ деформацияси','яра/ампутация анамнези'].filter((x,i)=>[sezgisiz,pad,def,tarix||on('yara')][i]).join(', ')||'белгилар');
  const cvr=on('yurak_ogriq')||on('nafas')||on('yurak_tez')||on('shish_ikki')||c.ag||c.ibs||c.infarkt||c.ye||c.chekish||(sbp&&sbp>=140)||(yosh&&yosh>=55);
  if(cvr)add('yurak','Юрак-қон томир хавфи',[c.ibs||c.infarkt?'ИЮК/инфаркт/инсульт':'',c.ag||(sbp&&sbp>=140)?'гипертония':'',c.chekish?'чекиш':'',on('yurak_ogriq')?'юрак оғриғи':'',on('nafas')?'ҳансираш':'',yosh&&yosh>=55?yosh+' ёш':''].filter(Boolean).join(', '));
  if(['kopik','yuz_shish','qon_siy'].some(on)||c.sbk)add('buyrak','Буйрак асоратига шубҳа',[c.sbk?'СБК':'',on('kopik')?'пешоб кўпикланади':'',on('yuz_shish')?'эрталабки шиш':'',on('qon_siy')?'пешобда қон':''].filter(Boolean).join(', '));
  if(['hira','qorongi','koz_ogriq','tusatdan','koz_hira0'].some(on))add('koz','Кўз асоратига (ретинопатия) шубҳа','кўз шикоятлари');
  const avt=['toyish','ich_ket','orto','erek','ushlay'].filter(on).length;if(avt>=2)add('avt','Автоном нейропатияга шубҳа',avt+' та белги (гастропарез, ортостатик, эректил ва б.)');
  const hypo=['titrash','ter','gipo_yurak','ochlik','tun_ter','hush','sezmaydi'].filter(on).length;
  if(hypo>=2||on('hush')||on('sezmaydi'))add('gipo',on('hush')?'Оғир гипогликемия анамнези (3-даража)':on('sezmaydi')?'Гипогликемияни сезмаслик':'Гипогликемия эпизодлари',(c.insulin?'инсулин':'')+(c.tabletka?' / сульфонилмочевина бўлиши мумкин':''));
  const hiper=['chanqash','ogiz','kop_siy','tun_siy','vazn_kam'].filter(on).length;
  if((hiper>=3&&(glu==null||glu>=10))||(glu&&glu>=13.9)||(hb&&hb>=9))add('dekomp','Диабет декомпенсацияси белгилари',[hiper>=3?hiper+' та гипергликемия белгиси':'',glu?'қанд '+F(glu):'',hb?'HbA1c '+F(hb)+'%':''].filter(Boolean).join(', '));
  if(['kayfiyat','tashvish','xotira'].filter(on).length>=2)add('ruhiy','Депрессия / диабет дистрессига скрининг керак (PHQ-9)','руҳий шикоятлар');
  if(on('xurrak')&&bmi&&bmi>=30)add('apnoe','Уйқуда апноэга шубҳа','хуррак + семизлик');
  // Шошилинч
  const Q=[];if(tovonAkt)Q.push('Оёқда яра + қизариш/ириң/шиш — инфекцияланган диабетик товон: шу куни жарроҳ/подиатр');
  if(on('yurak_ogriq')&&(on('nafas')||on('ter')))Q.push('Юрак оғриғи + ҳансираш/тер — ЭКГ ва тропонин шу заҳоти');
  if(glu&&glu>=16.7&&(on('qusish')||on('qorin')||on('kongil')))Q.push('Қанд ≥16,7 + қусиш/қорин оғриғи — кетоацидоз: қонда кетон, КЩС');
  if(glu!=null&&glu<3.9)Q.push('Қанд <3,9 — гипогликемия: 15 г тез углевод, 15 дақиқада қайта ўлчаш');
  if(on('tusatdan'))Q.push('Тўсатдан кўриш пасайиши — шу куни окулист');
  if(sbp&&(sbp>=180||(dbp&&dbp>=120)))Q.push(`Босим ${v.bp} — гипертензив криз хавфи`);
  if(Q.length)add('shosh','Шошилинч кўрик керак',Q.length+' та қизил белги');
  // Тавсия этиладиган текширувлар (ADA 2025 комплекс баҳолаш)
  const T=['HbA1c, оч қоринга қанд','Липидлар спектри','Қонда креатинин (eGFR), калий','Сийдикда альбумин/креатинин (А/К)','АЛТ, АСТ','Умумий қон таҳлили','ЭКГ'];
  if(X.some(x=>x.k==='ney'||x.k==='tovon')||true)T.push('Оёқ кўриги: 10 г монофиламент, вибрация (128 Гц), оёқ пульси');
  if(pad||(yosh&&yosh>=50))T.push('Тўпиқ-елка индекси (ТЕИ)');
  T.push('Окулист: кўз туби (кенгайтирилган қорачиқ билан)');
  if(c.tabletka&&/метформин|глюкофаж|сиофор|янумет|галвус ?мет|дапамет|синджарди/i.test(S.dori.map(r=>r[0]).join(' ')))T.push('B12 витамини (метформин узоқ ичилган)');
  if(c.qalqon||on('vazn_osh')||on('holsiz'))T.push('ТТГ');
  if(X.some(x=>x.k==='yurak')&&(on('nafas')||on('shish_ikki')))T.push('ЭхоКГ, NT-proBNP');
  if(X.some(x=>x.k==='avt'))T.push('Ортостатик синама (ётиб/туриб босим)');
  if(on('xurrak'))T.push('STOP-BANG сўровномаси');
  return {yosh,bmi,dw:w&&w1?w-w1:null,iw,X,Q,T}}

/* ---------- 4. Экранда ---------- */
const box=()=>document.getElementById('qlBox');
const inp=(k,lab,ph,w)=>`<label style="font-size:12px;display:flex;flex-direction:column;${w?'grid-column:span '+w:''}">${esc(lab)}<input data-qv="${k}" value="${esc(S.v[k]??'')}" placeholder="${esc(ph||'')}" style="padding:4px 6px"></label>`;
const cb=(k,t)=>`<label style="display:inline-flex;flex-direction:row;gap:5px;align-items:center;font-size:13px;margin:2px 12px 2px 0;cursor:pointer;width:auto"><input type="checkbox" data-qc="${k}" ${S.c[k]?'checked':''} style="width:auto;margin:0">${esc(t)}</label>`;
function draw(){const b=box();if(!b)return;if(!S.on){b.innerHTML='';return}prefill();
  const G=(t,inner)=>`<div style="border-top:1px solid var(--line,#e5e7eb);padding:8px 0"><div style="font-weight:700;font-size:13px;margin-bottom:4px">${t}</div>${inner}</div>`;
  b.innerHTML=`<div class="card" style="padding:14px 16px;margin-bottom:16px;border:1.5px solid var(--brand,#0B6B4A)">
  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap"><h3 style="margin:0">📝 Қандли диабетли бемор учун қабул листи</h3><span class="hint">v${VER} · бемор оғзидан белгиланг → Word (архив)</span></div>
  ${G('Бемор',`<div class="grid" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:6px">${inp('name','Ф.И.Ш.','',2)}${inp('sana','Сана','йййй-оо-кк')}${inp('byear','Туғилган йили','1960')}
    <label style="font-size:12px;display:flex;flex-direction:column">Жинси<select data-qv="sex" style="padding:4px"><option value=""></option><option ${S.v.sex==='эркак'?'selected':''}>эркак</option><option ${S.v.sex==='аёл'?'selected':''}>аёл</option></select></label>
    ${inp('manzil','Яшаш манзили','',2)}${inp('tel','Телефон')}${inp('pasport','Паспорт')}
    <label style="font-size:12px;display:flex;flex-direction:column">Мурожаат<select data-qv="nech" style="padding:4px">${['','Биринчи марта','Такрорий','Стационарга қайта ётқизиш'].map(o=>`<option ${S.v.nech===o?'selected':''}>${o}</option>`).join('')}</select></label>
    ${inp('muammo','Ҳозирги асосий муаммо','масалан: оёқ оғриғи, қанд баланд',3)}</div>`)}
  ${G('Объектив',`<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:6px">${inp('height','Бўйи, см')}${inp('weight','Ҳозирги вазн, кг')}${inp('w1','1 йил олдинги вазн')}${inp('bel','Бел айланаси, см')}${inp('bp','А/Б','130/80')}${inp('pulse','Пульс')}${inp('glu','Қанд (глюкометр)')}${inp('hba1c','Охирги HbA1c, %')}</div>
    <div style="margin-top:6px">${cb('ekg','ЭКГ олинди')}${cb('qon','Қон олинди')}${cb('siydik','Сийдик олинди')}</div>`)}
  ${G('Диабет',`<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:6px"><label style="font-size:12px;display:flex;flex-direction:column">Тури<select data-qv="tur" style="padding:4px">${TUR.map(o=>`<option ${S.v.tur===o?'selected':''}>${o}</option>`).join('')}</select></label>${inp('davom','Давомийлиги, йил')}${inp('gipo_son','Гипо: 3 ойда неча марта')}${inp('dka','ДКА / госпитализация (қачон)')}</div>
    <div style="margin-top:6px">${DAVO.map(([k,t])=>cb(k,t)).join('')}</div>`)}
  ${G('Шикоятлар (бемор оғзидан)',SH.map(([g,t,L])=>`<div style="margin:6px 0"><div style="font-size:12px;color:#555;font-weight:600">${esc(t)}</div>${L.map(([k,tt])=>cb(k,tt)).join('')}<input data-qv="b_${g}" value="${esc(S.v['b_'+g]??'')}" placeholder="бошқа..." style="padding:3px 6px;font-size:12px;width:220px;margin-top:2px"></div>`).join(''))}
  ${G('Д-назоратда турадиган касалликлар',DN.map(([k,t])=>cb(k,t)).join('')+`<input data-qv="dn_boshqa" value="${esc(S.v.dn_boshqa??'')}" placeholder="бошқа..." style="padding:3px 6px;font-size:12px;width:260px">`)}
  ${G('Хавф омиллари ва аллергия',XF.map(([k,t])=>cb(k,t)).join('')+`<div style="margin-top:4px">${inp('alg','Аллергия (дори, овқат)','йўқ')}</div>`)}
  ${G('Ичаётган дорилари',`<table style="width:100%;border-collapse:collapse;font-size:13px"><tr><th style="text-align:left">Номи</th><th style="text-align:left">Доза</th><th style="text-align:left">Қабул</th><th></th></tr>${S.dori.map((r,i)=>`<tr><td><input data-qd="${i},0" value="${esc(r[0])}" style="padding:3px 5px;width:100%"></td><td><input data-qd="${i},1" value="${esc(r[1])}" style="padding:3px 5px;width:100%"></td><td><input data-qd="${i},2" value="${esc(r[2])}" placeholder="эрталаб / кечқурун" style="padding:3px 5px;width:100%"></td><td><button type="button" data-qdel="${i}" title="ўчириш" style="padding:2px 6px">×</button></td></tr>`).join('')}</table><button type="button" id="qlAddDori" style="margin-top:4px">+ дори қўшиш</button>`)}
  ${G('Ҳозирча берилди / тавсия',`<textarea data-qv="berildi" rows="2" style="width:100%">${esc(S.v.berildi??'')}</textarea>`)}
  <div id="qlXul"></div>
  <div class="actions" style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px"><button type="button" class="primary" id="qlWord">📄 Қабул листи (Word)</button><button type="button" id="qlPrint">🖨 Чоп этиш</button><button type="button" class="primary" id="qlKu" title="Касалликлар, бемор маълумотлари, аллергия, дорилар ва шикоятлар пастдаги «Стационар курси» га ўтади (бўш майдонларгагина ёзилади)">➜ Стационар даволаш режасига ўтказиш</button><button type="button" id="qlToForm" title="Белгиланган шикоятлар асосий формадаги «Шикоят» майдонига ҚЎШИЛАДИ (ўчирилмайди)">➜ Шикоятларни асосий формага қўшиш</button><button type="button" id="qlClear">↺ Янги бемор (тозалаш)</button><span class="hint" id="qlMsg"></span></div></div>`;
  b.querySelectorAll('[data-qv]').forEach(e=>e.addEventListener('input',()=>{S.v[e.dataset.qv]=e.value;drawXul()}));
  b.querySelectorAll('select[data-qv]').forEach(e=>e.addEventListener('change',()=>{S.v[e.dataset.qv]=e.value;drawXul()}));
  b.querySelectorAll('[data-qc]').forEach(e=>e.addEventListener('change',()=>{S.c[e.dataset.qc]=e.checked;drawXul()}));
  b.querySelectorAll('[data-qd]').forEach(e=>e.addEventListener('input',()=>{const[i,j]=e.dataset.qd.split(',').map(Number);S.dori[i][j]=e.value;drawXul()}));
  b.querySelectorAll('[data-qdel]').forEach(e=>e.addEventListener('click',()=>{S.dori.splice(+e.dataset.qdel,1);if(!S.dori.length)S.dori=[['','','']];draw()}));
  document.getElementById('qlAddDori').onclick=()=>{S.dori.push(['','','']);draw()};
  document.getElementById('qlWord').onclick=()=>wordSave();document.getElementById('qlPrint').onclick=()=>chop();
  document.getElementById('qlToForm').onclick=toForm;document.getElementById('qlClear').onclick=()=>{S.v={};S.c={};S.dori=[['','','']];S.xul={};S.xulTouched={};dDel();draw()};document.getElementById('qlKu').onclick=toKurs;
  drawXul()}
function drawXul(){const el=document.getElementById('qlXul');if(!el)return;dSave();const H=hisob();
  H.X.forEach(x=>{if(!S.xulTouched[x.k])S.xul[x.k]=true});
  el.innerHTML=`<div style="border-top:1px solid var(--line,#e5e7eb);padding:8px 0"><div style="font-weight:700;font-size:13px">Қисқача хулоса <span class="hint" style="font-weight:400">(белгилар асосида таклиф — шифокор тасдиқлайди)</span></div>
   ${H.X.length?H.X.map(x=>`<label style="display:flex;flex-direction:row;gap:6px;align-items:flex-start;font-size:13px;margin:3px 0;cursor:pointer"><input type="checkbox" data-qx="${x.k}" ${S.xul[x.k]?'checked':''} style="width:auto;margin-top:3px"><span><b>${esc(x.t)}</b> <span class="hint">— ${esc(x.why)}</span></span></label>`).join(''):'<div class="hint">Белгиланган шикоятлар бўйича асорат шубҳаси йўқ</div>'}
   ${H.Q.length?`<div class="al red" style="margin-top:6px;padding:6px 10px;border-radius:8px;background:#FDECEC;border:1px solid #F3A6A6"><b>🔴 Шошилинч:</b><ul style="margin:4px 0 0 18px;padding:0">${H.Q.map(q=>`<li>${esc(q)}</li>`).join('')}</ul></div>`:''}
   <div style="margin-top:6px;font-size:13px"><b>Тавсия этиладиган текширувлар (ADA 2025):</b> ${esc(H.T.join('; '))}</div>
   ${H.bmi?`<div class="hint" style="margin-top:4px">ТМИ ${F(H.bmi)} кг/м²${H.dw!=null?` · вазн 1 йилда ${H.dw>0?'+':''}${F(H.dw)} кг`:''}${H.yosh?` · ${H.yosh} ёш`:''}</div>`:''}</div>`;
  el.querySelectorAll('[data-qx]').forEach(e=>e.addEventListener('change',()=>{S.xul[e.dataset.qx]=e.checked;S.xulTouched[e.dataset.qx]=true}))}

/* ---------- 5. Маълумот (JSON) ---------- */
function data(){const H=hisob();return {ver:VER,v:Object.assign({},S.v),belgilar:Object.keys(S.c).filter(k=>S.c[k]),dorilar:S.dori.filter(r=>r[0]),
  xulosa:H.X.filter(x=>S.xul[x.k]).map(x=>({k:x.k,t:x.t,why:x.why})),shoshilinch:H.Q,tekshiruv:H.T,bmi:H.bmi,iwgdf:H.iw,yosh:H.yosh}}
function shTxt(){const out=[];SH.forEach(([g,t,L])=>{const a=L.filter(([k])=>S.c[k]).map(([,tt])=>tt.toLowerCase());if(S.v['b_'+g])a.push(S.v['b_'+g]);if(a.length)out.push(a.join(', '))});return out.join('; ')}
function toForm(){const e=document.querySelector('#f [name="complaint"]');const m=document.getElementById('qlMsg');const t=shTxt();if(!e||!t){if(m)m.textContent=!t?'Шикоят белгиланмаган':'Асосий формада «Шикоят» майдони топилмади';return}
  const cur=String(e.value||'').trim();if(cur.includes(t)){if(m)m.textContent='Аллақачон қўшилган';return}const nv=(cur?cur+(/[.;]$/.test(cur)?' ':'; '):'')+'Шикоятлари: '+t+'.';
  if(typeof window.tzSetVal==='function')window.tzSetVal(e,nv);else{e.value=nv;e.dispatchEvent(new Event('input',{bubbles:true}))}if(m)m.textContent='✓ Асосий формага қўшилди'}

/* ---------- 5б. Стационар курсига ўтказиш (фақат тугма босилганда; бўш майдонларга ёзади, бор ёзувни ўчирмайди) ---------- */
function setIf(id,v){const e=document.getElementById(id);if(!e||v==null||v==='')return false;if(String(e.value||'').trim())return false;if(typeof window.tzSetVal==='function')window.tzSetVal(e,String(v));else{e.value=String(v);e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))}return true}
function kursDx(){const H=hisob(),k=H.X.filter(x=>S.xul[x.k]).map(x=>x.k),c=S.c,bp=String(S.v.bp||'').match(/(\d{2,3})\s*\/\s*(\d{2,3})/);const L=[];
  if(k.includes('dekomp')||(nf(S.v.hba1c)>=9))L.push('Декомпенсацияланган қандли диабет');if(k.includes('buyrak')||c.sbk)L.push('Диабетик нефропатия / СБК');if(k.includes('ney'))L.push('Диабетик полинейропатия');
  if(c.yara)L.push('Диабетик тўпиқ / тери яраси');if(c.ye)L.push('Диабетик кардиомиопатия / юрак етишмовчилиги');if(c.ag||(bp&&(+bp[1]>=140||+bp[2]>=90)))L.push('Артериал гипертензия');
  if(c.jigar)L.push('Жигар ёғли гепатози');if(H.bmi&&H.bmi>=30)L.push('Семизлик');if(c.anemiya)L.push('Анемия');if(k.includes('koz'))L.push('Диабетик ретинопатия');return L}
function toKurs(){const m=document.getElementById('qlMsg');const dx=document.getElementById('ku_dx');if(!dx){if(m)m.textContent='«Стационар курси» бўлими топилмади';return}
  const want=kursDx();let n=0;const cnt=dx.querySelectorAll('button[data-ku]').length;for(let i=0;i<cnt;i++){const bt=document.querySelector(`#ku_dx button[data-ku="${i}"]`);/* чиплар ҳар босишда қайта чизилади — ҳар сафар янгидан топилади */if(!bt)continue;const t=bt.textContent.trim();const sel=/var\(--brand\)/.test(bt.getAttribute('style')||'');if(!sel&&want.some(w=>t.startsWith(w))){bt.click();n++}}
  const v=S.v,H=hisob();const yosh=H.yosh;let f=0;
  f+=setIf('st_name',v.name);f+=setIf('st_age',yosh);f+=setIf('st_w',v.weight);f+=setIf('st_glu',v.glu);f+=setIf('st_bp',v.bp);f+=setIf('st_hr',v.pulse);
  const sx=document.getElementById('st_sex');if(sx&&v.sex&&!sx.dataset.qlSet){const nv=v.sex==='аёл'?'f':'m';if(sx.value!==nv){if(typeof window.tzSetVal==='function')window.tzSetVal(sx,nv);else{sx.value=nv;sx.dispatchEvent(new Event('change',{bubbles:true}))}}sx.dataset.qlSet='1'}
  f+=setIf('ku_alg',v.alg);f+=setIf('ku_home',S.dori.filter(r=>r[0]).map(r=>[r[0],r[1],r[2]].filter(Boolean).join(' ')).join('; '));
  const xs=H.X.filter(x=>S.xul[x.k]).map(x=>x.t).join('; ');const sh=shTxt();const note='Қабул листидан: '+[v.tur?v.tur+' диабет'+(v.davom?' '+v.davom+' йил':''):'',sh?'шикоятлар — '+sh:'',xs?'хулоса — '+xs:'',H.Q.length?'ШОШИЛИНЧ — '+H.Q.join('; '):''].filter(Boolean).join('. ');
  const ne=document.getElementById('ku_note');if(ne&&!String(ne.value||'').includes('Қабул листидан:')){const cur=String(ne.value||'').trim();const nv=(cur?cur+'. ':'')+note;if(typeof window.tzSetVal==='function')window.tzSetVal(ne,nv);else{ne.value=nv;ne.dispatchEvent(new Event('input',{bubbles:true}))}f++}
  if(m)m.textContent=`✓ Стационар курсига ўтди: ${n} та касаллик белгиланди, ${f} та майдон тўлдирилди. Пастда «Даволаш режасини тузиш» ни босинг`;
  const go=document.getElementById('ku_go');if(go&&go.scrollIntoView)go.scrollIntoView({behavior:'smooth',block:'center'})}

/* ---------- 6. Word / чоп этиш ---------- */
const FIL={toshkent:{sub:'GORMON VA DIABET MARKAZI · TOSHKENT FILIALI',manzil:"Manzil: Toshkent shahri, Shayxontohur tumani, General Uzoqov ko'chasi, 145-uy · Murojaat uchun: +998 99 708-88-68, +998 55 550-80-80"},
 buxoro:{sub:'GORMON VA DIABET MARKAZI · BUXORO FILIALI',manzil:"Manzil: Buxoro shahri, Severniy mavzesi, G'azli shossesi, 4-uy (Sadaf to'yxonasi yonida) · Murojaat uchun: +998 99 708-88-68"}};
function fil(){let id=window.SIYDIK_FILIAL_ID||window.__sbFil;/* garmonik: localStorage ўқилмайди */return FIL[id]||FIL.toshkent}
const dstr=s=>{const d=new Date(s);return isNaN(d)?String(s||''):d.toLocaleDateString('ru-RU')};
function blankHtml(){const D=data(),v=D.v,H=hisob(),Fl=fil();const box=(k)=>S.c[k]?'☒':'☐';
  const line=(L)=>L.map(([k,t])=>`<span class="${S.c[k]?'on':''}">${box(k)} ${esc(t)}</span>`).join(' &nbsp; ');
  const css=`@page{size:A4;margin:10mm 11mm 11mm 13mm}*{box-sizing:border-box}body{font-family:Arial,'Segoe UI',sans-serif;font-size:9.4pt;color:#111;margin:0;line-height:1.35}
   .hd{border-bottom:1.5px solid #1F4D3A;padding-bottom:4px;display:flex;justify-content:space-between;align-items:flex-end}.br{font:700 14pt Arial;color:#1F4D3A;letter-spacing:1.4px}.bs{font:600 8pt Arial;color:#1F4D3A;letter-spacing:.7px}.ad{font-size:7.6pt;color:#555}
   h1{font-size:13pt;text-align:center;margin:8px 0 6px;letter-spacing:.6px}table{width:100%;border-collapse:collapse}td,th{border:1px solid #bdbdbd;padding:3px 5px;vertical-align:top}th{background:#f2f2f2;text-align:left;font-size:8.6pt;width:22%}
   .on{font-weight:700}.f{border-bottom:1px solid #777;min-width:60px;display:inline-block;padding:0 3px}.sm{font-size:8pt;color:#555}h2{font-size:9.6pt;text-transform:uppercase;letter-spacing:.5px;border-bottom:1px solid #111;margin:9px 0 3px}
   .red{border-left:3px solid #111;padding:3px 8px;margin:5px 0}.sg{display:flex;justify-content:space-between;margin-top:16px}`;
  const g=(k)=>esc(v[k]||'');
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Қабул листи — ${g('name')}</title><style>${css}</style></head><body>
<div class="hd"><div><div class="br">GORMONIK PLUS</div><div class="bs">${esc(Fl.sub)}</div><div class="ad">${esc(Fl.manzil)}</div></div><div class="sm" style="text-align:right">Сана: <b>${esc(dstr(v.sana))}</b></div></div>
<h1>ҚАНДЛИ ДИАБЕТЛИ БЕМОР УЧУН ҚАБУЛ ЛИСТИ</h1>
<table><tr><th>Ф.И.Ш.</th><td colspan="3"><b>${g('name')}</b></td></tr>
<tr><th>Туғилган йили</th><td>${g('byear')}${H.yosh?' ('+H.yosh+' ёш)':''}</td><th>Жинси</th><td>${g('sex')}</td></tr>
<tr><th>Яшаш манзили</th><td>${g('manzil')}</td><th>Телефон</th><td>${g('tel')}</td></tr>
<tr><th>Паспорт</th><td>${g('pasport')}</td><th>Мурожаат</th><td>${g('nech')}</td></tr>
<tr><th>Ҳозирги асосий муаммо</th><td colspan="3">${g('muammo')}</td></tr></table>
<h2>Объектив</h2><table><tr><th>Бўйи / вазн / ТМИ</th><td>${g('height')} см / ${g('weight')} кг / ${H.bmi?F(H.bmi)+' кг/м²':''}</td><th>1 йил олдинги вазн</th><td>${g('w1')}${H.dw!=null?' ('+(H.dw>0?'+':'')+F(H.dw)+' кг)':''}</td></tr>
<tr><th>А/Б / пульс</th><td>${g('bp')} / ${g('pulse')}</td><th>Бел айланаси</th><td>${g('bel')}</td></tr>
<tr><th>Қанд (глюкометр)</th><td>${g('glu')}</td><th>Охирги HbA1c</th><td>${g('hba1c')}</td></tr>
<tr><th>Олинди</th><td colspan="3">${line([['ekg','ЭКГ'],['qon','Қон'],['siydik','Сийдик']])}</td></tr></table>
<h2>Диабет</h2><table><tr><th>Тури / давомийлиги</th><td>${g('tur')} ${v.davom?'/ '+g('davom')+' йил':''}</td><th>Гипогликемия (3 ойда)</th><td>${g('gipo_son')}</td></tr>
<tr><th>Даволаниш</th><td colspan="3">${line(DAVO)}</td></tr><tr><th>ДКА / госпитализация</th><td colspan="3">${g('dka')}</td></tr></table>
<h2>Шикоятлар (бемор оғзидан)</h2><table>${SH.map(([gk,t,L])=>`<tr><th>${esc(t)}</th><td>${line(L)}${v['b_'+gk]?` &nbsp; <b>Бошқа:</b> ${g('b_'+gk)}`:''}</td></tr>`).join('')}</table>
<h2>Д-назоратда турадиган касалликлар</h2><div>${line(DN)}${v.dn_boshqa?' &nbsp; <b>Бошқа:</b> '+g('dn_boshqa'):''}</div>
<h2>Хавф омиллари</h2><div>${line(XF)} &nbsp; <b>Аллергия:</b> ${g('alg')||'йўқ'}</div>
<h2>Ичаётган дорилари</h2><table><tr><th style="width:45%">Номи</th><th style="width:25%">Доза</th><th>Қабул</th></tr>${(D.dorilar.length?D.dorilar:[['','','']]).map(r=>`<tr><td>${esc(r[0])}</td><td>${esc(r[1])}</td><td>${esc(r[2])}</td></tr>`).join('')}</table>
<h2>Қисқача хулоса</h2><div>${hisob().X.map(x=>`<div class="${S.xul[x.k]?'on':''}">${S.xul[x.k]?'☒':'☐'} ${esc(x.t)} <span class="sm">— ${esc(x.why)}</span></div>`).join('')||'<span class="sm">Асорат шубҳаси белгиланмаган</span>'}</div>
${H.Q.length?`<div class="red"><b>Шошилинч:</b> ${H.Q.map(esc).join('; ')}</div>`:''}
<div style="margin-top:4px"><b>Тавсия этиладиган текширувлар:</b> ${esc(H.T.join('; '))}</div>
<h2>Ҳозирча берилди / тавсия</h2><div style="min-height:28px">${g('berildi').replace(/\n/g,'<br>')}</div>
<div class="sg"><div>Шифокор: ____________________ (имзо)</div><div>Бемор маълумотлари тўғрилигини тасдиқлайман: ____________</div></div>
<div class="sm" style="margin-top:8px;border-top:1px solid #bbb;padding-top:3px">Хулоса шикоятлар асосида тузилган дастлабки баҳо; ташхис текширувлар билан тасдиқланади. Мезонлар: ADA Standards of Care 2025; IWGDF 2023 (диабетик товон хавф тоифаси — монофиламент текширувидан кейин аниқланади). Қабул листи v${VER}.</div>
</body></html>`}
function chop(){const f=document.createElement('iframe');f.style.cssText='position:fixed;right:0;bottom:0;width:0;height:0;border:0';document.body.appendChild(f);const d=f.contentWindow.document;d.open();d.write(blankHtml());d.close();setTimeout(()=>{try{f.contentWindow.focus();f.contentWindow.print()}catch(e){}setTimeout(()=>f.remove(),60000)},300)}
async function word(){const X=window.docx;if(!X)throw new Error('docx');const {Document,Packer,Paragraph,TextRun,Table,TableRow,TableCell,WidthType,AlignmentType,ShadingType}=X;const D=data(),v=D.v,H=hisob(),Fl=fil();
  const run=(t,o={})=>new TextRun({text:String(t??''),bold:!!o.b,size:Math.round((o.size||9.5)*2),color:o.color,font:'Arial'});
  const P=(r,o={})=>new Paragraph({children:Array.isArray(r)?r:[run(r,o)],spacing:{before:(o.before||0)*20,after:(o.after??2)*20},alignment:o.center?AlignmentType.CENTER:undefined,border:o.line?{bottom:{style:'single',size:6,color:'111111',space:1}}:undefined});
  const cell=(c,o={})=>new TableCell({children:[new Paragraph({children:Array.isArray(c)?c:[run(c,{b:o.b,size:o.size||9})],spacing:{after:0}})],shading:o.fill?{type:ShadingType.CLEAR,fill:o.fill,color:'auto'}:undefined,width:o.w?{size:o.w,type:WidthType.PERCENTAGE}:undefined,columnSpan:o.span});
  const T=rows=>new Table({width:{size:100,type:WidthType.PERCENTAGE},rows:rows.map(r=>new TableRow({children:r}))});
  const th=t=>cell(t,{b:true,fill:'F2F2F2',size:8.5,w:22});const g=k=>String(v[k]||'');
  const marks=L=>L.flatMap(([k,t],i)=>[run((i?'   ':'')+(S.c[k]?'☒ ':'☐ ')+t,{b:!!S.c[k],size:9})]);
  const H2=t=>P(t.toUpperCase(),{b:true,size:9.5,before:7,line:true});const K=[];
  K.push(T([[cell([run('GORMONIK PLUS',{b:true,size:14,color:'1F4D3A'})],{w:65}),cell('Сана: '+dstr(v.sana),{size:9,w:35})],[cell([run(Fl.sub,{b:true,size:8,color:'1F4D3A'})]),cell('')],[cell([run(Fl.manzil,{size:7.5})]),cell('')]]));
  K.push(P('ҚАНДЛИ ДИАБЕТЛИ БЕМОР УЧУН ҚАБУЛ ЛИСТИ',{b:true,size:13,center:true,before:6,after:4}));
  K.push(T([[th('Ф.И.Ш.'),cell(g('name'),{b:true,span:3})],[th('Туғилган йили'),cell(g('byear')+(H.yosh?' ('+H.yosh+' ёш)':'')),th('Жинси'),cell(g('sex'))],[th('Яшаш манзили'),cell(g('manzil')),th('Телефон'),cell(g('tel'))],[th('Паспорт'),cell(g('pasport')),th('Мурожаат'),cell(g('nech'))],[th('Асосий муаммо'),cell(g('muammo'),{span:3})]]));
  K.push(H2('Объектив'));K.push(T([[th('Бўйи / вазн / ТМИ'),cell(`${g('height')} см / ${g('weight')} кг / ${H.bmi?F(H.bmi)+' кг/м²':''}`),th('1 йил олдинги вазн'),cell(g('w1')+(H.dw!=null?' ('+(H.dw>0?'+':'')+F(H.dw)+' кг)':''))],[th('А/Б / пульс'),cell(g('bp')+' / '+g('pulse')),th('Бел айланаси'),cell(g('bel'))],[th('Қанд (глюкометр)'),cell(g('glu')),th('Охирги HbA1c'),cell(g('hba1c'))],[th('Олинди'),cell(marks([['ekg','ЭКГ'],['qon','Қон'],['siydik','Сийдик']]),{span:3})]]));
  K.push(H2('Диабет'));K.push(T([[th('Тури / давомийлиги'),cell(g('tur')+(v.davom?' / '+g('davom')+' йил':'')),th('Гипо (3 ойда)'),cell(g('gipo_son'))],[th('Даволаниш'),cell(marks(DAVO),{span:3})],[th('ДКА / госпитализация'),cell(g('dka'),{span:3})]]));
  K.push(H2('Шикоятлар (бемор оғзидан)'));K.push(T(SH.map(([gk,t,L])=>[th(t),cell(marks(L).concat(v['b_'+gk]?[run('   Бошқа: '+g('b_'+gk),{b:true,size:9})]:[]))])));
  K.push(H2('Д-назоратда турадиган касалликлар'));K.push(P(marks(DN).concat(v.dn_boshqa?[run('   Бошқа: '+g('dn_boshqa'),{b:true})]:[])));
  K.push(H2('Хавф омиллари'));K.push(P(marks(XF).concat([run('   Аллергия: '+(g('alg')||'йўқ'),{b:true})])));
  K.push(H2('Ичаётган дорилари'));K.push(T([[cell('Номи',{b:true,fill:'F2F2F2',w:45}),cell('Доза',{b:true,fill:'F2F2F2',w:25}),cell('Қабул',{b:true,fill:'F2F2F2',w:30})]].concat((D.dorilar.length?D.dorilar:[['','','']]).map(r=>[cell(r[0]),cell(r[1]),cell(r[2])]))));
  K.push(H2('Қисқача хулоса'));if(H.X.length)H.X.forEach(x=>K.push(P([run((S.xul[x.k]?'☒ ':'☐ ')+x.t,{b:!!S.xul[x.k]}),run(' — '+x.why,{size:8.5,color:'555555'})])));else K.push(P('Асорат шубҳаси белгиланмаган',{size:9,color:'555555'}));
  if(H.Q.length)K.push(P([run('Шошилинч: ',{b:true}),run(H.Q.join('; '))],{before:3}));
  K.push(P([run('Тавсия этиладиган текширувлар: ',{b:true}),run(H.T.join('; '))],{before:3}));
  K.push(H2('Ҳозирча берилди / тавсия'));K.push(P(g('berildi')||' '));
  K.push(P('Шифокор: ____________________ (имзо)          Бемор маълумотлари тўғрилигини тасдиқлайман: ____________',{before:14}));
  K.push(P(`Хулоса шикоятлар асосида тузилган дастлабки баҳо; ташхис текширувлар билан тасдиқланади. Мезонлар: ADA Standards of Care 2025; IWGDF 2023. Қабул листи v${VER}.`,{size:7.5,color:'555555',before:6}));
  return Packer.toBlob(new Document({sections:[{properties:{page:{margin:{top:600,bottom:600,left:750,right:650}}},children:K}]}))}
async function wordSave(){const m=document.getElementById('qlMsg');try{const b=await word();const nm=String(S.v.name||'bemor').replace(/[^\wа-яёўқғҳА-ЯЁЎҚҒҲ]+/g,'_');const fn=`Qabul_listi_${nm}_${String(S.v.sana||new Date().toISOString().slice(0,10))}.docx`;
  if(typeof window.QABUL_SAVE==='function'){await window.QABUL_SAVE(b,fn,data());if(m)m.textContent='✓ Архивга сақланди'}else{const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=fn;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500);if(m)m.textContent='✓ Word юклаб олинди'}}
  catch(e){if(m)m.textContent='Word тузилмади (docx кутубхонаси юкланмаган) — «Чоп этиш» дан фойдаланинг'}}

/* ---------- 7. Ўрнатиш ---------- */
function mount(){if(document.getElementById('qlBtn'))return;let host=null,before=null;
  if(window.QABUL_MOUNT){host=document.querySelector(window.QABUL_MOUNT);if(!host)return}else{host=document.getElementById('stat');if(!host)return;before=host.firstElementChild}
  const w=document.createElement('div');w.id='qlWrap';w.innerHTML=`<button type="button" id="qlBtn" style="margin-bottom:10px;border-color:var(--brand,#0B6B4A);color:var(--brand,#0B6B4A);font-weight:700">📝 Қандли диабет — қабул листи</button><div id="qlBox"></div>`;
  host.insertBefore(w,before);document.getElementById('qlBtn').onclick=()=>{S.on=!S.on;const sg=sigNow();if(S.on&&S.sig&&sg!==S.sig&&sg!=='|'){S.v={};S.c={};S.dori=[['','','']];S.xul={};S.xulTouched={};dDel()}if(S.on&&!S.sig&&!Object.keys(S.v).length&&dLoad())S._tiklandi=true;S.sig=sg;draw();if(S._tiklandi){const m=document.getElementById('qlMsg');if(m)m.textContent='Олдинги тўлдирилган варақ тикланди (янги бемор бўлса — «Янги бемор» тугмаси)';S._tiklandi=false}}}
const go=()=>{try{mount()}catch(e){}};if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',go);else go();
window.QabulListi={ver:VER,toKurs,kursDx,data,blankHtml,word,hisob,mount,open(){S.on=true;mount();draw()},state:S,SH,DN};
})();
