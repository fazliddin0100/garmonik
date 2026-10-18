
/* ============ 4. TIBBIY ============ */
function inpat(){
  var out = [];
  ["tsh","bux"].forEach(function(b){
    ROOMS[b].forEach(function(rm){
      for(var k=1;k<=rm.bd;k++){
        var id = b+"-"+rm.no+"-"+k, st = D.beds[id];
        if(st && st.status==="busy") out.push({id:id, br:b, room:rm.no, bed:k, st:st});
      }
    });
  });
  return out;
}
function vTib(){
  var list = inpat().filter(function(x){ return x.br===br; });
  var alerts = [];
  list.forEach(function(x){
    var m = D.med[x.id]||{};
    var dayN = x.st.startDate ? (Math.round((pISO(td())-pISO(x.st.startDate))/86400000)+1) : 0;
    if(dayN>=3 && !m.labs) alerts.push(x.room+"-"+x.bed+" · "+esc(x.st.name)+" — tahlil natijasi kiritilmagan ("+dayN+"-kun)");
    if(dayN>=4 && !m.noChange && !m.consilium) alerts.push(x.room+"-"+x.bed+" · "+esc(x.st.name)+" — 4-kun, o'zgarish baholanmagan");
  });

  var li = list.length ? list.map(function(x){
    var m = D.med[x.id]||{};
    var dayN = x.st.startDate ? (Math.round((pISO(td())-pISO(x.st.startDate))/86400000)+1) : 0;
    var done = (m.entry?1:0)+(m.labs?1:0)+(m.obosnov?1:0);
    return '<div class="li" data-m="'+x.id+'"><div class="main">'+
      '<div class="t1">'+esc(x.st.name||"—")+'</div>'+
      '<div class="t2">'+x.room+"-xona · "+x.bed+"-joy · "+dayN+'-kun'+
      (m.shifokor?" · "+esc(m.shifokor):"")+'</div></div>'+
      '<span class="badge '+(m.consilium?"r":(done>=3?"g":"w"))+'">'+
      (m.consilium?"konsilium":(done+"/3"))+'</span></div>';
  }).join("") : '<div class="empty">Hozir davolanayotgan bemor yo\'q</div>';

  $("app").innerHTML =
    (alerts.length?'<div class="msg warn on"><b>E\'tibor kerak</b>'+alerts.join("<br>")+'</div>':"")+
    '<div class="grid3">'+
      '<div class="tile a"><div class="n">'+list.length+'</div><div class="l">Davolanmoqda</div></div>'+
      '<div class="tile w"><div class="n">'+alerts.length+'</div><div class="l">E\'tibor kerak</div></div>'+
      '<div class="tile"><div class="n">'+Object.keys(D.med).filter(function(k){return D.med[k]&&D.med[k].discharge;}).length+'</div><div class="l">Arxivda</div></div>'+
    '</div>'+
    '<div class="sec"><h2>Davolanayotgan bemorlar</h2><div class="list">'+li+'</div></div>';

  Array.prototype.forEach.call($("app").querySelectorAll("[data-m]"), function(e){
    e.onclick = function(){ openMed(e.getAttribute("data-m")); };
  });
}
function openMed(id){
  var st = D.beds[id]||{}, m = D.med[id]||{};
  cur = {mid:id};
  var dayN = st.startDate ? (Math.round((pISO(td())-pISO(st.startDate))/86400000)+1) : 0;
  var body = '<div class="pbox">'+
    "Kelgan: <b>"+sd(st.startDate)+"</b> · "+dayN+"-kun<br>"+
    "Chiqish: <b>"+sd(st.endDate)+"</b>"+(st.phone?"<br>Telefon: "+esc(st.phone):"")+'</div>';
  if(dayN>=4 && !m.noChange) body += '<div class="pbox w">4-kun. O\'zgarish bo\'lmasa — konsilium belgilang.</div>';
  body +=
    sel("Davolovchi shifokor","mSh",m.shifokor||"",["","Charos Zokirovna","Aziza Abdullayeva","Bobir Umurov"])+
    ta("Kirish ko'rigi","mEn",m.entry)+
    ta("Tahlil natijalari","mLb",m.labs)+
    ta("Kunlik obход yozuvlari","mOb",m.obhod)+
    ta("Muolaja varaqasi","mMu",m.muolaja)+
    ta("3-kun tashxis asoslanmasi","mOs",m.obosnov)+
    sel("4-kun — holat","mNc",m.noChange||"",["","yaxshilanish bor","o'zgarish yo'q — konsilium kerak"])+
    fld("Tashxis (MKB kodi bilan)","mDx",m.mkb,"text","masalan: E11.4")+
    ta("Chiqish xulosasi","mDc",m.discharge)+
    ta("Uy uchun tavsiya","mRc",m.rec);
  openM(esc(st.name||"Bemor"), "Tibbiy yozuvlar", body,
    '<button class="btn s" id="bC">Yopish</button>'+
    '<button class="btn p" id="bOk">Saqlash</button>');
  onB("bC", closeM);
  onB("bOk", function(){
    var nc = v("mNc");
    save("med", id, {shifokor:v("mSh"), entry:v("mEn"), labs:v("mLb"), obhod:v("mOb"),
      muolaja:v("mMu"), obosnov:v("mOs"), noChange:nc,
      consilium: nc==="o'zgarish yo'q — konsilium kerak",
      mkb:v("mDx"), discharge:v("mDc"), rec:v("mRc"),
      patient:st.name||"", room:id, upd:Date.now()});
    closeM(); vTib();
  });
}

