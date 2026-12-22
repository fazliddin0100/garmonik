// Синов банки: node bank/run_bank.js  — ҳар бир бемор: бланка + эслатма матни must/mustNot ва 🛡 назоратчи бўш бўлиши керак
const {chromium}=require('playwright');const C=require('./cases.json');
(async()=>{const b=await chromium.launch();let bad=0;
for(const k of C){const p=await b.newPage({viewport:{width:1300,height:2600}});const err=[];p.on('pageerror',e=>err.push(e.message));
 await p.route(/fonts|cdnjs|jsdelivr/,x=>x.abort());await p.goto('file://'+__dirname+'/../tashxis.html');await p.waitForTimeout(500);
 await p.evaluate(F=>{const f=document.querySelector('#f').elements;for(const[a,v]of Object.entries(F))if(f[a])f[a].value=v},k.f);
if(k.mod)await p.evaluate(B=>{const box=document.createElement('div');const S=(l,o,i)=>{const d=document.createElement('div');d.innerHTML=`<label>${l}</label><select>${['—',...o].map(x=>`<option>${x}</option>`).join('')}</select>`;d.querySelector('select').selectedIndex=i;box.appendChild(d)};const C=l=>{const d=document.createElement('label');d.innerHTML=`<input type="checkbox" checked> ${l}`;box.appendChild(d)};const T=(l,v)=>{const d=document.createElement('div');d.innerHTML=`<label>${l}</label><input type="text" value="${v}">`;box.appendChild(d)};eval(B);document.querySelector('#f').appendChild(box)},k.mod);
 await p.click('#tez');await p.waitForTimeout(300);
 for(const id of k.sel||[]){await p.evaluate(id=>{const e=document.querySelector(`[data-tzp="${id}"]`);if(e&&!/✓/.test(e.textContent))e.click()},id);await p.waitForTimeout(150)}
 for(let i=0;i<30;i++){const a=await p.$('[data-tzack]');if(!a)break;await a.click();await p.waitForTimeout(30)}
 const dis=await p.evaluate(()=>{const g=document.querySelector('#tzGo');return !g||g.disabled});
 let t='';if(!dis){await p.click('#tzGo');await p.waitForTimeout(400);t=await p.evaluate(()=>document.querySelector('#out').innerText)}
 const gl=await p.evaluate(()=>window.__memoGuard||[]);const i=t.indexOf('Асосий ташхис');const T=i>=0?t.slice(i):t;
 const f=[];if(dis)f.push('бланкага ўтмади');if(err.length)f.push('JS: '+err[0]);
 for(const r of k.must||[])if(!new RegExp(r,'i').test(T))f.push('ЙЎҚ: '+r);
 for(const r of k.mustNot||[]){const m=T.match(new RegExp('[^\\n]{0,50}'+r+'[^\\n]{0,40}','i'));if(m&&!/🛡|беморга чиқмайди/.test(m[0]))f.push('БОР: '+r+' → «'+m[0].trim()+'»')}
 if(gl.length&&!k.guardOk)f.push('🛡 назоратчи ушлади: '+gl.map(g=>g.s+' («'+String(g.t).slice(0,60)+'»)').join('; '));
 console.log((f.length?'❌ ':'✅ ')+k.id+(f.length?'\n   '+f.join('\n   '):''));if(f.length)bad++;await p.close()}
console.log(bad?`\n${bad} та бемор ўтмади`:'\nСИНОВ БАНКИ: ҲАММАСИ ЎТДИ');await b.close();process.exit(bad?1:0)})();
