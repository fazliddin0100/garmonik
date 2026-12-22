const {chromium}=require('playwright');
const C=[ // [матн (шикоят), анамнез, кутилган: belgi:/qolda:/sug:/dori:]
['Оёқларда увишиш, ачишиш, кечаси кучаяди','2-тур қандли диабет 5 йил; Глюкофаж 1000',['belgi:neyropatiya','belgi:ogriqli_neyropatiya','sug:dm_neuropathy']],
['Оёкларда увишиш ва ачишиш кечаси кучаяди','2 тур кандли диабет 5 йил, глюкофаж 1000 ичади',['belgi:neyropatiya','belgi:ogriqli_neyropatiya','dori:metformin']],
['Oyoqlarda uvishish, achishish, kechasi kuchayadi','2-tur qandli diabet 5 yil; Glyukofaj 1000 ichadi',['belgi:neyropatiya','belgi:ogriqli_neyropatiya','dori:metformin']],
['Онемение и жжение в ногах, жажда','Сахарный диабет 2 типа 5 лет, Глюкофаж 1000',['belgi:neyropatiya','sug:diabetes_t2']],
['Кечаси 1 марта сийишга туради','',['!belgi:luts']],
['Кечаси 3 марта сийишга туради, оқим суст','',['belgi:luts']],
['Qon bosimi baland, boshi ogʻriydi','Lozartan 50 mg ichadi',['belgi:ag','dori:losartan']],
['Bosh og\'rig\'i, yurak tez uradi, qo\'l qaltiraydi','',['belgi:taxikardiya']],
['Ҳайз 2 ойда бир келади, юзда тук','',['belgi:sikl_buzilgan','belgi:girsutizm']],
['Hayz 2 oyda bir keladi, yuzda tuk','',['belgi:sikl_buzilgan','belgi:girsutizm']],
['Farzand boʻlmayapti 3 yildan beri','',['sug:infertility']],
['Қизиб кетиш, кечаси терлаш','',['belgi:vazomotor']],
['Qizib ketish, kechasi terlash','',['belgi:vazomotor']],
['Приливы, потливость ночью','',['belgi:vazomotor']],
['Хуррак отади, уйқуда нафаси тўхтайди','',['belgi:xurrak']],
['Xurrak otadi','',['belgi:xurrak']],
['Сийганда ачишади, тез-тез сийиш','',['sug:urinary']],
['Siyganda achishadi','',['sug:urinary']],
['Жжение при мочеиспускании','',['sug:urinary']],
['Чекади, кунига 1 пачка','',['belgi:chekadi']],
['Sigaret chekadi','',['belgi:chekadi']],
['Оёқда яра 2 ҳафтадан бери','2-тур қандли диабет; Диабетон 60',['belgi:tovon','dori:gliclazide']],
['Oyoqda yara bor','2-tur qandli diabet; Diabeton 60',['belgi:tovon','dori:gliclazide']],
['Ҳолсизлик, ҳомиладор 10 ҳафта','',['belgi:homilador']],
['Homilador 10 hafta','',['belgi:homilador']],
['Кўкракдан сут келади','',['belgi:galaktoreya']],
['Koʻkrakdan sut keladi','',['belgi:galaktoreya']],
['Кечаси тер босиб қалтирайди, қанд 3,2 гача тушади','2 тур диабет, Амарил 4 мг',['belgi:gipo_xavf','dori:glimepiride']],
['Эрекция суст, жинсий истак йўқ','',['belgi:erektil']],
['Erektsiya sust, jinsiy istak kam','',['belgi:erektil']],
['Тиззада оғриқ, юролмайди','',[]],
['Бош айланади','Престариум 5 мг, Конкор 5 мг ичади',['dori:perindopril','dori:bisoprolol']],
['','Eutiroks 50 mkg ichadi, qalqonsimon bez operatsiyasi boʻlgan',['belgi:tiroidektomiya','dori:levothyroxine']],
['','Тирозол 10 мг ичади 2 йилдан бери',['dori:thiamazole']],
['','Лантус 20 бирлик кечқурун, Новорапид 6 бирлик',['dori:insulin_basal']],
['','Lantus 20 birlik kechqurun',['dori:insulin_basal']],
['','Новусита 50 мг эрталаб',['dori:dpp4']],
['','Оземпик 0,5 мг ҳафтада',['dori:semaglutide']],
['Давленияси 160 га чиқади','',['belgi:ag']],
['Davleniyasi 170 ga chiqadi','',['belgi:ag']],
['Qand 3 gacha tushib ketadi, terlaydi','2 tur qandli diabet, Amaril 4 mg',['belgi:gipo_xavf','dori:glimepiride']],
['Oyoq panjasida yara, qorayib qolgan','qandli diabet 10 yil',['belgi:tovon']],
['Ko\'krak bezi saratoni bo\'lgan, qizib ketish','',['belgi:vazomotor']],
['Хуррак отади, кундузи уйқучан','',['belgi:xurrak']],
['Чекмайди, ичмайди','',['!belgi:chekadi','!belgi:alkogol']],
['Chekmaydi','',['!belgi:chekadi']],
['Кечаси 2 марта туради сийишга','',['belgi:luts']],
];
(async()=>{const b=await chromium.launch();let ok=0;
for(const[cm,an,ex]of C){const p=await b.newPage();await p.route(/fonts|cdnjs|jsdelivr/,x=>x.abort());await p.goto('file://'+require('path').resolve(__dirname,'..','namuna_ishlaydigan_tashxis.html')+'');await p.waitForTimeout(500);
await p.evaluate(([cm,an])=>{const f=document.querySelector('#f').elements;const s=(k,v)=>{if(f[k])f[k].value=v};s('name','Т');s('sex',/ҳайз|hayz|homilador|ҳомиладор|кўкрак|koʻkrak|Прилив|Қизиб|Qizib/i.test(cm)?'аёл':'эркак');s('byear',1975);s('weight',80);s('height',170);s('complaint',cm);s('goal',an)},[cm,an]);
await p.click('#tez');await p.waitForTimeout(350);
const d=await p.evaluate(()=>{const x=window.__tzDbg();const t=document.querySelector('#out').innerText;const m=t.match(/Ҳозир ичаётган дорилари \(матндан\):([^\n]*)/);return {...x,dori:m?m[1]:''}});
const DN={metformin:/Метформин/,losartan:/Лозартан/,gliclazide:/Гликлазид/,glimepiride:/Глимепирид/,perindopril:/Периндоприл/,bisoprolol:/Бисопролол/,levothyroxine:/Левотироксин/,thiamazole:/Тиамазол/,insulin_basal:/гларгин|Базал|Инсулин/i,dpp4:/иДПП|глиптин/i,semaglutide:/Семаглутид/};
const fail=ex.filter(e=>{const neg=e[0]==='!';const [k,v]=e.replace('!','').split(':');let has;if(k==='belgi')has=!!d.belgi[v];else if(k==='qolda')has=d.qolda[v]===true;else if(k==='sug')has=d.sug.includes(v);else has=DN[v].test(d.dori);return neg?has:!has});
if(!fail.length)ok++;else console.log('❌',JSON.stringify(cm+' | '+an),'→',fail.join(','),'| дори:',d.dori.slice(0,80),'| belgi:',Object.keys(d.belgi).filter(k=>d.belgi[k]).join(','));await p.close()}
console.log(ok+'/'+C.length);await b.close()})();
