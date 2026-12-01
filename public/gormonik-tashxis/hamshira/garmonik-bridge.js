/* =====================================================================
 *  «Ҳамшира — анамнез» — garmonik кўприги (hamshira_anamnez.html дан ОЛДИН юкланади)
 *
 *  Асл дастур маълумотни планшет брузерининг localStorage ига ёзарди. Сайтда браузерда ҳеч нарса
 *  сақланмайди: localStorage шу ерда хотирадаги нусха билан алмаштирилади, ўзгаришлар эса базага
 *  ёзилади (/api/hamshira/store). Дастур очилганда керакли ҳолат сервердан келади (window.__HM_BOOT).
 *   - hamshira_qoralama_v4 — шу хизматчининг тугалланмаган анамнези (1,2 с кечикиб, фақат ўзгарганда);
 *   - hamshira_bemorlar_v1 — бемор базаси (фақат ўзгарган беморлар, pid бўйича);
 *   - hamshira_anamnez_v1  — тўлдирилган анамнезлар (фақат ўзгарганлари, id бўйича).
 *  window.HAMSHIRA_YUBOR — «Шифокорга юбориш» (/api/hamshira).
 *  Ота саҳифага (ҳамшира кабинети) ҳолат postMessage орқали юборилади: saved / saving / error / sent.
 * ===================================================================== */
