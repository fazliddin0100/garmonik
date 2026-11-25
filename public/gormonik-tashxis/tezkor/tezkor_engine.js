// Тезкор — Гормоник протокол: намунавий ҳисоблаш модули (сунъий интеллектсиз қисми)
// Дастурчи учун тайёр мантиқ: протокол + бемор маълумоти → ташхис матни, дорилар, огоҳлантиришлар.
// Сервер (Node) ва браузерда ишлайди. Ташқи кутубхона керак эмас.

(function (root) {
  'use strict';

  // ctx = {
  //   lab:    { tsh: 8.6, ferritin: 18, ... }        — киритилган таҳлиллар (рақам)
  //   belgi:  { xavotir: true, farzand_rejasi: false } — шифокор белгилаган/шикоятдан олинган
  //   qolda:  { 'УЗИда жигар ёғланиши': true }        — шифокор «ҳа» деган қўлда тасдиқлар
  //   jins:   'ayol' | 'erkak',  yosh: 34,
  //   protokollar: ['thyroid_hypo', ...]               — танланган протоколлар
  //   rejadagi: Set(['levothyroxine', ...])            — ҳозир режадаги дорилар (ичкарида тўлдирилади)
  //   hba1c_maqsad: 7                                  — диабетда шахсий мақсад
  // }

  function derive(ctx) {
    const l = ctx.lab;
    if (l.glucose != null && l.insulin != null && l.homa_ir == null) l.homa_ir = +(l.glucose * l.insulin / 22.5).toFixed(2);
    if (l.weight != null && l.height != null && l.bmi == null) l.bmi = +(l.weight / Math.pow(l.height / 100, 2)).toFixed(1);
    if (l.ast != null && l.alt != null && l.plt != null && ctx.yosh != null && l.fib4 == null)
      l.fib4 = +((ctx.yosh * l.ast) / (l.plt * Math.sqrt(l.alt))).toFixed(2);
    if (l.age == null && ctx.yosh != null) l.age = ctx.yosh;
    return ctx;
  }

  // Натижа: true | false | null (маълумот етишмайди — экранда «таҳлил керак» деб кўрсатилади)
  function evalCond(c, ctx) {
    if (c == null) return true;
    if (c.all) { let u = false; for (const x of c.all) { const r = evalCond(x, ctx); if (r === false) return false; if (r === null) u = true; } return u ? null : true; }
    if (c.any) { let u = false; for (const x of c.any) { const r = evalCond(x, ctx); if (r === true) return true; if (r === null) u = true; } return u ? null : false; }
    if (c.emas !== undefined) { const r = evalCond(c.emas, ctx); return r === null ? null : !r; }
    if (c.kamida_2) { let n = 0; for (const x of c.kamida_2) if (evalCond(x, ctx) === true) n++; return n >= 2; }
    if (c.lab) {
      const v = ctx.lab[c.lab]; if (v == null || isNaN(v)) return null;
      switch (c.op) { case '<': return v < c.qiymat; case '<=': return v <= c.qiymat; case '>': return v > c.qiymat; case '>=': return v >= c.qiymat; case '=': return v === c.qiymat; }
      return null;
    }
    if (c.belgi) return !!ctx.belgi[c.belgi];
    if (c.qolda) return ctx.qolda[c.qolda] === undefined ? null : !!ctx.qolda[c.qolda];
    if (c.jins) return ctx.jins == null ? null : ctx.jins === c.jins;
    if (c.yosh) return ctx.yosh == null ? null : (ctx.yosh >= c.yosh[0] && ctx.yosh <= c.yosh[1]);
    if (c.dori_bor) return ctx.rejadagi.has(c.dori_bor);
    if (c.diagnoz_bor) return ctx.protokollar.includes(c.diagnoz_bor);
    if (c.lab_yoq) return ctx.lab[c.lab_yoq] == null;
    if (c.hb_norma !== undefined) {
      const hb = ctx.lab.hb; if (hb == null || ctx.jins == null) return null;
      const ok = hb >= (ctx.jins === 'erkak' ? 130 : 120); return c.hb_norma ? ok : !ok;
    }
    if (c.hba1c_maqsaddan_yuqori !== undefined) {
      const a = ctx.lab.hba1c; if (a == null) return null; return a > (ctx.hba1c_maqsad || 7);
    }
    if (c.diagnoz_tasdiqlangan !== undefined) return true;
    return null;
  }

  function diabetText(ctx) {
    const a = ctx.lab.hba1c; const m = ctx.hba1c_maqsad || ((ctx.belgi || {}).gipo_xavf ? 8 : 7);
    ctx.matn = ctx.matn || {};
    ctx.matn.maqsad = String(m).replace('.', ',');
    ctx.matn.kompensatsiya = a == null ? '…' : a <= m ? 'компенсация' : a <= m + 1 ? 'субкомпенсация' : 'декомпенсация';
    const b = ctx.belgi || {}; const c = [];
    if (b.xbk || (ctx.lab.acr > 3)) c.push('E11.2'); if (b.retinopatiya) c.push('E11.3'); if (b.neyropatiya) c.push('E11.4'); if (b.tovon) c.push('E11.5');
    return c.length === 0 ? 'E11.9' : c.length === 1 ? c[0] : 'E11.7';
  }

  function fill(text, ctx) {
    const b = ctx.belgi || {}, q = ctx.qolda || {};
    const extra = {};
    if (/\{fenotip\}/.test(text)) { const ov = !!b.sikl_buzilgan, ha = !!(b.girsutizm || q['Тестостерон/ЭАИ юқори']), pco = !!q['УЗИда ПКО ёки АМГ юқори'];
      extra.fenotip = ov && ha && pco ? 'A' : ov && ha ? 'B' : ha && pco ? 'C' : ov && pco ? 'D' : null; }
    const out = text.replace(/\{(\w+)\}/g, (m, k) => (ctx.lab[k] != null ? String(ctx.lab[k]).replace('.', ',') : extra[k] || (ctx.matn && ctx.matn[k]) || '\u0000'));
    // тўлдирилмаган жой — қавс билан бирга олиб ташланади (бланкада «…» қолмайди)
    return out.replace(/\(([^()]*\u0000[^()]*)\)/g, (m, inner) => { const k = inner.split(/;\s+|,\s+/).filter(x => !x.includes('\u0000')); return k.length ? '(' + k.join(', ') + ')' : '\u0001'; }).replace(/\s*\u0001/g, '').replace(/,?\s*\u0000/g, '').replace(/\s{2,}/g, ' ').trim();
  }

  // Асосий функция
  // Шартлардаги, лекин киритилмаган таҳлиллар (ҳисобланадиганлари — манбаси билан)
  function missingLabs(conds, ctx) {
    const out = new Set(), l = ctx.lab || {};
    const SRC = { homa_ir: ['glucose', 'insulin'], bmi: ['weight', 'height'], egfr: ['egfr'], fib4: ['ast', 'alt', 'plt'] };
    const walk = c => { if (!c || typeof c !== 'object') return; if (Array.isArray(c)) return c.forEach(walk);
      if (c.lab && l[c.lab] == null) (SRC[c.lab] || [c.lab]).forEach(k => { if (l[k] == null) out.add(k); });
      Object.values(c).forEach(v => typeof v === 'object' && walk(v)); };
    conds.forEach(walk); return [...out];
  }
  function buildPlan(base, drugsDb, ctx) {
    derive(ctx);
    ctx.rejadagi = new Set();
    const DR = Object.fromEntries(drugsDb.dorilar.map(d => [d.id, d]));
    const res = { tashxislar: [], dorilar: [], ochiq: [], ogohlantirish: [], tahlil_kerak: new Set(), tahlillar: [], nazorat: [], eslatma: [] };
    const protos = base.protokollar.filter(p => ctx.protokollar.includes(p.id));

    // 1) Ташхислар — ҳар протоколдан мос келган энг охирги (энг оғир) вариант
    for (const p of protos) {
      let ok = p.tashxislar.filter(t => evalCond(t.shart, ctx) === true);
      const okLab = ok.filter(t => !t.shifokor_asosi); if (okLab.length) ok = okLab;   // таҳлил асосидаги ташхис устун
      if (ok.length) {
        // 4.6: «guruh» майдони бўлса — ҳар гуруҳдан энг охиргиси (бир протоколда бир неча мустақил ташхис: гипогонадизм + ЭД + ...)
        const last = {}; ok.forEach(t => { last[t.guruh || '_'] = t; });
        Object.values(last).forEach(t => {
          let mkb = t.mkb;
          if (p.id === 'diabetes_t2') mkb = diabetText(ctx);
          res.tashxislar.push({ protokol: p.id, matn: fill(t.matn, ctx), mkb });
        });
      }
      else {
        const miss = missingLabs(p.tashxislar.map(t => t.shart), ctx).map(k => (base.laboratoriya || {})[k] || k);
        res.tashxis_yoq = res.tashxis_yoq || [];
        res.tashxis_yoq.push({ protokol: p.id, nomi: p.nomi, etishmaydi: miss });
        res.ogohlantirish.push({ daraja: 'amber', matn: `${p.nomi}: ташхис қўйилмади — ${miss.length ? 'етишмайди: ' + miss.join(', ') + '. Ёки ' : ''}«Ташхис асоси» саволига жавоб беринг` });
      }
    }

    // 2) Дорилар — икки марта ўтилади (dori_bor шартлари учун)
    for (let pass = 0; pass < 2; pass++) {
      for (const p of protos) for (const x of p.dorilar) {
        const r = evalCond(x.shart, ctx);
        if (r === true) ctx.rejadagi.add(x.dori);
      }
    }
    const seen = new Set();
    for (const p of protos) for (const x of p.dorilar) {
      if (seen.has(x.dori)) continue;
      const r = evalCond(x.shart, ctx);
      const d = DR[x.dori];
      const row = { dori: x.dori, nomi: d ? d.nomi : x.dori, sxema: x.sxema, sabab: x.sabab, protokol: p.id, asosiy: x.asosiy };
      if (r === true) { res.dorilar.push(row); seen.add(x.dori); }
      else if (!res.ochiq.some(o => o.dori === x.dori)) res.ochiq.push({ ...row, holat: r === null ? 'маълумот етишмайди' : 'шарт бажарилмади' });
    }
    res.ochiq = res.ochiq.filter(o => !seen.has(o.dori));

    // 3) «Ёзилмайди» қоидалари ва мажбурий огоҳлантиришлар
    for (const p of protos) {
      for (const y of p.yozilmaydi || []) {
        if (y.kombinatsiya) {
          const n = y.kombinatsiya.filter(k => ctx.rejadagi.has(k)).length;
          if (n > y.maks) res.ogohlantirish.push({ daraja: y.daraja, matn: y.sabab });
        } else if (ctx.rejadagi.has(y.dori) && evalCond(y.shart, ctx) === true) {
          res.ogohlantirish.push({ daraja: y.daraja, matn: `${DR[y.dori] ? DR[y.dori].nomi : y.dori}: ${y.sabab}` });
        }
      }
      for (const m of p.majburiy_ogohlantirish || []) if (evalCond(m.shart, ctx) === true) res.ogohlantirish.push({ daraja: m.daraja, matn: m.matn });
      (p.tahlillar || []).forEach(t => res.tahlillar.push(t));
      if (p.nazorat) res.nazorat.push(p.nazorat);
      if (p.bemorga_eslatma) res.eslatma.push(p.bemorga_eslatma);
    }

    // 4) Умумий қоидалар (иккала режимда ҳам ишлайди — checkGlobal)
    for (const w of checkGlobal(res, ctx, DR)) {
      if (w.kod === 'R6' && res.ogohlantirish.some(o => /онтрацепция/.test(o.matn))) continue;
      res.ogohlantirish.push(w);
    }

    res.qizil = res.ogohlantirish.some(o => o.daraja === 'red');   // true бўлса Word чиқмайди
    res.tahlillar = [...new Set(res.tahlillar)];
    return res;
  }

  // Иккала режим (Тезкор ва сунъий интеллект) учун умумий текширув.
  // plan = { tashxislar:[{matn, mkb}], dorilar:[{dori|nomi}] }
  function checkGlobal(plan, ctx, DR) {
    const W = []; const l = ctx.lab || {};
    const ids = new Set(plan.dorilar.map(d => d.dori).filter(Boolean));
    const names = plan.dorilar.map(d => (d.nomi || '').toLowerCase()).join(' | ');
    const has = (id, re) => ids.has(id) || (re && re.test(names));
    // R1
    if (plan.tashxislar.some(t => /E11/.test(t.mkb || t.matn)) && l.hba1c != null && l.hba1c < 6.5 && (l.glucose == null || l.glucose < 7) && !(ctx.qolda || {})['Диабет аввал тасдиқланган, даво фонида'])
      W.push({ daraja: 'red', kod: 'R1', matn: 'E11 (қандли диабет) коди: HbA1c <6,5% ва қанд <7,0 — диабет мезони йўқ' });
    // R5
    if (plan.tashxislar.some(t => /лейкоцитоз|тромбоцитоз|D72\.8/i.test(t.matn + ' ' + (t.mkb || ''))))
      W.push({ daraja: 'red', kod: 'R5', matn: 'Таҳлил натижаси ташхис сифатида ёзилмайди (лейкоцитоз/тромбоцитоз)' });
    // R4
    plan.tashxislar.forEach(t => { if (/компенсац/i.test(t.matn) && !/диабет|гипотиреоз|Аддисон|буйрак усти/i.test(t.matn)) W.push({ daraja: 'red', kod: 'R4', matn: `«${t.matn}»: компенсация бу касалликка ишлатилмайди` }); });
    // R6
    if (ctx.jins === 'ayol' && ctx.yosh >= 18 && ctx.yosh <= 45 && !(ctx.belgi || {}).kontratseptsiya &&
        (has('semaglutide', /семаглут|оземпик|орсема|семавик/) || has('statin', /статин|розува|аторва/) || has('acei_arb') || has('spironolactone', /верошпирон|спиронол/) || has('thiamazole', /тирозол|тиамазол/)))
      W.push({ daraja: 'amber', kod: 'R6', matn: 'Фарзанд режаси ва контрацепция сўралсин (тератоген/ҳомиладорликда мумкин бўлмаган дори бор)' });
    // R7, R8
    const asosiy = plan.dorilar.filter(d => !(DR[d.dori] && (DR[d.dori].bad || DR[d.dori].tomchi_shabloni))).length;
    if (asosiy > 6) W.push({ daraja: 'amber', kod: 'R7', matn: `Режада ${asosiy} та дори — 6 тадан кўп` });
    const bad = plan.dorilar.filter(d => DR[d.dori] && DR[d.dori].bad).length;
    if (bad > 2) W.push({ daraja: 'amber', kod: 'R8', matn: `БАД ${bad} та — 2 тадан кўп` });
    // R9
    if (l.vitd > 100 && has('d3', /витамин\s*d|д3|детрисин|вигантол|солигамма/)) W.push({ daraja: 'red', kod: 'R9', matn: '25-OH-D >100 — D3 тўхтатилади, кальций текширилсин' });
    // R10
    if (has('epoetin', /репогем|эпоксем|эпоэтин/) && !(ctx.belgi || {}).xbk) W.push({ daraja: 'red', kod: 'R10', matn: 'Эритропоэтин фақат ХБК анемиясида' });
    return W;
  }

  const api = { buildPlan, checkGlobal, evalCond, derive, missingLabs };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Tezkor = api;
})(this);
