
/* ============ 2. BEMORLAR (CRM) ============ */
function nextTouch(p){
  var done = p.fu||[];
  for(var i=0;i<FU.length;i++) if(!done[i]) return {i:i, lb:FU[i][1], due:addD(p.date||td(), FU[i][0])};
  return null;
}
function vBem(){
  var ids = Object.keys(D.pat).filter(function(k){ return D.pat[k] && D.pat[k].name; });
  var q = srch.toLowerCase();

  var cnt = {}; CRMST.forEach(function(s){ cnt[s]=0; });
  var dueToday = [];
  ids.forEach(function(k){
    var p = D.pat[k];
    if(cnt[p.status]!==undefined) cnt[p.status]++;
    var nt = nextTouch(p);
    if(nt && nt.due<=td() && p.status!=="keldi" && p.status!=="rad etdi") dueToday.push({k:k,p:p,nt:nt});
  });

  var show = ids.filter(function(k){
    var p = D.pat[k];
    if(crmFlt==="due"){ var nt=nextTouch(p); if(!(nt&&nt.due<=td()&&p.status!=="keldi"&&p.status!=="rad etdi")) return false; }
    else if(crmFlt!=="all" && p.status!==crmFlt) return false;
    if(q && (p.name+" "+(p.phone||"")+" "+(p.complaint||"")).toLowerCase().indexOf(q)<0) return false;
    return true;
  }).sort(function(a,b){ return (D.pat[b].at||0)-(D.pat[a].at||0); });

  var tot = ids.length, came = cnt["keldi"]||0;
  var conv = tot ? Math.round(came*100/tot) : 0;

  var ch = '<div class="chip'+(crmFlt==="all"?" on":"")+'" data-f="all">Hammasi</div>'+
    '<div class="chip'+(crmFlt==="due"?" on":"")+'" data-f="due">Bugun qo\'ng\'iroq ('+dueToday.length+')</div>';
  ["o'ylayapti","bron qildi","keldi"].forEach(function(s){
    ch += '<div class="chip'+(crmFlt===s?" on":"")+'" data-f="'+s+'">'+s+'</div>';
  });

  var li = show.length ? show.map(function(k){
    var p = D.pat[k], nt = nextTouch(p);
    var bc = p.status==="keldi"?"g":(p.status==="rad etdi"||p.status==="kelmadi"?"r":(p.status==="bron qildi"?"w":"a"));
    var due = nt && nt.due<=td();
    return '<div class="li" data-p="'+k+'"><div class="main">'+
      '<div class="t1">'+esc(p.name)+'</div>'+
      '<div class="t2">'+esc(p.phone||"")+(p.tashxis?" · "+esc(p.tashxis):"")+
      (nt?" · "+(due?"<b style=\'color:var(--er)\'>"+nt.lb+" — bugun</b>":nt.lb+" "+sd(nt.due)):"")+'</div></div>'+
      '<span class="badge '+bc+'">'+esc(p.status||"yangi")+'</span></div>';
  }).join("") : '<div class="empty">Bemor topilmadi</div>';

  $("app").innerHTML =
    (dueToday.length ? '<div class="msg warn on"><b>Bugun qo\'ng\'iroq qilish kerak</b>'+dueToday.length+' ta bemor</div>' : "")+
    '<div class="grid3">'+
      '<div class="tile a"><div class="n">'+tot+'</div><div class="l">Jami lead</div></div>'+
      '<div class="tile g"><div class="n">'+came+'</div><div class="l">Keldi</div></div>'+
      '<div class="tile"><div class="n">'+conv+'%</div><div class="l">Konversiya</div></div>'+
    '</div>'+
    '<button class="addbtn" id="pAdd">+ Yangi bemor</button>'+
    '<input class="srch" id="pSr" placeholder="Qidirish — ism, telefon, shikoyat" value="'+esc(srch)+'">'+
    '<div class="chips" id="pf">'+ch+'</div>'+
    '<div class="list">'+li+'</div>';

  $("pAdd").onclick = function(){ openPat(null); };
  $("pSr").oninput = function(){ srch = this.value; var p=this.selectionStart; vBem();
    var e=$("pSr"); if(e){ e.focus(); try{e.setSelectionRange(p,p);}catch(x){} } };
  Array.prototype.forEach.call($("pf").querySelectorAll(".chip"), function(c){
    c.onclick = function(){ crmFlt=c.getAttribute("data-f"); vBem(); };
  });
  Array.prototype.forEach.call($("app").querySelectorAll("[data-p]"), function(e){
    e.onclick = function(){ openPat(e.getAttribute("data-p")); };
  });
}