(function () {
  'use strict';
  var BOOT = window.__HM_BOOT || { store: {} };
  var DRAFT = 'hamshira_qoralama_v4';
  var ID_OF = {
    hamshira_bemorlar_v1: function (x) { return x && x.pid; },
    hamshira_anamnez_v1: function (x) { return x && x.id; },
  };
  var KEYS = [DRAFT, 'hamshira_bemorlar_v1', 'hamshira_anamnez_v1'];

  var mem = new Map();
  Object.keys(BOOT.store || {}).forEach(function (k) {
    var v = BOOT.store[k];
    if (v != null) mem.set(k, JSON.stringify(v));
  });

  // сервердаги охирги ҳолат (ўзгармаганини қайта юбормаслик учун)
  var sent = {};
  var pendingLists = {};
  Object.keys(ID_OF).forEach(function (k) {
    sent[k] = new Map();
    pendingLists[k] = new Map();
    try {
      (JSON.parse(mem.get(k) || '[]') || []).forEach(function (x) {
        var i = ID_OF[k](x);
        if (i) sent[k].set(i, JSON.stringify(x));
      });
    } catch (e) { /* бўш */ }
  });
  var lastDraft = mem.has(DRAFT) ? mem.get(DRAFT) : 'null';
  var pendingDraft; // undefined — юбориладиган қоралама йўқ
  var timer = null;
  var busy = null;
  var state = 'saved';

  function post(type, detail) {
    try {
      if (window.parent && window.parent !== window) {
        var msg = { source: 'hamshira-ilova', type: type };
        Object.keys(detail || {}).forEach(function (k) { msg[k] = detail[k]; });
        window.parent.postMessage(msg, window.location.origin);
      }
    } catch (e) { /* ота саҳифа йўқ */ }
  }
  function setState(s, error) {
    state = s;
    post('status', { state: s, error: error || '' });
  }
  function schedule(ms) {
    clearTimeout(timer);
    timer = setTimeout(flush, ms);
    if (state !== 'saving') setState('pending');
  }
  function errorText(r) {
    return r.json().then(function (j) { return (j && j.error) || 'сервер ' + r.status; }, function () { return 'сервер ' + r.status; });
  }
  function put(body) {
    return fetch('/api/hamshira/store', {
      method: 'PUT',
      credentials: 'include',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }).then(function (r) {
      if (!r.ok) return errorText(r).then(function (m) { throw new Error(m); });
      return r.json();
    });
  }

  async function run() {
    setState('saving');
    if (pendingDraft !== undefined) {
      var d = pendingDraft;
      pendingDraft = undefined;
      try {
        await put({ key: DRAFT, value: d === 'null' ? null : JSON.parse(d) });
        lastDraft = d;
      } catch (e) {
        if (pendingDraft === undefined) pendingDraft = d;
        throw e;
      }
    }
    for (var k of Object.keys(pendingLists)) {
      var m = pendingLists[k];
      while (m.size) {
        var batch = Array.from(m.entries()).slice(0, 10);
        await put({ key: k, items: batch.map(function (e) { return JSON.parse(e[1]); }) });
        batch.forEach(function (e) {
          if (m.get(e[0]) === e[1]) m.delete(e[0]);
          sent[k].set(e[0], e[1]);
        });
      }
    }
    setState('saved');
  }

  /** Кутиб турган ҳамма ўзгаришни дарҳол базага ёзади. Хатода 8 с дан кейин ўзи қайта уринади. */
  function flush() {
    clearTimeout(timer);
    var prev = busy || Promise.resolve();
    busy = prev.then(run).catch(function (e) {
      setState('error', (e && e.message) || String(e));
      clearTimeout(timer);
      timer = setTimeout(flush, 8000);
    }).then(function () { busy = null; });
    return busy;
  }

  function onSet(k, v) {
    if (k === DRAFT) {
      if (v === lastDraft) { pendingDraft = undefined; return; }
      pendingDraft = v;
      schedule(1200);
      return;
    }
    var arr = [];
    try { arr = JSON.parse(v) || []; } catch (e) { return; }
    var m = pendingLists[k];
    arr.forEach(function (x) {
      var i = ID_OF[k](x);
      if (!i) return;
      var j = JSON.stringify(x);
      if (sent[k].get(i) !== j) m.set(i, j);
    });
    if (m.size) schedule(400);
  }

  var shim = {
    getItem: function (k) { k = String(k); return mem.has(k) ? mem.get(k) : null; },
    setItem: function (k, v) {
      k = String(k); v = String(v);
      mem.set(k, v);
      if (KEYS.indexOf(k) >= 0) onSet(k, v);
    },
    removeItem: function (k) {
      k = String(k);
      mem.delete(k);
      if (k === DRAFT) onSet(DRAFT, 'null');
    },
    clear: function () { mem.clear(); },
    key: function (i) { return Array.from(mem.keys())[i] || null; },
    get length() { return mem.size; },
  };
  try {
    Object.defineProperty(window, 'localStorage', { value: shim, configurable: true });
  } catch (e) {
    console.error('Ҳамшира: localStorage кўприги уланмади', e);
  }

  /** «Шифокорга юбориш»: аввал қоралама ва база ёзилади, кейин payload сақланади. */
  window.HAMSHIRA_YUBOR = async function (pl) {
    await flush();
    var r = await fetch('/api/hamshira', {
      method: 'POST',
      credentials: 'include',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(pl),
    });
    if (!r.ok) throw new Error(await errorText(r));
    var out = await r.json();
    post('sent', { tur: pl && pl.tur, fio: (pl && pl.bemor && pl.bemor.fio) || '', linked: !!(out && out.patientId) });
    return out;
  };

  // саҳифа ёпилаётганда кутиб турган қоралама йўқолмасин
  window.addEventListener('pagehide', function () {
    if (pendingDraft === undefined) return;
    try {
      fetch('/api/hamshira/store', {
        method: 'PUT',
        keepalive: true,
        credentials: 'include',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ key: DRAFT, value: pendingDraft === 'null' ? null : JSON.parse(pendingDraft) }),
      });
    } catch (e) { /* йўқ */ }
  });

  // Асл дастур қораламани фақат саҳифани қайта чизганда ёзади (тугма босилганда). Майдонга ёзилиб,
  // фокус кейинги майдонга ўтса — қайта чизмайди ва ёзилган матн йўқолиши мумкин эди. Шунинг учун
  // ҳар бир киритишдан кейин жорий ҳолат (window.HM.state()) қоралама сифатида сақланади.
  var typing = null;
  function captureDraft() {
    clearTimeout(typing);
    typing = setTimeout(function () {
      try {
        var on = document.querySelector('header [data-mode].on');
        if (!window.HM || !window.HM.state || (on && on.getAttribute('data-mode') !== 'qabul')) return;
        shim.setItem(DRAFT, JSON.stringify(window.HM.state()));
      } catch (e) { /* ҳолат ҳали тайёр эмас */ }
    }, 600);
  }
  document.addEventListener('input', captureDraft, true);
  document.addEventListener('change', captureDraft, true);

  // ота саҳифадан: «ҳозир сақла» (масалан, бошқа бўлимга ўтишдан олдин)
  window.addEventListener('message', function (e) {
    if (e.origin !== window.location.origin || !e.data || e.data.source !== 'hamshira-kabinet') return;
    if (e.data.type === 'flush') flush();
  });

  window.HM_BRIDGE = { flush: flush, state: function () { return state; } };
})();
