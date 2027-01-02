/* ===== ЧЕКАП НАТИЖАСИ — «Диабет + Соғлом буйраклар» ва «Диабет 360°» (chekap.js v1.0, 02.01.2027) =====
   Бир марта таҳлиллар (Бошқа натижалар матни, форма майдонлари, лаборатория PDF) → тўлиқлик текшируви,
   тизимлар бўйича светофор, беморга 1 бетлик «Чекап натижаси», назорат санаси ва админ учун хизматлар.
   Буйрак — SiydikBuyrak (siydik.js) ҳисобидан олинади (бўлса). Ташхис қўймайди; шифокор тасдиқлайди.
   Созламалар: window.CHEKAP_MOUNT (CSS селектор, тугма жойи), window.CHEKAP_SHIFOKOR (имзо остидаги исм). */
(function(){'use strict';
const VER='1.2 (02.01.2027, garmonik)';
const $=s=>document.querySelector(s);
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const F=(v,d)=>{if(v==null||isNaN(v))return '—';const r=Math.round(v*Math.pow(10,d==null?2:d))/Math.pow(10,d==null?2:d);return String(r).replace('.',',')};
const EL=n=>{const f=document.querySelector('#f');return f&&f.elements[n]?f.elements[n]:document.querySelector('[name="'+n+'"]')};
const V=n=>{const e=EL(n);return e?String(e.value||'').trim():''};
const NUM=s=>{if(s==null)return null;const m=String(s).replace(/\s/g,'').match(/^[<>≤≥]?(\d+(?:[.,]\d+)?)/);return m?parseFloat(m[1].replace(',','.')):null};

/* ---------- пакетлар (направлениедаги тартиб ва рақамлар) ---------- */
const U=['oam','malb','ucr','nech'],BX=['cr','cys','urea','uric','glu','alb','alt','ast','crp'],LIP=['chol','hdl','ldl','tg'],ELK=['k','na','ca','p'];
const PK={
 dsb:{nomi:'Диабет + Соғлом буйраклар',izoh:'26 та таҳлил + буйрак ва сийдик пуфаги УЗИси',k:[...U,...BX,...LIP,...ELK,'oak','hba1c','koag','ferr','vitd','uzi_b']},
 dsb_bx:{nomi:'Диабет + Соғлом буйраклар (Бухоро)',izoh:'26 та таҳлил',k:[...U,...BX,...LIP,...ELK,'oak','hba1c','koag','ferr','vitd']},
 d360a:{nomi:'Диабет 360° (аёллар)',izoh:'36 та текширув',k:[...U,...BX,'hba1c','ins','cpep',...LIP,...ELK,'oak','koag','ferr','tsh','b12','vitd','bnp','ekg','echo','uzi_b','dop','inb']},
 d360e:{nomi:'Диабет 360° (эркаклар)',izoh:'41 та текширув',k:[...U,...BX,'hba1c','ins','cpep',...LIP,...ELK,'oak','koag','ferr','tsh','b12','vitd','bnp','testo','shbg','dht','psa','ekg','echo','uzi_b','uzi_pr','dop','inb']}};
const NM={oam:'Умумий сийдик таҳлили',malb:'Сийдикда микроальбумин',ucr:'Сийдикда креатинин',nech:'Нечипоренко',cr:'Креатинин',cys:'Цистатин С',urea:'Мочевина',uric:'Сийдик кислотаси',glu:'Глюкоза',alb:'Альбумин',alt:'АЛТ',ast:'АСТ',crp:'СРБ',chol:'Умумий холестерин',hdl:'ЛПВП',ldl:'ЛПНП',tg:'Триглицерид',k:'Калий',na:'Натрий',ca:'Кальций',p:'Фосфор',oak:'Умумий қон таҳлили',hba1c:'HbA1c',koag:'Коагулограмма',ferr:'Ферритин',vitd:'D витамин',ins:'Инсулин',cpep:'С-пептид',tsh:'ТТГ',b12:'B12 витамин',bnp:'NT-proBNP',testo:'Тестостерон',shbg:'ГСПГ',dht:'Дигидротестостерон',psa:'ПСА',ekg:'ЭКГ',echo:'ЭхоКГ',uzi_b:'Буйрак ва қовуқ УЗИси',uzi_pr:'Простата УЗИси',dop:'Оёқ томирлари допплери',inb:'InBody'};

/* ---------- матндан таҳлиллар ---------- */
const MOCH=/моч[аеиу]|сийдик|urine|нечипор/i;
const RX=[/* тартиб муҳим: аниқроғи олдин */
 ['hba1c',/hba1c|гликир|гликозил|гликат|(гемоглобин|hb)\s*[аa]1[сc]/i],['cpep',/[сc][\s-]?пептид|c-?peptid/i],['ins',/инсулин(?!орез|отерап)/i],
 ['hdl',/лпвп|hdl/i],['ldl',/лпнп|ldl/i],['tg',/триглицер/i],['chol',/холестерин/i],
 ['uric',/мочев\S*\s+кислот|сийдик\s+кислота|урат|uric/i],['urea',/мочевин|urea/i],['cys',/цистатин/i],
 ['cr',/креатинин|creatinin/i],['alb',/альбумин(?!ур)|albumin/i],['alt',/(^|[^а-я])(алт|алат|alt)([^а-я]|$)/i],['ast',/(^|[^а-я])(аст|асат|ast)([^а-я]|$)/i],
 ['crp',/срб|с-реактив|crp/i],['k',/калий|(^|\s)k\+?(\s|:)/i],['na',/натрий(?!урет)/i],['ca',/кальций/i],['p',/фосфор/i],
 ['b12',/b12|в12|кобаламин/i],['vitd',/витамин\s*d|витамин\s*д|d\s*витамин|д\s*витамин|25-?\s*oh|vit\.?\s*d|d\s*vitamin/i],['ferr',/ферритин/i],
 ['hb',/гемоглобин|(^|\s)(hb|hgb)(\s|:)/i],['wbc',/лейкоцит|wbc/i],['plt',/тромбоцит|plt/i],['mcv',/mcv/i],
 ['pti',/(^|[^а-яёўқғҳ])пти([^а-яёўқғҳ]|$)|протромбин(?!ов\S*\s+врем)/i],['aptt',/ачтв|аптв|aptt/i],['fib',/фибриноген/i],
 ['tsh',/ттг|tsh/i],['bnp',/bnp|натрийуретич/i],['shbg',/гспг|shbg/i],['dht',/дигидротест|(^|\s)(дгт|dht)/i],['testo',/тестостерон/i],['psa',/(^|[^а-я])(пса|psa)/i],
 ['glu',/глюкоза|glucose|(^|\s)қанд/i]];
/* garmonik: номдаги рақам («25-OH», «через 2 часа»), норма қавслари ва минглик бўшлиқ («1 250») натижа деб олинмайди */
const tozala=x=>String(x).replace(/\((?:норма|меъ[её]р|реф|ref)[^)]*\)/gi,' ').replace(/\(?\b25\s*-?\s*\(?(?:oh|он)\)?(?:\s*[dд][23]?(?![a-zа-я\d]))?\)?/gi,' ').replace(/(витамин\s*[dд]|vitamin\s*d)\s*[23](?!\d)/gi,'$1').replace(/(\d)[ \u00a0](\d{3})(?![\d.,])/g,'$1$2').trim();
const BOSHQA_T={glu:/через|после|кейин|овқат(?!дан олдин)|утт|оггт|\d\s*соат|\d\s*мин/i,ins:/антител|туджео|лантус|новорапид|хумалог|левемир|тресиба|апидра|актрапид|протафан|хумулин|\d\s*(ед|бирлик|б)(?![а-яёўқғҳa-z\/])/i,cr:/альбумин|клиренс|скф|acr|pcr|белок|оқсил/i,alb:/креатинин|acr/i,tsh:/антител|рецептор/i,ca:/иониз|ионла|ionized/i,psa:/свобод|эркин|free|соотнош|нисбат/i,testo:/свобод|эркин|free|индекс/i};
function parseText(t){const o={};String(t||'').split(/\n|;/).forEach(line=>{const L=tozala(line);if(!L)return;
  for(const[k,re]of RX){const m=L.match(re);if(!m)continue;if(o[k]!=null)break;
    if(['cr','alb','glu','wbc'].includes(k)&&MOCH.test(L))break;/* сийдик қаторлари — siydik.js */
    if(k==='hb'&&/гликир|гликозил/i.test(L))continue;
    if(BOSHQA_T[k]&&BOSHQA_T[k].test(L))break;/* garmonik: бошқа таҳлил ёки дори */
    const rest=L.slice(m.index+m[0].length).replace(/\b(19|20)\d\d\b|\d{1,2}\.\d{1,2}\.\d{2,4}/g,' ');const n=rest.match(/(\d+(?:[.,]\d+)?)/);if(n)o[k]=parseFloat(n[1].replace(',','.'));break}});return o}
const FLD={glu:'glu',hb:'hb',ferr:'ferr',tsh:'tsh',ldl:'ldl',alt:'alt',ast:'ast',k:'k',na:'na',ca:'ca',p:'p',cr:'cr',cpep:'cpep',ins:'ins',vitd:'vitd',testo:'testo',plt:'plt',mcv:'mcv'};
function txt(){return [V('other'),window.CHEKAP_MATN||''].join('\n')}
function gather(){const L=parseText(txt());for(const[k,n]of Object.entries(FLD)){const v=NUM(V(n));if(v!=null)L[k]=v}
  const by=parseInt(V('byear'))||null,age=NUM(V('age'))||(by&&by>1900?new Date().getFullYear()-by:null),sx=/эркак|муж|^m/i.test(V('sex'))?'m':/аёл|жен|^f/i.test(V('sex'))?'f':null;
  const w=NUM(V('weight')),h=NUM(V('height')),bmi=w&&h?w/Math.pow(h/100,2):null,bp=(V('bp').match(/(\d{2,3})\s*\/\s*(\d{2,3})/)||[]);
  const inb={pbf:NUM(V('pbf')),smm:NUM(V('smm')),vfl:NUM(V('vfl'))};
  /* буйрак — siydik.js */let B=null;try{if(window.SiydikBuyrak){const g=SiydikBuyrak.gather();B={D:g.D,R:SiydikBuyrak.hisob(g.D,g.c,'ru')}}}catch(e){}
  return {L,age,sx,name:V('name'),bmi,w,h,sbp:+bp[1]||null,dbp:+bp[2]||null,inb,B,T:txt()}}

/* ---------- тўлиқлик ---------- */
function bor(k,G){const L=G.L,T=G.T,D=(G.B&&G.B.D)||{};
  switch(k){case 'oam':return ['prot','glu','sg','leu','ery','ph'].filter(x=>D[x]!=null).length>=3;case 'malb':return D.malb!=null;case 'ucr':return D.ucr!=null;
   case 'nech':return ['nech_leu','nech_ery','nech_cyl'].some(x=>D[x]!=null);case 'cr':return L.cr!=null||!!(G.B&&G.B.R&&G.B.R.cr);
   case 'oak':return L.hb!=null&&(L.wbc!=null||L.plt!=null);case 'koag':return L.pti!=null||L.aptt!=null||L.fib!=null;
   case 'uzi_b':return /(узи|утт|ультратов)[^\n]{0,40}(почк|почек|почеч|буйрак)|(почк|почек|буйрак)[^\n]{0,40}(узи|утт)/i.test(T);case 'uzi_pr':return /(узи|утт)[^\n]{0,40}(простат|предстател)|(простат|предстател)[^\n]{0,20}(узи|утт|ҳажм|объ[её]м)/i.test(T);
   case 'ekg':return /экг|ecg/i.test(T);case 'echo':return /эхо-?кг|эхокардио|echo/i.test(T);case 'dop':return /допплер|доплер|дуплекс/i.test(T);
   case 'inb':return G.inb.pbf!=null||G.inb.vfl!=null||/inbody|инбоди/i.test(T);default:return L[k]!=null}}

/* ---------- баҳолаш ---------- */
const RANK={g:0,y:1,r:2};
function baho(G){const L=G.L,S=[],f=G.sx==='f',add=(id,nom,lv,nat,izoh)=>S.push({id,nom,lv,nat,izoh});
  /* қанд */{const a=L.hba1c,g=L.glu,hm=L.ins!=null&&g!=null?L.ins*g/22.5:null,ida=(L.hb!=null&&L.hb<(f?120:130)&&(L.ferr!=null&&L.ferr<30||L.mcv!=null&&L.mcv<80));
    if(a!=null||g!=null){let lv='g';if(a!=null)lv=a>=8?'r':a>=7?'y':a>=5.7&&a<6.5?'y':'g';else lv=g>=11.1?'r':g>=7?'y':g>=6.1?'y':'g';if(hm!=null&&hm>2.7&&lv==='g')lv='y';
      /* garmonik: паст қанд ва HbA1c мақсадда туриб юқори қанд «мақсадда» дейилмайди */const gipo=g!=null&&g<3.9,yuq=!gipo&&a!=null&&g!=null&&g>=11.1&&lv!=='r';if(gipo||yuq)lv='r';
      const n=[(gipo||yuq)?`глюкоза ${F(g,1)} ммоль/л`:'',a!=null?`HbA1c ${F(a,1)}% (мақсад <7)`:'',g!=null&&!gipo&&!yuq?`оч қоринга ${F(g,1)} ммоль/л`:'',hm!=null?`HOMA-IR ${F(hm,1)}`:'',L.cpep!=null?`С-пептид ${F(L.cpep)}`:''].filter(Boolean).join('<br>');
      let iz=lv==='r'?'Қанд охирги 3 ойда мақсаддан анча юқори — даволаш кучайтирилади.':lv==='y'?(a!=null&&a<6.5?'Преддиабет оралиғи ёки инсулин резистентлиги — овқатланиш ва ҳаракат ҳал қилувчи.':'Қанд мақсаддан бироз юқори.'):'Қанд мақсадда.';
      if(gipo)iz='Қанд паст (гипогликемия) — дарҳол шифокорга айтинг.';else if(yuq)iz='Қанд ҳозир юқори — шифокор баҳолайди.';if(ida&&a!=null)iz+=' Камқонлик бўлгани учун HbA1c ҳақиқийдан юқори чиқиши мумкин — фруктозамин билан аниқлаштирилади.';add('qand','Қанд',lv,n,iz)}}
  /* буйрак */{let R=G.B&&G.B.R;
    /* 1.0: қон креатинини матнда бўлса (siydik.js да майдон бўш) — CKD-EPI 2021 ва KDIGO харитаси шу ерда */
    if(R&&R.eg==null&&L.cr!=null&&G.age&&G.sx){const sc=L.cr/88.4,f2=G.sx==='f',k=f2?0.7:0.9,a2=f2?-0.241:-0.302,eg=Math.round(142*Math.pow(Math.min(sc/k,1),a2)*Math.pow(Math.max(sc/k,1),-1.2)*Math.pow(0.9938,G.age)*(f2?1.012:1));
      const Gc=eg>=90?'G1':eg>=60?'G2':eg>=45?'G3a':eg>=30?'G3b':eg>=15?'G4':'G5',M={G1:['g','y','o'],G2:['g','y','o'],G3a:['y','o','r'],G3b:['o','r','r'],G4:['r','r','r'],G5:['r','r','r']};
      R=Object.assign({},R,{eg,G:Gc,risk:R.A?M[Gc][['A1','A2','A3'].indexOf(R.A)]:null})}
if(R&&(R.eg!=null||R.A)){const rk=R.risk||'',lv=rk==='r'||rk==='o'?'r':rk==='y'?'y':rk==='g'?'g':(R.A&&R.A!=='A1')||(R.eg!=null&&R.eg<60)?'y':'g';
      const n=[R.eg!=null?`рСКФ ${R.eg} (${String(R.G||'').replace('G','С')})`:'',R.A?`альбуминурия ${R.A.replace('A','А')}${R.Ataxmin?' (ориент.)':''}`:''].filter(Boolean).join(' · ');
      add('buyrak','Буйрак',lv,n+(bor('uzi_b',G)?'<br>УЗИ: натижа бор':''),lv==='g'?'Буйрак функцияси сақланган, KDIGO бўйича хавф паст. Ҳар йили текширилади.':lv==='y'?'Буйракда бошланғич ўзгаришлар — 3–6 ойда назорат, буйракни ҳимоя қилувчи даво.':'Буйрак бўйича хавф юқори — даво ва яқин назорат керак; батафсил — буйрак хулосасида.')}
    else if(L.cr!=null)add('buyrak','Буйрак','g',`креатинин ${F(L.cr,0)} мкмоль/л`,'Тўлиқ баҳо учун сийдикда альбумин/креатинин керак.');
    if(L.uric!=null&&L.uric>(f?360:420))add('uric','Сийдик кислотаси',L.uric>540?'r':'y',`${F(L.uric,0)} мкмоль/л (меъёр <${f?360:420})`,'Юқори — подагра ва буйрак тоши хавфи; овқатланишда гўшт ва ширин ичимликлар камайтирилади.')}
  /* липидлар */if(L.ldl!=null||L.tg!=null||L.chol!=null){const d=L.ldl,t=L.tg,lv=(d!=null&&d>=3.5)||(t!=null&&t>=5.6)?'r':(d!=null&&d>=1.8)||(t!=null&&t>=1.7)||(L.hdl!=null&&L.hdl<(f?1.2:1.0))?'y':'g';
    add('lip','Холестерин',lv,[d!=null?`ЛПНП ${F(d)} ммоль/л (мақсад <1,8)`:'',t!=null?`триглицерид ${F(t)}`:'',L.hdl!=null?`ЛПВП ${F(L.hdl)}`:''].filter(Boolean).join('<br>'),lv==='g'?'Меъёрда.':'Диабетда томирларни ҳимоя қилиш учун «ёмон» холестерин пастроқ бўлиши керак.')}
  /* қон ва темир */{const hb=L.hb,fe=L.ferr,lo=f?120:130;if(hb!=null||fe!=null||L.wbc!=null||L.plt!=null){let lv='g',iz='Меъёрда.';
    if(hb!=null&&hb<lo){lv=hb<100?'r':'y';iz=fe!=null&&fe<30?'Темир танқислиги камқонлиги: ҳолсизлик, бош айланиши, соч тўкилишининг сабаби шу бўлиши мумкин.':'Камқонлик — сабаби аниқланади.'}
    else if(fe!=null&&fe<15){lv='y';iz='Темир захираси тугаган (камқонлик ҳали йўқ) — тўлдириш керак.'}else if(fe!=null&&fe<30){lv='y';iz='Темир захираси кам.'}
    if(L.plt!=null&&(L.plt<150||L.plt>450)&&lv==='g'){lv='y';iz='Тромбоцитлар меъёрдан ташқари — шифокор баҳолайди.'}
    /* garmonik: юқори гемоглобин ва лейкоцитлар ҳам кўрсатилади */const hi=hb!=null&&hb>(f?150:170),wb=L.wbc!=null&&(L.wbc<4||L.wbc>10);if((hi||wb)&&lv==='g'){lv='y';iz=[hi?'Гемоглобин':'',wb?'Лейкоцитлар':''].filter(Boolean).join(', ')+' меъёрдан ташқари — шифокор баҳолайди.'}
    add('qon','Қон ва темир',lv,[wb?`лейкоцитлар ${F(L.wbc,1)} ×10⁹/л (меъёр 4–10)`:'',hb!=null?`гемоглобин ${F(hb,0)} г/л (меъёр ${lo}–${f?150:170})`:'',fe!=null?`ферритин ${F(fe,1)} нг/мл (меъёр 15–150)`:'',L.plt!=null&&(L.plt<150||L.plt>450)?`тромбоцитлар ${F(L.plt,0)}`:''].filter(Boolean).join('<br>'),iz)}}
  /* жигар */if(L.alt!=null||L.ast!=null){const m=Math.max(L.alt||0,L.ast||0),lv=m>120?'r':m>40?'y':'g';add('jigar','Жигар',lv,[L.alt!=null?'АЛТ '+F(L.alt,0):'',L.ast!=null?'АСТ '+F(L.ast,0):''].filter(Boolean).join(' · '),lv==='g'?'Меъёрда.':'Жигар ферментлари юқори — кўпинча ёғланиш; УЗИ ва шифокор баҳоси.')}
  /* электролитлар */if(['k','na','ca','p'].some(k=>L[k]!=null)){let lv='g';const kk=L.k;if(kk!=null&&(kk<3.5||kk>5.5))lv='r';else if(kk!=null&&kk>5.0)lv='y';
    if(L.na!=null&&(L.na<135||L.na>145)&&lv==='g')lv='y';if(L.ca!=null&&(L.ca<2.1||L.ca>2.6)&&lv==='g')lv='y';if(L.p!=null&&(L.p<0.8||L.p>1.5)&&lv==='g')lv='y';
    /* garmonik: натрий ва кальций ҳам хавфли бўлиши мумкин */const xv=[kk!=null&&(kk<3.5||kk>5.5)?'Калий':'',L.na!=null&&(L.na<125||L.na>155)?'Натрий':'',L.ca!=null&&(L.ca<1.9||L.ca>3)?'Кальций':''].filter(Boolean);if(xv.length)lv='r';
    add('elek','Электролитлар',lv,[['k','K'],['na','Na'],['ca','Ca'],['p','P']].filter(([k])=>L[k]!=null).map(([k,n])=>n+' '+F(L[k])).join(' · '),lv==='g'?'Меъёрда.':lv==='r'?xv.join(', ')+' хавфли даражада — шифокорга шу куни.':'Бироз меъёрдан ташқари — шифокор баҳолайди.')}
  /* яллиғланиш */if(L.crp!=null){const lv=L.crp>10?'r':L.crp>5?'y':'g';add('crp','Яллиғланиш',lv,`СРБ ${F(L.crp,1)} мг/л`,lv==='g'?'Яллиғланиш белгиси йўқ.':'Яллиғланиш белгиси — сабаби аниқланади.')}
  /* коагулограмма */if(L.fib!=null||L.pti!=null||L.aptt!=null){const lv=(L.fib!=null&&L.fib>4)||(L.pti!=null&&(L.pti<70||L.pti>130))||(L.aptt!=null&&(L.aptt<25||L.aptt>40))?'y':'g';
    add('koag','Қон ивиши',lv,[L.pti!=null?'ПТИ '+F(L.pti,0):'',L.aptt!=null?'АЧТВ '+F(L.aptt,0):'',L.fib!=null?'фибриноген '+F(L.fib,1):''].filter(Boolean).join(' · '),lv==='g'?'Меъёрда.':'Бироз ўзгарган — шифокор баҳолайди.')}
  /* витаминлар */if(L.vitd!=null){const lv=L.vitd<20?'r':L.vitd<30?'y':'g';add('vitd','D витамин',lv,`${F(L.vitd,1)} нг/мл (меъёр 30–100)`,lv==='g'?'Меъёрда.':lv==='r'?'Танқислик: суяк, мушак ва иммунитет учун тўлдириш керак.':'Етишмовчилик — тўлдирилади.')}
  if(L.b12!=null){const lv=L.b12<200?'r':L.b12<300?'y':'g';add('b12','B12 витамин',lv,`${F(L.b12,0)} пг/мл (меъёр 200–900)`,lv==='g'?'Меъёрда.':'Кам — асаб ва қон учун тўлдирилади (метформинда кўп учрайди).')}
  /* қалқонсимон без */if(L.tsh!=null){const t=L.tsh,lv=t<0.1||t>10?'r':t<0.4||t>4.0?'y':'g';add('tsh','Қалқонсимон без',lv,`ТТГ ${F(t)} мМЕ/л (меъёр 0,4–4,0)`,lv==='g'?'Меъёрда.':'Гормон меъёрдан ташқари — эркин Т4 ва шифокор кўриги.')}
  /* юрак */{const bn=L.bnp,T=G.T,ef=(T.match(/(фв|фракция выброса|ef)[^\d\n]{0,12}(\d{2})/i)||[])[2],imm=+((T.match(/иммлж[^\d\n]{0,6}(\d{2,3})/i)||[])[1]||0),lvh=imm&&G.sx&&imm>(G.sx==='f'?95:115);/* garmonik: ФВ ёки NT-proBNP рақами бўлмаса «меъёрда» дейилмайди — ЭКГ матнини шифокор ўзи баҳолайди */if(bn!=null||ef||lvh){let lv='g';if(bn!=null)lv=bn>450?'r':bn>125?'y':'g';if(ef){if(+ef<40)lv='r';else if(+ef<50&&lv==='g')lv='y'}if(lvh&&lv==='g')lv='y';
    add('yurak','Юрак',lv,[bn!=null?`NT-proBNP ${F(bn,0)} пг/мл (меъёр <125)`:'',ef?`ЭхоКГ: ФВ ${ef}%`+(lvh?`, ИММЛЖ ${imm} г/м²`:''):bor('echo',G)?'ЭхоКГ: натижа бор':'',bor('ekg',G)?'ЭКГ: натижа бор':''].filter(Boolean).join('<br>'),lv==='g'?'Юрак етишмовчилиги белгиси йўқ.':lvh&&!(ef&&+ef<50)&&!(bn>125)?'Чап қоринча девори қалинлашган (миокард массаси юқори) — кўпинча қон босимидан; босимни мақсадга тушириш муҳим.':'Юрак бўйича ўзгариш — кардиолог баҳолайди.')}}
  /* оёқ томирлари */if(bor('dop',G)){const T=G.T.replace(/(стеноз\S*|бляшк\S*|окклюз\S*|тромбоз\S*)[^\n.;]{0,25}?(нет|не\s*выявлен\S*|не\s*обнаружен\S*|йўқ|аниқланмади)/gi,' ').replace(/(без|нет)\s+(признаков\s+)?(стеноз\S*|бляш\S*|окклюз\S*|тромбоз\S*)/gi,' '),st=Math.max(0,...[...T.matchAll(/стеноз[^\d\n]{0,20}(\d{2})\s*%/gi)].map(m=>+m[1]),...[...T.matchAll(/(\d{2})\s*%\s*стеноз/gi)].map(m=>+m[1]));
    const aniq=/окклюз|тромбоз|бляшк|стеноз|атероскл/i.test(T)||/(допплер|доплер|дуплекс)[^\n]{0,200}(сохран|без\s|нет|не\s*выявл|норм|меъ[её]р|йўқ|ўзгаришсиз|аниқланмади)/i.test(G.T);/* garmonik: хулосаси ёзилмаган допплер «меъёрда» дейилмайди */
    const lv=/окклюз|тромбоз/i.test(T)||st>=50?'r':/бляшк|стеноз|атероскл/i.test(T)?'y':'g';
    if(aniq)add('dop','Оёқ томирлари',lv,lv==='r'?(/окклюз/i.test(T)?'окклюзия':'стеноз '+st+'%'):lv==='y'?'атеросклеротик бляшка':'допплер: ўзгаришсиз',lv==='g'?'Қон оқими сақланган.':lv==='r'?'Томир тўсилган ёки кучли торайган — қон томир хирурги кўриги.':'Бошланғич атеросклероз — холестерин ва қанд назорати муҳим.')}
  /* эркак */if(G.sx==='m'&&(L.testo!=null||L.psa!=null)){if(L.testo!=null){const lv=L.testo<8?'r':L.testo<12?'y':'g';add('testo','Эркак гормонлари',lv,[`тестостерон ${F(L.testo,1)} нмоль/л (меъёр >12)`,L.shbg!=null?`ГСПГ ${F(L.shbg,0)}`:'',L.dht!=null?`ДГТ ${F(L.dht,0)}`:''].filter(Boolean).join('<br>'),lv==='g'?'Меъёрда.':'Тестостерон паст — эрталаб қайта текширилади, шифокор кўриги.')}
    if(L.psa!=null){const lv=L.psa>=4?'r':L.psa>=2.5&&(G.age||0)<60?'y':'g';add('psa','Простата',lv,`ПСА ${F(L.psa)} нг/мл (меъёр <4)`+(bor('uzi_pr',G)?'<br>УЗИ: натижа бор':''),lv==='g'?'Меъёрда.':'ПСА юқори — уролог кўриги.')}}
  /* тана таркиби */if(G.inb.pbf!=null||G.inb.vfl!=null||G.bmi!=null){const p=G.inb.pbf,v=G.inb.vfl,lv=(p!=null&&p>(f?40:30))||(G.bmi!=null&&G.bmi>=35)?'r':(p!=null&&p>(f?32:25))||(v!=null&&v>=10)||(G.bmi!=null&&G.bmi>=25)?'y':'g';
    add('tana','Тана таркиби',lv,[G.bmi!=null?`ТМИ ${F(G.bmi,1)}`:'',p!=null?`ёғ ${F(p,1)}%`:'',G.inb.smm!=null?`мушак ${F(G.inb.smm,1)} кг`:'',v!=null?`висцерал ёғ ${F(v,0)}`:''].filter(Boolean).join(' · '),lv==='g'?'Меъёрда.':'Ортиқча ёғ — қанд, босим ва холестеринни оширади; вазн камайтириш фойдали.')}
  /* қон босими */if(G.sbp){const lv=G.sbp>=160||G.dbp>=100?'r':G.sbp>=130||G.dbp>=80?'y':'g';add('ab','Қон босими',lv,`${G.sbp}/${G.dbp} (мақсад <130/80)`,lv==='g'?'Мақсадда.':lv==='r'?'Юқори — даволаш керак.':'Бироз юқори. 2 ҳафта уйда ўлчаб, кундаликка ёзинг.')}
  return S.sort((a,b)=>RANK[b.lv]-RANK[a.lv])}

/* ---------- нима қилиш, назорат, хизматлар ---------- */
const QIL={qand:'<b>Қандни тушириш</b> — даво режаси бланкада; 2 ҳафта қанд кундалиги (оч қоринга ва овқатдан 2 соат кейин).',qon:'<b>Камқонлик / темир</b> — шифокор режаси бўйича; 4–6 ҳафтада гемоглобин ва ферритин.',vitd:'<b>D витамин</b> — шифокор белгилаган дозада, 3 ой.',b12:'<b>B12 витамин</b> — шифокор режаси бўйича.',lip:'<b>Холестерин</b> — статин ва овқатланиш; 6–8 ҳафтада ЛПНП.',buyrak:'<b>Буйракни ҳимоя қилиш</b> — шифокор режаси; 3 ойда сийдикда альбумин ва креатинин.',uric:'<b>Сийдик кислотаси</b> — овқатланиш ва шифокор режаси.',tsh:'<b>Қалқонсимон без</b> — эркин Т4 ва шифокор кўриги.',jigar:'<b>Жигар</b> — УЗИ ва шифокор кўриги.',psa:'<b>ПСА</b> — уролог кўриги.',testo:'<b>Тестостерон</b> — эрталаб қайта текшириш ва шифокор кўриги.',dop:'<b>Оёқ томирлари</b> — қон томир хирурги кўриги; оёқни ҳар куни кўздан кечиринг.',yurak:'<b>Юрак</b> — кардиолог кўриги.',ab:'<b>Қон босими</b> — 2 ҳафта уйда ўлчаб, кундаликка ёзинг.',tana:'<b>Вазн</b> — овқатланиш режаси; 3 ойда InBody назорати.',elek:'<b>Электролитлар</b> — шифокор баҳолайди, керак бўлса қайта текширилади.',crp:'<b>Яллиғланиш</b> — сабаби аниқланади.',koag:'<b>Қон ивиши</b> — шифокор баҳолайди.'};
const XIZ={qand:'Даво курси (Интенсив / Профилактик) ёки 2 ҳафталик назорат кўриги',qon:'Темир инфузияси (Феркари) — шифокор қарори билан',vitd:'3 ойдан кейин D витамин назорати',lip:'6–8 ҳафтада липидлар назорати',buyrak:'Буйрак назорати 3–6 ойда (KDIGO хулосаси, 200 000 сўм)',dop:'Қон томир хирурги (ангиолог)',psa:'Уролог',testo:'Андролог кўриги (эркак соғлиғи)',yurak:'Кардиолог',tana:'Вазн камайтириш дастури, InBody назорати (300 000 сўм)',tsh:'Қалқонсимон без УЗИси ва эркин Т4',jigar:'Жигар УЗИси'};
const dt=m=>{const d=new Date();d.setMonth(d.getMonth()+m);return d.toLocaleDateString('ru-RU')};
function hisob(pk){const G=gather(),P=PK[pk]||PK.dsb,yoq=P.k.filter(k=>!bor(k,G)),S=baho(G),bad=S.filter(s=>s.lv!=='g');
  const q=bad.filter(s=>QIL[s.id]).slice(0,5).map(s=>QIL[s.id]);q.push('<b>Ҳар куни 2–4 соат пиёда сайр</b> — бу даволашнинг дорилар каби шарт қисми.');
  const korM=S.some(s=>s.lv==='r')?3:S.some(s=>s.lv==='y')?6:12,kT=[...new Set(bad.map(s=>({qand:'HbA1c',qon:'гемоглобин, ферритин',lip:'ЛПНП',buyrak:'сийдикда альбумин/креатинин',vitd:'D витамин',tsh:'ТТГ',jigar:'АЛТ',psa:'ПСА'}[s.id])).filter(Boolean))];
  return {pk,P,G,S,yoq,bor:P.k.length-yoq.length,jami:P.k.length,qil:q,korik:dt(korM),korikT:kT.join(', '),chekap:dt(12),xizmat:bad.map(s=>XIZ[s.id]).filter(Boolean)}}

/* ---------- беморга 1 бет ---------- */
/* garmonik: шапка — пакетдан эмас, ходим филиалидан (Бухорода «Диабет 360°» ҳам Бухоро манзили билан) */const BUX=R=>window.SIYDIK_FILIAL_ID?window.SIYDIK_FILIAL_ID==='buxoro':R.pk==='dsb_bx';
function blankHtml(R){const G=R.G,n={g:0,y:0,r:0};R.S.forEach(s=>n[s.lv]++);const dc={g:'dg',y:'dy',r:'dr'};const doc=window.CHEKAP_SHIFOKOR||V('doctor')||'';
  /* 1.1: таҳлиллар қайта ёзилмайди — фақат нима ўзгаргани ва нима қилиш; рақамлар лаборатория ва буйрак бланкасида */
  const bir=x=>String(x||'').split('<br>')[0].replace(/\s*\((мақсад|меъёр)[^)]*\)/g,'');const bad=R.S.filter(s=>s.lv!=='g'),ok=R.S.filter(s=>s.lv==='g');
  const rows=bad.map(s=>`<tr><td class="sys"><span class="d ${dc[s.lv]}"></span>${esc(s.nom)}</td><td class="v">${bir(s.nat)}</td><td>${esc(s.izoh)}</td></tr>`).join('');
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Чекап натижаси — ${esc(G.name)}</title><style>
@page{size:A4;margin:11mm 13mm}*{box-sizing:border-box}body{font-family:Arial,'DejaVu Sans',sans-serif;font-size:9.6pt;color:#111;margin:0;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.top{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:1.5px solid #1F5C3F;padding-bottom:5px}.br{color:#1F5C3F;font-weight:700;font-size:14pt;letter-spacing:1px}.bs{font-size:8pt;color:#1F5C3F;font-weight:600}.fl{font-size:8pt;color:#555;text-align:right}
h1{text-align:center;font-size:14pt;margin:9px 0 1px;color:#1F5C3F}.st{text-align:center;font-size:9pt;color:#444;margin-bottom:7px}
table.p{width:100%;border-collapse:collapse;margin-bottom:7px}table.p td{border:1px solid #ccc;padding:4px 7px;font-size:9.2pt}
.sum{display:flex;gap:6px;margin-bottom:7px}.sum div{flex:1;border-radius:6px;padding:5px 7px;text-align:center;font-size:8.6pt}.g{background:#E8F3EC;color:#1F5C3F}.y{background:#FFF5DB;color:#8a5a00}.r{background:#FDE8E7;color:#a11b12}.sum b{display:block;font-size:15pt}
table.t{width:100%;border-collapse:collapse}table.t th{background:#1F5C3F;color:#fff;font-size:8.6pt;text-align:left;padding:4px 6px}table.t td{border-bottom:1px solid #e3e3e3;padding:4px 6px;vertical-align:top;font-size:9pt;line-height:1.35}
.d{display:inline-block;width:11px;height:11px;border-radius:50%;vertical-align:-1px;margin-right:5px}.dg{background:#2E8B57}.dy{background:#E0A100}.dr{background:#D92D20}.sys{font-weight:700;white-space:nowrap}
h2{font-size:10.2pt;margin:8px 0 3px;color:#1F5C3F;border-bottom:1px solid #1F5C3F;padding-bottom:2px}ol{margin:2px 0 0 17px;padding:0}li{margin:2px 0;line-height:1.4}
.nx{display:flex;gap:8px;margin-top:6px}.nx div{flex:1;border:1px solid #1F5C3F;border-radius:6px;padding:5px 8px;font-size:9pt}.ft{margin-top:7px;font-size:7.8pt;color:#555;border-top:1px solid #ccc;padding-top:4px}.sg{display:flex;justify-content:space-between;margin-top:9px;font-size:9.6pt}.no{font-size:8.6pt;color:#8a5a00;margin:-3px 0 6px}.okk{margin:7px 0 2px;padding:6px 8px;background:#E8F3EC;border-radius:6px;font-size:9.6pt;line-height:1.4}.src{font-size:8pt;color:#666;margin-top:3px}table.t td.sys{width:24%}table.t td.v{width:22%;white-space:nowrap}
</style></head><body>
<div class="top"><div><div class="br">GORMONIK PLUS</div><div class="bs">GORMON VA DIABET MARKAZI${BUX(R)?' · BUXORO FILIALI':' · TOSHKENT FILIALI'}</div></div><div class="fl">${BUX(R)?'Severniy mikrorayon, G\'azli shossesi, 4-uy':'Shayxontohur tumani, Kichik Halqa Yo\'li, 145-uy'}<br>+998 99 708 88 68 · @bobir.doctor</div></div>
<h1>ЧЕКАП НАТИЖАСИ</h1><div class="st">«${esc(R.P.nomi.replace(/\s*\(.*\)$/,''))}» · ${esc(R.P.izoh)} · ${new Date().toLocaleDateString('ru-RU')}</div>
<table class="p"><tr><td style="width:60%"><b>Бемор:</b> ${esc(G.name||'')}</td><td><b>Ёши / жинси:</b> ${G.age?G.age+' ёш':'—'}${G.sx?', '+(G.sx==='m'?'эркак':'аёл'):''}</td></tr><tr><td>${G.w&&G.h?`<b>Бўй / вазн / ТМИ:</b> ${G.h} см / ${F(G.w,1)} кг / ${F(G.bmi,1)}`:''}${G.sbp?` · <b>Қон босими:</b> ${G.sbp}/${G.dbp}`:''}</td><td><b>Топширилди:</b> ${R.bor} / ${R.jami}${R.yoq.length?'':' ✓'}</td></tr></table>
${R.yoq.length?`<div class="no">Натижаси йўқ: ${esc(R.yoq.map(k=>NM[k]).join(', '))} — келгач хулоса тўлдирилади.</div>`:''}
<div class="sum"><div class="g"><b>${n.g}</b>яхши</div><div class="y"><b>${n.y}</b>эътибор беринг</div><div class="r"><b>${n.r}</b>даволаш керак</div></div>
${bad.length?`<h2>Эътибор талаб қилади</h2><table class="t">${rows}</table>`:''}${ok.length?`<div class="okk"><span class="d dg"></span><b>Меъёрда:</b> ${esc(ok.map(s=>/^[A-Z]/.test(s.nom)?s.nom:s.nom.charAt(0).toLowerCase()+s.nom.slice(1)).join(', '))}.</div>`:''}<div class="src">Таҳлил рақамлари — лаборатория бланкасида; буйрак бўйича батафсил — «Комплексная оценка функции почек» хулосасида.</div>
<h2>Сизга нима қилиш керак</h2><ol>${R.qil.map(x=>'<li>'+x+'</li>').join('')}</ol>
<div class="nx"><div><b>Назорат кўриги:</b> ${R.korik}${R.korikT?'<br>'+esc(R.korikT):''}</div><div><b>Кейинги тўлиқ чекап:</b> ${R.chekap}<br>йилига 1 марта</div></div>
<div class="sg"><div>Шифокор: <b>${esc(doc)}</b></div><div>Имзо: ______________</div></div>
<div class="ft">Бу хулоса таҳлил натижаларини оддий тилда тушунтиради ва ташхис ўрнини босмайди. Даволаш режаси — шифокор бланкасида. Тўлиқ буйрак хулосаси (KDIGO) — алоҳида бланкада.</div>
</body></html>`}


/* ---------- garmonik: беморга 1 бет — Word (.docx). Мазмуни blankHtml билан бир хил ---------- */
async function word(R){const X=window.docx;if(!X)throw new Error('Word кутубхонаси юкланмади — саҳифани янгиланг');
  const {Document,Packer,Paragraph,TextRun,Table,TableRow,TableCell,WidthType,AlignmentType,ShadingType}=X;const G=R.G,bux=BUX(R),W=10206,Z=R.S.filter(s=>s.lv!=='g').length>8?.88:1;/* Z: қатор кўп бўлса ҳам имзо билан 1 бетга сиғсин */
  const run=(t,o={})=>new TextRun({text:String(t==null?'':t),bold:!!o.b,size:Math.round((o.s||10)*2*Z),color:o.c,font:'Arial'});
  const par=(r,o={})=>new Paragraph({children:Array.isArray(r)?r:[run(r,o)],alignment:o.center?AlignmentType.CENTER:o.right?AlignmentType.RIGHT:undefined,spacing:{before:(o.before||0)*20,after:(o.after==null?2:o.after)*20},border:o.line?{bottom:{style:'single',size:6,color:'1F5C3F',space:1}}:undefined});
  const NB={style:'none',size:0,color:'FFFFFF'},GR={style:'single',size:4,color:'CCCCCC'};
  /* кенглик twip (DXA) да — телефонда жадвал йиғилмайди */
  const cell=(ps,w,o={})=>new TableCell({children:ps,width:{size:w,type:WidthType.DXA},margins:{top:Z<1?20:50,bottom:Z<1?20:50,left:90,right:90},shading:o.fill?{type:ShadingType.CLEAR,fill:o.fill,color:'auto'}:undefined,borders:o.nb?{top:NB,bottom:NB,left:NB,right:NB}:{top:GR,bottom:GR,left:GR,right:GR}});
  const tbl=(ws,rows)=>new Table({width:{size:W,type:WidthType.DXA},columnWidths:ws,layout:'fixed',rows:rows.map(c=>new TableRow({children:c,cantSplit:true}))});
  const H=t=>par(t,{b:true,s:11,c:'1F5C3F',before:8,after:3,line:true}),bir=x=>String(x||'').split('<br>')[0].replace(/\s*\((мақсад|меъёр)[^)]*\)/g,'');
  /* «<b>…</b> — …» → қалин ва оддий қисмлар */const boy=(t,s)=>String(t).split(/(<b>.*?<\/b>)/).filter(Boolean).map(x=>/^<b>/.test(x)?run(x.replace(/<\/?b>/g,''),{b:true,s}):run(x.replace(/<[^>]+>/g,' '),{s}));
  const n={g:0,y:0,r:0};R.S.forEach(s=>n[s.lv]++);const bad=R.S.filter(s=>s.lv!=='g'),ok=R.S.filter(s=>s.lv==='g'),C={g:'2E8B57',y:'E0A100',r:'D92D20'},half=W/2,uch=W/3,K=[];
  K.push(tbl([half,half],[[cell([par('GORMONIK PLUS',{b:true,s:14,c:'1F5C3F',after:0}),par('GORMON VA DIABET MARKAZI · '+(bux?'BUXORO FILIALI':'TOSHKENT FILIALI'),{b:true,s:8,c:'1F5C3F',after:0})],half,{nb:true}),
    cell([par(bux?"Severniy mikrorayon, G'azli shossesi, 4-uy":"Shayxontohur tumani, Kichik Halqa Yo'li, 145-uy",{s:8,c:'555555',right:true,after:0}),par('+998 99 708 88 68 · @bobir.doctor',{s:8,c:'555555',right:true,after:0})],half,{nb:true})]]));
  K.push(par('ЧЕКАП НАТИЖАСИ',{b:true,s:15,c:'1F5C3F',center:true,before:8,after:1}));
  K.push(par('«'+R.P.nomi.replace(/\s*\(.*\)$/,'')+'» · '+R.P.izoh+' · '+new Date().toLocaleDateString('ru-RU'),{s:9,c:'444444',center:true,after:6}));
  const olch=[G.w&&G.h?`Бўй / вазн / ТМИ: ${G.h} см / ${F(G.w,1)} кг / ${F(G.bmi,1)}`:'',G.sbp?`Қон босими: ${G.sbp}/${G.dbp}`:''].filter(Boolean).join(' · ');
  K.push(tbl([6206,4000],[[cell([par([run('Бемор: ',{b:true}),run(G.name||'')],{after:0})],6206),cell([par([run('Ёши / жинси: ',{b:true}),run((G.age?G.age+' ёш':'—')+(G.sx?', '+(G.sx==='m'?'эркак':'аёл'):''))],{after:0})],4000)],
    [cell([par(olch,{s:9,after:0})],6206),cell([par([run('Топширилди: ',{b:true}),run(R.bor+' / '+R.jami)],{after:0})],4000)]]));
  if(R.yoq.length)K.push(par('Натижаси йўқ: '+R.yoq.map(k=>NM[k]).join(', ')+' — келгач хулоса тўлдирилади.',{s:8.5,c:'8A5A00',before:4,after:4}));else K.push(par('',{s:4,after:0}));
  K.push(tbl([uch,uch,uch],[[['g','яхши','E8F3EC','1F5C3F'],['y','эътибор беринг','FFF5DB','8A5A00'],['r','даволаш керак','FDE8E7','A11B12']].map(([k,t,fill,c])=>cell([par(n[k],{b:true,s:15,c,center:true,after:0}),par(t,{s:9,c,center:true,after:0})],uch,{fill}))]));
  if(bad.length){K.push(H('Эътибор талаб қилади'));const w=[2100,2500,5606];K.push(tbl(w,bad.map(s=>[cell([par([run('● ',{c:C[s.lv]}),run(s.nom,{b:true,s:9.5})],{after:0})],w[0]),cell([par(bir(s.nat),{s:9.5,after:0})],w[1]),cell([par(s.izoh,{s:9.5,after:0})],w[2])])))}
  if(ok.length)K.push(par([run('● ',{c:C.g}),run('Меъёрда: ',{b:true}),run(ok.map(s=>/^[A-Z]/.test(s.nom)?s.nom:s.nom.charAt(0).toLowerCase()+s.nom.slice(1)).join(', ')+'.')],{before:6}));
  K.push(par('Таҳлил рақамлари — лаборатория бланкасида; буйрак бўйича батафсил — «Комплексная оценка функции почек» хулосасида.',{s:8,c:'666666'}));
  K.push(H('Сизга нима қилиш керак'));R.qil.forEach((x,i)=>K.push(par([run((i+1)+'. '),...boy(x,10)],{after:3})));K.push(par('',{s:4,after:0}));
  K.push(tbl([half,half],[[cell([par([run('Назорат кўриги: ',{b:true}),run(R.korik)],{after:0}),par(R.korikT||'',{s:9,after:0})],half),cell([par([run('Кейинги тўлиқ чекап: ',{b:true}),run(R.chekap)],{after:0}),par('йилига 1 марта',{s:9,after:0})],half)]]));
  K.push(par([run('Шифокор: '),run(window.CHEKAP_SHIFOKOR||V('doctor')||'____________________',{b:true}),run('          Имзо: ______________')],{before:12,after:6}));
  K.push(par('Бу хулоса таҳлил натижаларини оддий тилда тушунтиради ва ташхис ўрнини босмайди. Даволаш режаси — шифокор бланкасида. Тўлиқ буйрак хулосаси (KDIGO) — алоҳида бланкада.',{s:8,c:'555555'}));
  return Packer.toBlob(new Document({sections:[{properties:{page:{size:{width:11906,height:16838},margin:{top:620,bottom:620,left:850,right:850}}},children:K}]}))}
const wordNomi=R=>'chekap_'+(String(R.G.name||'bemor').trim().replace(/[^\wа-яёўқғҳА-ЯЁЎҚҒҲ-]+/g,'_')||'bemor')+'_'+new Date().toLocaleDateString('ru-RU').split('.').reverse().join('-')+'.docx';
/* dl — legacy-app.ts (TZ_SCOPE): юклаб олади ва бемор карточкасига сақлайди */
async function wordSave(R){const b=await word(R),fn=wordNomi(R);if(typeof dl==='undefined'||!dl)throw new Error('юклаб олиш хизмати уланмаган');await dl.save({filename:fn,data:b});return fn}

/* ---------- 1.2: ЭхоКГ Excel (УЗИ хонаси шаблони) → «Бошқа натижалар» матни ---------- */
function exoMatn(rows){const C=[];rows.forEach((r,i)=>(r||[]).forEach((v,j)=>{if(v!=null&&String(v).trim()!=='')C.push({i,j,v})}));
  const lab=s=>String(s).replace(/\s+/g,' ').trim().toLowerCase();const nx=c=>{const r=rows[c.i]||[];for(let j=c.j+1;j<r.length;j++){const v=r[j];if(v!=null&&String(v).trim()!=='')return v}return null};
  const get=re=>{const c=C.find(x=>typeof x.v==='string'&&re.test(lab(x.v)));return c?nx(c):null};
  const n=(v,d)=>{if(v==null)return null;if(typeof v==='number')return String(Math.round(v*Math.pow(10,d))/Math.pow(10,d)).replace('.',',');const t=String(v).trim();return t&&/^[<>≤≥]?\s*\d/.test(t)?t.replace('.',','):null};
  if(!C.some(x=>/эхокардиограф|эхокг/i.test(String(x.v))))return null;
  let dt=get(/^дата/);if(dt instanceof Date)dt=dt.toLocaleDateString('ru-RU');else if(typeof dt==='number'){const d=new Date(Math.round((dt-25569)*864e5));dt=d.toLocaleDateString('ru-RU')}
  const P=[['ФВ',get(/^фв$/),0,'%'],['КДР ЛЖ',get(/кдр$/),1,' см'],['КСР',get(/^кср$/),1,' см'],['ЛП',get(/^лп$/),1,' см'],['тМЖП',get(/^тмжп$/),1,' см'],['тЗСЛЖ',get(/^тзслж$/),1,' см'],['масса ЛЖ',get(/^масса лж$/),0,' г'],['ИММЛЖ',get(/^инд\.? ?млж$/),0,' г/м²'],['ОТС',get(/^отс$/),2,''],['КДО',get(/^кдо лж$/),0,' мл'],['КСО',get(/^ксо лж$/),0,' мл'],['E/A',get(/^e\/а$|^e\/a$/),1,''],['СДЛА',get(/^сад ла$/),0,' мм рт.ст.'],['Ао восх.',get(/^ао восх$/),1,' см'],['ПЖ',get(/^пж баз$/),1,' см'],['ЧСС',get(/^чсс$/),0,'']];
  const parts=P.map(([k,v,d,u])=>{const x=n(v,d);return x?`${k} ${x}${/[а-яa-wyz]/i.test(x.replace(/[хx×]/gi,''))?'':u}`:null}).filter(Boolean);
  const dx=(C.find(x=>/^д\.? ?эхокг/i.test(lab(x.v)))||{}).v,zak=(C.find(x=>typeof x.v==='string'&&x.v.length>120&&/выявлен|сократим|клапан/i.test(x.v))||{}).v,who=get(/^обследование провел/);
  const z=[dx?String(dx).replace(/^д\.?\s*эхокг:?\s*/i,'').replace(/\s+/g,' ').trim():'',zak?String(zak).replace(/^\s*ЭХОКАРДИОГРАФИЯ\s*/i,'').replace(/\s+/g,' ').trim():''].filter(Boolean).join(' ');
  return `ЭхоКГ${dt?' ('+dt+')':''}: ${parts.join('; ')}.${z?' Заключение: '+z:''}${who?' ('+String(who).trim()+')':''}`}
async function exo(f){if(!window.XLSX)throw new Error('XLSX кутубхонаси йўқ');const wb=XLSX.read(await f.arrayBuffer(),{type:'array',cellDates:true});
  for(const nm of wb.SheetNames){const rows=XLSX.utils.sheet_to_json(wb.Sheets[nm],{header:1,raw:true,defval:null});const t=exoMatn(rows);if(t){const o=EL('other');if(o&&!o.value.includes(t)){o.value=(o.value.trim()?o.value.trim()+'\n':'')+t;o.dispatchEvent(new Event('input',{bubbles:true}))}return t}}return null}
/* бемор файли майдонига Excel ташланса — шу ерда ўқилади (фақат Excel бўлса асл ишловчи чақирилмайди) */
function ulaExo(){if(window.GARMONIK_EXO)return;/* garmonik: Excel legacy-app.ts processFiles орқали — бемор картасига ҳам сақланади */const fi=document.getElementById('file');if(fi&&!/xlsx/.test(fi.accept||''))fi.accept=(fi.accept?fi.accept+',':'')+'.xlsx,.xls';
  const hand=async(files,e)=>{const xs=files.filter(f=>/\.(xlsx|xls)$/i.test(f.name));if(!xs.length)return;if(xs.length===files.length&&e){e.stopImmediatePropagation();e.preventDefault()}
    for(const f of xs){try{const t=await exo(f);const m=document.getElementById('fileList');if(m)m.innerHTML=`<span>${esc(f.name)}</span> — ${t?'ЭхоКГ ўқилди, «Бошқа натижалар»га ёзилди':'ЭхоКГ шаблони топилмади'}`}catch(er){}}};
  if(fi&&!fi._ckx){fi._ckx=1;fi.addEventListener('change',e=>{const l=[...(e.target.files||[])];if(l.length&&l.every(f=>/\.(xlsx|xls)$/i.test(f.name))){hand(l,e);e.target.value=''}else hand(l,null)},true)}
  const dr=document.getElementById('drop');if(dr&&!dr._ckx){dr._ckx=1;dr.addEventListener('drop',e=>{const l=[...((e.dataTransfer&&e.dataTransfer.files)||[])];if(l.length)hand(l,l.every(f=>/\.(xlsx|xls)$/i.test(f.name))?e:null)},true)}}

/* ---------- панел ---------- */
const S={on:false,pk:null};
function autoPk(){const G=gather();if(S.pk)return S.pk;const n=k=>PK[k].k.filter(x=>bor(x,G)).length;const d=n(G.sx==='m'?'d360e':'d360a');return d>=31?(G.sx==='m'?'d360e':'d360a'):window.SIYDIK_FILIAL_ID==='buxoro'?'dsb_bx':'dsb'}
function draw(){const box=$('#ckBox');if(!box)return;if(!S.on){box.innerHTML='';return}
  const pk=autoPk(),R=hisob(pk),dc={g:'#2E8B57',y:'#E0A100',r:'#D92D20'};
  box.innerHTML=`<div style="border:1px solid var(--line,#ddd);border-radius:10px;padding:10px;margin-top:6px;font-size:13px">
  <label style="font-size:12px">Пакет: <select id="ckPk" style="width:auto">${Object.entries(PK).map(([k,p])=>`<option value="${k}" ${k===pk?'selected':''}>${esc(p.nomi)}</option>`).join('')}</select></label>
  <div style="margin:6px 0"><b>Тўлиқлик: ${R.bor} / ${R.jami}</b>${R.yoq.length?` — <span style="color:#b42318">йўқ: ${esc(R.yoq.map(k=>NM[k]).join(', '))}</span>`:' ✓'}</div>
  <div>${R.S.map(s=>`<div><span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${dc[s.lv]};margin-right:5px"></span><b>${esc(s.nom)}</b> — ${s.nat.replace(/<br>/g,' · ')}</div>`).join('')}</div>
  ${R.xizmat.length?`<div style="margin-top:6px;padding:6px;background:#F3F7F5;border-radius:8px"><b>Админ учун — таклиф қилинадиган хизматлар</b> (беморга чиқмайди):<ul style="margin:3px 0 0 18px">${R.xizmat.map(x=>'<li>'+esc(x)+'</li>').join('')}</ul></div>`:''}
  <div style="margin-top:6px">Назорат кўриги: <b>${R.korik}</b> · кейинги чекап: <b>${R.chekap}</b></div>
  <button type="button" id="ckPrint" style="margin-top:8px;font-weight:700">🖨 Беморга «Чекап натижаси» (1 бет)</button> <button type="button" id="ckWord" style="margin-top:8px;font-weight:700">⬇ Word юклаб олиш</button> <span id="ckMsg" class="hint" role="status"></span></div>`;
  $('#ckWord').onclick=async e=>{const b=e.currentTarget,m=t=>{const x=$('#ckMsg');if(x)x.textContent=t};b.disabled=true;m('Тайёрланмоқда…');try{await wordSave(hisob(autoPk()));m('✓ Word юклаб олинди')}catch(er){m('Word тузилмади: '+((er&&er.message)||'хато'))}finally{b.disabled=false}};
  $('#ckPk').onchange=e=>{S.pk=e.target.value;draw()};
  $('#ckPrint').onclick=()=>{const w=window.open('','_blank');if(!w)return;w.document.write(blankHtml(hisob(autoPk())));w.document.close();setTimeout(()=>{try{w.focus();w.print()}catch(e){}},300)}}
function mount(){if($('#ckBtn'))return;const w0=document.querySelector(window.CHEKAP_MOUNT||'#word');if(!w0)return;
  const b=document.createElement('button');b.type='button';b.id='ckBtn';b.textContent='📋 Чекап натижаси';b.style.cssText='display:none;font-weight:700;border-color:var(--brand,#0B6B4A);color:var(--brand,#0B6B4A)';
  w0.parentNode.appendChild(b);const box=document.createElement('div');box.id='ckBox';w0.parentNode.parentNode.insertBefore(box,w0.parentNode.nextSibling);
  b.onclick=()=>{S.on=!S.on;draw()};kuz()}
/* 1.0: тугма фақат чекап маълумоти бўлса кўринади (пакетнинг ярмидан кўпи топширилган) */
function kuz(){const b=$('#ckBtn');if(!b)return;let v=false;try{const G=gather();v=Object.values(PK).some(p=>p.k.filter(k=>bor(k,G)).length>=Math.ceil(p.k.length*0.5))}catch(e){}b.style.display=v?'':'none';if(!v&&S.on){S.on=false;draw()}}
let tm=null;const kech=()=>{clearTimeout(tm);tm=setTimeout(()=>{kuz();if(S.on)draw()},500)};document.addEventListener('input',kech,true);document.addEventListener('siydik-pdf',kech);
const go=()=>{try{mount()}catch(e){}try{ulaExo()}catch(e){}};if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',go);else go();
window.Chekap={ver:VER,exo,exoMatn,PK,NM,parseText,gather,baho,hisob,blankHtml,word,wordSave,mount,draw,yangila:kech,reset(){S.on=false;S.pk=null;draw();kech()},state:S};
})();
