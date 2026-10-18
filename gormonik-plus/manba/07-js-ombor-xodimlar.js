
/* ============ 6. OMBOR ============ */
function vOmb(){
  var ids = Object.keys(D.stock).filter(function(k){ return D.stock[k]&&D.stock[k].nm; });
  var low=[], expSoon=[];
  ids.forEach(function(k){
    var s = D.stock[k];
    if((+s.qty||0) <= (+s.min||0)) low.push(s.nm+" — qoldiq "+(+s.qty||0)+" "+(s.unit||""));
    if(s.exp){ var d=dLeft(s.exp); if(d!==null&&d<=30) expSoon.push(s.nm+" — "+(d<0?"muddati o'tgan":d+" kun qoldi")); }
  });
  var li = ids.sort(function(a,b){ return String(D.stock[a].nm).localeCompare(String(D.stock[b].nm)); })
    .map(function(k){
      var s = D.stock[k], q=+s.qty||0, mn=+s.min||0;
      var dl = s.exp?dLeft(s.exp):null;
      var cls = q<=mn ? "r" : (dl!==null&&dl<=30 ? "w" : "g");
      return '<div class="li" data-s="'+k+'"><div class="main"><div class="t1">'+esc(s.nm)+
        (s.strong?' <span class="badge r">kuchli</span>':"")+'</div>'+
        '<div class="t2">min '+mn+(s.exp?" · muddat "+sd(s.exp):"")+'</div></div>'+
        '<div class="rt '+cls+'">'+q+" "+esc(s.unit||"")+'</div></div>';
    }).join("") || '<div class="empty">Ombor bo\'sh</div>';

  $("app").innerHTML =
    (low.length?'<div class="msg err on"><b>Qoldiq kam</b>'+low.join("<br>")+'</div>':"")+
    (expSoon.length?'<div class="msg warn on"><b>Yaroqlilik muddati</b>'+expSoon.join("<br>")+'</div>':"")+
    '<div class="grid3">'+
      '<div class="tile a"><div class="n">'+ids.length+'</div><div class="l">Nomlar</div></div>'+
      '<div class="tile r"><div class="n">'+low.length+'</div><div class="l">Qoldiq kam</div></div>'+
      '<div class="tile w"><div class="n">'+expSoon.length+'</div><div class="l">Muddat yaqin</div></div>'+
    '</div>'+
    '<button class="addbtn" id="sAdd">+ Yangi nom qo\'shish</button>'+
    '<div class="list">'+li+'</div>';
  onB("sAdd", function(){ openStock(null); });
  Array.prototype.forEach.call($("app").querySelectorAll("[data-s]"), function(e){
    e.onclick = function(){ openStock(e.getAttribute("data-s")); };
  });
}
function openStock(id){
  var s = id?(D.stock[id]||{}):{};
  var mv = Object.keys(D.mov).filter(function(k){ return D.mov[k]&&D.mov[k].sid===id; })
    .sort(function(a,b){ return (D.mov[b].at||0)-(D.mov[a].at||0); }).slice(0,8);
  var mh = mv.length ? '<label>Oxirgi harakatlar</label><div class="list" style="margin-bottom:4px">'+
    mv.map(function(k){ var m=D.mov[k];
      return '<div class="li" style="padding:7px 10px"><div class="main">'+
        '<div class="t1" style="font-size:12px">'+(m.tur==="kirim"?"Kirim":"Chiqim")+" "+m.qty+'</div>'+
        '<div class="t2">'+sd(m.date)+(m.by?" · "+esc(m.by):"")+(m.note?" · "+esc(m.note):"")+'</div></div>'+
        '<span class="badge '+(m.tur==="kirim"?"g":"w")+'">'+(m.tur==="kirim"?"+":"-")+m.qty+'</span></div>';
    }).join("")+'</div>' : "";

  var body = (id?'<div class="pbox">Hozirgi qoldiq: <b>'+(+s.qty||0)+" "+esc(s.unit||"")+'</b></div>':"")+
    fld("Nomi","sN",s.nm)+
    fld("O'lchov birligi","sU",s.unit||"dona","text","dona / ampula / quti")+
    fld("Hozirgi qoldiq","sQ",s.qty||0,"number")+
    fld("Minimal qoldiq","sM",s.min||0,"number")+
    fld("Yaroqlilik muddati","sE",s.exp,"date")+
    sel("Kuchli ta'sirli","sS",s.strong?"ha":"yo'q",["yo'q","ha"])+
    mh;
  openM(id?esc(s.nm):"Yangi nom","Ombor", body,
    (id?'<button class="btn g" id="bIn">Kirim</button><button class="btn w" id="bOut">Chiqim</button>':"")+
    '<button class="btn p" id="bOk">Saqlash</button>'+
    '<button class="btn s" id="bC">Yopish</button>');
  onB("bC",closeM);
  onB("bOk", function(){
    var nm = v("sN"); if(!nm) return;
    save("stock", id||uid("s"), {nm:nm, unit:v("sU"), qty:vn("sQ"), min:vn("sM"),
      exp:v("sE"), strong:v("sS")==="ha", br:br});
    closeM(); vOmb();
  });
  onB("bIn", function(){ mov(id,"kirim"); });
  onB("bOut", function(){ mov(id,"chiqim"); });
}
function mov(id,tur){
  var s = D.stock[id]||{};
  openM(tur==="kirim"?"Kirim":"Chiqim", esc(s.nm),
    '<div class="pbox">Hozirgi qoldiq: <b>'+(+s.qty||0)+" "+esc(s.unit||"")+'</b></div>'+
    fld("Miqdor","vQ","","number")+fld("Izoh","vN","","text","kimga / qayerdan"),
    '<button class="btn s" id="bB">Orqaga</button><button class="btn p" id="bOk">Tasdiqlash</button>');
  onB("bB", function(){ openStock(id); });
  onB("bOk", function(){
    var q = vn("vQ"); if(!q) return;
    var nq = (+s.qty||0) + (tur==="kirim"?q:-q);
    s.qty = nq; save("stock", id, s);
    save("mov", uid("m"), {sid:id, tur:tur, qty:q, date:td(), by:me||role, note:v("vN"), at:Date.now()});
    closeM(); vOmb();
  });
}