/* ============ 5. MOLIYA ============ */
function vMol(){
  var cut = period==="0"?td():(period==="all"?null:addD(td(),-parseInt(period,10)));
  function inP(d){ if(!cut) return true; return period==="0" ? d===cut : d>=cut; }

  var inc=0, exp=0, pl=[], el=[];
  Object.keys(D.pay).forEach(function(k){
    var p = D.pay[k]; if(!p||!p.sum) return;
    if(p.br!==br) return;
    if(!inP(p.date)) return;
    inc += +p.sum; pl.push({k:k,p:p});
  });
  Object.keys(D.exp).forEach(function(k){
    var e = D.exp[k]; if(!e||!e.sum) return;
    if(e.br!==br) return;
    if(!inP(e.date)) return;
    exp += +e.sum; el.push({k:k,e:e});
  });
  pl.sort(function(a,b){ return (b.p.at||0)-(a.p.at||0); });
  el.sort(function(a,b){ return (b.e.at||0)-(a.e.at||0); });

  var cat = {};
  el.forEach(function(x){ cat[x.e.cat] = (cat[x.e.cat]||0)+ (+x.e.sum); });
  var catH = Object.keys(cat).sort(function(a,b){return cat[b]-cat[a];}).map(function(c){
    return '<div class="li"><div class="main"><div class="t1">'+esc(c)+'</div></div>'+
      '<div class="rt r">'+num(cat[c])+'</div></div>';
  }).join("") || '<div class="empty">Xarajat yo\'q</div>';

  var payH = pl.slice(0,40).map(function(x){
    return '<div class="li" data-pay="'+x.k+'"><div class="main">'+
      '<div class="t1">'+esc(x.p.name||"—")+'</div>'+
      '<div class="t2">'+sd(x.p.date)+(x.p.tur?" · "+esc(x.p.tur):"")+(x.p.by?" · "+esc(x.p.by):"")+'</div></div>'+
      '<div class="rt g">+'+num(x.p.sum)+'</div></div>';
  }).join("") || '<div class="empty">To\'lov yo\'q</div>';

  var expH = el.slice(0,40).map(function(x){
    return '<div class="li" data-exp="'+x.k+'"><div class="main">'+
      '<div class="t1">'+esc(x.e.nm||"—")+'</div>'+
      '<div class="t2">'+sd(x.e.date)+" · "+esc(x.e.cat||"")+(x.e.by?" · "+esc(x.e.by):"")+'</div></div>'+
      '<div class="rt r">-'+num(x.e.sum)+'</div></div>';
  }).join("") || '<div class="empty">Xarajat yo\'q</div>';

  var pf = num(inc-exp);
  $("app").innerHTML =
    perChips()+
    '<div class="grid3">'+
      '<div class="tile g"><div class="n sm">'+num(inc)+'</div><div class="l">Tushum</div></div>'+
      '<div class="tile r"><div class="n sm">'+num(exp)+'</div><div class="l">Xarajat</div></div>'+
      '<div class="tile a"><div class="n sm">'+pf+'</div><div class="l">Sof foyda</div></div>'+
    '</div>'+
    '<div class="chips"><div class="chip'+(mTab==="bem"?" on":"")+'" data-mt="bem">To\'lovlar</div>'+
      '<div class="chip'+(mTab==="xar"?" on":"")+'" data-mt="xar">Xarajatlar</div>'+
      '<div class="chip'+(mTab==="kat"?" on":"")+'" data-mt="kat">Kategoriya</div></div>'+
    (mTab==="bem"
      ? '<button class="addbtn" id="pyAdd">+ To\'lov qo\'shish</button><div class="list">'+payH+'</div>'
      : mTab==="xar"
      ? '<button class="addbtn" id="exAdd">+ Xarajat qo\'shish</button><div class="list">'+expH+'</div>'
      : '<div class="list">'+catH+'</div>')+
    '<button class="addbtn" id="csv">Excel uchun yuklab olish (CSV)</button>';

  bindPer();
  Array.prototype.forEach.call($("app").querySelectorAll("[data-mt]"), function(c){
    c.onclick = function(){ mTab=c.getAttribute("data-mt"); vMol(); };
  });
  onB("pyAdd", function(){ openPay(null); });
  onB("exAdd", function(){ openExp(null); });
  Array.prototype.forEach.call($("app").querySelectorAll("[data-pay]"), function(e){
    e.onclick = function(){ openPay(e.getAttribute("data-pay")); };
  });
  Array.prototype.forEach.call($("app").querySelectorAll("[data-exp]"), function(e){
    e.onclick = function(){ openExp(e.getAttribute("data-exp")); };
  });
  onB("csv", function(){ expCsv(pl, el); });
}
function openPay(id){
  var p = id?(D.pay[id]||{}):{};
  openM(id?"To'lov":"Yangi to'lov","Moliya",
    fld("Bemor ismi","yN",p.name)+
    fld("Summa","yS",p.sum,"number")+
    sel("To'lov turi","yT",p.tur||"paket",["paket","qo'shimcha xizmat","avans","qarz to'lovi"])+
    fld("Sana","yD",p.date||td(),"date")+
    fld("Izoh","yNo",p.note),
    '<button class="btn s" id="bC">Bekor</button>'+
    (id?'<button class="btn d" id="bD">O\'chirish</button>':"")+
    '<button class="btn p" id="bOk">Saqlash</button>');
  onB("bC",closeM);
  onB("bD", function(){ save("pay", id, {}); closeM(); vMol(); });
  onB("bOk", function(){
    var s = vn("yS"); if(!s) return;
    save("pay", id||uid("y"), {name:v("yN"), sum:s, tur:v("yT"), date:v("yD")||td(),
      note:v("yNo"), br:br, by:me||role, at:(p.at||Date.now())});
    closeM(); vMol();
  });
}
function openExp(id){
  var e = id?(D.exp[id]||{}):{};
  openM(id?"Xarajat":"Yangi xarajat","Moliya",
    fld("Nomi","xN",e.nm)+
    fld("Summa","xS",e.sum,"number")+
    sel("Kategoriya","xC",e.cat||"Dori",XARKAT)+
    fld("Sana","xD",e.date||td(),"date")+
    fld("Izoh","xNo",e.note),
    '<button class="btn s" id="bC">Bekor</button>'+
    (id?'<button class="btn d" id="bD">O\'chirish</button>':"")+
    '<button class="btn p" id="bOk">Saqlash</button>');
  onB("bC",closeM);
  onB("bD", function(){ save("exp", id, {}); closeM(); vMol(); });
  onB("bOk", function(){
    var s = vn("xS"); if(!s) return;
    save("exp", id||uid("x"), {nm:v("xN"), sum:s, cat:v("xC"), date:v("xD")||td(),
      note:v("xNo"), br:br, by:me||role, at:(e.at||Date.now())});
    closeM(); vMol();
  });
}
function expCsv(pl, el){
  var rows = [["Tur","Sana","Nomi","Kategoriya","Summa","Kim","Filial"]];
  pl.forEach(function(x){ rows.push(["Tushum",x.p.date,x.p.name||"",x.p.tur||"",x.p.sum,x.p.by||"",BRLB[br]]); });
  el.forEach(function(x){ rows.push(["Xarajat",x.e.date,x.e.nm||"",x.e.cat||"",x.e.sum,x.e.by||"",BRLB[br]]); });
  var csv = "\ufeff"+rows.map(function(r){
    return r.map(function(c){ return '"'+String(c==null?"":c).replace(/"/g,'""')+'"'; }).join(";");
  }).join("\n");
  dl("moliya_"+BRLB[br]+"_"+td()+".csv", csv);
}
function dl(fn, txt){
  if(window.claude && window.claude.use){
    window.claude.use("downloads").then(function(d){
      if(d){ d.save({filename:fn, data:txt}).catch(function(){ warn("Yuklab olinmadi"); }); }
      else warn("Yuklab olish bu yerda ishlamaydi");
    }).catch(function(){ warn("Yuklab olish bu yerda ishlamaydi"); });
  } else warn("Yuklab olish bu yerda ishlamaydi");
}