function openPat(id){
  var p = id ? (D.pat[id]||{}) : {};
  cur = {pid: id};
  var body = "";
  if(id){
    var nt = nextTouch(p);
    body += '<div class="pbox">'+
      (p.phone?"Telefon: <b>"+esc(p.phone)+"</b><br>":"")+
      (p.manba?"Manba: <b>"+esc(p.manba)+"</b><br>":"")+
      (p.complaint?"Shikoyat: "+esc(p.complaint)+"<br>":"")+
      (p.duration?"Muddati: "+esc(p.duration)+"<br>":"")+
      (p.shifokor?"Shifokor: <b>"+esc(p.shifokor)+"</b><br>":"")+
      (nt?"Keyingi aloqa: <b>"+nt.lb+" · "+sd(nt.due)+"</b>":"Barcha teginishlar bajarilgan")+
      '</div>';
    var done = p.fu||[];
    var fuh = FU.map(function(f,i){
      return '<div class="li" data-fu="'+i+'" style="padding:8px 10px"><div class="main">'+
        '<div class="t1" style="font-size:12.5px">'+f[1]+'</div>'+
        (done[i]?'<div class="t2">'+esc(done[i])+'</div>':"")+'</div>'+
        '<span class="badge '+(done[i]?"g":"m")+'">'+(done[i]?"bajarildi":"kutilmoqda")+'</span></div>';
    }).join("");
    body += '<label>Qayta aloqa</label><div class="list" style="margin-bottom:4px">'+fuh+'</div>';
  }
  body +=
    fld("F.I.Sh.","pN",p.name)+
    fld("Telefon","pP",p.phone,"text","+998")+
    fld("Yoshi","pA",p.age,"number")+
    sel("Jinsi","pG",p.gender||"",["","erkak","ayol"])+
    fld("Manzil","pAd",p.addr,"text","shahar / viloyat")+
    sel("Qayerdan eshitdi","pM",p.manba||"",[""].concat(MANBA))+
    ta("Shikoyat — bemor so'zi bilan","pC",p.complaint)+
    fld("Qancha vaqtdan beri","pD",p.duration,"text","oy / yil")+
    sel("Tashxis guruhi","pT",p.tashxis||"",[""].concat(TASHXIS))+
    fld("Hozirgi dorilar","pMd",p.meds)+
    fld("Oldin qayerda davolangan","pPr",p.prev)+
    sel("Qaysi shifokorga","pS",p.shifokor||"",["","Charos Zokirovna","Aziza Abdullayeva","Bobir Umurov"])+
    fld("Taklif qilingan paket","pPk",p.paket,"text","Standart / Lyuks / VIP")+
    sel("Holat","pSt",p.status||"yangi",CRMST)+
    sel("E'tiroz","pE",p.etiroz||"",[""].concat(ETIROZ))+
    ta("Menejer izohi","pNo",p.note);

  openM(id?esc(p.name):"Yangi bemor", id?"Bemor kartochkasi":"CRM", body,
    '<button class="btn s" id="bC">Yopish</button>'+
    (id?'<button class="btn d" id="bDel">O\'chirish</button>':"")+
    '<button class="btn p" id="bOk">Saqlash</button>');

  onB("bC", closeM);
  onB("bOk", function(){
    var nid = cur.pid || uid("p");
    var old = D.pat[nid]||{};
    var rec = {name:v("pN"), phone:v("pP"), age:v("pA"), gender:v("pG"), addr:v("pAd"),
      manba:v("pM"), complaint:v("pC"), duration:v("pD"), tashxis:v("pT"), meds:v("pMd"),
      prev:v("pPr"), shifokor:v("pS"), paket:v("pPk"), status:v("pSt"), etiroz:v("pE"),
      note:v("pNo"), fu:old.fu||[], by:old.by||me, at:old.at||Date.now(), date:old.date||td()};
    if(!rec.name) return;
    save("pat", nid, rec);
    if(!cur.pid) logit("lead", {patient:rec.name, manba:rec.manba});
    closeM(); vBem();
  });
  onB("bDel", function(){
    openM("O'chirish", esc(p.name), '<div class="pbox r">Bu bemor kartochkasi butunlay o\'chiriladi.</div>',
      '<button class="btn s" id="bNo">Bekor</button><button class="btn d" id="bYes">O\'chirish</button>');
    onB("bNo", function(){ openPat(id); });
    onB("bYes", function(){ save("pat", id, {}); closeM(); vBem(); });
  });
  Array.prototype.forEach.call($("mBody").querySelectorAll("[data-fu]"), function(e){
    e.onclick = function(){
      var i = +e.getAttribute("data-fu");
      var done = (D.pat[id].fu||[]).slice();
      if(done[i]){ done[i]=""; }
      else { done[i] = td()+" · "+(me||role); }
      var r = D.pat[id]; r.fu = done;
      save("pat", id, r);
      openPat(id);
    };
  });
}