/* ============ 7. XODIMLAR ============ */
function vXod(){
  var ids = Object.keys(D.staff).filter(function(k){ return D.staff[k]&&D.staff[k].nm; });
  var tdy = td();
  var onToday = ids.filter(function(k){ return (D.shift[k+"_"+tdy]||{}).tur && (D.shift[k+"_"+tdy].tur!=="dam"); });

  var li = ids.sort(function(a,b){ return String(D.staff[a].nm).localeCompare(String(D.staff[b].nm)); })
    .map(function(k){
      var s = D.staff[k], sh = D.shift[k+"_"+tdy]||{};
      var cls = sh.tur==="dam"?"m":(sh.tur?"g":"m");
      return '<div class="li" data-x="'+k+'"><div class="main"><div class="t1">'+esc(s.nm)+'</div>'+
        '<div class="t2">'+esc(s.lav||"")+(s.tel?" · "+esc(s.tel):"")+'</div></div>'+
        '<span class="badge '+cls+'">'+(sh.tur||"belgilanmagan")+'</span></div>';
    }).join("") || '<div class="empty">Xodim yo\'q</div>';

  $("app").innerHTML =
    '<div class="grid3">'+
      '<div class="tile a"><div class="n">'+ids.length+'</div><div class="l">Xodim</div></div>'+
      '<div class="tile g"><div class="n">'+onToday.length+'</div><div class="l">Bugun ishda</div></div>'+
      '<div class="tile"><div class="n">'+(ids.length-onToday.length)+'</div><div class="l">Ishda emas</div></div>'+
    '</div>'+
    '<button class="addbtn" id="xAdd">+ Xodim qo\'shish</button>'+
    '<div class="sec"><h2>Bugun · '+sd(tdy)+'</h2><div class="list">'+li+'</div></div>';
  onB("xAdd", function(){ openStaff(null); });
  Array.prototype.forEach.call($("app").querySelectorAll("[data-x]"), function(e){
    e.onclick = function(){ openStaff(e.getAttribute("data-x")); };
  });
}
function openStaff(id){
  var s = id?(D.staff[id]||{}):{};
  var body = fld("F.I.Sh.","xN",s.nm)+fld("Lavozim","xL",s.lav)+
    fld("Telefon","xT",s.tel,"text","+998");
  if(id){
    body += '<label>Yaqin 7 kun</label><div class="list" style="margin-bottom:4px">';
    for(var i=0;i<7;i++){
      var d = addD(td(), i), sh = D.shift[id+"_"+d]||{};
      body += '<div class="li" data-sh="'+d+'" style="padding:8px 10px"><div class="main">'+
        '<div class="t1" style="font-size:12.5px">'+DAYS[(pISO(d).getDay()+6)%7]+" "+sd(d)+'</div></div>'+
        '<span class="badge '+(sh.tur==="dam"?"m":(sh.tur?"g":"m"))+'">'+(sh.tur||"—")+'</span></div>';
    }
    body += '</div>';
  }
  openM(id?esc(s.nm):"Yangi xodim","Xodimlar", body,
    '<button class="btn s" id="bC">Yopish</button>'+
    (id?'<button class="btn d" id="bD">O\'chirish</button>':"")+
    '<button class="btn p" id="bOk">Saqlash</button>');
  onB("bC",closeM);
  onB("bD", function(){ save("staff", id, {}); closeM(); vXod(); });
  onB("bOk", function(){
    var nm = v("xN"); if(!nm) return;
    save("staff", id||uid("st"), {nm:nm, lav:v("xL"), tel:v("xT"), br:br});
    closeM(); vXod();
  });
  Array.prototype.forEach.call($("mBody").querySelectorAll("[data-sh]"), function(e){
    e.onclick = function(){
      var d = e.getAttribute("data-sh");
      openM(sd(d), esc(s.nm),
        sel("Smena","shT",(D.shift[id+"_"+d]||{}).tur||"", ["","kunduzgi","navbatchi","dam"]),
        '<button class="btn s" id="bB">Orqaga</button><button class="btn p" id="bOk">Saqlash</button>');
      onB("bB", function(){ openStaff(id); });
      onB("bOk", function(){ save("shift", id+"_"+d, {tur:v("shT"), sid:id, date:d});
        openStaff(id); });
    };
  });
}
