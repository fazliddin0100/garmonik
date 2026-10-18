
/* ============ 8. HISOBOT ============ */
function perChips(){
  var P = [["0","Bugun"],["7","7 kun"],["30","30 kun"],["365","Yil"],["all","Hammasi"]];
  return '<div class="chips" id="pc">'+P.map(function(p){
    return '<div class="chip'+(period===p[0]?" on":"")+'" data-p="'+p[0]+'">'+p[1]+'</div>';
  }).join("")+'</div>';
}
function bindPer(){
  var e = $("pc"); if(!e) return;
  Array.prototype.forEach.call(e.querySelectorAll(".chip"), function(c){
    c.onclick = function(){ period = c.getAttribute("data-p"); render(); };
  });
}
function vHis(){
  var cut = period==="0"?td():(period==="all"?null:addD(td(),-parseInt(period,10)));
  function inP(d){ if(!cut||!d) return !cut; return period==="0" ? d===cut : d>=cut; }

  var op = {}, tb=0, tk=0;
  Object.keys(D.log).forEach(function(k){
    var r = D.log[k]; if(!r||!r.by) return;
    if(!inP(r.date)) return;
    if(r.type!=="bron" && r.type!=="keldi") return;
    if(!op[r.by]) op[r.by] = {b:0,k:0};
    if(r.type==="bron"){ op[r.by].b++; tb++; } else { op[r.by].k++; tk++; }
  });
  var conv = tb?Math.round(tk*100/tb):0;

  var mn = {};
  Object.keys(D.pat).forEach(function(k){
    var p = D.pat[k]; if(!p||!p.name) return;
    if(!inP(p.date)) return;
    var m = p.manba||"Noma'lum";
    if(!mn[m]) mn[m] = {t:0,c:0};
    mn[m].t++; if(p.status==="keldi") mn[m].c++;
  });

  var dc = {};
  Object.keys(D.med).forEach(function(k){
    var m = D.med[k]; if(!m||!m.shifokor) return;
    dc[m.shifokor] = (dc[m.shifokor]||0)+1;
  });

  var totBeds = 0, busyBeds = 0;
  ROOMS[br].forEach(function(rm){
    for(var i=1;i<=rm.bd;i++){
      totBeds++;
      var st = D.beds[br+"-"+rm.no+"-"+i];
      if(st && st.status==="busy") busyBeds++;
    }
  });
  var fill = totBeds?Math.round(busyBeds*100/totBeds):0;

  var inc=0, cnt=0;
  Object.keys(D.pay).forEach(function(k){
    var p=D.pay[k]; if(!p||!p.sum||p.br!==br) return;
    if(!inP(p.date)) return;
    inc += +p.sum; cnt++;
  });
  var avg = cnt?Math.round(inc/cnt):0;

  function tbl(title, head, rows){
    return '<div class="sec"><h2>'+title+'</h2><div class="list">'+
      '<div class="krow" style="grid-template-columns:1fr 60px 60px 58px">'+
        '<div class="nm">'+head[0]+'</div><div class="v">'+head[1]+'</div>'+
        '<div class="v">'+head[2]+'</div><div class="v">'+head[3]+'</div></div>'+
      (rows||'<div class="empty">Ma\'lumot yo\'q</div>')+'</div></div>';
  }

  var opRows = Object.keys(op).sort(function(a,b){return op[b].b-op[a].b;}).map(function(n){
    var a=op[n], c=a.b?Math.round(a.k*100/a.b):0;
    return '<div class="krow" style="grid-template-columns:1fr 60px 60px 58px">'+
      '<div class="nm">'+esc(n)+'</div><div class="v" style="color:var(--accent)">'+a.b+'</div>'+
      '<div class="v" style="color:var(--ok)">'+a.k+'</div><div class="v">'+c+'%</div></div>';
  }).join("");

  var mnRows = Object.keys(mn).sort(function(a,b){return mn[b].t-mn[a].t;}).map(function(n){
    var a=mn[n], c=a.t?Math.round(a.c*100/a.t):0;
    return '<div class="krow" style="grid-template-columns:1fr 60px 60px 58px">'+
      '<div class="nm">'+esc(n)+'</div><div class="v" style="color:var(--accent)">'+a.t+'</div>'+
      '<div class="v" style="color:var(--ok)">'+a.c+'</div><div class="v">'+c+'%</div></div>';
  }).join("");

  var dcRows = Object.keys(dc).sort(function(a,b){return dc[b]-dc[a];}).map(function(n){
    return '<div class="krow" style="grid-template-columns:1fr 60px 60px 58px">'+
      '<div class="nm">'+esc(n)+'</div><div class="v">'+dc[n]+'</div>'+
      '<div class="v">—</div><div class="v">—</div></div>';
  }).join("");

  $("app").innerHTML = perChips()+
    '<div class="grid4">'+
      '<div class="tile a"><div class="n">'+tb+'</div><div class="l">Bron</div></div>'+
      '<div class="tile g"><div class="n">'+tk+'</div><div class="l">Keldi</div></div>'+
      '<div class="tile"><div class="n">'+conv+'%</div><div class="l">Konversiya</div></div>'+
      '<div class="tile w"><div class="n">'+fill+'%</div><div class="l">To\'lganlik</div></div>'+
    '</div>'+
    '<div class="grid2">'+
      '<div class="tile g"><div class="n sm">'+num(inc)+'</div><div class="l">Tushum</div></div>'+
      '<div class="tile a"><div class="n sm">'+num(avg)+'</div><div class="l">O\'rtacha chek</div></div>'+
    '</div>'+
    tbl("Call-markaz", ["Operator","Bron","Keldi","%"], opRows)+
    tbl("Marketing kanallari", ["Manba","Lead","Keldi","%"], mnRows)+
    tbl("Shifokorlar", ["Shifokor","Bemor","",""], dcRows)+
    '<button class="addbtn" id="hcsv">Hisobotni yuklab olish (CSV)</button>';

  bindPer();
  onB("hcsv", function(){
    var rows = [["Bo'lim","Nom","Bron/Lead","Keldi","%"]];
    Object.keys(op).forEach(function(n){ rows.push(["Call-markaz",n,op[n].b,op[n].k,
      (op[n].b?Math.round(op[n].k*100/op[n].b):0)+"%"]); });
    Object.keys(mn).forEach(function(n){ rows.push(["Marketing",n,mn[n].t,mn[n].c,
      (mn[n].t?Math.round(mn[n].c*100/mn[n].t):0)+"%"]); });
    Object.keys(dc).forEach(function(n){ rows.push(["Shifokor",n,dc[n],"",""]); });
    rows.push(["Klinika","To'lganlik",fill+"%","",""]);
    rows.push(["Klinika","Tushum",inc,"",""]);
    var csv = "\ufeff"+rows.map(function(r){
      return r.map(function(c){ return '"'+String(c==null?"":c).replace(/"/g,'""')+'"'; }).join(";");
    }).join("\n");
    dl("hisobot_"+BRLB[br]+"_"+td()+".csv", csv);
  });
}

/* ============ TOP / NAVIGATSIYA ============ */
function renderTop(){
  $("brBtn").textContent = BRLB[br];
  $("roleBtn").textContent = (me?me.split(" ")[0]+" · ":"")+roleObj().nm;
  var allow = roleObj().tabs;
  $("tabs").innerHTML = TABS.filter(function(t){ return allow.indexOf(t.id)>=0; })
    .map(function(t){ return '<div class="tab'+(tab===t.id?" on":"")+'" data-t="'+t.id+'">'+t.nm+'</div>'; }).join("");
  Array.prototype.forEach.call($("tabs").querySelectorAll(".tab"), function(e){
    e.onclick = function(){ tab = e.getAttribute("data-t"); render(); };
  });
}
function render(){
  if(!allowed(tab)) tab = roleObj().tabs[0];
  renderTop();
  clrWarn();
  if(tab==="joy") vJoy();
  else if(tab==="bem") vBem();
  else if(tab==="kal") vKal();
  else if(tab==="tib") vTib();
  else if(tab==="mol") vMol();
  else if(tab==="omb") vOmb();
  else if(tab==="xod") vXod();
  else if(tab==="his") vHis();
}

$("brBtn").onclick = function(){ br = (br==="tsh"?"bux":"tsh"); flt="all"; render(); };
$("roleBtn").onclick = function(){
  openM("Rol va ism","Siz kimsiz",
    '<div class="pbox">Rol tanlansa — faqat o\'z ishingiz ko\'rinadi. Ismingiz bronlarda va hisobotlarda ishlatiladi.</div>'+
    fld("Ism familiya","rN",me,"text","Ism familiya")+
    sel("Rol","rR",role, ROLES.map(function(r){ return [r.id, r.nm]; })),
    '<button class="btn s" id="bC">Bekor</button><button class="btn p" id="bOk">Saqlash</button>');
  onB("bC", closeM);
  onB("bOk", function(){
    me = v("rN"); role = v("rR");
    try{ localStorage.setItem("gp_me",me); localStorage.setItem("gp_role",role); }catch(e){}
    closeM(); tab = roleObj().tabs[0]; render();
  });
};
$("ov").onclick = function(e){ if(e.target.id==="ov") closeM(); };

render();
setInterval(function(){ if(tab==="kal") vKal(); }, 60000);

/* ============ DB ============ */
(function(){
  if(!window.claude || typeof window.claude.use!=="function"){
    err("<b>Bu sahifa claude.ai dan ochilmagan</b>Ma'lumot saqlanmaydi.");
    return;
  }
  window.claude.use("db").then(function(d){
    if(!d){ err("<b>Bazaga ulanib bo'lmadi</b>Tizimga kirganingizni tekshiring. Hozircha ma'lumot saqlanmaydi."); return; }
    db = d; clrErr();
    window.claude.use("user").then(function(u){
      if(u && typeof u.can==="function" && u.can("data.write")===false){
        canW = false; warn("Sizda faqat ko'rish huquqi bor.");
      }
    }).catch(function(){});
    ["beds","pat","cal","med","pay","exp","stock","mov","staff","shift","log","queue"].forEach(function(c){
      try{
        db.collection(c).onSnapshot(function(snap){
          var n = {}; snap.forEach(function(doc){ n[doc.id] = doc.data(); });
          D[c] = n; render();
        }, function(){});
      }catch(e){}
    });
  }).catch(function(){ err("<b>Bazaga ulanib bo'lmadi</b>Ma'lumot saqlanmaydi."); });
})();
